import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { emailLayout, emailSenderFrom } from "@/lib/emailLayout";
import { EMAIL_TEMPLATES_EN } from "@/lib/emailTemplates.en";
import { storedTemplateKey, type EmailTemplateKey } from "@/lib/emailTemplateKeys";
import type { Locale } from "@/lib/i18n/locale";

export type { EmailTemplateKey } from "@/lib/emailTemplateKeys";

let _resend: Resend | null = null;

function getResend(): Resend {
  if (_resend) return _resend;
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY ontbreekt in de omgevingsvariabelen.");
  }
  _resend = new Resend(process.env.RESEND_API_KEY);
  return _resend;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FROM = process.env.EMAIL_FROM ?? '"Publito.nl" <noreply@publito.nl>';

// Every send is wrapped so a misconfigured/failing mail provider never
// crashes the request that triggered it (checkout, password reset, ...) —
// we log and move on rather than let a 500 block an already-paid order.
// Returns whether it went out, for the few callers that tell the admin.
async function sendSafely(params: {
  to: string;
  subject: string;
  html: string;
  attachments?: { filename: string; content: Buffer }[];
  replyTo?: string;
  // De taal van de ontvanger (layout en voettekst); standaard Nederlands.
  locale?: Locale;
  headers?: Record<string, string>;
}): Promise<boolean> {
  try {
    const resend = getResend();
    const html = await wrapInLayout(params);
    const { locale: _locale, ...mail } = params;
    const { error } = await resend.emails.send({ from: FROM, ...mail, html });
    if (error) {
      console.error(`Kon e-mail "${params.subject}" niet versturen naar ${params.to}`, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`Kon e-mail "${params.subject}" niet versturen naar ${params.to}`, err);
    return false;
  }
}

// The card with the name above it and the sender's address below it
// (src/lib/emailLayout.ts); the address comes from Admin → Instellingen →
// Bedrijfsgegevens.
async function wrapInLayout({ to, subject, html, locale = "nl" }: { to: string; subject: string; html: string; locale?: Locale }) {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } }).catch(() => null);
  return emailLayout({
    body: html,
    subject,
    to,
    appUrl: process.env.NEXTAUTH_URL ?? "http://localhost:3000",
    sender: emailSenderFrom(settings),
    locale,
  });
}

// De taal van wie de mail krijgt: de keuze van die gebruiker (User.locale),
// ook als het adres nog op bevestiging wacht (pendingEmail). Geen gebruiker
// bij dit adres (bv. een apart factuuradres): Nederlands, tenzij de
// verzender de taal meegeeft.
export async function recipientLocale(to: string, known?: Locale): Promise<Locale> {
  if (known) return known;
  const user = await prisma.user
    .findFirst({ where: { OR: [{ email: to }, { pendingEmail: to }] }, select: { locale: true } })
    .catch(() => null);
  return user?.locale === "en" ? "en" : "nl";
}

// The fixed set of outgoing emails an admin can override the text of from
// Admin -> E-mails, and the {{placeholder}} variables each one fills in.
// No admin override in the database means the default here is what goes
// out — see renderTemplate below.
export const EMAIL_TEMPLATES: Record<
  EmailTemplateKey,
  { label: string; description: string; placeholders: string[]; subject: string; bodyHtml: string }
