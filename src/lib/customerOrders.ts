import type { OrderStatus } from "@prisma/client";
import { AlertTriangle, Ban, Calendar, CheckCircle2, Clock, Hourglass, XCircle, type LucideIcon } from "lucide-react";
import { REMINDER_DAYS_BEFORE } from "@/lib/placementPeriod";
import type { Locale } from "@/lib/i18n/locale";

// "Mijn orders" lists every bought link (one row per order item) and puts
// each in one stage of its life: waiting for the customer's content (paid
// before it was filled in), being handled, planned, live, about to expire,
// expired — or cancelled.
export type LinkStage = "wacht" | "behandeling" | "ingepland" | "live" | "verloopt" | "verlopen" | "geannuleerd";

export const LINK_TABS = [
  { key: "alle", label: "Alle" },
  { key: "wacht", label: "Wacht op jou" },
  { key: "behandeling", label: "In behandeling" },
  { key: "ingepland", label: "Ingepland" },
  { key: "live", label: "Live" },
  { key: "verloopt", label: "Verloopt binnenkort" },
  { key: "verlopen", label: "Verlopen" },
  { key: "geannuleerd", label: "Geannuleerd" },
] as const;

export type LinkTab = (typeof LINK_TABS)[number]["key"];

export function parseTab(value: string | undefined): LinkTab {
  return LINK_TABS.some((t) => t.key === value) ? (value as LinkTab) : "alle";
}

// A link that is about to expire is still live, so it shows under "Live"
// as well as under "Verloopt binnenkort".
export function inTab(stage: LinkStage, tab: LinkTab): boolean {
  return tab === "alle" || stage === tab || (tab === "live" && stage === "verloopt");
}

// De negen statussen samengevat in vier begrijpelijke groepen voor het
// segment-filter in Mijn orders. "Verloopt binnenkort" valt onder Live (het
// is nog een live link). Het fijnmazige onderscheid blijft zichtbaar op de
// status-badge per rij.
export const STATUS_GROUPS = [
  { key: "lopend", label: "Lopend" },
  { key: "live", label: "Live" },
  { key: "alle", label: "Alle" },
] as const;

export type StatusGroup = (typeof STATUS_GROUPS)[number]["key"];

const GROUP_STAGES: Record<Exclude<StatusGroup, "alle">, LinkStage[]> = {
  lopend: ["wacht", "behandeling", "ingepland"],
  live: ["live", "verloopt"],
};

// Begrijpt ook de oude, fijnmazige tab-waarden (bestaande deep-links en de
// dashboard-knoppen) en mapt die naar hun groep. Afgehandelde orders
// (verlopen/geannuleerd) hebben geen eigen tab meer en vallen onder "Alle".
export function parseGroup(value: string | undefined): StatusGroup {
  if (!value || value === "alle") return "alle";
  if (STATUS_GROUPS.some((g) => g.key === value)) return value as StatusGroup;
  const legacy: Record<string, StatusGroup> = {
    wacht: "lopend",
    behandeling: "lopend",
    ingepland: "lopend",
    live: "live",
    verloopt: "live",
    verlopen: "alle",
    geannuleerd: "alle",
  };
  return legacy[value] ?? "alle";
}

export function inGroup(stage: LinkStage, group: StatusGroup): boolean {
  return group === "alle" || GROUP_STAGES[group].includes(stage);
}

// Status als zachte, maar duidelijk zichtbare tint-pill — in de rustige
// tint-familie van de marktplaats. Eén pill per status; de actie (Lever aan,
// Verleng, bekijk) staat ernaast, niet in de kleur.
// Gekleurde status-pills (admin-overzichten gebruiken deze: daar helpt
// kleurcodering juist bij snel scannen).
export const STAGE_STYLES: Record<LinkStage, string> = {
  wacht: "bg-amber-100 text-amber-800",
  behandeling: "bg-sky-100 text-sky-800",
  ingepland: "bg-violet-100 text-violet-800",
  live: "bg-emerald-100 text-emerald-800",
  verloopt: "bg-orange-100 text-orange-800",
  verlopen: "bg-rose-100 text-rose-700",
  geannuleerd: "bg-gray-100 text-gray-600",
};

// Klant-schermen: status als "dashed" pill — gestreepte rand in de
// statuskleur, lichte tint en een icoon ervoor (stijl van de "Hoe lever je
// aan?"-kaarten). De basisklasse (rounded/border-dashed/min-breedte) staat in
// de component; dit zijn alleen de kleuren. "wacht" houdt de donkere
// roodbruine tekst (amber-800).
export const STAGE_DASHED: Record<LinkStage, string> = {
  wacht: "border-amber-400 bg-amber-50 text-amber-800",
  behandeling: "border-sky-400 bg-sky-50 text-sky-800",
  ingepland: "border-violet-400 bg-violet-50 text-violet-800",
  live: "border-emerald-400 bg-emerald-50 text-emerald-800",
  verloopt: "border-orange-400 bg-orange-50 text-orange-800",
  verlopen: "border-rose-400 bg-rose-50 text-rose-700",
  geannuleerd: "border-slate-300 bg-slate-50 text-slate-600",
};

