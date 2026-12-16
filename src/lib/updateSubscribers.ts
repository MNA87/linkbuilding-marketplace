import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { sendUpdateNewEmail, sendUpdateSubscribeConfirmEmail, mailDate } from "@/lib/email";
import { displayName, nameInSentence, UPDATE_KINDS, updateSlug, type UpdateKind } from "@/lib/googleUpdates";
import { getPublicPage } from "@/lib/cms/content";
import { SITE_URL, type Locale } from "@/lib/i18n/locale";
import { pushSubscriber } from "@/lib/enormail";

// "Mail me bij een nieuwe Google-update" (publito.nl/google-updates).
//
// Dubbele bevestiging (AVG): aanmelden → bevestigingsmail → pas na de klik op
// "Bevestigen" krijgt iemand meldingen. Elke mail heeft een afmeldlink. Een
// melding gaat alleen uit voor een update die net is begonnen (zie
// NOTIFY_WITHIN), zodat een herstart of een lege database nooit een stapel
// oude updates verstuurt.

const NOTIFY_WITHIN = 3 * 86_400_000;
const RESEND_CONFIRM_AFTER = 10 * 60_000;

export const newToken = () => randomBytes(24).toString("base64url");

export const CONFIRM_PATH: Record<Locale, string> = { nl: "/google-updates/bevestigen", en: "/en/google-updates/confirm" };
export const UNSUBSCRIBE_PATH: Record<Locale, string> = { nl: "/google-updates/afmelden", en: "/en/google-updates/unsubscribe" };
const OVERVIEW_PATH: Record<Locale, string> = { nl: "/google-updates", en: "/en/google-updates" };

const link = (path: string, token: string) => `${SITE_URL}${path}?t=${encodeURIComponent(token)}`;

/**
 * Aanmelden. Geeft altijd hetzelfde antwoord terug (ook als het adres al
 * bekend is), zodat niemand kan uitzoeken wie er op de lijst staat.
 */
export async function subscribe(emailInput: string, locale: Locale): Promise<void> {
  const email = emailInput.trim().toLowerCase();
  const existing = await prisma.updateSubscriber.findUnique({ where: { email } });
  if (existing?.confirmedAt && !existing.unsubscribedAt) return;
  if (existing?.confirmMailAt && Date.now() - existing.confirmMailAt.getTime() < RESEND_CONFIRM_AFTER) return;
  const token = newToken();
  const sub = existing
    ? await prisma.updateSubscriber.update({
        where: { id: existing.id },
        data: { token, locale, confirmedAt: null, unsubscribedAt: null, confirmMailAt: new Date() },
      })
    : await prisma.updateSubscriber.create({ data: { email, token, locale, confirmMailAt: new Date() } });
  await sendUpdateSubscribeConfirmEmail(sub.email, link(CONFIRM_PATH[locale], token), locale);
}

/** Bevestigen via de link in de mail. */
export async function confirmSubscription(token: string): Promise<boolean> {
  const sub = token ? await prisma.updateSubscriber.findUnique({ where: { token } }).catch(() => null) : null;
  if (!sub || sub.unsubscribedAt) return false;
  if (!sub.confirmedAt) {
    await prisma.updateSubscriber.update({ where: { id: sub.id }, data: { confirmedAt: new Date() } });
    void pushSubscriber(sub.id); // niet wachten: de ronde van het uur vangt een mislukte poging op
  }
  return true;
}

/** Afmelden via de link in elke mail. */
export async function unsubscribe(token: string): Promise<boolean> {
  const sub = token ? await prisma.updateSubscriber.findUnique({ where: { token } }).catch(() => null) : null;
  if (!sub) return false;
  if (!sub.unsubscribedAt) {
    await prisma.updateSubscriber.update({ where: { id: sub.id }, data: { unsubscribedAt: new Date() } });
    void pushSubscriber(sub.id); // niet wachten: de ronde van het uur vangt een mislukte poging op
  }
  return true;
}

export async function subscriberCounts() {
  const [confirmed, waiting] = await Promise.all([
    prisma.updateSubscriber.count({ where: { confirmedAt: { not: null }, unsubscribedAt: null } }),
    prisma.updateSubscriber.count({ where: { confirmedAt: null, unsubscribedAt: null } }),
  ]);
  return { confirmed, waiting };
}

/** De eerste alinea van een tekst (lege regel = nieuwe alinea), hooguit 600 tekens. */
export function firstParagraph(text: string): string {
  const p = text.split(/\n\s*\n/).map((s) => s.trim()).find(Boolean) ?? "";
  return p.length > 600 ? `${p.slice(0, 597).replace(/\s+\S*$/, "")}…` : p;
}

/** Is deze update de moeite van een mail waard (net gestart, geen storing)? */
export function shouldNotify(u: { kind: string; startedAt: Date; notifiedAt: Date | null }, now = new Date()): boolean {
  return !u.notifiedAt && u.kind !== "issue" && now.getTime() - u.startedAt.getTime() <= NOTIFY_WITHIN;
}

/**
 * Na de uurlijkse sync: mail de bevestigde abonnees over updates die net zijn
 * begonnen. Oudere, nog niet gemelde updates worden stil als gemeld
 * genoteerd. Geeft het aantal verstuurde mails terug.
 */