> = {
  verification: {
    label: "Welkom: e-mailadres bevestigen",
    description: "Verstuurd bij registratie, om het e-mailadres te bevestigen.",
    placeholders: ["firstName", "verifyUrl"],
    subject: "Welkom bij Publito.nl – bevestig je e-mailadres",
    bodyHtml: `<h1>Welkom bij Publito!</h1>
<p>Hoi {{firstName}},</p>
<p>Leuk dat je er bent! Je bent nog één stap verwijderd van links op Nederlandse websites. Bevestig je e-mailadres om je account te activeren.</p>
<a class="knop" href="{{verifyUrl}}">Account activeren</a>
<p class="klein">Werkt de knop niet? Kopieer dan deze link in je browser:<br><a href="{{verifyUrl}}">{{verifyUrl}}</a></p>
<p class="klein">De link is 24 uur geldig. Heb je geen account aangemaakt? Dan kun je deze e-mail negeren.</p>
<div class="kader"><strong>Zo werkt het</strong><br>
1&nbsp; Kies een website uit het aanbod<br>
2&nbsp; Lever je tekst aan, of laat ons schrijven<br>
3&nbsp; Wij plaatsen de link en je ziet hem live</div>`,
  },
  password_reset: {
    label: "Wachtwoord resetten",
    description: "Verstuurd als iemand een nieuw wachtwoord aanvraagt.",
    placeholders: ["resetUrl"],
    subject: "Wachtwoord resetten",
    bodyHtml: `<h1>Nieuw wachtwoord instellen</h1>
<p>Je hebt gevraagd om een nieuw wachtwoord. Klik op de knop om er een te kiezen.</p>
<a class="knop" href="{{resetUrl}}">Nieuw wachtwoord instellen</a>
<p class="klein">De link is 15 minuten geldig. Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren; je wachtwoord blijft hetzelfde.</p>`,
  },
  account_exists: {
    label: "Al klant: wachtwoord kiezen",
    description:
      "Verstuurd als iemand een account aanmaakt met een adres dat we al kennen, bijvoorbeeld een klant die per mail bestelt.",
    placeholders: ["resetUrl"],
    subject: "Je bent al klant bij Publito.nl",
    bodyHtml: `<h1>Je bent al klant bij ons</h1>
<p>Je wilde een account aanmaken, maar dat hoeft niet: met dit e-mailadres ben je al klant bij ons. Kies hieronder je wachtwoord, dan zie je meteen je bestellingen, prijzen en facturen.</p>
<a class="knop" href="{{resetUrl}}">Wachtwoord kiezen</a>
<p class="klein">De link is 24 uur geldig. Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren.</p>`,
  },
  invite: {
    label: "Uitnodiging: online bestellen",
    description:
      "Verstuurd als je een klant uitnodigt (Admin → Klanten → de klant → Uitnodigen), bijvoorbeeld een klant die per mail bestelt.",
    placeholders: ["firstName", "ordersHtml", "inviteUrl"],
    subject: "Je kunt nu ook online bestellen bij Publito.nl",
    bodyHtml: `<h1>Je kunt nu ook online bestellen</h1>
<p>Hoi {{firstName}},</p>
<p>Je bestelt bij ons per mail. Vanaf nu kan dat ook via ons platform. Je hebt er al een account; je hoeft alleen nog een wachtwoord te kiezen.{{ordersHtml}}</p>
<p><strong>Wat heb je eraan?</strong></p>
<ul>
<li><strong>Zelf kiezen:</strong> alle websites, met cijfers zoals DR en verkeer, tegen jouw prijzen.</li>
<li><strong>Altijd weten waar je link staat:</strong> van besteld en geschreven tot geplaatst en live.</li>
<li><strong>Alles op één plek:</strong> je bestellingen en facturen, wanneer je ze nodig hebt.</li>
<li><strong>Wanneer het jou uitkomt:</strong> bestellen kan dag en nacht, zonder op een mail te wachten.</li>
</ul>
<a class="knop" href="{{inviteUrl}}">Wachtwoord kiezen</a>
<p class="klein">De link is 7 dagen geldig. Liever per mail blijven bestellen? Dat kan gewoon; dan kun je deze e-mail negeren.</p>`,
  },
  order_confirmation: {
    label: "Bevestiging van bestelling",
    description: "Verstuurd naar de klant zodra de betaling gelukt is.",
    placeholders: ["domain", "amount", "orderUrl", "contentNoteHtml"],
    subject: "Bevestiging van je bestelling",
    bodyHtml: `<h1>Bedankt voor je bestelling!</h1>
<p>We hebben je betaling ontvangen voor <strong>{{domain}}</strong>.</p>
<p>Bedrag: <strong>&euro;{{amount}}</strong> (incl. btw)</p>
{{contentNoteHtml}}
<a class="knop" href="{{orderUrl}}">Bekijk je order</a>`,
  },
  new_order_notification: {
    label: "Nieuwe order (publisher)",
    description: "Verstuurd naar een publisher zodra er een betaalde order voor hun site binnenkomt.",
    placeholders: ["domain", "amount", "ordersUrl"],
    subject: "Nieuwe order ontvangen",
    bodyHtml: `<h1>Nieuwe order</h1>
<p>Je hebt een nieuwe betaalde order ontvangen voor <strong>{{domain}}</strong> (&euro;{{amount}}).</p>
<a class="knop" href="{{ordersUrl}}">Bekijk je orders</a>`,
  },
  order_published: {
    label: "Plaatsing live",
    description:
      "Verstuurd naar de klant zodra links van een order live staan; wat tegelijk live gaat in één mail, met wat er nog komt.",
    placeholders: ["liveLinksHtml", "stillToComeHtml", "orderUrl"],
    subject: "Je plaatsing staat live",
    bodyHtml: `<h1>Je link staat live!</h1>
<p>Goed nieuws: dit staat nu online.</p>
<ul>{{liveLinksHtml}}</ul>
{{stillToComeHtml}}
<a class="knop" href="{{orderUrl}}">Bekijk je order</a>`,
  },
  placement_expiring: {
    label: "Plaatsing verloopt binnenkort",
    description: "Verstuurd naar de klant een maand voordat de periode van een plaatsing afloopt.",
    placeholders: ["domain", "liveUrl", "expiresOn", "renewUrl"],
    subject: "Je plaatsing op {{domain}} verloopt op {{expiresOn}}",
    bodyHtml: `<h1>Je plaatsing verloopt binnenkort</h1>
<p>De periode van je plaatsing op <strong>{{domain}}</strong> loopt af op <strong>{{expiresOn}}</strong>:</p>
<p><a href="{{liveUrl}}">{{liveUrl}}</a></p>
<p>Verleng je niet, dan gaat de plaatsing na die datum offline.</p>
<a class="knop" href="{{renewUrl}}">Plaatsing verlengen</a>`,
  },
  content_reminder: {
    label: "Herinnering: inhoud aanleveren",
    description: "Verstuurd naar de klant 3, 7 en 30 dagen na betaling, zolang een betaalde link nog niet is ingevuld.",
    placeholders: ["domains", "orderNumber", "fillUrl"],
    subject: "Vergeet je niet je inhoud aan te leveren? Order #{{orderNumber}}",
    bodyHtml: `<h1>We wachten nog op je inhoud</h1>
<p>Je hebt order #{{orderNumber}} betaald, maar voor <strong>{{domains}}</strong> hebben we je inhoud nog niet ontvangen.</p>
<p>Zodra je het invult, gaan we ermee aan de slag.</p>
<a class="knop" href="{{fillUrl}}">Nu invullen</a>`,
  },
  email_change: {
    label: "Nieuw e-mailadres bevestigen",
    description: "Verstuurd naar het nieuwe adres als een klant zijn e-mailadres wijzigt.",
    placeholders: ["newEmail", "confirmUrl"],
    subject: "Bevestig je nieuwe e-mailadres",
    bodyHtml: `<h1>Bevestig je nieuwe e-mailadres</h1>
<p>Je wilt voortaan inloggen met <strong>{{newEmail}}</strong>.</p>
<a class="knop" href="{{confirmUrl}}">E-mailadres bevestigen</a>
<p class="klein">De link is 24 uur geldig. Tot je bevestigt, log je in met je huidige e-mailadres. Heb je dit niet aangevraagd? Dan kun je deze e-mail negeren.</p>`,
  },
  email_changed: {
    label: "E-mailadres gewijzigd",
    description: "Verstuurd naar het oude adres zodra een nieuw e-mailadres is bevestigd.",
    placeholders: ["newEmail"],
    subject: "Je e-mailadres is gewijzigd",
    bodyHtml: `<h1>Je e-mailadres is gewijzigd</h1>
<p>Het e-mailadres van je Publito-account is gewijzigd naar <strong>{{newEmail}}</strong>. Daarmee log je voortaan in.</p>
<p>Heb je dit niet zelf gedaan? Neem dan direct contact met ons op.</p>`,
  },
  password_changed: {
    label: "Wachtwoord gewijzigd",
    description: "Verstuurd zodra het wachtwoord van een account is gewijzigd of opnieuw ingesteld.",
    placeholders: [],
    subject: "Je wachtwoord is gewijzigd",
    bodyHtml: `<h1>Je wachtwoord is gewijzigd</h1>
<p>Het wachtwoord van je Publito-account is zojuist gewijzigd. Op andere apparaten ben je uitgelogd.</p>
<p>Heb je dit niet zelf gedaan? Neem dan direct contact met ons op.</p>`,
  },
  admin_login: {
    label: "Ingelogd op een admin-account",
    description: "Verstuurd na elke inlog op een admin-account, zodat een vreemde inlog meteen opvalt.",
    placeholders: ["when", "device", "ip", "notMeUrl"],
    subject: "Er is ingelogd op je admin-account",
    bodyHtml: `<h1>Er is ingelogd op je admin-account</h1>
<div class="kader">Wanneer: <strong>{{when}}</strong><br>Apparaat: <strong>{{device}}</strong><br>IP-adres: <strong>{{ip}}</strong></div>
<p>Was jij dit? Dan hoef je niets te doen.</p>
<p>Was jij dit <strong>niet</strong>? Klik dan meteen op de knop: je account wordt op alle apparaten uitgelogd en je kiest een nieuw wachtwoord. Klanten merken hier niets van.</p>
<a class="knop" href="{{notMeUrl}}">Dit was ik niet</a>`,
  },
  account_locked: {
    label: "Account tijdelijk op slot",
    description: "Verstuurd als een account na 10 foute inlogpogingen op rij tijdelijk op slot gaat.",
    placeholders: ["minutes", "resetUrl"],
    subject: "Je account staat tijdelijk op slot",
    bodyHtml: `<h1>Je account staat tijdelijk op slot</h1>
<p>Er is 10 keer achter elkaar met een verkeerd wachtwoord of een verkeerde code geprobeerd in te loggen op je account. Daarom staat het de komende {{minutes}} minuten op slot.</p>
<p>Was jij dit? Wacht dan even, of kies een nieuw wachtwoord.</p>
<p>Was jij dit <strong>niet</strong>? Kies dan voor de zekerheid een nieuw wachtwoord.</p>
<a class="knop" href="{{resetUrl}}">Nieuw wachtwoord kiezen</a>`,
  },
  new_message: {
    label: "Nieuw bericht van ons",
    description: "Verstuurd naar de klant als wij een bericht sturen bij een order.",
    placeholders: ["orderNumber", "messageHtml", "orderUrl"],
    subject: "Nieuw bericht over order #{{orderNumber}}",
    bodyHtml: `<h1>Je hebt een nieuw bericht</h1>
<p>Over order #{{orderNumber}}:</p>
<div class="kader">{{messageHtml}}</div>
<a class="knop" href="{{orderUrl}}">Bekijken en beantwoorden</a>`,
  },
  collective_invoice: {
    label: "Verzamelfactuur",
    description: "Verstuurd naar de klant met de verzamelfactuur van een maand (bestellingen op rekening), met de PDF.",
    placeholders: ["invoiceNumber", "period", "amount", "dueDate", "iban", "invoicesUrl"],
    subject: "Factuur {{invoiceNumber}} — {{period}}",
    bodyHtml: `<h1>Je verzamelfactuur van {{period}}</h1>
<p>In de bijlage vind je factuur <strong>{{invoiceNumber}}</strong> voor de links die je in {{period}} bij ons bestelde.</p>
<div class="kader">Bedrag: <strong>&euro;{{amount}}</strong><br>Betalen vóór: <strong>{{dueDate}}</strong><br>Rekening: <strong>{{iban}}</strong> o.v.v. {{invoiceNumber}}</div>
<a class="knop" href="{{invoicesUrl}}">Bekijk je facturen</a>`,
  },
  invoice_reminder: {
    label: "Herinnering factuur",
    description: "Verstuurd als jij bij een openstaande verzamelfactuur op Herinnering sturen klikt, met de PDF.",
    placeholders: ["invoiceNumber", "period", "amount", "dueDate", "iban", "invoicesUrl"],
    subject: "Herinnering: factuur {{invoiceNumber}}",
    bodyHtml: `<h1>Herinnering: factuur {{invoiceNumber}}</h1>
<p>We hebben de betaling van factuur <strong>{{invoiceNumber}}</strong> ({{period}}) nog niet ontvangen. Die moest uiterlijk {{dueDate}} betaald zijn.</p>
<div class="kader">Bedrag: <strong>&euro;{{amount}}</strong><br>Rekening: <strong>{{iban}}</strong> o.v.v. {{invoiceNumber}}</div>
<p>Heb je al betaald? Dan kun je deze mail negeren. De factuur zit nog een keer in de bijlage.</p>
<a class="knop" href="{{invoicesUrl}}">Bekijk je facturen</a>`,
  },
  update_subscribe_confirm: {
    label: "Google-updates: aanmelding bevestigen",
    description: "Verstuurd als iemand zich op publito.nl/google-updates aanmeldt voor een mail bij nieuwe Google-updates.",
    placeholders: ["confirmUrl"],
    subject: "Bevestig je aanmelding voor Google-updates",
    bodyHtml: `<h1>Nog één klik</h1>
<p>Je wilt een mail van Publito zodra Google een nieuwe update van de zoekresultaten start. Bevestig je aanmelding met de knop.</p>
<a class="knop" href="{{confirmUrl}}">Aanmelding bevestigen</a>
<p class="klein">Werkt de knop niet? Kopieer dan deze link in je browser:<br><a href="{{confirmUrl}}">{{confirmUrl}}</a></p>
<p class="klein">Heb je je niet aangemeld? Dan kun je deze mail negeren; je krijgt dan niets van ons.</p>`,
  },
  update_new: {
    label: "Google-updates: nieuwe update gestart",
    description: "Verstuurd naar aangemelde lezers zodra Google een nieuwe update start (elk uur gecontroleerd).",
    placeholders: ["updateName", "startDate", "explanation", "updateUrl", "unsubscribeUrl"],
    subject: "Google is begonnen met de {{updateName}}",
    bodyHtml: `<h1>De {{updateName}} is gestart</h1>
<p>Google is op {{startDate}} begonnen met de <strong>{{updateName}}</strong>. Het uitrollen duurt meestal één tot drie weken; schommelingen in je posities zijn in die tijd normaal.</p>
<div class="kader">{{explanation}}</div>
<a class="knop" href="{{updateUrl}}">Wat betekent dit voor jouw site?</a>
<p class="klein">Je krijgt deze mail omdat je je hebt aangemeld op publito.nl. <a href="{{unsubscribeUrl}}">Afmelden</a></p>`,
  },
};

