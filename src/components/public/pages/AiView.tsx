import { notFound } from "next/navigation";
import type { Locale } from "@/lib/i18n/locale";
import { getPublicPage, isAdminPreview } from "@/lib/cms/content";
import { safeHref } from "@/lib/cms/resolve";
import { getMarketplaceSample } from "@/lib/marketplaceSample";
import { ButtonLink, Chips, Eyebrow, Faq, Section, SectionTitle } from "@/components/public/ui";
import { Blocks, asItems, asLink, asList, asStr } from "@/components/public/cms";
import AiDemo from "@/components/public/AiDemo";

// Publieke pagina over de AI-koppeling (MCP, zie src/lib/mcp). De demo toont
// echte sites uit de marktplaats, zonder domeinnaam.
export default async function AiView({
  searchParams,
  locale,
}: {
  searchParams: Record<string, string | string[] | undefined>;
  locale: Locale;
}) {
  const preview = await isAdminPreview(searchParams);
  const [page, sample] = await Promise.all([getPublicPage("ai-koppeling", preview, locale), getMarketplaceSample(3)]);
  if (!page) notFound();
  const b = page.blocks;

  return (
    <Blocks
      page={page}
      preview={preview}
      render={{
        hero: () => {
          const b1 = asLink(b.hero.button1);
          const b2 = asLink(b.hero.button2);
          return (
            <Section tone="mist">
              <div className={`grid items-center gap-10 ${sample.length >= 2 ? "lg:grid-cols-[1fr_1.05fr]" : ""}`}>
                <div className="min-w-0">
                  <Chips items={asList(b.hero.chips)} />
                  <h1 className="mt-6 font-display text-[40px] leading-[1.04] tracking-[-.035em] text-pub-ink sm:text-[54px]">
                    {asStr(b.hero.title)}
                  </h1>
                  <p className="mt-5 max-w-[50ch] text-[17px] leading-relaxed text-[#374151] sm:text-[18px]">{asStr(b.hero.intro)}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    {b1.label && <ButtonLink href={safeHref(b1.href)}>{b1.label}</ButtonLink>}
                    {b2.label && (
                      <ButtonLink href={safeHref(b2.href)} variant="outline">
                        {b2.label}
                      </ButtonLink>
                    )}
                  </div>
                </div>
                {sample.length >= 2 && (
                  <div className="min-w-0">
                    <AiDemo
                      sites={sample}
                      locale={locale}
                      prompt={asStr(b.hero.demoPrompt)}
                      tool={asStr(b.hero.demoTool)}
                      answer={asStr(b.hero.demoAnswer)}
                      outro={asStr(b.hero.demoOutro)}
                    />
                    {asStr(b.hero.demoNote) && <p className="mt-3 px-1 text-[13px] text-pub-soft">{asStr(b.hero.demoNote)}</p>}
                  </div>
                )}
              </div>
            </Section>
          );
        },
        can: () => (
          <Section>
            <Eyebrow>{asStr(b.can.eyebrow)}</Eyebrow>
            <SectionTitle>{asStr(b.can.title)}</SectionTitle>
            {asStr(b.can.intro) && <p className="mt-4 max-w-[60ch] text-[16px] leading-relaxed text-[#4b5563]">{asStr(b.can.intro)}</p>}
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {asItems<{ title: string; text: string; example: string }>(b.can.items).map((c, i) => (
                <div key={i} className="flex flex-col rounded-2xl border border-pub-line bg-white p-6">
                  <h3 className="text-[18px] font-bold text-pub-ink">{c.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#4b5563]">{c.text}</p>
                  {c.example && (
                    <p className="mt-4 self-start rounded-2xl rounded-bl-md bg-pub-mint px-3.5 py-2 text-[14px] text-pub-greenDark">
                      “{c.example}”
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Section>
        ),
        steps: () => (
          <Section tone="mist" id="koppelen">
            <Eyebrow>{asStr(b.steps.eyebrow)}</Eyebrow>
            <SectionTitle>{asStr(b.steps.title)}</SectionTitle>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {asItems<{ title: string; text: string }>(b.steps.items).map((s, i) => (
                <div key={i} className="rounded-2xl border border-pub-line bg-white p-6">
                  <div className="text-xs font-bold tracking-[.08em] text-pub-leaf">{String(i + 1).padStart(2, "0")}</div>
                  <h3 className="mt-3 text-[18px] font-bold text-pub-ink">{s.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#4b5563]">{s.text}</p>
                </div>
              ))}
            </div>
            {asList(b.steps.clients).length > 0 && (
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <span className="mr-1 text-xs font-bold uppercase tracking-[.08em] text-pub-soft">{asStr(b.steps.clientsLabel)}</span>
                {asList(b.steps.clients).map((c) => (
                  <span key={c} className="whitespace-nowrap rounded-full border border-pub-line bg-white px-3 py-1 text-[13.5px] font-semibold text-pub-ink">
                    {c}
                  </span>
                ))}
              </div>
            )}
          </Section>
        ),
        safe: () => (
          <Section>
            <Eyebrow>{asStr(b.safe.eyebrow)}</Eyebrow>
            <SectionTitle>{asStr(b.safe.title)}</SectionTitle>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {asItems<{ title: string; text: string }>(b.safe.items).map((f, i) => (
                <div key={i} className="rounded-2xl border border-pub-line border-l-4 border-l-pub-green bg-white p-6">
                  <h3 className="text-[18px] font-bold text-pub-ink">{f.title}</h3>
                  <p className="mt-2 text-[14.5px] leading-relaxed text-[#4b5563]">{f.text}</p>
                </div>
              ))}
            </div>
          </Section>
        ),
        faq: () => (
          <Section tone="mist">
            <div className="text-center">
              <Eyebrow>{asStr(b.faq.eyebrow)}</Eyebrow>
              <SectionTitle>{asStr(b.faq.title)}</SectionTitle>
            </div>
            <Faq items={asItems<{ q: string; a: string }>(b.faq.items)} />
          </Section>
        ),
      }}
    />
  );
}
