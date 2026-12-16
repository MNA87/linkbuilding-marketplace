import { prisma } from "@/lib/prisma";
import { getApiKey } from "@/lib/apiCredentials";
import { ahrefsGet } from "@/lib/websiteMetrics";

// Wat deed een Google-update met echte Nederlandse sites?
//
// Een vast panel Nederlandse sites (niet van de eigenaar, niet in de
// marktplaats), verdeeld over niches. Per site bewaren we het geschatte
// wekelijkse verkeer uit Google NL (Ahrefs, metrics-history, per week). Per
// update vergelijken we de laatste hele week vóór de start met de eerste hele
// week na het einde. Publiek tonen we alleen groepscijfers, nooit een site
// met haar daling; de interne sites (concurrenten) tellen daar niet mee.
//
// Kosten: 11 Ahrefs-units per weekcijfer, minimaal 50 per opvraag. Eenmalig
// aanvullen tot HISTORY_DAYS terug (± 24 weken × 58 sites ≈ 15.000 units,
// verspreid over de uren), daarna elke week de laatste weken.
//
// Ahrefs Lite geeft maar ± 6 maanden terug: een vraag die verder teruggaat
// wordt geweigerd met "403 Insufficient permissions" (ook via MCP; getest
// 16 dec 2026: vanaf juli lukt, vóór half juni niet). Daarom vragen we
// nooit verder terug dan HISTORY_DAYS; oudere weken die we al hebben blijven
// gewoon bewaard.

export type PanelSite = { domain: string; niche: string; internal?: boolean };

/** Goedgekeurd door de eigenaar op 16 dec 2026 (54 publiek + 4 intern). */
export const PANEL_SITES: PanelSite[] = [
  ...["homedeal.nl", "werkspot.nl", "eigenhuis.nl", "vtwonen.nl", "praxis.nl", "tuinadvies.nl"].map((d) => ({ domain: d, niche: "Wonen & klussen" })),
  ...["independer.nl", "wijzeringeldzaken.nl", "consumentenbond.nl", "hypotheker.nl", "nibud.nl", "geld.nl"].map((d) => ({ domain: d, niche: "Financiën" })),
  ...["zoover.nl", "weekendjeweg.nl", "columbusmagazine.nl"].map((d) => ({ domain: d, niche: "Reizen" })),
  ...["thuisarts.nl", "apotheek.nl", "voedingscentrum.nl"].map((d) => ({ domain: d, niche: "Gezondheid" })),
  ...["tweakers.net", "androidplanet.nl", "iculture.nl"].map((d) => ({ domain: d, niche: "Tech" })),
  ...["leukerecepten.nl", "24kitchen.nl", "lekkerensimpel.com", "uitpaulineskeuken.nl", "culy.nl"].map((d) => ({ domain: d, niche: "Eten & recepten" })),
  ...["autoweek.nl", "autoblog.nl", "gaspedaal.nl", "autovisie.nl"].map((d) => ({ domain: d, niche: "Auto" })),
  ...["ouders.nl", "oudersvannu.nl", "linda.nl", "libelle.nl", "margriet.nl"].map((d) => ({ domain: d, niche: "Ouders & lifestyle" })),
  ...["coolblue.nl", "wehkamp.nl", "kieskeurig.nl"].map((d) => ({ domain: d, niche: "Webshops & vergelijkers" })),
  ...["nationalevacaturebank.nl", "intermediair.nl", "studiekeuze123.nl", "scholieren.com"].map((d) => ({ domain: d, niche: "Werk & onderwijs" })),
  ...["ensie.nl", "woorden.org", "mijnwoordenboek.nl"].map((d) => ({ domain: d, niche: "Naslag" })),
  ...["fietsersbond.nl", "wielerflits.nl", "voetbalzone.nl", "runnersworld.nl"].map((d) => ({ domain: d, niche: "Sport" })),
  ...["milieucentraal.nl", "duurzaamthuis.nl", "dierenbescherming.nl"].map((d) => ({ domain: d, niche: "Duurzaam & dieren" })),
  ...["frankwatching.com", "emerce.nl"].map((d) => ({ domain: d, niche: "Marketing" })),
  ...["rankingmasters.nl", "roxtar.nl", "growinglemon.nl", "ploko.nl"].map((d) => ({ domain: d, niche: "SEO-concurrenten", internal: true })),
];