// Bedrag zonder euroteken ("1234.50" of "1.234,50" in) in de notatie van de
// taal: "1.234,50" of "1,234.50". Wat geen getal is, blijft zoals het is.
export function mailAmount(amount: string, locale: Locale): string {
  const n = Number(amount.includes(",") ? amount.replace(/\./g, "").replace(",", ".") : amount);
  if (!Number.isFinite(n)) return amount;
  return n.toLocaleString(locale === "en" ? "en-GB" : "nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Een datum in de taal van de ontvanger. "short": "4-1-2027" (zoals altijd in
// het Nederlands) of "4 Jan 2027"; "long": "4 januari 2027" of "4 January 2027".
export function mailDate(d: Date, locale: Locale, style: "short" | "long" = "short"): string {
  const timeZone = "Europe/Amsterdam";
  if (style === "short" && locale === "nl") return d.toLocaleDateString("nl-NL", { timeZone });
  return d.toLocaleDateString(locale === "en" ? "en-GB" : "nl-NL", {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
    timeZone,
  });
}

function substitute(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) => vars[key] ?? match);
}

// Een aanpassing uit Admin → E-mails gaat voor; Engels heeft eigen
// aanpassingen ("en:<sleutel>") en anders de Engelse standaardtekst.
async function renderTemplate(key: EmailTemplateKey, vars: Record<string, string>, locale: Locale = "nl") {
  const override = await prisma.emailTemplate.findUnique({ where: { key: storedTemplateKey(key, locale) } });
  const base = override ?? (locale === "en" ? EMAIL_TEMPLATES_EN[key] : EMAIL_TEMPLATES[key]);
  return { subject: substitute(base.subject, vars), html: substitute(base.bodyHtml, vars) };
}