// Icoon per status (voor de dashed pill).
export const STAGE_ICON: Record<LinkStage, LucideIcon> = {
  wacht: Clock,
  behandeling: Hourglass,
  ingepland: Calendar,
  live: CheckCircle2,
  verloopt: AlertTriangle,
  verlopen: XCircle,
  geannuleerd: Ban,
};

export type LinkStatusInput = {
  orderStatus: OrderStatus;
  // Bought for a period (homepage link) — or for good (blog article).
  periodic: boolean;
  publishAt: Date | null;
  writeForMe: boolean;
  articleBody: string | null;
  // Paid for, but its content isn't in yet (see awaitingContent.ts).
  needsContent?: boolean;
  // Checked by the admin and sent to the site (Publiceren); until then it's
  // being checked, even with a day chosen.
  readyToPublish?: boolean;
  placement: { status: string; publishedAt?: Date | null; expiresAt: Date | null; expiredAt: Date | null } | null;
};

export type LinkStatus = { stage: LinkStage; label: string; detail: string };

const DAY_MS = 24 * 60 * 60 * 1000;
export const nlDate = (d: Date) => d.toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam" });
// "30-9-2026 om 08:00"
export const nlDateTime = (d: Date) =>
  `${nlDate(d)} om ${d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" })}`;

// Engelse teksten voor klanten met Engels als taal; Nederlands is de standaard
// (de admin en de tests gebruiken die).
const STATUS_T = {
  nl: {
    cancelled: "Geannuleerd",
    refund: "Annulering aangevraagd",
    reviewing: "Wordt beoordeeld",
    waiting: "Wacht op jouw inhoud",
    toFill: "Nog in te vullen",
    expired: "Verlopen",
    expiredOn: (d: string) => `Verlopen op ${d}`,
    takenOffline: "Offline gehaald",
    live: "Live",
    onlineSince: (d: string) => `Online sinds ${d}`,
    online: "Online",
    expiring: "Verloopt binnenkort",
    runsUntil: (d: string) => `Loopt tot ${d}`,
    planned: "Ingepland",
    onlineOn: (d: string) => `Online op ${d}`,
    publishing: "Wordt gepubliceerd",
    fewMinutes: "Binnen een paar minuten online",
    inProgress: "In behandeling",
    beingPlaced: "Wordt geplaatst",
    beingWritten: "Wordt geschreven",
    beingChecked: "Wordt gecontroleerd",
    checkedOnline: (d: string) => `Wordt gecontroleerd · online op ${d}`,
    partlyLive: (n: number, total: number) => `Deels live · ${n} van ${total}`,
  },
  en: {
    cancelled: "Cancelled",
    refund: "Cancellation requested",
    reviewing: "Being reviewed",
    waiting: "Waiting for your content",
    toFill: "Still to fill in",
    expired: "Expired",
    expiredOn: (d: string) => `Expired on ${d}`,
    takenOffline: "Taken offline",
    live: "Live",
    onlineSince: (d: string) => `Online since ${d}`,
    online: "Online",
    expiring: "Expiring soon",
    runsUntil: (d: string) => `Runs until ${d}`,
    planned: "Scheduled",
    onlineOn: (d: string) => `Online on ${d}`,
    publishing: "Being published",
    fewMinutes: "Online within a few minutes",
    inProgress: "In progress",
    beingPlaced: "Being placed",
    beingWritten: "Being written",
    beingChecked: "Being checked",
    checkedOnline: (d: string) => `Being checked · online on ${d}`,
    partlyLive: (n: number, total: number) => `Partly live · ${n} of ${total}`,
  },
};

const dateIn = (d: Date, locale: Locale) =>
  locale === "nl" ? nlDate(d) : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });

