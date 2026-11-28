import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CircleCheck, ExternalLink, FileText, House, Pencil, RefreshCw } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { vatTotals } from "@/lib/vat";
import { itemPrice, parseBriefLinks } from "@/lib/writingService";
import { isAwaitingContent } from "@/lib/awaitingContent";
import { DURATION_YEARS, addYears, durationLabel, priceForYears } from "@/lib/placementPeriod";
import { renewalStart, renewalYearlyPrices } from "@/lib/renewal";
import { STAGE_DASHED, STAGE_ICON, STAGE_STYLES, linkStatus, nlDate, nlDateTime, orderStatus, shortUrl } from "@/lib/customerOrders";
import { messageTime } from "@/lib/orderMessages";
import AddToCartButton from "@/app/(customer)/marketplace/AddToCartButton";
import MessageThread from "@/components/MessageThread";
import ArticlePreview from "./ArticlePreview";
import LinkBlock from "./LinkBlock";
import RenewPanel, { type RenewOption } from "./RenewPanel";
import { markCustomerMessagesReadAction, sendCustomerMessageAction } from "./actions";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { makeTx } from "@/lib/i18n/tx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAppLocale()) === "en" ? "Order details" : "Orderdetails" };
}

const EN: Record<string, string> = {
  "Testmodus: betaling gesimuleerd (Stripe is niet ingesteld) — er is niets echt in rekening gebracht.":
    "Test mode: payment simulated (Stripe is not set up) — nothing has actually been charged.",
  "Betaling gelukt. Zodra de bevestiging van Stripe binnen is, zie je de status hieronder bijgewerkt.":
    "Payment successful. As soon as Stripe's confirmation is in, you will see the status below updated.",
  "Bedankt, we hebben je inhoud ontvangen en gaan ermee aan de slag.": "Thank you, we have received your content and will get to work on it.",
  "Betaling geannuleerd. Je kunt het opnieuw proberen via de Marketplace.": "Payment cancelled. You can try again via the Marketplace.",
  "Mijn orders": "My orders",
  "Je annulering is in behandeling. We beoordelen je verzoek en laten het je weten.":
    "Your cancellation is being processed. We will review your request and let you know.",
  "1 link wacht op jouw inhoud": "1 link is waiting for your content",
  "{n} links wachten op jouw inhoud": "{n} links are waiting for your content",
  "Vul het in, dan gaan we ermee aan de slag.": "Fill it in and we will get to work.",
  "Nu invullen →": "Fill in now →",
  "Link in deze order": "Link in this order",
  "Links in deze order": "Links in this order",
  "Homepage link": "Homepage link",
  Blogartikel: "Blog article",
  "Bekijk link": "View link",
  "Bekijk artikel": "View article",
  "Verlenging met {period}": "Renewal of {period}",
  "loopt nu tot {date}": "now runs until {date}",
  "Je link is betaald, maar nog niet ingevuld.": "Your link has been paid for, but not filled in yet.",
  "Je artikel is betaald, maar nog niet ingevuld.": "Your article has been paid for, but not filled in yet.",
  "Staat live sinds {date}": "Live since {date}",
  "Zo komt je link te staan": "This is how your link will appear",
  "Zo komt je artikel te staan": "This is how your article will appear",
  "gaat online op {date}": "goes online on {date}",
  "gaat online zodra het geplaatst is": "goes online as soon as it is placed",
  "Nog geen link ingevuld.": "No link filled in yet.",
  "We schrijven je artikel. Zodra het klaar is, zie je het hier.": "We are writing your article. As soon as it is ready, you will see it here.",
  "Het artikel is nog niet aangeleverd.": "The article has not been supplied yet.",
  Verlengen: "Renew",
  "Je link blijft gewoon staan. De nieuwe periode gaat in op de huidige einddatum, dus eerder verlengen kost je niets extra.":
    "Your link simply stays in place. The new period starts on the current end date, so renewing early costs you nothing extra.",
  "Deze link is verlopen en offline gehaald.": "This link has expired and has been taken offline.",
  "Wil je weer een link op {domain}?": "Would you like a link on {domain} again?",
  "{domain} biedt dit op dit moment niet meer aan.": "{domain} no longer offers this at the moment.",
  Reacties: "Messages",
  Jij: "You",
  "Stel een vraag of geef een reactie over deze order...": "Ask a question or leave a message about this order...",
  "We reageren zo snel mogelijk. Ons antwoord zie je hier en op je dashboard.": "We reply as soon as possible. You will see our answer here and on your dashboard.",
  "Vraag of opmerking over deze order? Laat het ons hier weten.": "A question or comment about this order? Let us know here.",
  Gegevens: "Details",
  Besteld: "Ordered",
  Bedrag: "Amount",
  "excl. BTW": "excl. VAT",
  "incl. {rate}% BTW": "incl. {rate}% VAT",
  "BTW verlegd": "VAT reverse-charged",
  "Geen Nederlandse btw (buiten de EU)": "No Dutch VAT (outside the EU)",
  Factuur: "Invoice",
  "Downloaden (PDF)": "Download (PDF)",
};

