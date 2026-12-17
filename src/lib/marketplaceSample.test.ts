import { describe, expect, it } from "vitest";
import { pickSample, type SampleSite } from "./marketplaceSample";

const site = (niche: string, dr: number | null, traffic: number | null): SampleSite => ({
  niche,
  countryCode: "NL",
  tld: "nl",
  dr,
  traffic,
  price: 100,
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
});