export async function notifySubscribers(now = new Date()): Promise<number> {
  // Een alleen aangekondigde update wacht: de mail gaat bij de echte start.
  const pending = await prisma.googleUpdate.findMany({ where: { notifiedAt: null, hidden: false, announcedOnly: false }, orderBy: { startedAt: "asc" } });
  if (!pending.length) return 0;
  const subs = await prisma.updateSubscriber.findMany({ where: { confirmedAt: { not: null }, unsubscribedAt: null } });
  const explanations: Partial<Record<Locale, Map<string, string>>> = {};
  const explain = async (locale: Locale, kind: string) => {
    if (!explanations[locale]) {
      const page = await getPublicPage("google-updates", false, locale).catch(() => null);
      const raw = page?.blocks.kinds.items;
      const items = (Array.isArray(raw) ? raw : []) as { key?: string; text?: string }[];
      explanations[locale] = new Map(items.filter((i) => i?.key && i.text).map((i) => [i.key!, i.text!]));
    }
    return explanations[locale]!.get(kind) ?? "";
  };

  let sent = 0;
  for (const u of pending) {
    if (shouldNotify(u, now)) {
      const kind = (UPDATE_KINDS as readonly string[]).includes(u.kind) ? (u.kind as UpdateKind) : "other";
      for (const s of subs) {
        const locale: Locale = s.locale === "en" ? "en" : "nl";
        const slug = updateSlug(u.name, kind, locale);
        const ok = await sendUpdateNewEmail(
          s.email,
          {
            updateName: nameInSentence(displayName(u.name, locale), locale),
            startDate: mailDate(u.startedAt, locale, "long"),
            // Van een eigen uitleg alleen de eerste alinea: de mail blijft kort.
            explanation: firstParagraph((locale === "en" ? u.noteEn : u.noteNl) ?? "") || (await explain(locale, kind)),
            updateUrl: `${SITE_URL}${OVERVIEW_PATH[locale]}${slug ? `/${slug}` : ""}`,
            unsubscribeUrl: link(UNSUBSCRIBE_PATH[locale], s.token),
          },
          locale
        );
        if (ok) sent++;
        // Rustig aan richting de mailprovider.
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    await prisma.googleUpdate.update({ where: { id: u.id }, data: { notifiedAt: now } });
  }
  return sent;
}

// ---- Verdachte aanmeldingen (bots) ----
//
// Een bot kan geen bevestiging klikken, dus bots zie je aan veel
// bevestigingsmails die niemand bevestigt. Elk uur gecheckt; bij een piek
// een systeemmelding aan de admins (src/lib/systemAlerts.ts) en een melding
// in Admin → Google-updates.

export const SPIKE_HOUR = 20;
export const SPIKE_DAY = 40;
export const SPIKE_CONFIRM_RATE = 0.1;

export type SignupActivity = { lastHour: number; lastDay: number; confirmedLastDay: number };

export async function signupActivity(now = new Date()): Promise<SignupActivity> {
  const hour = new Date(now.getTime() - 3_600_000);
  const day = new Date(now.getTime() - 86_400_000);
  const [lastHour, lastDay, confirmedLastDay] = await Promise.all([
    prisma.updateSubscriber.count({ where: { confirmMailAt: { gte: hour } } }),
    prisma.updateSubscriber.count({ where: { confirmMailAt: { gte: day } } }),
    prisma.updateSubscriber.count({ where: { confirmMailAt: { gte: day }, confirmedAt: { not: null } } }),
  ]);
  return { lastHour, lastDay, confirmedLastDay };
}

/** Een korte uitleg als de aanmeldingen verdacht zijn, anders null. */
export function suspiciousSignups(a: SignupActivity): string | null {
  if (a.lastHour >= SPIKE_HOUR)
    return `${a.lastHour} bevestigingsmails voor de Google-update-mail in het afgelopen uur (normaal een paar per dag).`;
  if (a.lastDay >= SPIKE_DAY && a.confirmedLastDay < a.lastDay * SPIKE_CONFIRM_RATE)
    return `${a.lastDay} aanmeldingen voor de Google-update-mail in 24 uur, waarvan maar ${a.confirmedLastDay} bevestigd.`;
  return null;
}

/** Na de uurlijkse sync: bij een verdachte piek een melding aan de admins. */
export async function checkSignups(now = new Date()): Promise<string | null> {
  const reason = suspiciousSignups(await signupActivity(now));
  if (reason) {
    const { warn } = await import("@/lib/systemAlerts");
    await warn(
      "update-signups",
      "Let op: verdacht veel aanmeldingen voor de Google-update-mail",
      `${reason} Dat zijn waarschijnlijk bots. In Enormail komt niets (alleen bevestigde adressen), maar het kost verzendcapaciteit. ` +
        "Kijk in Admin → Google-updates en vraag Claude om het plafond en de tijdcheck aan te zetten."
    );
  }
  return reason;
}

// ---- Opruimen (privacyverklaring: na 30 dagen weg) ----

export const CLEANUP_AFTER_DAYS = 30;

/**
 * Niet bevestigde aanmeldingen en afmeldingen ouder dan 30 dagen
 * verwijderen. Een afmelding die Enormail nog niet kreeg (enormailAt staat
 * nog) blijft tot die is doorgegeven. Geeft het aantal verwijderde terug.
 */
export async function cleanupSubscribers(now = new Date()): Promise<number> {
  const before = new Date(now.getTime() - CLEANUP_AFTER_DAYS * 86_400_000);
  const res = await prisma.updateSubscriber.deleteMany({
    where: {
      OR: [
        { confirmedAt: null, unsubscribedAt: null, OR: [{ confirmMailAt: { lt: before } }, { confirmMailAt: null, createdAt: { lt: before } }] },
        { unsubscribedAt: { lt: before }, enormailAt: null },
      ],
    },
  });
  return res.count;
}
