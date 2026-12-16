import { describe, expect, it } from "vitest";
import { displayName, durationDays, isIndexable, kindOf, nameInSentence, rankingIncidents, slugify, updateSlug } from "./googleUpdates";

describe("kindOf", () => {
  it("herkent de soorten", () => {
    expect(kindOf("December 2026 core update")).toBe("core");
    expect(kindOf("December 2026 spam update")).toBe("spam");
    expect(kindOf("December 2022 link spam update")).toBe("link-spam");
    expect(kindOf("September 2023 helpful content update")).toBe("helpful-content");
    expect(kindOf("February 2023 product reviews update")).toBe("reviews");
    expect(kindOf("November 2023 reviews update")).toBe("reviews");
    expect(kindOf("February 2026 Discover update")).toBe("discover");
    expect(kindOf("Page experience update for desktop")).toBe("page-experience");
    expect(kindOf("Ranking is experiencing an ongoing issue")).toBe("issue");
    expect(kindOf("Something new")).toBe("other");
  });
});

describe("displayName", () => {
  it("zet de naam om naar Nederlands", () => {
    expect(displayName("December 2026 core update", "nl")).toBe("Core-update december 2026");
    expect(displayName("March 2024 spam update", "nl")).toBe("Spam-update maart 2024");
    expect(displayName("December 2022 link spam update", "nl")).toBe("Linkspam-update december 2022");
    expect(displayName("February 2023 product reviews update", "nl")).toBe("Productreviews-update februari 2023");
    expect(displayName("Ranking is experiencing an ongoing issue.", "nl")).toBe("Storing in de ranking");
    expect(displayName("Iets onbekends", "nl")).toBe("Iets onbekends");
  });
  it("laat de Engelse naam staan", () => {
    expect(displayName("December 2026 core update", "en")).toBe("December 2026 core update");
  });
});

describe("durationDays", () => {
  it("rekent hele dagen, minstens 1, null als nog bezig", () => {
    const s = new Date("2026-12-08T08:29:00Z");
    expect(durationDays(s, new Date("2026-12-09T12:45:00Z"))).toBe(1);
    expect(durationDays(s, new Date("2026-12-22T08:29:00Z"))).toBe(14);
    expect(durationDays(s, null)).toBeNull();
  });
});

describe("rankingIncidents", () => {
  it("neemt alleen Ranking-incidenten met naam en start", () => {
    const out = rankingIncidents([
      { id: "a", external_desc: "December 2026 spam update", begin: "2026-12-08T08:29:00+00:00", end: "2026-12-09T12:45:00+00:00", service_name: "Ranking" },
      { id: "b", external_desc: "December 2026 core update", begin: "2026-11-24T15:02:00+00:00", service_name: "Ranking" },
      { id: "c", external_desc: "Serving issue", begin: "2026-10-01T00:00:00Z", service_name: "Serving" },
      { id: "d", service_name: "Ranking" },
    ]);
    expect(out.map((i) => i.id)).toEqual(["a", "b"]);
    expect(out[1].endedAt).toBeNull();
    expect(out[0].endedAt?.toISOString()).toBe("2026-12-09T12:45:00.000Z");
  });
  it("geeft niets bij onverwachte data", () => {
    expect(rankingIncidents({})).toEqual([]);
  });
});

describe("adressen van update-pagina's", () => {
  it("maakt per taal een leesbaar adres", () => {
    expect(updateSlug("December 2026 core update", "core", "nl")).toBe("core-update-december-2026");
    expect(updateSlug("December 2026 core update", "core", "en")).toBe("december-2026-core-update");
    expect(updateSlug("February 2023 product reviews update", "reviews", "nl")).toBe("productreviews-update-februari-2023");
    expect(updateSlug("Page experience update for desktop", "page-experience", "nl")).toBe("page-experience-update-voor-desktop");
    expect(updateSlug("Ranking is experiencing an ongoing issue", "issue", "nl")).toBeNull();
    expect(slugify("Café Één")).toBe("cafe-een");
  });
  it("indexeert recente of toegelichte updates", () => {
    const now = new Date("2026-12-16T00:00:00Z");
    expect(isIndexable({ kind: "core", startedAt: new Date("2026-03-01"), note: null }, now)).toBe(true);
    expect(isIndexable({ kind: "core", startedAt: new Date("2023-03-01"), note: null }, now)).toBe(false);
    expect(isIndexable({ kind: "core", startedAt: new Date("2023-03-01"), note: "Eigen uitleg" }, now)).toBe(true);
    expect(isIndexable({ kind: "issue", startedAt: new Date("2026-11-01"), note: "x" }, now)).toBe(false);
  });
});

describe("nameInSentence", () => {
  it("kleine letter midden in een Nederlandse zin", () => {
    expect(nameInSentence("Core-update december 2026", "nl")).toBe("core-update december 2026");
    expect(nameInSentence("December 2026 core update", "en")).toBe("December 2026 core update");
  });
});
