import { beforeEach, describe, expect, it, vi } from "vitest";

const store: { hashes: Record<string, string>; noindex: boolean } = { hashes: {}, noindex: false };
vi.mock("@/lib/prisma", () => ({
  prisma: {
    siteSettings: {
      findUnique: async () => ({ indexNowHashes: store.hashes }),
      upsert: async ({ update }: { update: { indexNowHashes: Record<string, string> } }) => {
        store.hashes = update.indexNowHashes;
      },
    },
  },
}));
vi.mock("@/lib/siteSettings", () => ({ getNoindexEnabled: async () => store.noindex }));

import { changedUrls, indexNowEnabled, INDEXNOW_KEY, pageFingerprint, submitIndexNow } from "./indexNow";
import { formatLlmsTxt } from "./llmsTxt";

const PROD = { NODE_ENV: "production", NEXTAUTH_URL: "https://mijn.publito.nl" };
const page = (text: string, build = "abc") =>
  `<html><head><title>Prijzen</title><meta name="description" content="Wat kost het"><script src="/_next/static/${build}.js"></script></head><body><div>${text}</div><script>self.__next_f.push(["${build}"])</script></body></html>`;

beforeEach(() => {
  store.hashes = {};
  store.noindex = false;
});

describe("IndexNow", () => {
  it("vingerafdruk negeert scripts en bestandsnamen van de build, niet de tekst", () => {
    expect(pageFingerprint(page("Blog vanaf €129", "build1"))).toBe(pageFingerprint(page("Blog vanaf €129", "build2")));
    expect(pageFingerprint(page("Blog vanaf €129"))).not.toBe(pageFingerprint(page("Blog vanaf €139")));
  });

  it("meldt nieuwe, gewijzigde en verdwenen URL's", () => {
    expect(changedUrls({ a: "1", b: "2", c: "3" }, { a: "1", b: "9", d: "4" }).sort()).toEqual(["b", "c", "d"]);
  });

  it("alleen in productie op publito.nl, uit te zetten met INDEXNOW=uit", () => {
    expect(indexNowEnabled(PROD)).toBe(true);
    expect(indexNowEnabled({ ...PROD, INDEXNOW: "uit" })).toBe(false);
    expect(indexNowEnabled({ NODE_ENV: "development", NEXTAUTH_URL: "https://mijn.publito.nl" })).toBe(false);
    expect(indexNowEnabled({ NODE_ENV: "production", NEXTAUTH_URL: "http://localhost:3100" })).toBe(false);
  });

  it("eerste ronde meldt alles, volgende alleen wat veranderde; niets bij noindex", async () => {
    const posted: { urlList: string[]; key: string; host: string; keyLocation: string }[] = [];
    let prijs = "€129";
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      if (url.includes("indexnow")) {
        posted.push(JSON.parse(String(init?.body)));
        return new Response("", { status: 202 });
      }
      return new Response(url.endsWith("/prijzen") ? page(prijs) : page("Home"), { status: 200 });
    }) as typeof fetch;
    const urls = async () => ["https://publito.nl/", "https://publito.nl/prijzen"];

    expect(await submitIndexNow({ urls, fetchImpl, env: PROD })).toEqual({ status: "gemeld", count: 2, httpStatus: 202 });
    expect(posted[0]).toMatchObject({ host: "publito.nl", key: INDEXNOW_KEY, keyLocation: `https://publito.nl/${INDEXNOW_KEY}.txt` });

    expect(await submitIndexNow({ urls, fetchImpl, env: PROD })).toEqual({ status: "niets-gewijzigd" });

    prijs = "€139";
    expect(await submitIndexNow({ urls, fetchImpl, env: PROD })).toMatchObject({ status: "gemeld", count: 1 });
    expect(posted[1].urlList).toEqual(["https://publito.nl/prijzen"]);

    store.noindex = true;
    expect(await submitIndexNow({ urls, fetchImpl, env: PROD })).toEqual({ status: "noindex" });
    expect(await submitIndexNow({ urls, fetchImpl, env: { NODE_ENV: "development" } })).toEqual({ status: "uit" });
  });

  it("bewaart niets als IndexNow een fout geeft", async () => {
    const fetchImpl = (async (url: string) =>
      url.includes("indexnow") ? new Response("", { status: 403 }) : new Response(page("x"), { status: 200 })) as typeof fetch;
    expect(await submitIndexNow({ urls: async () => ["https://publito.nl/"], fetchImpl, env: PROD })).toMatchObject({ status: "fout", httpStatus: 403 });
    expect(store.hashes).toEqual({});
  });
});

describe("llms.txt", () => {
  it("kop, samenvatting en lijsten in het llmstxt-formaat", () => {
    const txt = formatLlmsTxt({
      summary: "Backlinks op  gecontroleerde sites.",
      pages: [{ title: "Prijzen", url: "https://publito.nl/prijzen", description: "Wat het kost" }],
      english: [{ title: "Pricing", url: "https://publito.nl/en/pricing", description: "" }],
      blog: [],
    });
    expect(txt.startsWith("# Publito\n\n> Backlinks op gecontroleerde sites.\n")).toBe(true);
    expect(txt).toContain("## Pagina's\n\n- [Prijzen](https://publito.nl/prijzen): Wat het kost");
    expect(txt).toContain("## English\n\n- [Pricing](https://publito.nl/en/pricing)\n");
    expect(txt).not.toContain("## Blog");
  });
});

describe("vingerafdruk en volgorde", () => {
  it("andere volgorde van dezelfde teksten telt niet als wijziging", () => {
    const a = "<html><body><ul><li>site-a.nl</li><li>site-b.nl</li></ul></body></html>";
    const b = "<html><body><ul><li>site-b.nl</li><li>site-a.nl</li></ul></body></html>";
    expect(pageFingerprint(a)).toBe(pageFingerprint(b));
    expect(pageFingerprint(a)).not.toBe(pageFingerprint(a.replace("site-b.nl", "site-c.nl")));
  });
});