const DAY = 86_400_000;
/** Zo ver vraagt het panel maximaal terug (binnen de ± 6 maanden van Lite). */
export const HISTORY_DAYS = 170;
const WEEK = 7 * DAY;
/** Hoe oud het laatste ophalen per site mag zijn. */
const REFRESH_AFTER = 6 * DAY;
/** Sites per uurronde, zodat het aanvullen en verversen gespreid gaat. */
const PER_RUN = 8;
/** Onder dit verkeer per week is een site te klein voor een betrouwbaar percentage. */
const MIN_TRAFFIC = 100;
/** Binnen ± deze grens telt een site als "gelijk gebleven". */
const FLAT = 0.05;

const ymd = (d: Date) => d.toISOString().slice(0, 10);

// ---------------------------------------------------------------- maandgrens

/** Ahrefs zet het verbruik elke maand op de 16e weer op nul. */
const AHREFS_RESET_DAY = 16;
/** Ahrefs rekent 11 units per weekcijfer (datum + verkeer), minimaal 50 per opvraag. */
export const unitsFor = (rows: number) => Math.max(50, rows * 11);

/** De Ahrefs-factuurmaand van een datum: "2026-12" loopt van 16 dec t/m 15 jan. */
export function unitPeriod(d: Date): string {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() - (d.getUTCDate() < AHREFS_RESET_DAY ? 1 : 0);
  const date = new Date(Date.UTC(y, m, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Verbruik en grens van deze periode (een nieuwe periode begint op 0). */
export async function unitBudget(now = new Date()) {
  const s = await prisma.siteSettings.findUnique({
    where: { id: 1 },
    select: { panelUnitLimit: true, panelUnitPeriod: true, panelUnitsUsed: true },
  });
  const period = unitPeriod(now);
  return { period, limit: s?.panelUnitLimit ?? 40000, used: s?.panelUnitPeriod === period ? s.panelUnitsUsed : 0 };
}

/** Een weigering van Ahrefs die niet vanzelf overgaat (sleutel zonder rechten of ongeldig). */
export const isRefusal = (err: unknown) => /Ahrefs [^:]+: (401|403)\b/.test(String(err instanceof Error ? err.message : err));

async function setPanelError(message: string) {
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, panelError: message }, update: { panelError: message } });
}

async function addUnits(period: string, units: number) {
  const s = await prisma.siteSettings.findUnique({ where: { id: 1 }, select: { panelUnitPeriod: true, panelUnitsUsed: true } });
  const used = (s?.panelUnitPeriod === period ? s.panelUnitsUsed : 0) + units;
  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, panelUnitPeriod: period, panelUnitsUsed: used },
    update: { panelUnitPeriod: period, panelUnitsUsed: used },
  });
}

/** Ahrefs-antwoord → weekpunten. */
export function parseHistory(data: unknown): { week: Date; traffic: number }[] {
  const rows = (data as { metrics?: { date?: string; org_traffic?: number }[] } | null)?.metrics;
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => r && typeof r.date === "string" && typeof r.org_traffic === "number")
    .map((r) => ({ week: new Date(r.date!.slice(0, 10) + "T00:00:00Z"), traffic: r.org_traffic! }))
    .filter((p) => !Number.isNaN(p.week.getTime()));
}

async function fetchWeeks(domain: string, from: string, key: string) {
  const data = await ahrefsGet(
    "site-explorer/metrics-history",
    {
      target: domain,
      mode: "subdomains",
      country: "nl",
      date_from: from,
      date_to: ymd(new Date()),
      history_grouping: "weekly",
      select: "date,org_traffic",
    },
    key
  );
  return parseHistory(data);
}