export async function sendVerificationEmail(to: string, name: string, verifyUrl: string, known?: Locale) {
  const locale = await recipientLocale(to, known);
  const firstName = escapeHtml(name.trim().split(/\s+/)[0] || (locale === "en" ? "there" : "daar"));
  const { subject, html } = await renderTemplate("verification", { firstName, verifyUrl }, locale);
  await sendSafely({ to, subject, html, locale });
}

export async function sendEmailChangeEmail(to: string, confirmUrl: string, known?: Locale) {
  const locale = await recipientLocale(to, known);
  const { subject, html } = await renderTemplate("email_change", { newEmail: escapeHtml(to), confirmUrl }, locale);
  await sendSafely({ to, subject, html, locale });
}

export async function sendEmailChangedEmail(to: string, newEmail: string, known?: Locale) {
  // Naar het oude adres: de gebruiker heet nu het nieuwe.
  const locale = known ?? (await recipientLocale(newEmail));
  const { subject, html } = await renderTemplate("email_changed", { newEmail: escapeHtml(newEmail) }, locale);
  await sendSafely({ to, subject, html, locale });
}

export async function sendPasswordChangedEmail(to: string) {
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate("password_changed", {}, locale);
  await sendSafely({ to, subject, html, locale });
}

export async function sendAdminLoginEmail(
  to: string,
  login: { when: string; device: string; ip: string; notMeUrl: string }
) {
  const { subject, html } = await renderTemplate("admin_login", {
    when: escapeHtml(login.when),
    device: escapeHtml(login.device),
    ip: escapeHtml(login.ip),
    notMeUrl: login.notMeUrl,
  });
  await sendSafely({ to, subject, html });
}

