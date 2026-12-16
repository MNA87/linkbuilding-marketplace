import { describe, expect, it } from "vitest";
import type { PublicGoogleUpdate } from "./googleUpdates";
import { nowBarState } from "./updateNowBar";

const u = (p: Partial<PublicGoogleUpdate>): PublicGoogleUpdate =>
  ({ id: "x", name: "Core-update december 2026", googleName: "", kind: "core", startedAt: new Date("2026-12-10T08:00:00Z"), endedAt: null, announced: false, updatedAt: new Date(), note: null, url: "", slug: "core-update-december-2026", otherSlug: null, ...p }) as PublicGoogleUpdate;
const now = new Date("2026-12-12T10:00:00Z");

describe("nowBarState", () => {
  it("toont een update die bezig is, met het aantal dagen", () => {
    expect(nowBarState([u({})], now)).toMatchObject({ tone: "active", days: 3 });
  });
  it("toont een aankondiging als er niets bezig is", () => {
    expect(nowBarState([u({ announced: true })], now)?.tone).toBe("announced");
  });
  it("geen balk bij rust of alleen een storing", () => {
    expect(nowBarState([u({ endedAt: new Date("2026-12-11T00:00:00Z") })], now)).toBeNull();
    expect(nowBarState([u({ kind: "issue" })], now)).toBeNull();
  });
  it("een lopende update gaat voor een aankondiging", () => {
    expect(nowBarState([u({ announced: true, id: "a" }), u({ id: "b" })], now)?.update.id).toBe("b");
  });
});