/**
 * Eén uurronde: een paar sites aanvullen of verversen. Doet niets zonder
 * Ahrefs-sleutel, en stopt vóór een opvraag die de maandgrens zou passeren.
 * Geeft het aantal bijgewerkte sites terug.
 */
export async function refreshPanel(limit = PER_RUN): Promise<number> {
  const key = await getApiKey("ahrefs");
  if (!key) return 0;
  const budget = await unitBudget();
  let used = budget.used;
  const latest = await prisma.panelTraffic.groupBy({ by: ["domain"], _max: { week: true, fetchedAt: true } });
  const byDomain = new Map(latest.map((r) => [r.domain, r._max]));
  const now = Date.now();
  const due = PANEL_SITES.filter((s) => {
    const m = byDomain.get(s.domain);
    return !m?.fetchedAt || now - m.fetchedAt.getTime() > REFRESH_AFTER;
  })
    // Eerst de sites zonder data (aanvullen), dan de oudste.
    .sort((a, b) => (byDomain.get(a.domain)?.fetchedAt?.getTime() ?? 0) - (byDomain.get(b.domain)?.fetchedAt?.getTime() ?? 0))
    .slice(0, limit);

  let done = 0;
  for (const site of due) {
    const last = byDomain.get(site.domain)?.week;
    // Nieuwe site: zo ver terug als Lite toestaat. Anders de laatste drie weken opnieuw
    // (Ahrefs stelt recente weken soms nog bij) en alles daarna.
    const earliest = now - HISTORY_DAYS * DAY;
    const from = ymd(new Date(Math.max(earliest, last ? last.getTime() - 3 * WEEK : earliest)));
    const expected = unitsFor(Math.ceil((now - new Date(from).getTime()) / WEEK) + 1);
    if (used + expected > budget.limit) {
      console.log(`panel: maandgrens bereikt (${used} van ${budget.limit} units), rest volgt in de volgende periode`);
      break;
    }
    let points: { week: Date; traffic: number }[];
    try {
      points = await fetchWeeks(site.domain, from, key);
    } catch (err) {
      // Geen rechten of ongeldige sleutel: geen foutmail elk uur, maar een
      // melding in Admin; een geweigerde vraag kost geen units.
      if (isRefusal(err)) {
        await setPanelError(String(err instanceof Error ? err.message : err).slice(0, 300));
        return done;
      }
      throw err;
    }
    if (done === 0) await setPanelError("");
    const cost = unitsFor(points.length);
    used += cost;
    await addUnits(budget.period, cost);
    const fetchedAt = new Date();
    for (const p of points) {
      await prisma.panelTraffic.upsert({
        where: { domain_week: { domain: site.domain, week: p.week } },
        create: { domain: site.domain, week: p.week, traffic: p.traffic, fetchedAt },
        update: { traffic: p.traffic, fetchedAt },
      });
    }
    // Ook zonder nieuwe punten noteren dat we gekeken hebben.
    if (points.length === 0 && last) {
      await prisma.panelTraffic.updateMany({ where: { domain: site.domain, week: last }, data: { fetchedAt } });
    }
    done++;
  }
  return done;
}

// ---------------------------------------------------------------- effect

export type SiteEffect = { domain: string; niche: string; internal: boolean; before: number; after: number; change: number };

/**
 * Effect op één site: de laatste hele week vóór de start tegenover de eerste
 * hele week na het einde. null als de cijfers er (nog) niet zijn of de site te
 * klein is. De week erna moet al voorbij zijn.
 */
