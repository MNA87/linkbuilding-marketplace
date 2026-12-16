import { describe, expect, it } from "vitest";
import { PANEL_SITES, isRefusal, parseHistory, siteEffect, summarize, unitPeriod, unitsFor, type SiteEffect } from "./updatePanel";

const w = (d: string, traffic: number) => ({ week: new Date(d + "T00:00:00Z"), traffic });
// Zoekwoorden in de top 10 van coolblue.nl rond de core-update november 2026
// (Ahrefs keywords-history, opgehaald 16 dec).
const points = [
  w("2026-10-12", 171013),
  w("2026-10-19", 171124),
  w("2026-10-26", 169353),
  w("2026-11-02", 171467),
  w("2026-11-09", 174652),
  w("2026-11-16", 178175),
  w("2026-11-23", 181501),
  w("2026-11-30", 190410),
  w("2026-12-07", 190136),
];

describe("panel", () => {
  it("heeft 54 publieke en 4 interne sites, zonder dubbele", () => {
    expect(PANEL_SITES.filter((s) => !s.internal)).toHaveLength(54);
    expect(PANEL_SITES.filter((s) => s.internal)).toHaveLength(4);
    expect(new Set(PANEL_SITES.map((s) => s.domain)).size).toBe(PANEL_SITES.length);
  });
});

describe("parseHistory", () => {
  it("leest Ahrefs-weekcijfers en telt top 3 en 4-10 op", () => {
    const out = parseHistory({ keywords: [{ date: "2026-11-09T00:00:00Z", top3: 82352, top4_10: 92300 }, { date: "x" }, { date: "2026-11-16", top3: 1 }] });
    expect(out).toHaveLength(1);
    expect(out[0].week.toISOString()).toBe("2026-11-09T00:00:00.000Z");
    expect(out[0].traffic).toBe(174652);
    expect(parseHistory(null)).toEqual([]);
  });
});

describe("siteEffect", () => {
  it("vergelijkt de stand vóór de start met de eerste week na het einde, naast de weken ervoor", () => {
    // Core-update nov 2026: 10 nov 18:06 – 24 nov 14:03 UTC. 9 nov → 30 nov is 3 weken,
    // dus "normaal" is 19 okt → 9 nov.
    const now = new Date("2026-12-16T06:00:00Z");
    const e = siteEffect(points, new Date("2026-11-10T18:06:00Z"), new Date("2026-11-24T14:03:00Z"), now);
    expect(e).toEqual({ before: 174652, after: 190410, change: (190410 - 174652) / 174652, normal: (174652 - 171124) / 171124 });
  });
  it("laat de normale verandering leeg zonder cijfers van daarvoor", () => {
    const e = siteEffect(points.slice(4), new Date("2026-11-10T18:06:00Z"), new Date("2026-11-24T14:03:00Z"), new Date("2026-12-16"));
    expect(e?.normal).toBeNull();
  });
  it("gebruikt geen week die nog loopt", () => {
    // Spam-update dec 2026 (8–9 dec): de week van 14 dec is op 16 dec nog niet om.
    const pts = [...points, w("2026-12-14", 189500)];
    expect(siteEffect(pts, new Date("2026-12-08T08:29:00Z"), new Date("2026-12-09T12:45:00Z"), new Date("2026-12-16T06:00:00Z"))).toBeNull();
    expect(siteEffect(pts, new Date("2026-12-08T08:29:00Z"), new Date("2026-12-09T12:45:00Z"), new Date("2026-12-21T06:00:00Z"))?.after).toBe(189500);
    expect(siteEffect(pts, new Date("2026-12-08T08:29:00Z"), new Date("2026-12-09T12:45:00Z"), new Date("2026-12-21T06:00:00Z"))?.before).toBe(190136);
  });
  it("geen effect zonder week erna of bij te weinig zoekwoorden", () => {
    expect(siteEffect(points, new Date("2026-12-01T00:00:00Z"), new Date("2026-12-20T00:00:00Z"))).toBeNull();
    expect(siteEffect([w("2026-11-02", 50), w("2026-11-30", 80)], new Date("2026-11-10"), new Date("2026-11-24"))).toBeNull();
  });
});

describe("summarize", () => {
  it("telt alleen publieke sites en rekent de mediaan per niche", () => {
    const s = (domain: string, niche: string, change: number, internal = false, normal: number | null = 0.01): SiteEffect => ({ domain, niche, internal, before: 100, after: 100, change, normal });
    const out = summarize([s("a", "Reizen", -0.2), s("b", "Reizen", 0.1), s("c", "Auto", 0.02), s("d", "SEO", -0.9, true)], ["X"]);
    expect(out.count).toBe(3);
    expect([out.up, out.down, out.flat]).toEqual([1, 1, 1]);
    expect(out.median).toBeCloseTo(0.02);
    expect(out.niches.map((n) => n.niche)).toEqual(["Auto", "Reizen"]);
    expect(out.niches[1].median).toBeCloseTo(-0.05);
    expect(out.overlaps).toEqual(["X"]);
    expect(out.normalMedian).toBeCloseTo(0.01);
    expect(out.sites).toHaveLength(4);
  });
});

describe("maandgrens", () => {
  it("rekent minimaal 50 units per opvraag, anders 3 per week", () => {
    expect(unitsFor(0)).toBe(50);
    expect(unitsFor(11)).toBe(50);
    expect(unitsFor(25)).toBe(75);
  });
  it("volgt Ahrefs' factuurmaand vanaf de 16e", () => {
    expect(unitPeriod(new Date("2026-12-16T00:00:00Z"))).toBe("2026-12");
    expect(unitPeriod(new Date("2027-01-15T23:00:00Z"))).toBe("2026-12");
    expect(unitPeriod(new Date("2027-01-16T00:00:00Z"))).toBe("2027-01");
    expect(unitPeriod(new Date("2026-01-03T00:00:00Z"))).toBe("2025-12");
  });
});

describe("isRefusal", () => {
  it("herkent een weigering (401/403) van Ahrefs", () => {
    expect(isRefusal(new Error('Ahrefs site-explorer/metrics-history: 403 { "error": "Insufficient permissions" }'))).toBe(true);
    expect(isRefusal(new Error("Ahrefs site-explorer/metrics-history: 401 Unauthorized"))).toBe(true);
    expect(isRefusal(new Error("Ahrefs site-explorer/metrics-history: 500 boom"))).toBe(false);
    expect(isRefusal(new Error("fetch failed"))).toBe(false);
  });
});