export async function sendAccountLockedEmail(to: string, minutes: number, resetUrl: string) {
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate("account_locked", { minutes: String(minutes), resetUrl }, locale);
  await sendSafely({ to, subject, html, locale });
}

export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
  kind: "password_reset" | "account_exists" = "password_reset"
) {
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate(kind, { resetUrl }, locale);
  await sendSafely({ to, subject, html, locale });
}

// The invitation to order online; hasOrders adds that their orders are in
// there already (only when that's so).
export async function sendInviteEmail(to: string, name: string, inviteUrl: string, hasOrders: boolean) {
  const locale = await recipientLocale(to);
  const en = locale === "en";
  const firstName = escapeHtml(name.trim().split(/\s+/)[0] || (en ? "there" : "daar"));
  const ordersHtml = hasOrders ? (en ? " Your orders with us are already in it." : " Je bestellingen bij ons staan er al in.") : "";
  const { subject, html } = await renderTemplate("invite", { firstName, ordersHtml, inviteUrl }, locale);
  return sendSafely({ to, subject, html, locale });
}

// toFill: the sites still waiting for the customer's content (paid before
// it was filled in) — named in the mail so it isn't forgotten.
export async function sendOrderConfirmationEmail(
  to: string,
  orderId: string,
  domain: string,
  amount: string,
  toFill: string[] = []
) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const locale = await recipientLocale(to);
  const en = locale === "en";
  const fill = escapeHtml(toFill.join(", "));
  const { subject, html } = await renderTemplate(
    "order_confirmation",
    {
      domain,
      amount: mailAmount(amount, locale),
      orderUrl: `${appUrl}/dashboard/orders/${orderId}`,
      contentNoteHtml: toFill.length
        ? en
          ? `<p>Still to supply: <strong>${fill}</strong>. Fill it in via your order and we will get to work on it.</p>`
          : `<p>Nog aan te leveren: <strong>${fill}</strong>. Vul het in via je order, dan gaan we ermee aan de slag.</p>`
        : "",
    },
    locale
  );
  await sendSafely({ to, subject, html, locale });
}

