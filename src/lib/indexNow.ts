import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getNoindexEnabled } from "@/lib/siteSettings";
import { SITE_URL } from "@/lib/i18n/locale";

// IndexNow (https://www.indexnow.org): de site meldt zelf welke pagina's nieuw,
// gewijzigd of verdwenen zijn bij Bing, Yandex, Seznam, Naver en Yep (niet
// Google). Bing voedt ook het zoeken van ChatGPT. Gratis, zonder account.
//
// Werking: na het opstarten (90 s) en daarna elk uur wordt elke URL uit de
// sitemap opgehaald en een vingerafdruk van de zichtbare tekst gemaakt (geen
// scripts of bestandsnamen van de build, zodat een deploy zonder
// tekstwijziging niets meldt). Alleen URL's die nieuw zijn, anders zijn of uit
// de sitemap verdwenen, gaan naar IndexNow. Bij 200/202 worden de
// vingerafdrukken bewaard (SiteSettings.indexNowHashes).
//
// Alleen in productie op publito.nl, niet zolang de site op noindex staat
// (Admin → Instellingen), en uit te zetten met de omgevingsvariabele
// INDEXNOW=uit.

export const INDEXNOW_KEY = "e7f51938b199318010f79d9d09e41915";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const UA = "PublitoIndexNow/1.0 (+https://publito.nl)";

export function indexNowEnabled(env: Record<string, string | undefined> = process.env): boolean {
  if (env.INDEXNOW === "uit" || env.INDEXNOW === "off") return false;
  return env.NODE_ENV === "production" && (env.NEXTAUTH_URL ?? "").includes("publito.nl");
}

/**
 * Vingerafdruk van wat een bezoeker leest: titel, omschrijving en tekst.
 * De tekststukken worden gesorteerd, omdat sommige pagina's (bv. /prijzen)
 * voorbeeldsites in wisselende volgorde tonen; een andere volgorde is geen
 * wijziging, een andere tekst wel. Getest: 10× ophalen per pagina geeft
 * dezelfde vingerafdruk.
 */
export function pageFingerprint(html: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const description = html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? "";
  const pieces = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<template[\s\S]*?<\/template>/gi, " ")
    // Next stuurt de titel soms later mee, dan staat hij in de body: die telt
    // hierboven al apart mee.
    .replace(/<title[\s\S]*?<\/title>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .split("\n")
    .map((t) => t.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .sort();
  return createHash("sha256").update([title, description, ...pieces].join("\n")).digest("hex").slice(0, 32);
}

/** Welke URL's gemeld moeten worden: nieuw, gewijzigd of verdwenen. */
export function changedUrls(previous: Record<string, string>, current: Record<string, string>): string[] {
  const changed = Object.keys(current).filter((u) => previous[u] !== current[u]);
  const removed = Object.keys(previous).filter((u) => !(u in current));
  return [...changed, ...removed];
}

export type IndexNowResult =
  | { status: "uit" | "noindex" | "niets-gewijzigd" }
  | { status: "gemeld"; count: number; httpStatus: number }
  | { status: "fout"; count: number; httpStatus?: number; error?: string };

export async function submitIndexNow(
  deps: {
    urls?: () => Promise<string[]>;
    fetchImpl?: typeof fetch;
    env?: Record<string, string | undefined>;
  } = {}
): Promise<IndexNowResult> {
  const env = deps.env ?? process.env;
  if (!indexNowEnabled(env)) return { status: "uit" };
  if (await getNoindexEnabled()) return { status: "noindex" };
  const doFetch = deps.fetchImpl ?? fetch;

  const urls = deps.urls ? await deps.urls() : (await (await import("@/app/sitemap")).default()).map((e) => e.url);
  const current: Record<string, string> = {};
  for (const url of urls) {
    try {
      const res = await doFetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(20_000) });
      // Een pagina die even niet laadt, slaan we over (volgende ronde opnieuw).
      if (res.ok) current[url] = pageFingerprint(await res.text());
    } catch {
      // idem
    }
  }

  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 }, select: { indexNowHashes: true } });
  const previous = (settings?.indexNowHashes ?? {}) as Record<string, string>;
  // Wat deze ronde niet laadde, houdt zijn oude vingerafdruk (geen valse "verdwenen").
  for (const url of urls) if (!(url in current) && url in previous) current[url] = previous[url];
  const urlList = changedUrls(previous, current);
  if (urlList.length === 0) return { status: "niets-gewijzigd" };

  const host = new URL(SITE_URL).host;
  let res: Response;
  try {
    res = await doFetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8", "User-Agent": UA },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: urlList.slice(0, 10_000) }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (err) {
    return { status: "fout", count: urlList.length, error: String(err) };
  }
  if (res.status !== 200 && res.status !== 202) return { status: "fout", count: urlList.length, httpStatus: res.status };

  await prisma.siteSettings.upsert({
    where: { id: 1 },
    create: { id: 1, indexNowHashes: current },
    update: { indexNowHashes: current },
  });
  return { status: "gemeld", count: urlList.length, httpStatus: res.status };
}

/** Voor de achtergrondtaak: melden en het resultaat in de logs zetten. */
export async function runIndexNow(): Promise<void> {
  const result = await submitIndexNow().catch((err) => ({ status: "fout" as const, count: 0, error: String(err) }));
  if (result.status === "gemeld") console.log(`IndexNow: ${result.count} gemeld, status ${result.httpStatus}`);
  else if (result.status === "fout") console.error("IndexNow mislukt", result);
}
