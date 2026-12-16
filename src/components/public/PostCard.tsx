import Link from "next/link";
import type { PostSummary } from "@/lib/cms/blogContent";
import { PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";

export const fmtDate = (iso: string | null, locale: Locale = "nl") =>
  iso ? new Date(iso).toLocaleDateString(locale === "en" ? "en-GB" : "nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }) : "";

/** Adres van een bericht in zijn eigen taal: /blog/… of /en/blog/…. */
export const postPath = (slug: string, locale: Locale = "nl") => `${PUBLIC_ROUTES.blog[locale]}/${slug}`;

export default function PostCard({ post, featured = false }: { post: PostSummary; featured?: boolean }) {
  const locale = post.locale;
  const href = postPath(post.slug, locale);
  return (
    <article className={`group overflow-hidden rounded-2xl border border-pub-line bg-white transition hover:border-pub-green ${featured ? "sm:col-span-2 lg:col-span-3 lg:grid lg:grid-cols-2" : ""}`}>
      <Link href={href} className="block">
        <div className={`bg-pub-mist ${featured ? "aspect-[16/10] lg:h-full lg:aspect-auto" : "aspect-[16/10]"}`}>
          {post.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.image.url} alt={post.image.alt} className="h-full w-full object-cover" loading={featured ? "eager" : "lazy"} />
          ) : (
            <div className="grid h-full place-items-center font-display text-[64px] text-pub-line">P</div>
          )}
        </div>
      </Link>
      <div className={`p-6 ${featured ? "lg:p-10" : ""}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-semibold uppercase tracking-[.06em] text-pub-green">
          {/* Categorieën hebben Nederlandse namen: alleen op de Nederlandse blog. */}
          {locale === "nl" &&
            post.categories.slice(0, 2).map((c) => (
              <Link key={c.slug} href={`/blog?categorie=${encodeURIComponent(c.slug)}`} className="hover:underline">
                {c.name}
              </Link>
            ))}
          <span className="font-normal normal-case tracking-normal text-pub-soft">
            {fmtDate(post.publishedAt, locale)} · {post.readingMinutes} min
          </span>
        </div>
        <h2 className={`mt-3 font-display font-extrabold leading-[1.12] tracking-[-.025em] text-pub-ink ${featured ? "text-[30px] sm:text-[36px]" : "text-[22px]"}`}>
          <Link href={href} className="group-hover:text-pub-green">
            {post.title}
          </Link>
        </h2>
        <p className={`mt-3 leading-relaxed text-[#4b5563] ${featured ? "text-[16.5px]" : "text-[15px]"}`}>{post.excerpt}</p>
        <Link href={href} className="mt-4 inline-block text-[14px] font-semibold text-pub-green hover:underline">
          {locale === "en" ? "Read more →" : "Lees verder →"}
        </Link>
      </div>
    </article>
  );
}