export async function sendOrderPublishedEmail(
  to: string,
  orderId: string,
  liveLinks: { domain: string; liveUrl: string }[],
  // The order's links that follow later, e.g. "a2f.nl komt online op 5 oktober".
  stillToCome: string[] = [],
  known?: Locale
) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const liveLinksHtml = liveLinks
    .map((l) => `<li><strong>${l.domain}</strong>: <a href="${l.liveUrl}">${l.liveUrl}</a></li>`)
    .join("");
  const locale = await recipientLocale(to, known);
  const { subject, html } = await renderTemplate(
    "order_published",
    {
      liveLinksHtml,
      stillToComeHtml: stillToCome.length
        ? `<p>${locale === "en" ? "Still to come:" : "Nog te gaan:"}</p><ul>${stillToCome.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>`
        : "",
      orderUrl: `${appUrl}/dashboard/orders/${orderId}`,
    },
    locale
  );
  await sendSafely({ to, subject, html, locale });
}

export async function sendNewOrderNotificationEmail(to: string, domain: string, amount: string) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate(
    "new_order_notification",
    { domain, amount: mailAmount(amount, locale), ordersUrl: `${appUrl}/supplier/orders` },
    locale
  );
  await sendSafely({ to, subject, html, locale });
}

export async function sendContentReminderEmail(to: string, orderNumber: number, domains: string[], fillPath: string) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate(
    "content_reminder",
    { domains: escapeHtml(domains.join(", ")), orderNumber: String(orderNumber), fillUrl: `${appUrl}${fillPath}` },
    locale
  );
  await sendSafely({ to, subject, html, locale });
}

