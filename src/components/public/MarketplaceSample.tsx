import type { SampleSite } from "@/lib/marketplaceSample";
import type { Locale } from "@/lib/i18n/locale";
import { ButtonLink } from "./ui";

const L = {
  nl: { traffic: "verkeer p/m", blog: "Bloglink · permanent", excl: "excl. btw", hidden: "Domein na gratis account" },
  en: { traffic: "traffic/mo", blog: "Blog link · permanent", excl: "excl. VAT", hidden: "Domain after free sign-up" },
} as const;

/** Echte sites uit de marktplaats, zonder domeinnaam (zie getMarketplaceSample). */
export default function MarketplaceSample({
  sites,
  locale,
  title,
  note,
  button,
}: {
  sites: SampleSite[];
  locale: Locale;
  title: string;
  note: string;
  button: { label: string; href: string };
}) {
  const t = L[locale];
  const tag = locale === "en" ? "en-GB" : "nl-NL";
  const num = (n: number) => n.toLocaleString(tag);
  const money = (n: number) => n.toLocaleString(tag, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  return (
    <div className="rounded-3xl border border-[#e0e3e1] bg-[#eceeec] p-4 sm:p-5">
      <div className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-[.08em] text-pub-ink">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pub-leaf opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-pub-green" />
        </span>
        {title}
      </div>
      <ul className="mt-3 grid gap-2.5">
        {sites.map((s, i) => (
          <li key={i} className="rounded-2xl border border-[#d9e0dc] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-pub-mist px-2.5 py-0.5 text-[12px] font-semibold text-pub-ink">{s.niche}</span>
                  <span className="rounded-full border border-pub-line px-2 py-0.5 text-[11px] font-bold tracking-[.04em] text-pub-soft">
                    {s.countryCode}
                  </span>
                </div>
                <div className="mt-2 select-none text-[14px] font-semibold text-[#9aa39f]" aria-label={t.hidden} title={t.hidden}>
                  <span className="blur-[3px]">voorbeeldsite</span>
                  {s.tld ? `.${s.tld}` : ""}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-display text-[22px] leading-none tracking-[-.02em] text-pub-ink">€ {money(s.price)}</div>
                <div className="mt-1 text-[11px] text-pub-soft">{t.excl}</div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-pub-line pt-3 text-[13px] text-[#4b5563]">
              {s.dr != null && (
                <span>
                  <b className="text-pub-ink">DR {s.dr}</b>
                </span>
              )}
              {s.traffic != null && (
                <span>
                  <b className="text-pub-ink">{num(s.traffic)}</b> {t.traffic}
                </span>
              )}
              <span className="text-pub-soft">{t.blog}</span>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-[13px] text-pub-soft">{note}</p>
        {button.label && (
          <ButtonLink href={button.href} variant="outline" className="!px-4 !py-2 text-sm">
            {button.label}
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
