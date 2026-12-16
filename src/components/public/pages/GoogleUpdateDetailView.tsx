import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { absoluteUrl, OG_LOCALE, PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";
import { getPublicPage, isAdminPreview, isPagePublished } from "@/lib/cms/content";
import { fillTokens } from "@/lib/cms/resolve";
import { durationDays, isIndexable, listGoogleUpdates, nameInSentence, type PublicGoogleUpdate } from "@/lib/googleUpdates";
import { prisma } from "@/lib/prisma";
import { updateEffects } from "@/lib/updatePanel";
import { ButtonLink, Eyebrow, Faq, Section, SectionTitle } from "@/components/public/ui";
import { asItems, asLink, asStr, Paragraphs } from "@/components/public/cms";
import UpdateSubscribeForm, { type SubscribeTexts } from "@/components/public/UpdateSubscribeForm";
import UpdateEffectBox from "@/components/public/UpdateEffectBox";
import UpdateWinnersLosers from "@/components/public/UpdateWinnersLosers";

// publito.nl/google-updates/<update>: één Google-update met status, uitleg,
// eigen toelichting (Admin → Google-updates), effect op het panel (als dat
// publiek staat), stappenplan, vragen en antwoorden. Teksten uit het CMS
// (pagina Google-updates, blok "Pagina per update"); per update ingevuld.
// Oudere updates zonder eigen uitleg staan op noindex (dunne pagina's).

const UI: Record<
  Locale,
  {
    running: string;
    done: string;
    announced: string;
    statusRunning: string;
    statusAnnounced: string;
    durAnnounced: string;
    statusDone: string;
    durRunning: string;
    durDone: string;
    source: string;
    all: string;
  }
> = {
  nl: {
    running: "Nog bezig",
    done: "Afgerond",
    announced: "Aangekondigd",
    statusRunning: "Google begon op {datum} met de {update}. Het uitrollen loopt nog: vandaag is dag {dagen}.",
    statusDone: "Google begon op {datum} met de {update}; het uitrollen was klaar op {einde}.",
    statusAnnounced: "Nog niet. Google kondigde de {update} aan op {datum}; het uitrollen is nog niet begonnen.",
    durAnnounced: "Het uitrollen is nog niet begonnen. Core-updates duren meestal één tot drie weken; zodra Google het einde meldt, staat het hier.",
    durRunning:
      "Hij loopt nu {dagen} dagen. De meeste updates zijn binnen één tot drie weken klaar; zodra Google het einde meldt, staat het hier.",
    durDone: "Het uitrollen duurde {dagen} dagen: van {datum} tot {einde}.",
    source: "Bron: Google Search Status Dashboard",
    all: "Alle updates",
  },
  en: {
    running: "Rolling out",
    done: "Completed",
    announced: "Announced",
    statusRunning: "Google started the {update} on {datum}. The rollout is still running: today is day {dagen}.",
    statusDone: "Google started the {update} on {datum}; the rollout was complete on {einde}.",
    statusAnnounced: "Not yet. Google announced the {update} on {datum}; the rollout hasn't started yet.",
    durAnnounced: "The rollout hasn't started yet. Core updates usually take one to three weeks; as soon as Google reports the end, you'll see it here.",
    durRunning:
      "It has been running for {dagen} days. Most updates complete within one to three weeks; as soon as Google reports the end, you'll see it here.",
    durDone: "The rollout took {dagen} days: from {datum} to {einde}.",
    source: "Source: Google Search Status Dashboard",
    all: "All updates",
  },
};

const dateFmt = (locale: Locale) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" });

const base = (locale: Locale) => PUBLIC_ROUTES.googleUpdates[locale] ?? PUBLIC_ROUTES.googleUpdates.nl;

async function findUpdate(slug: string, locale: Locale) {
  const updates = await listGoogleUpdates(locale);
  const update = updates.find((u) => u.slug === slug);
  return { update, updates };
}

/** De tokens van één update, voor de CMS-teksten. */
function tokensFor(u: PublicGoogleUpdate, locale: Locale, kindTitle: string) {
  const fmt = dateFmt(locale);
  const t = UI[locale];
  const days = u.endedAt ? durationDays(u.startedAt, u.endedAt)! : Math.max(1, Math.ceil((Date.now() - u.startedAt.getTime()) / 86_400_000));
  // "Wat is een core-update?": de soort midden in een zin met een kleine letter.
  const soort = kindTitle ? kindTitle.charAt(0).toLowerCase() + kindTitle.slice(1) : "";
  const base = { update: nameInSentence(u.name, locale), Update: u.name, datum: fmt.format(u.startedAt), einde: u.endedAt ? fmt.format(u.endedAt) : "", dagen: String(days), soort };
  return {
    ...base,
    status: fillTokens(u.announced ? t.statusAnnounced : u.endedAt ? t.statusDone : t.statusRunning, base),
    duur: fillTokens(u.announced ? t.durAnnounced : u.endedAt ? t.durDone : t.durRunning, base),
  };
}

export async function updateMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const [{ update }, page, nlLive, enLive] = await Promise.all([
    findUpdate(slug, locale),
    getPublicPage("google-updates", false, locale),
    isPagePublished("google-updates", "nl"),
    isPagePublished("google-updates", "en"),
  ]);
  if (!update || !page) return { title: { absolute: "Google-update · Publito" }, robots: { index: false } };
  const d = page.blocks.detail;
  const kinds = asItems<{ key: string; title: string }>(page.blocks.kinds.items);
  const tokens = tokensFor(update, locale, kinds.find((k) => k.key === update.kind)?.title ?? "");
  const title = fillTokens(asStr(d.seoTitle), tokens);
  const description = fillTokens(asStr(d.seoDescription), tokens);
  const canonical = absoluteUrl(`${base(locale)}/${update.slug}`);
  const languages: Record<string, string> = {};
  if (nlLive) languages.nl = absoluteUrl(`${PUBLIC_ROUTES.googleUpdates.nl}/${locale === "nl" ? update.slug : update.otherSlug}`);
  if (enLive && PUBLIC_ROUTES.googleUpdates.en)
    languages.en = absoluteUrl(`${PUBLIC_ROUTES.googleUpdates.en}/${locale === "en" ? update.slug : update.otherSlug}`);
  if (languages.nl && languages.en) languages["x-default"] = languages.nl;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical, ...(languages.nl && languages.en ? { languages } : {}) },
    robots: isIndexable(update) ? undefined : { index: false, follow: true },
    openGraph: { type: "article", siteName: "Publito", title, description, url: canonical, locale: OG_LOCALE[locale] },
  };
}

