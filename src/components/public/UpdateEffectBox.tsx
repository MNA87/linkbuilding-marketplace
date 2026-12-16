import type { Locale } from "@/lib/i18n/locale";
import type { UpdateEffect } from "@/lib/updatePanel";
import { nameInSentence } from "@/lib/googleUpdates";

// Wat een Google-update deed met het panel Nederlandse sites
// (src/lib/updatePanel.ts): alleen groepscijfers, nooit een site met haar
// daling. Alleen getoond als dat in Admin → Google-updates publiek staat.

const T = {
  nl: {
    title: (n: number) => `Effect op ${n} Nederlandse sites`,
    line: (e: UpdateEffect, pct: (x: number) => string) =>
      `${e.down} daalden, ${e.up} stegen en ${e.flat} bleven gelijk (binnen 5%). De middelste site: ${pct(e.median)}.`,
    niches: (best: string, worst: string) => `Beste niche: ${best}. Zwakste niche: ${worst}.`,
    overlap: (names: string) => `Let op: in dezelfde periode liep ook de ${names}, dus niet alles komt door deze update.`,
    source:
      "Gemeten: de week vóór de start tegenover de eerste week na het einde, bij een vast panel Nederlandse sites in verschillende niches. Data: Ahrefs (geschat verkeer uit Google NL).",
  },
  en: {
    title: (n: number) => `Effect on ${n} Dutch sites`,
    line: (e: UpdateEffect, pct: (x: number) => string) =>
      `${e.down} dropped, ${e.up} rose and ${e.flat} stayed level (within 5%). The median site: ${pct(e.median)}.`,
    niches: (best: string, worst: string) => `Best niche: ${best}. Weakest niche: ${worst}.`,
    overlap: (names: string) => `Note: the ${names} ran in the same period, so not everything is down to this update.`,
    source:
      "Measured: the week before the start versus the first week after the end, on a fixed panel of Dutch sites across niches. Data: Ahrefs (estimated traffic from Google NL).",
  },
};

// Nichenamen van het panel in het Engels.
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

/** Nichenaam in de taal van de pagina. */
export const nicheName = (n: string, locale: Locale) => (locale === "en" ? NICHE_EN[n] ?? n : n);

/** "+2,6%" / "−4,1%" in de taal van de pagina. */
export const effectPct = (x: number, locale: Locale) =>
  `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x * 100).toLocaleString(locale === "en" ? "en-GB" : "nl-NL", { maximumFractionDigits: 1 })}%`;

export default function UpdateEffectBox({ effect, locale, className = "" }: { effect: UpdateEffect; locale: Locale; className?: string }) {
  const t = T[locale];
  const pct = (x: number) => effectPct(x, locale);
  const niche = (n: string) => (locale === "en" ? NICHE_EN[n] ?? n : n);
  const best = effect.niches[0];
  const worst = effect.niches[effect.niches.length - 1];
  return (
    <div className={`rounded-lg bg-pub-mist p-3 ${className}`}>
      <p className="text-[12px] font-bold uppercase tracking-[.06em] text-pub-greenDark">{t.title(effect.count)}</p>
      <p className="mt-1 text-pub-ink">{t.line(effect, pct)}</p>
      {effect.niches.length > 1 && (
        <p className="mt-1">{t.niches(`${niche(best.niche)} (${pct(best.median)})`, `${niche(worst.niche)} (${pct(worst.median)})`)}</p>
      )}
      {effect.overlaps.length > 0 && <p className="mt-1">{t.overlap(effect.overlaps.map((n) => nameInSentence(n, locale)).join(", "))}</p>}
      <p className="mt-2 text-[12.5px] text-pub-soft">
        {t.source}{" "}
        <a href="https://ahrefs.com" className="underline" rel="noopener noreferrer" target="_blank">
          ahrefs.com
        </a>
      </p>
    </div>
  );
}
