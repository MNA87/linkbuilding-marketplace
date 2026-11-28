import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowRight, Calendar, Clock, ExternalLink, FileText, House, RefreshCw, ShoppingCart, Upload } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { invoiceSummary, offerSummary, recentOrders, type LinkType, type RecentOrder } from "@/lib/customerOverview";
import { STAGE_DASHED, STAGE_ICON } from "@/lib/customerOrders";
import { unreadForCustomerWhere } from "@/lib/orderMessages";
import ClickableRow from "@/components/ClickableRow";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { formatEuro, INTL_LOCALE } from "@/lib/i18n/format";

export const metadata: Metadata = { title: "Dashboard" };

const OFFERS: { type: LinkType; title: string; soort: string; desc: { nl: string; en: string }; icon: typeof FileText }[] = [
  { type: "BLOG_POST", title: "Blog links", soort: "blog", desc: { nl: "Redactioneel artikel met jouw link", en: "Editorial article with your link" }, icon: FileText },
  { type: "HOMEPAGE_LINK", title: "Homepage links", soort: "homepage", desc: { nl: "Jouw link direct op de voorpagina", en: "Your link right on the front page" }, icon: House },
];

const T = {
  nl: {
    minAgo: (n: number) => `${n} min geleden`,
    hoursAgo: (n: number) => `${n} uur geleden`,
    yesterday: "gisteren",
    daysAgo: (n: number) => `${n} dagen geleden`,
    from: "Vanaf",
    supply: "Lever aan",
    renew: "Verleng",
    view: "Bekijk",
    online: "online",
    soon: "binnenkort",
    beingPlaced: "wordt geplaatst",
    live: "Live plaatsingen",
    planned: "Ingepland",
    openInvoices: "Openstaande facturen",
    invoices: "Facturen",
    spentIn: (y: number) => `Besteed in ${y}`,
    cartOne: "1 plaatsing in je winkelmandje",
    cartMany: (n: number) => `${n} plaatsingen in je winkelmandje`,
    continue: "Ga verder",
    newMessages: "Nieuwe berichten",
    site: "site",
    sites: "sites",
    available: "Beschikbaar",
    viewOffer: "Bekijk aanbod",
    comingSoon: "Binnenkort beschikbaar",
    recent: "Recente orders",
    myOrders: "Mijn orders",
    order: "Order",
    date: "Datum",
    status: "Status",
    project: "Project",
    amount: "Bedrag",
    action: "Actie",
    open: (d: string) => `${d} openen`,
    openOrder: (n: number) => `Order ${n} openen`,
    noOrders: "Je hebt nog geen orders.",
    browse: "Bekijk het aanbod",
    overview: "Overzicht",
  },
  en: {
    minAgo: (n: number) => `${n} min ago`,
    hoursAgo: (n: number) => (n === 1 ? "1 hour ago" : `${n} hours ago`),
    yesterday: "yesterday",
    daysAgo: (n: number) => `${n} days ago`,
    from: "From",
    supply: "Supply content",
    renew: "Renew",
    view: "View",
    online: "online",
    soon: "soon",
    beingPlaced: "being placed",
    live: "Live placements",
    planned: "Scheduled",
    openInvoices: "Open invoices",
    invoices: "Invoices",
    spentIn: (y: number) => `Spent in ${y}`,
    cartOne: "1 placement in your cart",
    cartMany: (n: number) => `${n} placements in your cart`,
    continue: "Continue",
    newMessages: "New messages",
    site: "site",
    sites: "sites",
    available: "Available",
    viewOffer: "View offer",
    comingSoon: "Coming soon",
    recent: "Recent orders",
    myOrders: "My orders",
    order: "Order",
    date: "Date",
    status: "Status",
    project: "Project",
    amount: "Amount",
    action: "Action",
    open: (d: string) => `Open ${d}`,
    openOrder: (n: number) => `Open order ${n}`,
    noOrders: "You have no orders yet.",
    browse: "Browse the offer",
    overview: "Overview",
  },
};