export default async function GoogleUpdateDetailView({
  slug,
  locale,
  searchParams,
}: {
  slug: string;
  locale: Locale;
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const preview = await isAdminPreview(searchParams);
  const [{ update, updates }, page, settings] = await Promise.all([
    findUpdate(slug, locale),
    getPublicPage("google-updates", preview, locale),
    prisma.siteSettings.findUnique({ where: { id: 1 }, select: { updateEffectPublic: true, updateSitesPublic: true } }).catch(() => null),
  ]);
  if (!update || !page) notFound();
  const b = page.blocks;
  const d = b.detail;
  const t = UI[locale];
  const fmt = dateFmt(locale);
  const kinds = asItems<{ key: string; title: string; text: string }>(b.kinds.items);
  const kind = kinds.find((k) => k.key === update.kind);
  const tokens = tokensFor(update, locale, kind?.title ?? "");
  const fill = (s: unknown) => fillTokens(asStr(s), tokens);
  const effect = settings?.updateEffectPublic ? (await updateEffects(updates).catch(() => new Map())).get(update.id) : undefined;
  const steps = asItems<{ title: string; text: string }>(d.steps).map((s) => ({ title: fill(s.title), text: fill(s.text) }));
  const faq = asItems<{ q: string; a: string }>(d.faq).map((f) => ({ q: fill(f.q), a: fill(f.a) }));
  const others = updates.filter((u) => u.id !== update.id && u.slug && u.kind === update.kind).slice(0, 6);
  const cta = asLink(b.cta.button);
  const url = absoluteUrl(`${base(locale)}/${update.slug}`);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: update.name,
      description: fill(d.seoDescription),
      datePublished: update.startedAt.toISOString(),
      dateModified: update.updatedAt.toISOString(),
      inLanguage: locale,
      mainEntityOfPage: url,
      author: { "@type": "Organization", name: "Publito", url: absoluteUrl("/") },
      publisher: { "@type": "Organization", name: "Publito", url: absoluteUrl("/") },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: asStr(b.header.eyebrow), item: absoluteUrl(base(locale)) },
        { "@type": "ListItem", position: 2, name: update.name, item: url },
      ],
    },
    ...(faq.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          },
        ]
      : []),
  ];

  return (
    <>
      <Section tone="mist" className="!pb-10 sm:!pb-12">
        <div className="max-w-[760px]">
          <Link href={base(locale)} className="text-[14px] font-semibold text-pub-greenDark hover:underline">
            ← {fill(d.back)}
          </Link>
          <div className="mt-5">
            <Eyebrow>{kind?.title ?? asStr(b.header.eyebrow)}</Eyebrow>
          </div>
          <h1 className="mt-3 font-display text-[38px] leading-[1.05] tracking-[-.035em] text-pub-ink sm:text-[52px]">{update.name}</h1>
          <div
            role="status"
            className={`mt-6 flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:gap-5 ${
              update.endedAt || update.announced ? "border-pub-line bg-white" : "border-[#f5c99b] bg-[#fff7ed]"
            }`}
          >
            <span
              className={`inline-flex shrink-0 items-center gap-2 self-start rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[.06em] ${
                update.endedAt ? "bg-pub-mint text-pub-greenDark" : update.announced ? "bg-[#fef3c7] text-[#92400e]" : "bg-[#c2410c] text-white"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${update.endedAt ? "bg-pub-green" : update.announced ? "bg-[#d97706]" : "animate-pulse bg-white"}`}
                aria-hidden
              />
              {update.endedAt ? t.done : update.announced ? t.announced : t.running}
            </span>
            <p className="text-[15.5px] leading-relaxed text-pub-ink">{fill(update.endedAt ? d.done : update.announced ? d.announced : d.running)}</p>
          </div>
          <p className="mt-3 text-[13px] text-pub-soft">
            <a href={update.url} className="underline hover:text-pub-ink" rel="noopener noreferrer" target="_blank">
              {t.source}
            </a>{" "}
            · {fmt.format(update.startedAt)}
          </p>
        </div>
      </Section>

      <Section className="!pt-10">
        <div className="max-w-[760px] text-[16px] leading-relaxed text-[#374151]">
          {kind && (
            <>
              <h2 className="font-display text-[28px] tracking-[-.02em] text-pub-ink">{fill(d.meaningTitle)}</h2>
              <p className="mt-3">{kind.text}</p>
            </>
          )}
          {update.note && (
            <>
              <h2 className="mt-10 font-display text-[28px] tracking-[-.02em] text-pub-ink">{fill(d.noteTitle)}</h2>
              <div className="mt-3">
                <Paragraphs text={update.note} />
              </div>
            </>
          )}
          {effect && <UpdateEffectBox effect={effect} locale={locale} className="mt-8 text-[14.5px]" />}
          {effect && settings?.updateSitesPublic && <UpdateWinnersLosers effect={effect} locale={locale} />}
          {steps.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-[28px] tracking-[-.02em] text-pub-ink">{fill(d.stepsTitle)}</h2>
              <ol className="mt-5 grid gap-4">
                {steps.map((s, i) => (
                  <li key={i} className="flex gap-4 rounded-2xl border border-pub-line bg-white p-5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pub-mint text-[14px] font-bold text-pub-greenDark">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[16.5px] font-bold text-pub-ink">{s.title}</h3>
                      <p className="mt-1 text-[15px] text-[#4b5563]">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
        <div className="mt-12 max-w-[760px]">
          <UpdateSubscribeForm texts={b.subscribe as unknown as SubscribeTexts} locale={locale} compact />
        </div>
      </Section>

      {faq.length > 0 && (
        <Section tone="mist">
          <div className="text-center">
            <SectionTitle>{fill(d.faqTitle)}</SectionTitle>
          </div>
          <Faq items={faq} />
        </Section>
      )}

      {others.length > 0 && (
        <Section>
          <h2 className="font-display text-[28px] tracking-[-.02em] text-pub-ink">{fill(d.moreTitle)}</h2>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {others.map((o) => (
              <li key={o.id}>
                <Link
                  href={`${base(locale)}/${o.slug}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-pub-line bg-white px-4 py-3 text-[15px] font-semibold text-pub-ink hover:border-pub-green"
                >
                  <span className="min-w-0">{o.name}</span>
                  <span className="shrink-0 text-[13px] font-normal text-pub-soft">{fmt.format(o.startedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5">
            <Link href={base(locale)} className="text-[14.5px] font-semibold text-pub-greenDark hover:underline">
              {t.all} →
            </Link>
          </p>
        </Section>
      )}

      <Section tone="mist">
        <div className="mx-auto max-w-[720px] text-center">
          <SectionTitle>{asStr(b.cta.title)}</SectionTitle>
          <p className="mt-4 text-[17px] leading-relaxed text-[#374151]">{asStr(b.cta.text)}</p>
          <ButtonLink href={cta.href} className="mt-7">
            {cta.label}
          </ButtonLink>
        </div>
      </Section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
