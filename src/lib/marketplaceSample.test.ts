import { describe, expect, it } from "vitest";
import { pickSample, type SampleSite } from "./marketplaceSample";

const site = (niche: string, dr: number | null, traffic: number | null, chosen = false): SampleSite => ({
  niche,
  countryCode: "NL",
  tld: "nl",
  dr,
  traffic,
  price: 100,
  chosen,
});

describe("pickSample", () => {
  it("laat sites met weinig bezoekers weg, ook bij een hoge DR", () => {
    const out = pickSample([site("A", 70, 9), site("B", 70, 37), site("C", 20, 600), site("D", 10, null)]);
    expect(out.map((s) => s.niche)).toEqual(["C"]);
  });

  it("zet de meeste bezoekers eerst, één per niche, en vult daarna aan", () => {
    const out = pickSample([site("A", 30, 800), site("A", 40, 5000), site("B", 50, 1200), site("A", 20, 3000)]);
    expect(out.map((s) => [s.niche, s.traffic])).toEqual([
      ["A", 5000],
      ["B", 1200],
      ["A", 3000],
    ]);
  });

  it("kiest bij gelijk verkeer de hoogste DR", () => {
    const out = pickSample([site("A", 20, 1000), site("B", 60, 1000)], 1);
    expect(out[0].niche).toBe("B");
  });

  it("toont alleen aangevinkte sites als er een is aangevinkt, ook onder de ondergrens", () => {
    const out = pickSample([site("A", 30, 9000), site("B", 70, 37, true), site("C", 40, 800, true)]);
    expect(out.map((s) => s.niche)).toEqual(["C", "B"]);
  });

  it("toont maximaal drie aangevinkte sites", () => {
    const out = pickSample([site("A", 1, 100, true), site("B", 1, 200, true), site("C", 1, 300, true), site("D", 1, 400, true)]);
    expect(out.map((s) => s.niche)).toEqual(["D", "C", "B"]);
  });
});
