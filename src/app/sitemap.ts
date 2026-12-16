import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { CMS_SLUGS } from "@/lib/cms/pages";
import { isPagePublished } from "@/lib/cms/content";
import { absoluteUrl, CMS_ROUTE, HTML_LANG, LOCALES, PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";
import { isIndexable, listGoogleUpdates } from "@/lib/googleUpdates";

// Per verzoek opbouwen (pagina's kunnen online/offline gaan, berichten erbij
// komen), net als robots.txt.
export const dynamic = "force-dynamic";

// De sitemap van publito.nl: elke publieke pagina in elke taal waarin ze
// online staat, met de andere taal als alternatief (hreflang), plus alle
// gepubliceerde blogberichten (Nederlands op /blog, Engels op /en/blog, met
// hreflang tussen een vertaling en haar origineel). Altijd absolute URL's op
// publito.nl, ook als de sitemap via mijn.publito.nl wordt opgevraagd.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const slug of CMS_SLUGS) {
    const route = PUBLIC_ROUTES[CMS_ROUTE[slug]] as Record<Locale, string | null>;
    const live: Record<Locale, boolean> = { nl: false, en: false };
    for (const l of LOCALES) live[l] = Boolean(route[l]) && (await isPagePublished(slug, l));
    const languages: Record<string, string> = {};
    for (const l of LOCALES) if (live[l]) languages[HTML_LANG[l]] = absoluteUrl(route[l]!);
    const both = Object.keys(languages).length > 1;
    if (both && live.nl) languages["x-default"] = absoluteUrl(route.nl!);
    for (const l of LOCALES) {
      if (!live[l]) continue;
      entries.push({
        url: absoluteUrl(route[l]!),
        changeFrequency: slug === "home" || slug === "blog" ? "weekly" : "monthly",
        priority: slug === "home" ? 1 : slug === "privacy" || slug === "voorwaarden" ? 0.2 : 0.7,
        ...(both ? { alternates: { languages } } : {}),
      });
    }
  }

  type PostRow = { id: string; slug: string; locale: string; translationOfId: string | null; updatedAt: Date };
  const posts = await prisma.blogPost
    .findMany({
      where: { status: "published", publishedAt: { lte: new Date() } },
      select: { id: true, slug: true, locale: true, translationOfId: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    })
    .catch(() => [] as PostRow[]);
  const blogLive: Record<Locale, boolean> = { nl: await isPagePublished("blog", "nl"), en: await isPagePublished("blog", "en") };
  const postUrl = (p: PostRow) => absoluteUrl(`${PUBLIC_ROUTES.blog[p.locale === "en" ? "en" : "nl"]}/${p.slug}`);
  const nlById = new Map(posts.filter((p) => p.locale !== "en").map((p) => [p.id, p]));
  const enByOriginal = new Map(posts.filter((p) => p.locale === "en" && p.translationOfId).map((p) => [p.translationOfId!, p]));
  for (const p of posts) {
    const en = p.locale === "en";
    // Een Engels bericht alleen zolang de Engelse blog online staat.
    if (en && !blogLive.en) continue;
    const nl = en ? (p.translationOfId ? nlById.get(p.translationOfId) : undefined) : p;
    const enPost = en ? p : enByOriginal.get(p.id);
    const languages = nl && enPost && blogLive.en ? { nl: postUrl(nl), en: postUrl(enPost), "x-default": postUrl(nl) } : undefined;
    entries.push({ url: postUrl(p), lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.6, ...(languages ? { alternates: { languages } } : {}) });
  }

  // Een pagina per Google-update (alleen recente of toegelichte, zie
  // isIndexable), in elke taal waarin de pagina Google-updates online staat.
  const guLive: Record<Locale, boolean> = {
    nl: await isPagePublished("google-updates", "nl"),
    en: Boolean(PUBLIC_ROUTES.googleUpdates.en) && (await isPagePublished("google-updates", "en")),
  };
  const [guNl, guEn] = await Promise.all([listGoogleUpdates("nl"), listGoogleUpdates("en")]);
  const enById = new Map(guEn.map((u) => [u.id, u]));
  for (const u of guNl) {
    if (!u.slug || !isIndexable(u)) continue;
    const en = enById.get(u.id);
    const urls: Partial<Record<Locale, string>> = {};
    if (guLive.nl) urls.nl = absoluteUrl(`${PUBLIC_ROUTES.googleUpdates.nl}/${u.slug}`);
    if (guLive.en && en?.slug) urls.en = absoluteUrl(`${PUBLIC_ROUTES.googleUpdates.en}/${en.slug}`);
    const both = Boolean(urls.nl && urls.en);
    const languages = both ? { nl: urls.nl!, en: urls.en!, "x-default": urls.nl! } : undefined;
    for (const l of LOCALES) {
      const url = urls[l];
      if (!url) continue;
      entries.push({ url, lastModified: u.updatedAt, changeFrequency: u.endedAt ? "monthly" : "daily", priority: 0.6, ...(languages ? { alternates: { languages } } : {}) });
    }
  }

  return entries;
}
