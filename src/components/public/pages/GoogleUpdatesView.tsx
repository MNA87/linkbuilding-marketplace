import Link from "next/link";
import { notFound } from "next/navigation";
import { PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";
import { getPublicPage, isAdminPreview } from "@/lib/cms/content";
import { fillTokens } from "@/lib/cms/resolve";
import { durationDays, listGoogleUpdates, STATUS_URL, UPDATE_KINDS, type PublicGoogleUpdate, type UpdateKind } from "@/lib/googleUpdates";
import { ButtonLink, Eyebrow, Faq, Section, SectionTitle } from "@/components/public/ui";
import { Blocks, asItems, asLink, asStr } from "@/components/public/cms";
import { prisma } from "@/lib/prisma";
import { updateEffects, type UpdateEffect } from "@/lib/updatePanel";

// publito.nl/google-updates: alle Google-updates op een rij, met een melding
// als er nu een update uitrolt. Teksten uit het CMS (pages.ts / pages.en.ts);
// de updates zelf uit de database (src/lib/googleUpdates.ts, elk uur
// bijgewerkt). Filteren per soort met ?soort=core (canonical blijft de pagina).

const UI: Record<
  Locale,
  {
    all: string;
    filter: string;
    started: string;
    ended: string;
    running: string;
    day: string;
    days: string;
    atGoogle: string;
    meaning: string;
    count: (n: number) => string;
    effectTitle: (n: number) => string;
    effectLine: (e: UpdateEffect, pct: (x: number) => string) => string;
    effectNiches: (best: string, worst: string) => string;
    effectOverlap: (names: string) => string;
    effectSource: string;
    median: string;
  }
> = {
  nl: {
    all: "Alles",
    filter: "Filter op soort update",
    started: "Gestart",
    ended: "Afgerond",
    running: "Nog bezig",
    day: "dag",
    days: "dagen",
    atGoogle: "Bekijk bij Google",
    meaning: "Wat betekent dit?",
    count: (n) => (n === 1 ? "1 update" : `${n} updates`),
    effectTitle: (n) => `Effect op ${n} Nederlandse sites`,
    effectLine: (e, pct) =>
      `${e.down} daalden, ${e.up} stegen en ${e.flat} bleven gelijk (binnen 5%). De middelste site: ${pct(e.median)}.`,
    effectNiches: (best, worst) => `Beste niche: ${best}. Zwakste niche: ${worst}.`,
    effectOverlap: (names) => `Let op: in dezelfde periode liep ook de ${names}, dus niet alles komt door deze update.`,
    effectSource:
      "Gemeten: de week vóór de start tegenover de eerste week na het einde, bij een vast panel Nederlandse sites in verschillende niches. Data: Ahrefs (geschat verkeer uit Google NL).",
    median: "mediaan",
  },
  en: {
    all: "All",
    filter: "Filter by type of update",
    started: "Started",
    ended: "Completed",
    running: "Still rolling out",
    day: "day",
    days: "days",
    atGoogle: "View at Google",
    meaning: "What does this mean?",
    count: (n) => (n === 1 ? "1 update" : `${n} updates`),
    effectTitle: (n) => `Effect on ${n} Dutch sites`,
    effectLine: (e, pct) => `${e.down} dropped, ${e.up} rose and ${e.flat} stayed level (within 5%). The median site: ${pct(e.median)}.`,
    effectNiches: (best, worst) => `Best niche: ${best}. Weakest niche: ${worst}.`,
    effectOverlap: (names) => `Note: the ${names} ran in the same period, so not everything is down to this update.`,
    effectSource:
      "Measured: the week before the start versus the first week after the end, on a fixed panel of Dutch sites across niches. Data: Ahrefs (estimated traffic from Google NL).",
    median: "median",
  },
};

// Nichenamen van het panel (src/lib/updatePanel.ts) in het Engels.
const NICHE_EN: Record<string, string> = {
  "Wonen & klussen": "Home & DIY",
  Financiën: "Finance",
  Reizen: "Travel",
  Gezondheid: "Health",
  Tech: "Tech",
  "Eten & recepten": "Food & recipes",
  Auto: "Cars",
  "Ouders & lifestyle": "Parenting & lifestyle",
  "Webshops & vergelijkers": "Web shops & comparison",
  "Werk & onderwijs": "Jobs & education",
  Naslag: "Reference",
  Sport: "Sport",
  "Duurzaam & dieren": "Sustainability & animals",
  Marketing: "Marketing",
};

const KIND_STYLE: Record<UpdateKind, string> = {
  core: "bg-pub-ink text-white",
  spam: "bg-[#fde8e4] text-[#9a3412]",
  "link-spam": "bg-[#fde8e4] text-[#9a3412]",
  "helpful-content": "bg-pub-mint text-pub-greenDark",
  reviews: "bg-pub-mint text-pub-greenDark",
  discover: "bg-pub-stone text-pub-ink",
  "page-experience": "bg-pub-stone text-pub-ink",
  issue: "bg-[#fef3c7] text-[#92400e]",
  other: "bg-pub-stone text-pub-ink",
};

const dateFmt = (locale: Locale) =>
  new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "nl-NL", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Amsterdam" });

export default async function GoogleUpdatesView({
  searchParams,
  locale,
}: {
  searchParams: Record<string, string | string[] | undefined>;
  locale: Locale;
}) {
  const preview = await isAdminPreview(searchParams);
  const [page, updates, settings] = await Promise.all([
    getPublicPage("google-updates", preview, locale),
    listGoogleUpdates(locale),
    prisma.siteSettings.findUnique({ where: { id: 1 }, select: { updateEffectPublic: true } }).catch(() => null),
  ]);
  if (!page) notFound();
  // Effect op het panel: alleen als dat in Admin publiek is gezet.
  const effects = settings?.updateEffectPublic ? await updateEffects(updates).catch(() => new Map<string, UpdateEffect>()) : new Map<string, UpdateEffect>();
  const pct = (x: number) =>
    `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x * 100).toLocaleString(locale === "en" ? "en-GB" : "nl-NL", { maximumFractionDigits: 1 })}%`;
  const niche = (n: string) => (locale === "en" ? NICHE_EN[n] ?? n : n);
  const b = page.blocks;
  const t = UI[locale];
  const fmt = dateFmt(locale);
  const base = PUBLIC_ROUTES.googleUpdates[locale] ?? PUBLIC_ROUTES.googleUpdates.nl;

  const kinds = asItems<{ key: string; title: string; text: string }>(b.kinds.items);
  const kindInfo = new Map(kinds.map((k) => [k.key, k]));
  const kindTitle = (k: UpdateKind) => kindInfo.get(k)?.title || k;

  const wanted = typeof searchParams.soort === "string" ? searchParams.soort : "";
  const filter = (UPDATE_KINDS as readonly string[]).includes(wanted) ? (wanted as UpdateKind) : null;
  const shown = filter ? updates.filter((u) => u.kind === filter) : updates;
  const counts = new Map<UpdateKind, number>();
  for (const u of updates) counts.set(u.kind, (counts.get(u.kind) ?? 0) + 1);
  const chips = UPDATE_KINDS.filter((k) => counts.has(k));

  // Is er nu een update bezig? Storingen tellen niet als update.
  const now = new Date();
  const active = updates.find((u) => !u.endedAt && u.kind !== "issue");
  const lastDone = updates.find((u) => u.endedAt && u.kind !== "issue");
  const status = active
    ? {
        on: true,
        label: asStr(b.status.activeLabel),
        text: fillTokens(asStr(b.status.activeText), {
          update: active.name,
          datum: fmt.format(active.startedAt),
          dagen: String(Math.max(1, Math.ceil((now.getTime() - active.startedAt.getTime()) / 86_400_000))),
        }),
      }
    : lastDone
      ? {
          on: false,
          label: asStr(b.status.calmLabel),
          text: fillTokens(asStr(b.status.calmText), { update: lastDone.name, datum: fmt.format(lastDone.endedAt!) }),
        }
      : null;

  const byYear = new Map<string, PublicGoogleUpdate[]>();
  for (const u of shown) {
    const y = String(u.startedAt.getUTCFullYear());
    byYear.set(y, [...(byYear.get(y) ?? []), u]);
  }

  const faqItems = asItems<{ q: string; a: string }>(b.faq.items);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const cta = asLink(b.cta.button);

  const chip = (active: boolean) =>
    `rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
      active ? "border-pub-ink bg-pub-ink text-white" : "border-pub-line bg-white text-pub-ink hover:border-pub-green"
    }`;

  return (
    <>
      <Blocks
        page={page}
        preview={preview}
        render={{
          header: () => (
            <Section tone="mist" className="!pb-10 sm:!pb-12">
              <div className="max-w-[760px]">
                <Eyebrow>{asStr(b.header.eyebrow)}</Eyebrow>
                <h1 className="mt-3 font-display text-[40px] leading-[1.04] tracking-[-.035em] text-pub-ink sm:text-[54px]">
                  {asStr(b.header.title)}
                </h1>
                <p className="mt-5 text-[17px] leading-relaxed text-[#374151] sm:text-[18px]">{asStr(b.header.intro)}</p>
              </div>
            </Section>
          ),
          status: () =>
            status ? (
              <Section className="!pb-0 !pt-10">
                <div
                  role="status"
                  className={`flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:gap-5 sm:p-6 ${
                    status.on ? "border-[#f5c99b] bg-[#fff7ed]" : "border-pub-line bg-white"
                  }`}
                >
                  <span
                    className={`inline-flex shrink-0 items-center gap-2 self-start rounded-full px-3 py-1 text-[12px] font-bold uppercase tracking-[.06em] ${
                      status.on ? "bg-[#c2410c] text-white" : "bg-pub-mint text-pub-greenDark"
                    }`}
                  >
                    <span className={`h-2 w-2 rounded-full ${status.on ? "animate-pulse bg-white" : "bg-pub-green"}`} aria-hidden />
                    {status.label}
                  </span>
                  <p className="text-[15.5px] leading-relaxed text-pub-ink">{status.text}</p>
                </div>
              </Section>
            ) : null,
          list: () => (
            <Section className="!pt-10">
              <Eyebrow>{asStr(b.list.eyebrow)}</Eyebrow>
              <SectionTitle>{asStr(b.list.title)}</SectionTitle>
              {chips.length > 1 && (
                <nav className="mt-7 flex flex-wrap gap-2" aria-label={t.filter}>
                  <Link href={base} className={chip(!filter)} scroll={false}>
                    {t.all} <span className="opacity-60">{updates.length}</span>
                  </Link>
                  {chips.map((k) => (
                    <Link key={k} href={`${base}?soort=${k}`} className={chip(filter === k)} scroll={false}>
                      {kindTitle(k)} <span className="opacity-60">{counts.get(k)}</span>
                    </Link>
                  ))}
                </nav>
              )}

              <div className="mt-8 grid gap-10">
                {Array.from(byYear).map(([year, list]) => (
                  <section key={year} aria-labelledby={`jaar-${year}`}>
                    <div className="flex items-baseline justify-between border-b border-pub-line pb-2">
                      <h3 id={`jaar-${year}`} className="font-display text-[26px] tracking-[-.02em] text-pub-ink">
                        {year}
                      </h3>
                      <span className="text-[13px] text-pub-soft">{t.count(list.length)}</span>
                    </div>
                    <ol className="mt-3 grid gap-2.5">
                      {list.map((u) => {
                        const days = durationDays(u.startedAt, u.endedAt);
                        const explain = u.note || kindInfo.get(u.kind)?.text || "";
                        const effect = effects.get(u.id);
                        return (
                          <li key={u.id} className="rounded-xl border border-pub-line bg-white">
                            <details className="group px-4 py-3.5 sm:px-5">
                              <summary className="flex cursor-pointer list-none flex-col gap-2 sm:flex-row sm:items-center sm:gap-4 [&::-webkit-details-marker]:hidden">
                                <span className={`self-start rounded-full px-2.5 py-0.5 text-[11.5px] font-bold sm:self-auto ${KIND_STYLE[u.kind]}`}>
                                  {kindTitle(u.kind)}
                                </span>
                                <span className="min-w-0 flex-1 text-[15.5px] font-semibold text-pub-ink">{u.name}</span>
                                <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[#4b5563]">
                                  <span>
                                    <span className="text-pub-soft">{t.started}</span> {fmt.format(u.startedAt)}
                                  </span>
                                  {u.endedAt ? (
                                    <span>
                                      <span className="text-pub-soft">{t.ended}</span> {fmt.format(u.endedAt)}
                                      {days !== null && (
                                        <span className="ml-1.5 rounded bg-pub-mist px-1.5 py-0.5 text-[12px] font-semibold text-pub-ink">
                                          {days} {days === 1 ? t.day : t.days}
                                        </span>
                                      )}
                                    </span>
                                  ) : (
                                    <span className="font-semibold text-[#c2410c]">{t.running}</span>
                                  )}
                                  {effect && (
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[12px] font-semibold ${
                                        effect.median < -0.05 ? "bg-[#fde8e4] text-[#9a3412]" : effect.median > 0.05 ? "bg-pub-mint text-pub-greenDark" : "bg-pub-mist text-pub-ink"
                                      }`}
                                    >
                                      {t.median} {pct(effect.median)}
                                    </span>
                                  )}
                                </span>
                                <span className="hidden text-lg font-extrabold text-pub-green group-open:hidden sm:inline" aria-hidden>
                                  +
                                </span>
                                <span className="hidden text-lg font-extrabold text-pub-green sm:group-open:inline" aria-hidden>
                                  –
                                </span>
                              </summary>
                              <div className="mt-3 border-t border-pub-line pt-3 text-[14.5px] leading-relaxed text-[#4b5563]">
                                <p className="text-[12px] font-bold uppercase tracking-[.06em] text-pub-greenDark">{t.meaning}</p>
                                <p className="mt-1">{explain}</p>
                                {effect && (
                                  <div className="mt-3 rounded-lg bg-pub-mist p-3">
                                    <p className="text-[12px] font-bold uppercase tracking-[.06em] text-pub-greenDark">{t.effectTitle(effect.count)}</p>
                                    <p className="mt-1 text-pub-ink">{t.effectLine(effect, pct)}</p>
                                    {effect.niches.length > 1 && (
                                      <p className="mt-1">
                                        {t.effectNiches(
                                          `${niche(effect.niches[0].niche)} (${pct(effect.niches[0].median)})`,
                                          `${niche(effect.niches[effect.niches.length - 1].niche)} (${pct(effect.niches[effect.niches.length - 1].median)})`
                                        )}
                                      </p>
                                    )}
                                    {effect.overlaps.length > 0 && <p className="mt-1">{t.effectOverlap(effect.overlaps.join(", "))}</p>}
                                    <p className="mt-2 text-[12.5px] text-pub-soft">
                                      {t.effectSource}{" "}
                                      <a href="https://ahrefs.com" className="underline" rel="noopener noreferrer" target="_blank">
                                        ahrefs.com
                                      </a>
                                    </p>
                                  </div>
                                )}
                                <a
                                  href={u.url}
                                  className="mt-2 inline-block font-semibold text-pub-greenDark hover:underline"
                                  rel="noopener noreferrer"
                                  target="_blank"
                                >
                                  {t.atGoogle} ↗
                                </a>
                              </div>
                            </details>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                ))}
              </div>
              <p className="mt-8 text-[13px] text-pub-soft">
                {asStr(b.list.note)}{" "}
                <a href={STATUS_URL} className="underline hover:text-pub-ink" rel="noopener noreferrer" target="_blank">
                  status.search.google.com
                </a>
              </p>
            </Section>
          ),
          kinds: () => (
            <Section tone="mist">
              <Eyebrow>{asStr(b.kinds.eyebrow)}</Eyebrow>
              <SectionTitle>{asStr(b.kinds.title)}</SectionTitle>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {kinds.map((k) => (
                  <div key={k.key} className="rounded-2xl border border-pub-line bg-white p-6">
                    <h3 className="text-[17px] font-bold text-pub-ink">{k.title}</h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-[#4b5563]">{k.text}</p>
                  </div>
                ))}
              </div>
            </Section>
          ),
          faq: () => (
            <Section>
              <div className="text-center">
                <Eyebrow>{asStr(b.faq.eyebrow)}</Eyebrow>
                <SectionTitle>{asStr(b.faq.title)}</SectionTitle>
              </div>
              <Faq items={faqItems} />
            </Section>
          ),
          cta: () => (
            <Section tone="mist">
              <div className="mx-auto max-w-[720px] text-center">
                <SectionTitle>{asStr(b.cta.title)}</SectionTitle>
                <p className="mt-4 text-[17px] leading-relaxed text-[#374151]">{asStr(b.cta.text)}</p>
                <ButtonLink href={cta.href} className="mt-7">
                  {cta.label}
                </ButtonLink>
              </div>
            </Section>
          ),
        }}
      />
      {faqItems.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
    </>
  );
}