export function linkStatus(item: LinkStatusInput, now = new Date(), locale: Locale = "nl"): LinkStatus {
  const t = STATUS_T[locale];
  const day = (d: Date) => dateIn(d, locale);
  const p = item.placement;
  if (item.orderStatus === "CANCELLED" || item.orderStatus === "REJECTED") {
    return { stage: "geannuleerd", label: t.cancelled, detail: "" };
  }
  if (item.orderStatus === "REFUND_REQUESTED") {
    return { stage: "geannuleerd", label: t.refund, detail: t.reviewing };
  }
  if (item.needsContent && !p) {
    return { stage: "wacht", label: t.waiting, detail: t.toFill };
  }
  if (p?.status === "expired") {
    const on = p.expiredAt ?? p.expiresAt;
    return { stage: "verlopen", label: t.expired, detail: on ? t.expiredOn(day(on)) : t.takenOffline };
  }
  if (p?.status === "published") {
    if (!item.periodic || !p.expiresAt) {
      return { stage: "live", label: t.live, detail: p.publishedAt ? t.onlineSince(day(p.publishedAt)) : t.online };
    }
    const soon = p.expiresAt.getTime() - now.getTime() <= REMINDER_DAYS_BEFORE * DAY_MS;
    return {
      stage: soon ? "verloopt" : "live",
      label: soon ? t.expiring : t.live,
      detail: t.runsUntil(day(p.expiresAt)),
    };
  }
  const planned = item.publishAt && item.publishAt > now ? item.publishAt : null;
  if (item.readyToPublish && !p) {
    return planned
      ? { stage: "ingepland", label: t.planned, detail: t.onlineOn(day(planned)) }
      : { stage: "behandeling", label: t.publishing, detail: t.fewMinutes };
  }
  // A draft in WordPress (sites on an older plugin) is on its way too.
  if (p) return { stage: "behandeling", label: t.inProgress, detail: t.beingPlaced };
  const writing = item.writeForMe && !item.articleBody;
  return {
    stage: "behandeling",
    label: t.inProgress,
    detail: writing ? t.beingWritten : planned ? t.checkedOnline(day(planned)) : t.beingChecked,
  };
}

export const ORDER_SORTS = [
  { value: "nieuw", label: "Nieuwste eerst" },
  { value: "oud", label: "Oudste eerst" },
  { value: "website", label: "Website A-Z" },
  { value: "status", label: "Status" },
] as const;

export type OrderSort = (typeof ORDER_SORTS)[number]["value"];

export function parseOrderSort(value: string | undefined): OrderSort {
  return ORDER_SORTS.some((s) => s.value === value) ? (value as OrderSort) : "nieuw";
}

// Status order for sorting: what needs attention first.
const STAGE_ORDER: LinkStage[] = ["wacht", "verloopt", "behandeling", "ingepland", "live", "verlopen", "geannuleerd"];

// By date (newest or oldest first), website or status — newest first
// within those; links from the same order in a fixed order.
// orderedAt (when given): newest and oldest go by the order's date and
// time, as shown in Mijn orders.
export function sortLinks<
  T extends { id: string; orderNumber: number; domain: string; stage: LinkStage; orderedAt?: Date }
>(rows: T[], sort: OrderSort = "nieuw"): T[] {
  const newest = (a: T, b: T) =>
    (b.orderedAt?.getTime() ?? 0) - (a.orderedAt?.getTime() ?? 0) ||
    b.orderNumber - a.orderNumber ||
    a.id.localeCompare(b.id);
  return [...rows].sort((a, b) => {
    if (sort === "oud") return -newest(a, b);
    if (sort === "website") return a.domain.localeCompare(b.domain) || newest(a, b);
    if (sort === "status") return STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || newest(a, b);
    return newest(a, b);
  });
}

// "Zoek op website, ordernummer of ankertekst" — "57" and "#57" both find
// order 57.
export function matchesSearch(row: { domain: string; orderNumber: number; anchors: string[] }, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (/^#?\d+$/.test(q) && String(row.orderNumber) === q.replace("#", "")) return true;
  return row.domain.toLowerCase().includes(q) || row.anchors.some((a) => a.toLowerCase().includes(q));
}

// One line for a whole order in Mijn orders: the stage all its links share,
// "Deels live" while some are live and others still on their way, and
// otherwise whatever needs attention first.
export function orderStatus(stages: LinkStage[], locale: Locale = "nl"): { stage: LinkStage; label: string } {
  const t = STATUS_T[locale];
  const labels: Record<LinkStage, string> = {
    wacht: t.waiting,
    behandeling: t.inProgress,
    ingepland: t.planned,
    live: t.live,
    verloopt: t.expiring,
    verlopen: t.expired,
    geannuleerd: t.cancelled,
  };
  if (stages.length === 0) return { stage: "geannuleerd", label: labels.geannuleerd };
  if (stages.every((s) => s === stages[0])) return { stage: stages[0], label: labels[stages[0]] };
  // Something the customer still has to do comes first.
  if (stages.includes("wacht")) return { stage: "wacht", label: labels.wacht };
  if (stages.includes("verloopt")) return { stage: "verloopt", label: labels.verloopt };
  const live = stages.filter((s) => s === "live").length;
  const onTheWay = stages.some((s) => s === "behandeling" || s === "ingepland");
  if (live > 0 && onTheWay) return { stage: "live", label: t.partlyLive(live, stages.length) };
  const first = STAGE_ORDER.find((s) => stages.includes(s))!;
  return { stage: first, label: labels[first] };
}

// "https://www.site.nl/pagina/" → "site.nl/pagina", for compact display.
export function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

// Mijn orders shows this many orders per page.
export const ORDERS_PER_PAGE = 20;