export function siteEffect(
  points: { week: Date; traffic: number }[],
  startedAt: Date,
  endedAt: Date,
  now: Date = new Date()
): { before: number; after: number; change: number } | null {
  const sorted = [...points].sort((a, b) => a.week.getTime() - b.week.getTime());
  const before = [...sorted].reverse().find((p) => p.week.getTime() + WEEK <= startedAt.getTime());
  // Alleen een volle week: de lopende week is nog niet compleet.
  const after = sorted.find((p) => p.week.getTime() >= endedAt.getTime() && p.week.getTime() + WEEK <= now.getTime());
  if (!before || !after || before.traffic < MIN_TRAFFIC) return null;
  return { before: before.traffic, after: after.traffic, change: (after.traffic - before.traffic) / before.traffic };
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export type UpdateEffect = {
  sites: SiteEffect[];
  /** Alleen de publieke sites. */
  count: number;
  up: number;
  down: number;
  flat: number;
  median: number;
  niches: { niche: string; count: number; median: number }[];
  /** Andere updates die tijdens de meetperiode begonnen. */
  overlaps: string[];
};

/** Groepscijfers uit de effecten per site (interne sites tellen niet mee). */
export function summarize(sites: SiteEffect[], overlaps: string[]): UpdateEffect {
  const pub = sites.filter((s) => !s.internal);
  const byNiche = new Map<string, number[]>();
  for (const s of pub) byNiche.set(s.niche, [...(byNiche.get(s.niche) ?? []), s.change]);
  return {
    sites,
    count: pub.length,
    up: pub.filter((s) => s.change > FLAT).length,
    down: pub.filter((s) => s.change < -FLAT).length,
    flat: pub.filter((s) => Math.abs(s.change) <= FLAT).length,
    median: median(pub.map((s) => s.change)),
    niches: Array.from(byNiche, ([niche, xs]) => ({ niche, count: xs.length, median: median(xs) })).sort((a, b) => b.median - a.median),
    overlaps,
  };
}

/**
 * Effect per afgeronde update (id → effect), voor zover er panelcijfers zijn.
 * Storingen en updates die nog lopen krijgen geen effect.
 */
export async function updateEffects(
  updates: { id: string; name: string; kind: string; startedAt: Date; endedAt: Date | null }[]
): Promise<Map<string, UpdateEffect>> {
  const out = new Map<string, UpdateEffect>();
  const done = updates.filter((u) => u.endedAt && u.kind !== "issue");
  if (!done.length) return out;
  const rows = await prisma.panelTraffic.findMany({ orderBy: { week: "asc" } }).catch(() => []);
  if (!rows.length) return out;
  const byDomain = new Map<string, { week: Date; traffic: number }[]>();
  for (const r of rows) byDomain.set(r.domain, [...(byDomain.get(r.domain) ?? []), { week: r.week, traffic: r.traffic }]);

  for (const u of done) {
    const sites: SiteEffect[] = [];
    for (const s of PANEL_SITES) {
      const e = siteEffect(byDomain.get(s.domain) ?? [], u.startedAt, u.endedAt!);
      if (e) sites.push({ domain: s.domain, niche: s.niche, internal: Boolean(s.internal), ...e });
    }
    if (sites.filter((s) => !s.internal).length < 10) continue;
    const windowStart = u.startedAt.getTime() - WEEK;
    const windowEnd = u.endedAt!.getTime() + WEEK;
    const overlaps = updates
      .filter((o) => o.id !== u.id && o.kind !== "issue")
      .filter((o) => o.startedAt.getTime() >= windowStart && o.startedAt.getTime() <= windowEnd)
      .map((o) => o.name);
    out.set(u.id, summarize(sites, overlaps));
  }
  return out;
}

/** Stand van het panel, voor Admin. */
export async function panelStatus() {
  const [hasKey, rows, settings] = await Promise.all([
    getApiKey("ahrefs").then(Boolean),
    prisma.panelTraffic.groupBy({ by: ["domain"], _count: { _all: true }, _max: { fetchedAt: true }, _min: { week: true } }).catch(() => []),
    prisma.siteSettings.findUnique({ where: { id: 1 }, select: { panelError: true } }).catch(() => null),
  ]);
  const lastFetch = rows.reduce<Date | null>((m, r) => (r._max.fetchedAt && (!m || r._max.fetchedAt > m) ? r._max.fetchedAt : m), null);
  return {
    hasKey,
    sites: PANEL_SITES.length,
    sitesWithData: rows.length,
    weeks: rows.reduce((n, r) => n + r._count._all, 0),
    lastFetch,
    error: settings?.panelError || "",
  };
}
