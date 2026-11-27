import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { CMS_SLUGS } from "@/lib/cms/pages";
import { isPagePublished } from "@/lib/cms/content";
import { absoluteUrl, CMS_ROUTE, HTML_LANG, LOCALES, PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";

// Per verzoek opbouwen (pagina's kunnen online/offline gaan, berichten erbij
// komen), net als robots.txt.
export const dynamic = "force-dynamic";

// De sitemap van publito.nl: elke publieke pagina in elke taal waarin ze
// online staat, met de andere taal als alternatief (hreflang), plus alle
// gepubliceerde blogberichten (alleen Nederlands). Altijd absolute URL's op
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

  const posts = await prisma.blogPost
    .findMany({
      where: { status: "published", publishedAt: { lte: new Date() } },
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: "desc" },
    })
    .catch(() => [] as { slug: string; updatedAt: Date }[]);
  for (const p of posts) {
    entries.push({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.updatedAt, changeFrequency: "monthly", priority: 0.6 });
  }

  return entries;
}
