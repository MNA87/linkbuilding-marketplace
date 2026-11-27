"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { switchLocalePath, type Locale } from "@/lib/i18n/locale";

// Taalkeuze NL/EN. Gewone <a>-links (geen client-navigatie): bij wisselen van
// taal moet de hele pagina opnieuw, zodat <html lang>, menu en footer in de
// nieuwe taal komen. Elke link wijst naar dezelfde pagina in de andere taal,
// met hreflang zodat ook zoekmachines de relatie zien.

const NAMES: Record<Locale, string> = { nl: "Nederlands", en: "English" };
const SHORT: Record<Locale, string> = { nl: "NL", en: "EN" };

export function Flag({ locale }: { locale: Locale }) {
  return (
    <span
      aria-hidden
      className="inline-block h-3 w-[18px] shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,.08)]"
      style={{
        background:
          locale === "nl"
            ? "linear-gradient(#ae1c28 0 33%,#fff 33% 66%,#21468b 66%)"
            : "linear-gradient(90deg,transparent 42%,#c8102e 42% 58%,transparent 58%),linear-gradient(transparent 38%,#c8102e 38% 62%,transparent 62%),linear-gradient(90deg,transparent 38%,#fff 38% 62%,transparent 62%),linear-gradient(transparent 30%,#fff 30% 70%,transparent 70%),#012169",
      }}
    />
  );
}

function useTargets(locale: Locale) {
  const pathname = usePathname() || "/";
  return (["nl", "en"] as Locale[]).map((l) => ({ locale: l, href: l === locale ? pathname : switchLocalePath(pathname, l) }));
}

/** Desktop: knopje met een uitklapmenu. */
export default function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const targets = useTargets(locale);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`${label}: ${NAMES[locale]}`}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6dadf] bg-white px-3 py-2.5 text-sm font-semibold text-pub-ink hover:border-pub-green"
      >
        <Flag locale={locale} />
        {SHORT[locale]}
        <ChevronDown size={14} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-40 w-[190px] rounded-xl border border-pub-line bg-white p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,.3)]">
          {targets.map((t) => (
            <a
              key={t.locale}
              href={t.href}
              hrefLang={t.locale}
              lang={t.locale}
              aria-current={t.locale === locale ? "true" : undefined}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] ${t.locale === locale ? "bg-pub-mist font-bold" : "font-medium hover:bg-pub-mist"}`}
            >
              <Flag locale={t.locale} />
              {NAMES[t.locale]}
              {t.locale === locale && <Check size={15} className="ml-auto text-pub-green" aria-hidden />}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** Telefoon/tablet: twee knoppen naast elkaar, in het hamburgermenu. */
export function LanguageButtons({ locale, label }: { locale: Locale; label: string }) {
  const targets = useTargets(locale);
  return (
    <div className="flex gap-2" role="group" aria-label={label}>
      {targets.map((t) => (
        <a
          key={t.locale}
          href={t.href}
          hrefLang={t.locale}
          lang={t.locale}
          aria-current={t.locale === locale ? "true" : undefined}
          className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[15px] font-semibold ${t.locale === locale ? "border-pub-green bg-pub-mint text-pub-green" : "border-pub-line bg-white text-pub-ink"}`}
        >
          <Flag locale={t.locale} />
          {NAMES[t.locale]}
        </a>
      ))}
    </div>
  );
}