export async function sendPlacementExpiringEmail(
  to: string,
  domain: string,
  liveUrl: string,
  expiresAt: Date,
  orderItemId: string
) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate(
    "placement_expiring",
    {
      domain,
      liveUrl,
      expiresOn: mailDate(expiresAt, locale),
      renewUrl: `${appUrl}/dashboard/orders/link/${orderItemId}`,
    },
    locale
  );
  await sendSafely({ to, subject, html, locale });
}

// A warning about the platform itself (e.g. no recent database backup) to an
// admin. Not an editable template: it's for the operator, not for customers.
export async function sendSystemAlertEmail(to: string, subject: string, message: string) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await sendSafely({
    to,
    subject,
    html: `<h1>${escapeHtml(subject)}</h1>
<p>${escapeHtml(message)}</p>
<a class="knop" href="${appUrl}/admin/settings?tab=systeem">Bekijk Instellingen → Systeem</a>`,
  });
}

// To the admins: a customer sent in the content for a link they had already
// paid for, so it can be reviewed or placed now.
export async function sendContentReceivedEmail(to: string, orderNumber: number, domain: string, orderItemId: string) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await sendSafely({
    to,
    subject: `Inhoud ontvangen voor order #${orderNumber} (${domain})`,
    html: `<h1>Inhoud ontvangen</h1>
<p>De klant heeft de inhoud aangeleverd voor <strong>${escapeHtml(domain)}</strong> (order #${orderNumber}).</p>
<a class="knop" href="${appUrl}/admin/orders/${orderItemId}">Bekijk de order</a>`,
  });
}

// A message as it shows in a mail: escaped, line breaks kept, and cut off
// when long (the whole message is on the order page).
function messageHtml(message: string) {
  const short = message.length > 600 ? `${message.slice(0, 600).trimEnd()}…` : message;
  return escapeHtml(short).replace(/\n/g, "<br>");
}

// To the customer: we answered about their order.
export async function sendNewMessageEmail(to: string, orderNumber: number, orderId: string, message: string) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const locale = await recipientLocale(to);
  const { subject, html } = await renderTemplate(
    "new_message",
    { orderNumber: String(orderNumber), messageHtml: messageHtml(message), orderUrl: `${appUrl}/dashboard/orders/${orderId}` },
    locale
  );
  await sendSafely({ to, subject, html, locale });
}

// To the admins: a customer sent a message about an order.
export async function sendCustomerMessageEmail(
  to: string,
  orderNumber: number,
  customer: string,
  itemId: string,
  message: string
) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  await sendSafely({
    to,
    subject: `Nieuw bericht van ${customer} over order #${orderNumber}`,
    html: `<h1>Nieuw bericht van ${escapeHtml(customer)}</h1>
<p>Over order #${orderNumber}:</p>
<div class="kader">${messageHtml(message)}</div>
<a class="knop" href="${appUrl}/admin/orders/${itemId}">Bekijken en beantwoorden</a>`,
  });
}

// To the admins: new mail in Binnengekomen (orders by mail, or answers to a
// preview), one mail per fetch.
export type NewInboundMail = { from: string; subject: string; requests: number; isReply: boolean };

