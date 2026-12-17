import { describe, expect, it } from "vitest";
import { cleanSignal, statPath } from "./stat";

describe("statPath", () => {
  it("geeft kleine letters met alleen a-z 0-9 - /", () => {
    expect(statPath("/Blog/Core-Update?utm_source=x#kop")).toBe("/blog/core-update");
    expect(statPath("/en/blog/caf%C3%A9_test")).toBe("/en/blog/cafe-test");
    expect(statPath("prijzen")).toBe("/prijzen");
    expect(statPath("//dubbel//pad")).toBe("/dubbel/pad");
  });
});

describe("cleanSignal", () => {
  const base = { s: "abc123def456", p: "/prijzen" };

  it("neemt een paginabezoek over met sitecode publito", () => {
    const out = cleanSignal({
      ...base,
      t: "pv",
      w: "andere-site",
      i: 2,
      prev: "/",
      r: "www.google.com",
      rf: "https://www.google.com/",
      u: { source: "nieuwsbrief", medium: "email", foo: "x" },
      ck: "gclid",
      sw: 390,
      ip: "1.2.3.4",
    });
    expect(out).toEqual({
      w: "publito",
      s: "abc123def456",
      p: "/prijzen",
      t: "pv",
      i: 2,
      prev: "/",
      r: "www.google.com",
      rf: "https://www.google.com/",
      u: { source: "nieuwsbrief", medium: "email" },
      ck: "gclid",
      sw: 390,
    });
  });

  it("weigert een paginabezoek zonder schermbreedte (bot)", () => {
    expect(cleanSignal({ ...base, t: "pv", i: 1 })).toBeNull();
  });

  it("weigert een onbekend soort, een fout bezoek-id of pad", () => {
    expect(cleanSignal({ ...base, t: "klik" })).toBeNull();
    expect(cleanSignal({ ...base, s: "KORT", t: "ev", n: "contact" })).toBeNull();
    expect(cleanSignal({ ...base, p: "https://evil.example", t: "ev", n: "contact" })).toBeNull();
    expect(cleanSignal(null)).toBeNull();
    expect(cleanSignal([])).toBeNull();
  });

  it("controleert de naam van een handeling", () => {
    expect(cleanSignal({ ...base, t: "ev", n: "aanmelden" })).toEqual({ w: "publito", s: base.s, p: "/prijzen", t: "ev", n: "aanmelden" });
    expect(cleanSignal({ ...base, t: "ev", n: "Mag Niet!" })).toBeNull();
  });

  it("begrenst tijd en scroll bij weggaan", () => {
    expect(cleanSignal({ ...base, t: "eind", d: 12.4, sc: 140 })).toEqual({ w: "publito", s: base.s, p: "/prijzen", t: "eind", d: 12, sc: 100 });
  });

  it("laat geen klik-id-waarde of vreemde verwijzer door", () => {
    const out = cleanSignal({ ...base, t: "pv", sw: 1280, ck: "gclid=abc", r: "<script>", rf: "javascript:alert(1)" });
    expect(out?.ck).toBeUndefined();
    expect(out?.r).toBe("");
    expect(out?.rf).toBeUndefined();
  });
});