function Card({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl border border-line bg-surface p-5">
      <h2 className="font-serif text-lg text-ink mb-3">{title}</h2>
      {children}
    </section>
  );
}

function StatusPill({ stage, label }: { stage: keyof typeof STAGE_STYLES; label: string }) {
  const Icon = STAGE_ICON[stage];
  return (
    <span
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-dashed px-3 py-1 text-xs font-semibold ${STAGE_DASHED[stage]}`}
    >
      <Icon size={14} className="shrink-0" />
      {label}
    </span>
  );
}

// One order: every link in it (each with its article, folded), reactions
// about the order, and its details.
export default async function CustomerOrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ checkout?: string; test?: string; link?: string; ingevuld?: string }>;
}) {
  const { id } = await params;
  const locale = await getAppLocale();
  const tx = makeTx(locale, EN);
  const en = locale === "en";
  // Datum en tijd in de taal van de klant; Nederlands zoals het was.
  const day = (d: Date) => (en ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" }) : nlDate(d));
  const dayTime = (d: Date) =>
    en
      ? `${day(d)} at ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" })}`
      : nlDateTime(d);
  const money = (n: { toFixed(n: number): string; toNumber?: () => number } | number) => {
    const v = typeof n === "number" ? n : Number(n.toFixed(2));
    return en ? v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v.toFixed(2).replace(".", ",");
  };
  const { checkout, test, link: focusLink, ingevuld } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "customer") redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          websiteProduct: { include: { website: true, product: true } },
          placement: true,
          renewsOrderItem: { include: { placement: true } },
          renewals: { include: { order: { select: { status: true } } } },
        },
        orderBy: { id: "asc" },
      },
      invoices: { where: { type: "INVOICE" }, orderBy: { issuedAt: "desc" }, take: 1 },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
  // Explicit ownership check — a customer may only ever see their own order.
  if (!order || order.customerId !== session.user.id) notFound();

  const now = new Date();
  const hasVat = !order.vatRate.isZero();
  const totals = vatTotals(order.items.map(itemPrice), order.vatRate);
  const invoice = order.invoices[0];

  const links = await Promise.all(
    order.items.map(async (item) => {
      const periodic = item.periodic;
      const status = linkStatus(
        {
          ...item,
          orderStatus: order.status,
          periodic,
          needsContent: isAwaitingContent(item, order.status, item.websiteProduct.product.type),
        },
        now,
        locale
      );
      const placement = item.placement;
      const renewable = !item.renewsOrderItemId && periodic && placement?.status === "published" && placement.expiresAt;
      let renewOptions: RenewOption[] = [];
      if (renewable) {
        const yearly = await renewalYearlyPrices(item, session.user.companyId);
        renewOptions = DURATION_YEARS.map((years) => ({
          years,
          price: money(priceForYears(yearly.customer, years)),
          newEnd: day(addYears(renewalStart(placement.expiresAt, now), years)),
        }));
      }
      return { item, status, renewable, renewOptions };
    })
  );
  const placed = links.filter((l) => !l.item.renewsOrderItemId);
  const summary = placed.length > 0 ? orderStatus(placed.map((l) => l.status.stage), locale) : null;
  // Paid before being filled in ("Nu betalen, later aanleveren").
  const toFill = placed.filter((l) => l.status.stage === "wacht").map((l) => l.item);
  const fillHref = (item: (typeof toFill)[number], all = false) =>
    `/marketplace/${item.websiteProductId}?orderItemId=${item.id}${
      all && toFill.length > 1 ? `&stap=1&van=${toFill.length}` : ""
    }`;

  return (
    <div className="max-w-6xl">
      {checkout === "success" && test === "true" && (
        <div className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          {tx("Testmodus: betaling gesimuleerd (Stripe is niet ingesteld) — er is niets echt in rekening gebracht.")}
        </div>
      )}
      {checkout === "success" && test !== "true" && (
        <div className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">
          {tx("Betaling gelukt. Zodra de bevestiging van Stripe binnen is, zie je de status hieronder bijgewerkt.")}
        </div>
      )}
      {ingevuld === "1" && (
        <div className="mb-4 flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">
          <CircleCheck size={16} className="shrink-0" />
          {tx("Bedankt, we hebben je inhoud ontvangen en gaan ermee aan de slag.")}
        </div>
      )}
      {checkout === "cancelled" && (
        <div className="mb-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          {tx("Betaling geannuleerd. Je kunt het opnieuw proberen via de Marketplace.")}
        </div>
      )}

      <Link href="/dashboard/orders" className="inline-flex items-center gap-1.5 text-sm text-inkSoft hover:text-ink">
        <ArrowLeft size={15} />
        {tx("Mijn orders")}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-2xl sm:text-3xl text-ink">Order #{order.orderNumber}</h1>
        {summary && <StatusPill stage={summary.stage} label={summary.label} />}
      </div>
      {order.status === "REFUND_REQUESTED" && (
        <div className="mt-4 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          {tx("Je annulering is in behandeling. We beoordelen je verzoek en laten het je weten.")}
        </div>
      )}

      {toFill.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center">
          <Pencil size={18} className="hidden shrink-0 text-amber-800 sm:block" />
          <div className="flex-1 text-sm text-amber-900">
            <span className="font-semibold">
              {toFill.length === 1 ? tx("1 link wacht op jouw inhoud") : tx("{n} links wachten op jouw inhoud", { n: toFill.length })}
            </span>{" "}
            · {tx("Vul het in, dan gaan we ermee aan de slag.")}
          </div>
          <Link
            href={fillHref(toFill[0], true)}
            className="inline-flex items-center justify-center rounded-lg bg-[#ea580c] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {tx("Nu invullen →")}
          </Link>
        </div>
      )}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title={tx(placed.length === 1 ? "Link in deze order" : "Links in deze order")}>
            <div className="space-y-2.5">
              {links.map(({ item, status, renewable, renewOptions }, idx) => {
                const isHomepage = item.websiteProduct.product.type === "HOMEPAGE_LINK";
                const Icon = item.renewsOrderItemId ? RefreshCw : isHomepage ? House : FileText;
                const site = item.websiteProduct.website;
                const placement = item.placement;
                const live = (status.stage === "live" || status.stage === "verloopt") && placement?.liveUrl;
                const kind = `${tx(isHomepage ? "Homepage link" : "Blogartikel")}${item.topicNameSnap ? ` · ${item.topicNameSnap}` : ""}`;

                // The status and the live link: next to the name on a computer,
                // on a line of their own under it on a phone.
                const badges = (
                  <>
                    {!item.renewsOrderItemId && <StatusPill stage={status.stage} label={status.label} />}
                    {live && (
                      <a
                        href={placement!.liveUrl!}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 whitespace-nowrap text-sm text-brand hover:underline sm:w-[110px]"
                      >
                        {tx(isHomepage ? "Bekijk link" : "Bekijk artikel")} <ExternalLink size={13} />
                      </a>
                    )}
                  </>
                );
                const header = (
                  <div className="flex items-center gap-x-3">
                    <span className="w-4 shrink-0 self-start pt-1.5 text-right text-[13px] font-semibold tabular-nums text-inkSoft/60 sm:self-center sm:pt-0">
                      {idx + 1}
                    </span>
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-lg sm:self-center ${
                        isHomepage ? "bg-teal-50 text-teal-600" : "bg-blue-50 text-blue-600"
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-ink">{site.domain}</div>
                      <div className="text-xs text-inkSoft">
                        {item.renewsOrderItemId
                          ? `${tx("Verlenging met {period}", { period: durationLabel(item.durationYears, locale) })}${
                              item.renewsOrderItem?.placement?.expiresAt
                                ? ` · ${tx("loopt nu tot {date}", { date: day(item.renewsOrderItem.placement.expiresAt) })}`
                                : ""
                            }`
                          : `${kind}${status.detail ? ` · ${status.detail.charAt(0).toLowerCase()}${status.detail.slice(1)}` : ""}`}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 empty:hidden sm:hidden">
                        {badges}
                      </div>
                    </div>
                    <div className="hidden shrink-0 items-center gap-3 sm:flex">{badges}</div>
                  </div>
                );

                if (item.renewsOrderItemId) {
                  return <LinkBlock key={item.id} id={item.id} header={header} focus={false} />;
                }

                const homepageLinks = item.writeForMe
                  ? parseBriefLinks(item.briefLinks)
                  : item.anchorText
                    ? [{ anchor: item.anchorText, url: item.targetUrl ?? "" }]
                    : [];

                if (status.stage === "wacht") {
                  return (
                    <LinkBlock key={item.id} id={item.id} header={header} focus={focusLink === item.id}>
                      <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/60 px-4 py-5 text-center text-sm text-amber-900">
                        {tx(isHomepage ? "Je link is betaald, maar nog niet ingevuld." : "Je artikel is betaald, maar nog niet ingevuld.")}
                        <div className="mt-3">
                          <Link
                            href={fillHref(item)}
                            className="inline-flex items-center rounded-lg bg-[#ea580c] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                          >
                            {tx("Nu invullen →")}
                          </Link>
                        </div>
                      </div>
                    </LinkBlock>
                  );
                }

                return (
                  <LinkBlock key={item.id} id={item.id} header={header} focus={focusLink === item.id}>
                    {live && placement?.publishedAt && (
                      <p className="mb-3 flex items-center gap-1.5 text-xs text-emerald-700">
                        <CircleCheck size={14} /> {tx("Staat live sinds {date}", { date: dayTime(placement.publishedAt) })}
                      </p>
                    )}
                    {!live &&
                      status.stage !== "geannuleerd" &&
                      status.stage !== "verlopen" &&
                      (isHomepage || item.articleBody) && (
                        <p className="mb-3 text-xs text-inkSoft">
                          {tx(isHomepage ? "Zo komt je link te staan" : "Zo komt je artikel te staan")} ·{" "}
                          {item.publishAt
                            ? tx("gaat online op {date}", { date: dayTime(item.publishAt) })
                            : tx("gaat online zodra het geplaatst is")}
                        </p>
                      )}

                    {isHomepage ? (
                      <div className="rounded-xl border border-line bg-surface p-4 text-sm">
                        {item.wpCategoryNameSnap && (
                          <div className="text-xs font-semibold uppercase tracking-wider text-inkSoft">
                            {item.wpCategoryNameSnap}
                          </div>
                        )}
                        {homepageLinks.length > 0 ? (
                          homepageLinks.map((l) => (
                            <div key={l.anchor + l.url} className="mt-1.5">
                              <span className="text-brand underline">{l.anchor}</span>
                              {l.url && <span className="ml-2 text-xs text-inkSoft">→ {shortUrl(l.url)}</span>}
                            </div>
                          ))
                        ) : (
                          <div className="mt-1.5 text-inkSoft">{tx("Nog geen link ingevuld.")}</div>
                        )}
                      </div>
                    ) : item.articleTitle && item.articleBody ? (
                      <div className="rounded-xl bg-surface">
                        <ArticlePreview
                          title={item.articleTitle}
                          html={item.articleBody}
                          imageUrl={
                            item.articleImageKey && !item.articleImagePurged
                              ? `/api/article-images/${item.articleImageKey}`
                              : null
                          }
                        />
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-6 text-center text-sm text-inkSoft">
                        {item.writeForMe
                          ? tx("We schrijven je artikel. Zodra het klaar is, zie je het hier.")
                          : tx("Het artikel is nog niet aangeleverd.")}
                      </p>
                    )}

                    {renewable && (
                      <div
                        id={`verlengen-${item.id}`}
                        className="mt-4 rounded-xl border border-brand/30 bg-surface p-4"
                      >
                        <div className="font-medium text-ink">{tx("Verlengen")}</div>
                        <p className="mt-1 mb-3 text-sm text-ink/80">
                          {tx("Je link blijft gewoon staan. De nieuwe periode gaat in op de huidige einddatum, dus eerder verlengen kost je niets extra.")}
                        </p>
                        <RenewPanel
                          orderItemId={item.id}
                          options={renewOptions}
                          inCartYears={item.renewals.find((r) => r.order.status === "NEW")?.durationYears ?? null}
                        />
                      </div>
                    )}

                    {status.stage === "verlopen" && (
                      <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm text-ink/80">
                        {tx("Deze link is verlopen en offline gehaald.")}{" "}
                        {item.websiteProduct.isAvailable && site.status === "ACTIVE" ? (
                          <>
                            {tx("Wil je weer een link op {domain}?", { domain: site.domain })}
                            <div className="mt-3 flex justify-start">
                              <AddToCartButton
                                websiteProductId={item.websiteProductId}
                                domain={site.domain}
                                topicId={item.topicId}
                              />
                            </div>
                          </>
                        ) : (
                          tx("{domain} biedt dit op dit moment niet meer aan.", { domain: site.domain })
                        )}
                      </div>
                    )}
                  </LinkBlock>
                );
              })}
            </div>
          </Card>

          <Card title={tx("Reacties")} id="reacties">
            <MessageThread
              orderId={order.id}
              messages={order.messages.map((m) => ({
                id: m.id,
                mine: !m.fromAdmin,
                author: m.fromAdmin ? "Publito" : tx("Jij"),
                time: messageTime(m.createdAt, locale),
                body: m.body,
              }))}
              sendAction={sendCustomerMessageAction}
              unread={order.messages.some((m) => m.fromAdmin && !m.readAt)}
              markReadAction={markCustomerMessagesReadAction}
              placeholder={tx("Stel een vraag of geef een reactie over deze order...")}
              note={tx("We reageren zo snel mogelijk. Ons antwoord zie je hier en op je dashboard.")}
              empty={tx("Vraag of opmerking over deze order? Laat het ons hier weten.")}
            />
          </Card>
        </div>

        <div className="space-y-5 lg:sticky lg:top-4">
          <Card title={tx("Gegevens")}>
            <dl className="grid grid-cols-[90px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-sm">
              <dt className="text-inkSoft">Order</dt>
              <dd className="text-ink">#{order.orderNumber}</dd>
              <dt className="text-inkSoft">{tx("Besteld")}</dt>
              <dd className="text-ink">{dayTime(order.createdAt)}</dd>
              {placed.length > 0 && (
                <>
                  <dt className="text-inkSoft">Links</dt>
                  <dd className="text-ink">{placed.length}</dd>
                </>
              )}
              <dt className="text-inkSoft">{tx("Bedrag")}</dt>
              <dd className="text-ink">
                €{money(totals.subtotal)} {tx("excl. BTW")}
                {hasVat && (
                  <span className="block text-xs text-inkSoft">
                    €{money(totals.total)} {tx("incl. {rate}% BTW", { rate: order.vatRate.toNumber() })}
                  </span>
                )}
                {!hasVat && order.vatNote && (
                  <span className="block text-xs text-inkSoft">
                    {tx(order.vatNote === "reverse" ? "BTW verlegd" : "Geen Nederlandse btw (buiten de EU)")}
                  </span>
                )}
              </dd>
              {invoice && (
                <>
                  <dt className="text-inkSoft">{tx("Factuur")}</dt>
                  <dd>
                    <a href={`/api/invoices/${invoice.id}/pdf`} className="text-brand hover:underline">
                      {tx("Downloaden (PDF)")}
                    </a>
                  </dd>
                </>
              )}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
