import { describe, expect, it } from "vitest";
import { PANEL_SITES, isRefusal, parseHistory, siteEffect, summarize, unitPeriod, unitsFor, type SiteEffect } from "./updatePanel";

const w = (d: string, traffic: number) => ({ week: new Date(d + "T00:00:00Z"), traffic });
// Weekcijfers van rankingmasters.nl rond de core-update november 2026 (Ahrefs, 16 dec).
const points = [
  w("2026-10-26", 5975),
  w("2026-11-02", 6063),
  w("2026-11-09", 6474),
  w("2026-11-16", 7147),
  w("2026-11-23", 7217),
  w("2026-11-30", 7670),
  w("2026-12-07", 7677),
];

describe("panel", () => {
  it("heeft 54 publieke en 4 interne sites, zonder dubbele", () => {
    expect(PANEL_SITES.filter((s) => !s.internal)).toHaveLength(54);
    expect(PANEL_SITES.filter((s) => s.internal)).toHaveLength(4);
    expect(new Set(PANEL_SITES.map((s) => s.domain)).size).toBe(PANEL_SITES.length);
  });
});

describe("parseHistory", () => {
  it("leest Ahrefs-weekcijfers", () => {
    const out = parseHistory({ metrics: [{ date: "2026-11-09T00:00:00Z", org_traffic: 6474 }, { date: "x" }] });
    expect(out).toHaveLength(1);
    expect(out[0].week.toISOString()).toBe("2026-11-09T00:00:00.000Z");
    expect(parseHistory(null)).toEqual([]);
  });
});

describe("siteEffect", () => {
  it("vergelijkt de week vóór de start met de eerste week na het einde", () => {
    // Core-update nov 2026: 10 nov 18:06 – 24 nov 14:03 UTC.
    const now = new Date("2026-12-16T06:00:00Z");
    const e = siteEffect(points, new Date("2026-11-10T18:06:00Z"), new Date("2026-11-24T14:03:00Z"), now);
    expect(e).toEqual({ before: 6063, after: 7670, change: (7670 - 6063) / 6063 });
  });
  it("gebruikt geen week die nog loopt", () => {
    // Spam-update dec 2026 (8–9 dec): de week van 14 dec is op 16 dec nog niet om.
    const pts = [...points, w("2026-12-14", 7129)];
    expect(siteEffect(pts, new Date("2026-12-08T08:29:00Z"), new Date("2026-12-09T12:45:00Z"), new Date("2026-12-16T06:00:00Z"))).toBeNull();
    expect(siteEffect(pts, new Date("2026-12-08T08:29:00Z"), new Date("2026-12-09T12:45:00Z"), new Date("2026-12-21T06:00:00Z"))?.after).toBe(7129);
  });
  it("geen effect zonder week erna of bij te weinig verkeer", () => {
    expect(siteEffect(points, new Date("2026-12-01T00:00:00Z"), new Date("2026-12-20T00:00:00Z"))).toBeNull();
    expect(siteEffect([w("2026-11-02", 50), w("2026-11-30", 80)], new Date("2026-11-10"), new Date("2026-11-24"))).toBeNull();
  });
});

describe("summarize", () => {
  it("telt alleen publieke sites en rekent de mediaan per niche", () => {
    const s = (domain: string, niche: string, change: number, internal = false): SiteEffect => ({ domain, niche, internal, before: 100, after: 100, change });
    const out = summarize([s("a", "Reizen", -0.2), s("b", "Reizen", 0.1), s("c", "Auto", 0.02), s("d", "SEO", -0.9, true)], ["X"]);
    expect(out.count).toBe(3);
    expect([out.up, out.down, out.flat]).toEqual([1, 1, 1]);
    expect(out.median).toBeCloseTo(0.02);
    expect(out.niches.map((n) => n.niche)).toEqual(["Auto", "Reizen"]);
    expect(out.niches[1].median).toBeCloseTo(-0.05);
    expect(out.overlaps).toEqual(["X"]);
    expect(out.sites).toHaveLength(4);
  });
});

describe("maandgrens", () => {
  it("rekent minimaal 50 units per opvraag, anders 11 per week", () => {
    expect(unitsFor(0)).toBe(50);
    expect(unitsFor(4)).toBe(50);
    expect(unitsFor(56)).toBe(616);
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
