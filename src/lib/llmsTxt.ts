import type { PrismaClient } from "@prisma/client";
import { CMS_SLUGS, type CmsSlug } from "@/lib/cms/pages";
import { getPageSeo, isPagePublished } from "@/lib/cms/content";
import { absoluteUrl, CMS_ROUTE, PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";

// De inhoud van /llms.txt (llmstxt.org). Titels en omschrijvingen komen uit
// de SEO-velden van het CMS en de blog, zodat ze altijd kloppen met de site;
// alleen pagina's die online staan (dezelfde regels als de sitemap).

export type LlmsEntry = { title: string; url: string; description: string };

const clean = (s: string) => s.replace(/\s+/g, " ").trim();

export function formatLlmsTxt({
  summary,
  pages,
  english,
  blog,
}: {
  summary: string;
  pages: LlmsEntry[];
  english: LlmsEntry[];
  blog: LlmsEntry[];
}): string {
  const line = (e: LlmsEntry) => `- [${clean(e.title)}](${e.url})${e.description ? `: ${clean(e.description)}` : ""}`;
  const parts = [
    "# Publito",
    "",
    `> ${clean(summary)}`,
    "",
    "Publito (publito.nl) is een Nederlandse marktplaats voor linkbuilding: blogartikelen en homepage-links op gecontroleerde websites, te bestellen via het platform op mijn.publito.nl.",
    "",
    "## Pagina's",
    "",
    ...pages.map(line),
  ];
  if (english.length) parts.push("", "## English", "", ...english.map(line));
  if (blog.length) parts.push("", "## Blog", "", ...blog.map(line));
  return parts.join("\n") + "\n";
}

export async function buildLlmsTxt(prisma: PrismaClient): Promise<string> {
  const pages: LlmsEntry[] = [];
  const english: LlmsEntry[] = [];
  let summary = "";
  for (const slug of CMS_SLUGS as CmsSlug[]) {
    const route = PUBLIC_ROUTES[CMS_ROUTE[slug]] as Record<Locale, string | null>;
    for (const locale of ["nl", "en"] as Locale[]) {
      const path = route[locale];
      if (!path || !(await isPagePublished(slug, locale))) continue;
      const seo = await getPageSeo(slug, locale);
      const entry = { title: seo.title, url: absoluteUrl(path), description: seo.description };
      if (locale === "nl" && slug === "home") summary = seo.description;
      (locale === "nl" ? pages : english).push(entry);
    }
  }
  const posts = await prisma.blogPost
    .findMany({
      where: { status: "published", publishedAt: { lte: new Date() } },
      select: { slug: true, locale: true, title: true, seoTitle: true, excerpt: true, seoDescription: true },
      orderBy: { publishedAt: "desc" },
    })
    .catch(() => []);
  // Nederlandse berichten onder "Blog", Engelse bij de Engelse pagina's.
  const entry = (p: (typeof posts)[number]) => ({
    title: p.seoTitle || p.title,
    url: absoluteUrl(`${PUBLIC_ROUTES.blog[p.locale === "en" ? "en" : "nl"]}/${p.slug}`),
    description: p.seoDescription || p.excerpt,
  });
  const blog = posts.filter((p) => p.locale !== "en").map(entry);
  if (await isPagePublished("blog", "en")) english.push(...posts.filter((p) => p.locale === "en").map(entry));
  return formatLlmsTxt({ summary: summary || "Linkbuilding via een marktplaats met gecontroleerde Nederlandse websites.", pages, english, blog });
}