export async function sendInboundMailEmail(to: string, arrived: NewInboundMail[]) {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const orders = arrived.filter((m) => !m.isReply).reduce((n, m) => n + m.requests, 0);
  const replies = arrived.filter((m) => m.isReply).length;
  const what = [
    orders && (orders === 1 ? "1 nieuwe aanvraag" : `${orders} nieuwe aanvragen`),
    replies && (replies === 1 ? "1 antwoord van een klant" : `${replies} antwoorden van klanten`),
  ]
    .filter(Boolean)
    .join(" en ");
  const rows = arrived
    .map(
      (m) =>
        `<li><strong>${escapeHtml(m.from)}</strong>: ${escapeHtml(m.subject)}${
          m.isReply ? " (antwoord)" : m.requests > 1 ? ` (${m.requests} aanvragen)` : ""
        }</li>`
    )
    .join("");
  await sendSafely({
    to,
    subject: `${what.charAt(0).toUpperCase()}${what.slice(1)} in Binnengekomen`,
    html: `<h1>Nieuw in Binnengekomen</h1>
<p>Er ${orders + replies === 1 ? "is" : "zijn"} ${what} binnengekomen per mail.</p>
<ul>${rows}</ul>
<a class="knop" href="${appUrl}/admin/binnengekomen">Bekijk Binnengekomen</a>`,
  });
}

// The verzamelfactuur, or a reminder of it, with the PDF attached.
export async function sendCollectiveInvoiceEmail(
  kind: "collective_invoice" | "invoice_reminder",
  to: string,
  vars: { invoiceNumber: string; period: string; amount: string; dueDate: string; iban: string },
  pdf: Uint8Array,
  // De taal van de klant; het factuuradres hoeft geen gebruiker te zijn.
  locale: Locale = "nl"
): Promise<boolean> {
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const { subject, html } = await renderTemplate(
    kind,
    {
      invoiceNumber: escapeHtml(vars.invoiceNumber),
      period: escapeHtml(vars.period),
      amount: escapeHtml(vars.amount),
      dueDate: escapeHtml(vars.dueDate),
      iban: escapeHtml(vars.iban || "—"),
      invoicesUrl: `${appUrl}/dashboard/invoices`,
    },
    locale
  );
  return sendSafely({
    to,
    subject,
    html,
    locale,
    // De factuur zelf blijft Nederlands; alleen de bestandsnaam volgt de taal.
    attachments: [{ filename: `${locale === "en" ? "Invoice" : "Factuur"} ${vars.invoiceNumber}.pdf`, content: Buffer.from(pdf) }],
  });
}

// Bericht via het contactformulier op de publieke site, doorgestuurd naar de
// beheerders. Reply-to is de afzender, zodat antwoorden direct kan.
export async function sendContactFormEmail(
  to: string,
  msg: { name: string; email: string; company: string; website: string; subject: string; message: string }
) {
  const row = (label: string, value: string) =>
    value ? `<tr><td style="padding:4px 12px 4px 0;color:#6b7280">${label}</td><td style="padding:4px 0">${escapeHtml(value)}</td></tr>` : "";
  return sendSafely({
    to,
    subject: `Contactformulier: ${msg.subject}`,
    html: `<h1>Nieuw bericht via de website</h1>
<table>${row("Naam", msg.name)}${row("E-mail", msg.email)}${row("Bedrijf", msg.company)}${row("Website", msg.website)}${row("Onderwerp", msg.subject)}</table>
<p style="white-space:pre-wrap">${escapeHtml(msg.message)}</p>`,
    replyTo: msg.email,
  });
}

// Google-updates (publito.nl/google-updates): aanmelding bevestigen.
export async function sendUpdateSubscribeConfirmEmail(to: string, confirmUrl: string, locale: Locale) {
  const { subject, html } = await renderTemplate("update_subscribe_confirm", { confirmUrl }, locale);
  return sendSafely({ to, subject, html, locale });
}

// Google-updates: een nieuwe update is gestart. Met een afmeldlink in de mail
// én in de kop (List-Unsubscribe), zodat mailprogramma's een afmeldknop tonen.
export async function sendUpdateNewEmail(
  to: string,
  vars: { updateName: string; startDate: string; explanation: string; updateUrl: string; unsubscribeUrl: string },
  locale: Locale
) {
  const { subject, html } = await renderTemplate(
    "update_new",
    {
      updateName: escapeHtml(vars.updateName),
      startDate: escapeHtml(vars.startDate),
      explanation: escapeHtml(vars.explanation),
      updateUrl: vars.updateUrl,
      unsubscribeUrl: vars.unsubscribeUrl,
    },
    locale
  );
  return sendSafely({ to, subject, html, locale, headers: { "List-Unsubscribe": `<${vars.unsubscribeUrl}>` } });
}