export default async function CustomerDashboardPage() {
  const session = await getServerSession(authOptions);
  // The layout redirects too, but renders alongside this page.
  if (!session) redirect("/login");
  const customerId = session.user.id;
  const now = new Date();
  const locale = await getAppLocale();
  const t = T[locale];

  const [offer, recent, invoices, liveCount, plannedCount, unread, company, cartCount] = await Promise.all([
    offerSummary(session.user.companyId),
    recentOrders(customerId, 4, locale),
    invoiceSummary(session.user.companyId),
    // Live plaatsingen.
    prisma.orderItem.count({
      where: { order: { customerId }, placement: { liveUrl: { not: null }, status: { not: "expired" } } },
    }),
    // Ingepland: gecontroleerd en naar de site gestuurd, nog niet online.
    prisma.orderItem.count({
      where: { order: { customerId, status: { not: "NEW" } }, placement: null, readyToPublish: true, publishAt: { gt: now } },
    }),
    prisma.orderMessage.findMany({
      where: unreadForCustomerWhere(customerId),
      orderBy: { createdAt: "desc" },
      select: {
        orderId: true,
        body: true,
        createdAt: true,
        order: {
          select: {
            orderNumber: true,
            items: {
              where: { renewsOrderItemId: null },
              orderBy: { id: "asc" },
              take: 1,
              select: { websiteProduct: { select: { website: { select: { domain: true } } } } },
            },
          },
        },
      },
    }),
    // Betaalt deze klant op rekening (verzamelfactuur) of meteen? Bepaalt of
    // "Openstaande facturen" relevant is.
    session.user.companyId
      ? prisma.company.findUnique({ where: { id: session.user.companyId }, select: { bulkOrdering: true } })
      : Promise.resolve(null),
    // Links in het winkelmandje = regels op een order dat nog NEW (niet afgerekend) is.
    prisma.orderItem.count({ where: { order: { customerId, status: "NEW" } } }),
  ]);
  const onAccount = company?.bulkOrdering ?? false;

  // "Nieuwe berichten"-blok: het nieuwste ongelezen bericht per order (unread is
  // al nieuw-naar-oud gesorteerd), met één klik naar de chat van die order.
  const ago = (d: Date) => {
    const s = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
    if (s < 3600) return t.minAgo(Math.max(1, Math.floor(s / 60)));
    if (s < 86_400) return t.hoursAgo(Math.floor(s / 3600));
    const days = Math.floor(s / 86_400);
    return days === 1 ? t.yesterday : t.daysAgo(days);
  };
  const seenMsg = new Set<string>();
  const messages = unread
    .filter((m) => !seenMsg.has(m.orderId) && (seenMsg.add(m.orderId), true))
    .slice(0, 5)
    .map((m) => ({
      orderId: m.orderId,
      orderNumber: m.order.orderNumber,
      domain: m.order.items[0]?.websiteProduct.website.domain ?? "—",
      snippet: m.body,
      when: ago(m.createdAt),
    }));

  // Helpers.
  // Nederlands zoals het was ("€1.242", "€12,50"); Engels "€1,242" en "€12.50".
  const euroWhole = (n: number) => (locale === "nl" ? `€${Math.round(n).toLocaleString("nl-NL")}` : formatEuro(Math.round(n), "en", { decimals: false }));
  const fromLabel = (p: { toNumber(): number } | null) => (p ? `${t.from} ${euroWhole(p.toNumber())}` : null);
  const euro2 = (d: { toNumber(): number; toFixed(n: number): string }) =>
    locale === "nl" ? `€${d.toFixed(2).replace(".", ",")}` : formatEuro(d.toNumber(), "en");
  const euroRound = (d: { toNumber(): number }) => euroWhole(d.toNumber());
  const dateLocale = INTL_LOCALE[locale];
  const orderDay = (d: Date) =>
    `${d.toLocaleDateString(dateLocale, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" })} · ${d.toLocaleTimeString(dateLocale, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" })}`;

  // Stijl: titels serif zoals de marktplaats; sectiekoppen in strak sans-
  // kapitaal; grijze kopregel + zachte haarlijntjes (geen zware scheidingen).
  const EYEH = "text-[11.5px] font-bold uppercase tracking-[0.09em] text-gray-400";
  const EYELINK = "inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--btn-pay-bg)] hover:underline";
  const TH = "bg-gray-50 px-3.5 py-2.5 text-left text-[12px] font-semibold text-ink whitespace-nowrap";
  const THR = `${TH} text-right`;
  const TD = "px-3.5 py-3 align-middle";
  // Status als "dashed" pill: gestreepte rand in de statuskleur + icoon, alle
  // pills even breed (min-w) en gecentreerd.
  const SPILL = "inline-flex min-w-[176px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-[1.5px] border-dashed px-3 py-1 text-xs font-semibold";
  const ACT = "relative z-10 inline-flex h-9 w-[150px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs";
  const BTN = `${ACT} bg-[var(--btn-pay-bg)] font-semibold text-white transition hover:opacity-90`;
  // "Lever aan" in de donkere roodbruine tint (= tekstkleur van de
  // wacht-status), rustiger dan fel oranje.
  const BTN_WARN = `${ACT} bg-[#92400e] font-semibold text-white transition hover:opacity-90`;
  // Passieve toestanden: rustige tekst met icoon, geen knop-uiterlijk.
  const INFO = `${ACT} font-medium text-inkSoft`;
  const StatusPill = ({ o }: { o: RecentOrder }) => {
    const Icon = STAGE_ICON[o.stage];
    return (
      <span className={`${SPILL} ${STAGE_DASHED[o.stage]}`}>
        <Icon size={14} className="shrink-0" />
        {o.stageLabel}
      </span>
    );
  };
  const ProjectChip = ({ name }: { name: string }) => (
    <span className={name === "—" ? "text-gray-400" : "text-ink"}>{name}</span>
  );
  // De volgende stap voor deze order.
  const Action = ({ o }: { o: RecentOrder }) => {
    if (o.needsContent) return <Link href={`/dashboard/orders/${o.id}`} className={BTN_WARN}><Upload size={14} /> {t.supply}</Link>;
    if (o.stage === "verloopt") return <Link href={`/dashboard/orders/${o.id}`} className={BTN}><RefreshCw size={14} /> {t.renew}</Link>;
    if (o.stage === "live") return o.liveUrl
      ? <a href={o.liveUrl} target="_blank" rel="noopener noreferrer" className={BTN}><ExternalLink size={13} /> {t.view}</a>
      : <span className={INFO}>{t.online}</span>;
    if (o.stage === "ingepland") return <span className={INFO}><Calendar size={13} /> {o.plannedLabel ?? t.soon}</span>;
    if (o.stage === "behandeling") return <span className={INFO}><Clock size={13} /> {t.beingPlaced}</span>;
    return null;
  };

  const stats = [
    { href: "/dashboard/orders?tab=live", label: t.live, value: String(liveCount), zero: liveCount === 0, danger: false },
    { href: "/dashboard/orders?tab=ingepland", label: t.planned, value: String(plannedCount), zero: plannedCount === 0, danger: false },
    onAccount
      ? { href: "/dashboard/invoices", label: t.openInvoices, value: invoices.openCount > 0 ? euro2(invoices.openAmount) : euroWhole(0), zero: invoices.openCount === 0, danger: invoices.overdue }
      : { href: "/dashboard/invoices", label: t.invoices, value: String(invoices.countThisYear), zero: invoices.countThisYear === 0, danger: false },
    { href: "/dashboard/invoices", label: t.spentIn(now.getFullYear()), value: euroRound(invoices.spentThisYear), zero: invoices.spentThisYear.toNumber() === 0, danger: false },
  ];

  return (
    <div className="max-w-6xl">
      <h1 className="font-serif text-2xl sm:text-3xl text-ink">Dashboard</h1>

      {/* Winkelmandje-herinnering: alleen als er nog plaatsingen in het mandje
          zitten (een niet-afgerekende order). Gele banner, zoals "wacht op
          jouw inhoud". */}
      {cartCount > 0 && (
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3.5 text-sm sm:mt-4 sm:w-[calc(50%-0.375rem)] sm:flex-row sm:items-center sm:gap-3">
          <div className="flex min-w-0 items-center gap-3 text-amber-900 sm:flex-1">
            <ShoppingCart size={18} className="hidden shrink-0 text-amber-800 sm:block" />
            <span className="font-semibold">
              {cartCount === 1 ? t.cartOne : t.cartMany(cartCount)}
            </span>
          </div>
          <Link
            href="/dashboard/marketplace"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--btn-pay-bg)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {t.continue} <ArrowRight size={15} />
          </Link>
        </div>
      )}

      {/* Nieuwe berichten — één klik naar de chat van de order. */}
      {messages.length > 0 && (
        <>
          <h2 className={`${EYEH} mb-3 mt-6`}>{t.newMessages}</h2>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {messages.map((m) => (
              <Link
                key={m.orderId}
                href={`/dashboard/orders/${m.orderId}#reacties`}
                className="flex items-center gap-2.5 border-t border-line/70 px-4 py-3 transition-colors first:border-t-0 hover:bg-gray-50/60"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--btn-pay-bg)]" />
                <span className="shrink-0 text-sm font-semibold text-ink">{m.domain}</span>
                <span className="shrink-0 text-xs text-gray-400 tabular-nums">#{m.orderNumber}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-inkSoft">{m.snippet}</span>
                <span className="hidden shrink-0 text-xs text-gray-400 sm:block">{m.when}</span>
                <ArrowRight size={15} className="shrink-0 text-gray-400" />
              </Link>
            ))}
          </div>
        </>
      )}

      {/* 1. Conversie — per type een eigen kop ("Blog links"/"Homepage links")
          met daaronder een balk: aantal sites (tegeltje) · vanaf-prijs · knop.
          Geen aparte "Nieuwe links plaatsen"-kop meer. */}
      <div className="mt-7 grid gap-x-3 gap-y-5 sm:grid-cols-2">
        {OFFERS.map((o) => {
          const summary = offer[o.type];
          const from = fromLabel(summary.fromPrice);
          const available = summary.sites > 0;
          return (
            <div key={o.type}>
              <h3 className={`${EYEH} mb-2`}>{o.title}</h3>
              <div className="flex items-stretch overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-[var(--btn-pay-bg)]">
                {available ? (
                  <>
                    {/* Aantal-paneel: zacht indigo zodat het opvalt zonder met de
                        groene actieknop te botsen. */}
                    <div className="flex w-[84px] shrink-0 flex-col items-center justify-center bg-[#f1f4f8] leading-none text-[#5d6b7d]">
                      <span className="text-[26px] font-extrabold">{summary.sites}</span>
                      <span className="mt-1 text-[9.5px] font-bold uppercase tracking-wide">{summary.sites === 1 ? t.site : t.sites}</span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5 border-l border-line p-4 sm:flex-row sm:items-center sm:gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-ink">{from ?? t.available}</div>
                        <div className="text-[12.5px] text-inkSoft">{o.desc[locale]}</div>
                      </div>
                      <Link
                        href={`/dashboard/marketplace?soort=${o.soort}`}
                        className="inline-flex w-full shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[var(--btn-pay-bg)] px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 sm:ml-auto sm:w-auto"
                      >
                        {t.viewOffer}
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="p-4 text-[13px] text-inkSoft">{t.comingSoon}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Recente orders (marktplaats-tabel) + overzicht. */}
      <div className="mb-3 mt-7 flex items-center justify-between gap-2">
        <h2 className={EYEH}>{t.recent}</h2>
        <Link href="/dashboard/orders" className={EYELINK}>{t.myOrders} <ArrowRight size={13} /></Link>
      </div>
      {recent.length > 0 ? (
        <>
          <div className="hidden overflow-hidden rounded-xl border border-line bg-surface md:block">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className={`${TH} w-[7%]`}>{t.order}</th>
                  <th className={`${TH} w-[16%]`}>{t.date}</th>
                  <th className={`${TH} w-[14%]`}>Site</th>
                  <th className={`${TH} w-[18%]`}>{t.status}</th>
                  <th className={`${TH} w-[18%]`}>{t.project}</th>
                  <th className={`${THR} w-[9%]`}>{t.amount}</th>
                  <th className={`${TH} text-center w-[18%]`}>{t.action}</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => {
                  const live = o.stage === "live" && o.liveUrl;
                  return (
                  <ClickableRow
                    key={o.id}
                    href={live ? o.liveUrl! : `/dashboard/orders/${o.id}`}
                    newTab={!!live}
                    className="border-t border-line/70 hover:bg-gray-50/60"
                  >
                    <td className={`${TD} whitespace-nowrap tabular-nums text-ink`}>#{o.orderNumber}</td>
                    <td className={`${TD} whitespace-nowrap text-[13px] text-inkSoft`}>{orderDay(o.date)}</td>
                    <td className={TD}>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink">{o.domain}</span>
                        {o.extra > 0 && (
                          <span className="whitespace-nowrap rounded-md border border-line bg-gray-100 px-1.5 py-0.5 text-[11px] text-ink/70">+{o.extra}</span>
                        )}
                      </div>
                    </td>
                    <td className={TD}><StatusPill o={o} /></td>
                    <td className={TD}><ProjectChip name={o.project} /></td>
                    <td className={`${TD} text-right tabular-nums text-[13px] text-inkSoft whitespace-nowrap`}>{euroWhole(o.amount)}</td>
                    <td className={`${TD} text-center`}><Action o={o} /></td>
                  </ClickableRow>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="space-y-2.5 md:hidden">
            {recent.map((o) => {
              const live = o.stage === "live" && o.liveUrl;
              return (
              <div key={o.id} className="relative flex flex-col gap-2 rounded-xl border border-line bg-surface p-3.5">
                {live ? (
                  <a href={o.liveUrl!} target="_blank" rel="noopener noreferrer" className="absolute inset-0 rounded-xl" aria-label={t.open(o.domain)} />
                ) : (
                  <Link href={`/dashboard/orders/${o.id}`} className="absolute inset-0 rounded-xl" aria-label={t.openOrder(o.orderNumber)} />
                )}
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-semibold text-ink">{o.domain}</span>
                    {o.extra > 0 && (
                      <span className="shrink-0 whitespace-nowrap rounded-md border border-line bg-gray-100 px-1.5 py-0.5 text-[11px] text-ink/70">+{o.extra}</span>
                    )}
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-inkSoft">{euroWhole(o.amount)}</span>
                </div>
                <div className="text-[11.5px] text-gray-400">
                  #{o.orderNumber} · {orderDay(o.date)}{o.project !== "—" ? ` · ${o.project}` : ""}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                  <StatusPill o={o} />
                  <Action o={o} />
                </div>
              </div>
              );
            })}
          </div>
        </>
      ) : (
          <div className="rounded-xl border border-line bg-surface px-5 py-8 text-sm text-inkSoft">
            {t.noOrders}{" "}
            <Link href="/dashboard/marketplace" className="font-semibold text-[var(--btn-pay-bg)] hover:underline">
              {t.browse}
            </Link>
            .
          </div>
        )}

      {/* 3. Overzicht — compacte strip onder de orders. */}
      <h2 className={`${EYEH} mb-3 mt-7`}>{t.overview}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-xl border border-line bg-surface px-4 py-3.5 transition-colors hover:border-[var(--btn-pay-bg)]">
            <div className="text-[12.5px] text-inkSoft">{s.label}</div>
            <div
              className={`mt-1 tabular-nums ${
                s.danger
                  ? "text-[18px] font-semibold text-red-600"
                  : s.zero
                    ? "text-[18px] font-semibold text-gray-400"
                    : "text-[20px] font-bold text-ink"
              }`}
            >
              {s.value}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
