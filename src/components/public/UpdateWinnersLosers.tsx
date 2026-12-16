import type { Locale } from "@/lib/i18n/locale";
import type { UpdateEffect } from "@/lib/updatePanel";
import { effectPct, nicheName } from "@/components/public/UpdateEffectBox";

// De grootste stijgers en dalers van het panel bij één update, met naam.
// Alleen als in Admin → Google-updates "Sitenamen publiek" aan staat; de
// interne sites (concurrenten) staan er nooit in.

const T = {
  nl: {
    title: "Winnaars en verliezers",
    up: "Grootste stijgers",
    down: "Grootste dalers",
    site: "Site",
    niche: "Niche",
    change: "Verschil",
    note: "Aantal zoekwoorden in de top 10 van Google NL (Ahrefs): vlak vóór de start tegenover de eerste week na het einde. Een daling hoeft niet door de update te komen: eigen wijzigingen en seizoenspagina's spelen ook mee.",
  },
  en: {
    title: "Winners and losers",
    up: "Biggest risers",
    down: "Biggest fallers",
    site: "Site",
    niche: "Niche",
    change: "Change",
    note: "Number of keywords in Google NL's top 10 (Ahrefs): just before the start versus the first week after the end. A drop isn't necessarily caused by the update: a site's own changes and seasonal pages play a part too.",
  },
};

function Table({ rows, locale, t }: { rows: UpdateEffect["sites"]; locale: Locale; t: (typeof T)["nl"] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[320px] text-[14px]">
        <thead className="text-left text-[12px] uppercase tracking-[.05em] text-pub-soft">
          <tr>
            <th className="py-2 pr-3 font-semibold">{t.site}</th>
            <th className="py-2 pr-3 font-semibold">{t.niche}</th>
            <th className="py-2 text-right font-semibold">{t.change}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.domain} className="border-t border-pub-line">
              <td className="py-2 pr-3 font-semibold text-pub-ink">{s.domain}</td>
              <td className="py-2 pr-3 text-[#4b5563]">{nicheName(s.niche, locale)}</td>
              <td className={`py-2 text-right font-semibold tabular-nums ${s.change < 0 ? "text-[#b91c1c]" : "text-pub-greenDark"}`}>
                {effectPct(s.change, locale)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function UpdateWinnersLosers({ effect, locale, count = 8 }: { effect: UpdateEffect; locale: Locale; count?: number }) {
  const t = T[locale];
  const pub = effect.sites.filter((s) => !s.internal);
  const up = [...pub].filter((s) => s.change > 0).sort((a, b) => b.change - a.change).slice(0, count);
  const down = [...pub].filter((s) => s.change < 0).sort((a, b) => a.change - b.change).slice(0, count);
  if (!up.length && !down.length) return null;
  return (
    <section className="mt-10">
      <h2 className="font-display text-[28px] tracking-[-.02em] text-pub-ink">{t.title}</h2>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-pub-line bg-white p-5">
          <h3 className="text-[15px] font-bold text-pub-greenDark">{t.up}</h3>
          <Table rows={up} locale={locale} t={t} />
        </div>
        <div className="min-w-0 rounded-2xl border border-pub-line bg-white p-5">
          <h3 className="text-[15px] font-bold text-[#b91c1c]">{t.down}</h3>
          <Table rows={down} locale={locale} t={t} />
        </div>
      </div>
      <p className="mt-3 text-[13px] text-pub-soft">{t.note}</p>
    </section>
  );
}
