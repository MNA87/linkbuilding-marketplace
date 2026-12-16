import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminPreview, isPagePublished } from "@/lib/cms/content";
import { getPublishedPost, imagesForBlocks, relatedPosts, translationSlugs } from "@/lib/cms/blogContent";
import { absoluteUrl, OG_LOCALE, PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";
import { Section } from "@/components/public/ui";
import BlogBlocks from "@/components/public/BlogBlocks";
import PostCard, { fmtDate, postPath } from "@/components/public/PostCard";
import PreviewBridge from "@/components/public/PreviewBridge";

// Eén blogbericht, voor publito.nl/blog/… (Nederlands) en /en/blog/…
// (Engels). Een bericht staat alleen onder het adres van zijn eigen taal; een
// Engelse vertaling (translationOfId) en het Nederlandse origineel krijgen
// hreflang naar elkaar.

const T = {
  nl: { notFound: "Bericht niet gevonden", crumbs: "Kruimelpad", read: "min lezen", draft: "Concept · voorbeeld", more: "Lees ook" },
  en: { notFound: "Article not found", crumbs: "Breadcrumb", read: "min read", draft: "Draft · preview", more: "More articles" },
};

export async function postMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const post = await getPublishedPost(slug, false, locale);
  if (!post) return { title: T[locale].notFound };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const own = postPath(post.slug, locale);
  const otherLocale: Locale = locale === "en" ? "nl" : "en";
  const [other, otherLive] = await Promise.all([translationSlugs(post), isPagePublished("blog", otherLocale)]);
  const languages: Record<string, string> = {};
  if (other[otherLocale] && otherLive) {
    const nl = locale === "nl" ? post.slug : other.nl!;
    const en = locale === "en" ? post.slug : other.en!;
    languages.nl = absoluteUrl(postPath(nl, "nl"));
    languages.en = absoluteUrl(postPath(en, "en"));
    languages["x-default"] = languages.nl;
  }
  return {
    title: { absolute: title.includes("Publito") ? title : `${title} · Publito` },
    description,
    alternates: { canonical: absoluteUrl(own), ...(Object.keys(languages).length ? { languages } : {}) },
    openGraph: {
      type: "article",
      url: own,
      locale: OG_LOCALE[locale],
      title,
      description,
      publishedTime: post.publishedAt ?? undefined,
      authors: post.authorName ? [post.authorName] : undefined,
      images: post.image ? [{ url: post.image.url, alt: post.image.alt }] : undefined,
    },
  };
}

type Props = { slug: string; locale: Locale; searchParams: Record<string, string | string[] | undefined> };

export default async function BlogPostView({ slug, locale, searchParams }: Props) {
  const t = T[locale];
  const preview = await isAdminPreview(searchParams);
  const post = await getPublishedPost(slug, preview, locale);
  if (!post) notFound();
  const [images, related] = await Promise.all([imagesForBlocks(post.content), relatedPosts(slug, 3, locale)]);
  const blogHome = PUBLIC_ROUTES.blog[locale];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    inLanguage: locale,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    author: post.authorName ? { "@type": "Person", name: post.authorName } : { "@type": "Organization", name: "Publito" },
    publisher: { "@type": "Organization", name: "Publito" },
    image: post.image ? [post.image.url] : undefined,
    mainEntityOfPage: postPath(post.slug, locale),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Section tone="mist" className="!pb-10 sm:!pb-12">
        <div className="mx-auto max-w-[760px]">
          <nav className="text-[13px] text-pub-soft" aria-label={t.crumbs}>
            <Link href={blogHome} className="hover:text-pub-green">
              Blog
            </Link>
            {/* Categorieën hebben Nederlandse namen: alleen op de Nederlandse blog. */}
            {locale === "nl" && post.categories[0] && (
              <>
                <span className="mx-2">/</span>
                <Link href={`/blog?categorie=${encodeURIComponent(post.categories[0].slug)}`} className="hover:text-pub-green">
                  {post.categories[0].name}
                </Link>
              </>
            )}
          </nav>
          <h1 className="mt-4 font-display text-[36px] leading-[1.06] tracking-[-.035em] text-pub-ink sm:text-[48px]">{post.title}</h1>
          {post.excerpt && <p className="mt-5 text-[18px] leading-relaxed text-[#374151] sm:text-[20px]">{post.excerpt}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-pub-soft">
            {post.authorName && <span className="font-semibold text-pub-ink">{post.authorName}</span>}
            {post.authorName && <span>·</span>}
            <time dateTime={post.publishedAt ?? undefined}>{fmtDate(post.publishedAt, locale)}</time>
            <span>·</span>
            <span>
              {post.readingMinutes} {t.read}
            </span>
            {preview && post.status !== "published" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{t.draft}</span>}
          </div>
        </div>
      </Section>

      <Section className="!pt-10">
        <div className="mx-auto max-w-[760px]">
          {post.image && (
            // Met een staande versie voor telefoons (bv. een grafiek) kiest de
            // browser die onder 640px; anders overal de gewone afbeelding.
            <picture>
              {post.imageMobile && <source media="(max-width: 639px)" srcSet={post.imageMobile.url} width={post.imageMobile.width ?? undefined} height={post.imageMobile.height ?? undefined} />}
              <img src={post.image.url} alt={post.image.alt} width={post.image.width ?? undefined} height={post.image.height ?? undefined} className="mb-10 h-auto w-full rounded-2xl border border-pub-line" />
            </picture>
          )}
          <BlogBlocks blocks={post.content} images={images} />
        </div>
      </Section>

      {related.length > 0 && (
        <Section tone="mist">
          <h2 className="font-display text-[26px] font-extrabold tracking-[-.02em] text-pub-ink">{t.more}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </Section>
      )}
      {preview && <PreviewBridge />}
    </>
  );
}
