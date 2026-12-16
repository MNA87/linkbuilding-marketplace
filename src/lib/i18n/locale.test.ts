import { describe, expect, it } from "vitest";
import { alternatesFor, localeFromPath, switchLocalePath } from "./locale";

describe("localeFromPath", () => {
  it("is English only under /en", () => {
    expect(localeFromPath("/en")).toBe("en");
    expect(localeFromPath("/en/pricing")).toBe("en");
    expect(localeFromPath("/")).toBe("nl");
    expect(localeFromPath("/prijzen")).toBe("nl");
    expect(localeFromPath("/energie")).toBe("nl");
  });
});

describe("switchLocalePath", () => {
  it("maps each page to the same page in the other language", () => {
    expect(switchLocalePath("/prijzen", "en")).toBe("/en/pricing");
    expect(switchLocalePath("/en/pricing", "nl")).toBe("/prijzen");
    expect(switchLocalePath("/google-updates/core-update-december-2026", "en")).toBe("/en/google-updates");
    expect(switchLocalePath("/en/google-updates/december-2026-core-update", "nl")).toBe("/google-updates");
    expect(switchLocalePath("/", "en")).toBe("/en");
    expect(switchLocalePath("/en", "nl")).toBe("/");
    expect(switchLocalePath("/voorwaarden/", "en")).toBe("/en/terms");
  });
  it("sends a blog post to the blog overview of the other language", () => {
    expect(switchLocalePath("/blog", "en")).toBe("/en/blog");
    expect(switchLocalePath("/blog/een-bericht", "en")).toBe("/en/blog");
    expect(switchLocalePath("/en/blog/a-post", "nl")).toBe("/blog");
    expect(switchLocalePath("/bestaat-niet", "en")).toBe("/en");
  });
});

describe("alternatesFor", () => {
  it("gives a self canonical and reciprocal hreflang with x-default to Dutch", () => {
    expect(alternatesFor("prices", "en")).toEqual({
      canonical: "https://publito.nl/en/pricing",
      languages: {
        nl: "https://publito.nl/prijzen",
        en: "https://publito.nl/en/pricing",
        "x-default": "https://publito.nl/prijzen",
      },
    });
    expect(alternatesFor("prices", "nl").canonical).toBe("https://publito.nl/prijzen");
  });
  it("leaves out a language that is offline, and hreflang altogether when one language is left", () => {
    expect(alternatesFor("prices", "nl", { en: false })).toEqual({ canonical: "https://publito.nl/prijzen" });
  });
  it("has no hreflang for the blog while the English blog is offline", () => {
    expect(alternatesFor("blog", "nl", { en: false })).toEqual({ canonical: "https://publito.nl/blog" });
    expect(alternatesFor("blog", "en").canonical).toBe("https://publito.nl/en/blog");
  });
});
