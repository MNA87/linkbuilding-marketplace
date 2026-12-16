import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/email", () => ({ sendUpdateNewEmail: vi.fn(), sendUpdateSubscribeConfirmEmail: vi.fn(), mailDate: vi.fn() }));
vi.mock("@/lib/cms/content", () => ({ getPublicPage: vi.fn() }));
vi.mock("@/lib/enormail", () => ({ pushSubscriber: vi.fn() }));

import { CONFIRM_PATH, firstParagraph, newToken, shouldNotify, UNSUBSCRIBE_PATH } from "./updateSubscribers";

describe("mail bij een nieuwe update", () => {
  const now = new Date("2026-12-16T10:00:00Z");
  it("mailt alleen een net gestarte update, één keer, en geen storing", () => {
    expect(shouldNotify({ kind: "core", startedAt: new Date("2026-12-15T08:00:00Z"), notifiedAt: null }, now)).toBe(true);
    expect(shouldNotify({ kind: "core", startedAt: new Date("2026-12-15T08:00:00Z"), notifiedAt: now }, now)).toBe(false);
    expect(shouldNotify({ kind: "core", startedAt: new Date("2026-12-01T08:00:00Z"), notifiedAt: null }, now)).toBe(false);
    expect(shouldNotify({ kind: "issue", startedAt: new Date("2026-12-16T08:00:00Z"), notifiedAt: null }, now)).toBe(false);
  });
  it("maakt lange, unieke links", () => {
    const a = newToken();
    expect(a.length).toBeGreaterThanOrEqual(30);
    expect(a).not.toBe(newToken());
    expect(CONFIRM_PATH.nl).toBe("/google-updates/bevestigen");
    expect(UNSUBSCRIBE_PATH.en).toBe("/en/google-updates/unsubscribe");
  });
});

describe("firstParagraph", () => {
  it("neemt de eerste alinea, ingekort", () => {
    expect(firstParagraph("Eerste alinea.\n\nTweede.")).toBe("Eerste alinea.");
    expect(firstParagraph("")).toBe("");
    expect(firstParagraph("woord ".repeat(200)).length).toBeLessThanOrEqual(600);
  });
});

describe("verdachte aanmeldingen", () => {
  it("meldt een piek per uur of veel onbevestigde aanmeldingen per dag", async () => {
    const { suspiciousSignups } = await import("./updateSubscribers");
    expect(suspiciousSignups({ lastHour: 2, lastDay: 5, confirmedLastDay: 3 })).toBeNull();
    expect(suspiciousSignups({ lastHour: 20, lastDay: 20, confirmedLastDay: 0 })).toMatch(/20 bevestigingsmails/);
    expect(suspiciousSignups({ lastHour: 5, lastDay: 45, confirmedLastDay: 2 })).toMatch(/maar 2 bevestigd/);
    // Veel echte, bevestigde aanmeldingen (bv. na een nieuwsbrief) is geen bot-piek.
    expect(suspiciousSignups({ lastHour: 5, lastDay: 60, confirmedLastDay: 30 })).toBeNull();
  });
});
