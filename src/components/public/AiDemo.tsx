"use client";

import { useEffect, useRef, useState } from "react";
import type { SampleSite } from "@/lib/marketplaceSample";
import type { Locale } from "@/lib/i18n/locale";

const L = {
  nl: {
    window: "Je AI-assistent",
    you: "Jij",
    traffic: "verkeer p/m",
    excl: "excl. btw",
    hidden: "Domein zichtbaar na koppelen",
    replay: "Opnieuw afspelen",
    found: (n: number) => (n === 1 ? "1 site gevonden" : `${n} sites gevonden`),
  },
  en: {
    window: "Your AI assistant",
    you: "You",
    traffic: "traffic/mo",
    excl: "excl. VAT",
    hidden: "Domain visible once connected",
    replay: "Play again",
    found: (n: number) => (n === 1 ? "1 site found" : `${n} sites found`),
  },
} as const;

// Tijdlijn van de demo (ms). Typen iets sneller dan een mens (anders duurt
// het wachten te lang), zoeken lang genoeg om te zien dat er iets gebeurt,
// kaarten één voor één, en daarna ruim de tijd om het resultaat te lezen.
const TYPE_MS = 30;
const PAUSE_AFTER_TYPE = 500;
const TOOL_MS = 1400;
const CARD_MS = 550;
const HOLD_MS = 10000;
const FADE_MS = 400;

/**
 * Geanimeerde chat: een vraag aan de AI-assistent, de assistent zoekt via
 * de Publito-koppeling en toont echte sites uit de marktplaats (zonder
 * domeinnaam, zie getMarketplaceSample). Met "minder beweging" aan staat
 * meteen het eindbeeld er.
 */
export default function AiDemo({
  sites,
  locale,
  prompt,
  tool,
  answer,
  outro,
  showPrice = true,
}: {
  sites: SampleSite[];
  locale: Locale;
  prompt: string;
  tool: string;
  answer: string;
  outro: string;
  /** Uit = geen bedragen (de homepage toont geen linkprijzen). */
  showPrice?: boolean;
}) {
  const t = L[locale];
  const tag = locale === "en" ? "en-GB" : "nl-NL";
  const num = (n: number) => n.toLocaleString(tag);
  const money = (n: number) => n.toLocaleString(tag, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

  // step: 0 = typen, 1 = zoeken, 2 = antwoord, 3+ = kaarten, 3 + n = slotzin
  const [typed, setTyped] = useState(prompt.length);
  const [step, setStep] = useState(99);
  const [run, setRun] = useState(0);
  const [fading, setFading] = useState(false);
  const [started, setStarted] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  // Pas beginnen als de demo in beeld komt (op mobiel staat hij onder de vouw).
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setStarted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setTyped(prompt.length);
      setStep(99);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    setFading(false);
    setTyped(0);
    setStep(0);
    for (let i = 1; i <= prompt.length; i++) at(i * TYPE_MS, () => setTyped(i));
    let ms = prompt.length * TYPE_MS + PAUSE_AFTER_TYPE;
    at(ms, () => setStep(1));
    ms += TOOL_MS;
    at(ms, () => setStep(2));
    for (let i = 0; i <= sites.length; i++) {
      ms += CARD_MS;
      const s = 3 + i;
      at(ms, () => setStep(s));
    }
    at(ms + HOLD_MS, () => setFading(true));
    at(ms + HOLD_MS + FADE_MS, () => setRun((r) => r + 1));
    return () => timers.forEach(clearTimeout);
  }, [prompt, sites.length, run, started]);

  const show = (s: number) =>
    `transition-all duration-500 ${step >= s ? "opacity-100 translate-y-0" : "pointer-events-none opacity-0 translate-y-1.5"}`;
  const searching = step === 1;

  return (
    <div ref={box} data-ai-demo className="overflow-hidden rounded-3xl border border-[#d9e0dc] bg-white shadow-[0_24px_48px_-30px_rgba(43,42,38,.35)]">
      <div className="flex items-center justify-between gap-3 border-b border-pub-line bg-pub-mist px-4 py-2">
        <div className="flex items-center gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-[#d9dcda]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#d9dcda]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#d9dcda]" />
        </div>
        <div className="text-[12px] font-semibold text-pub-soft">{t.window}</div>
        <button
          type="button"
          onClick={() => {
            setStarted(true);
            setRun((r) => r + 1);
          }}
          className="rounded-md px-1.5 py-0.5 text-[12px] text-pub-soft hover:text-pub-ink"
          aria-label={t.replay}
          title={t.replay}
        >
          ↻
        </button>
      </div>

      <div className={`grid gap-2.5 p-4 transition-opacity duration-300 ${fading ? "opacity-0" : "opacity-100"}`} aria-live="off">
        {/* Vraag */}
        <div className="flex justify-end">
          <div className="max-w-[88%] rounded-2xl rounded-br-md bg-pub-green px-3.5 py-2 text-[14px] leading-snug text-white">
            <span className="sr-only">{t.you}: </span>
            {prompt.slice(0, typed)}
            <span className="text-transparent" aria-hidden>
              {prompt.slice(typed)}
            </span>
          </div>
        </div>

        {/* Opzoeken via Publito */}
        <div className={show(1)}>
          <div className="inline-flex items-center gap-2 rounded-full border border-pub-line bg-pub-mist px-3 py-1 text-[12.5px] text-pub-soft">
            {searching ? (
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-pub-leaf border-t-transparent" aria-hidden />
            ) : (
              <span className="font-bold text-pub-green" aria-hidden>
                ✓
              </span>
            )}
            <span className="font-semibold text-pub-ink">{tool}</span>
            {!searching && <span>· {t.found(sites.length)}</span>}
          </div>
        </div>

        {/* Antwoord */}
        <p className={`text-[14px] leading-snug text-pub-ink ${show(2)}`}>{answer}</p>
        <ul className="grid gap-1.5">
          {sites.map((s, i) => (
            <li key={i} className={`rounded-xl border border-pub-line bg-white px-3.5 ${showPrice ? "py-3" : "py-2.5"} ${show(3 + i)}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-pub-mist px-2 py-0.5 text-[11.5px] font-semibold text-pub-ink">{s.niche}</span>
                    <span className="rounded-full border border-pub-line px-1.5 py-0.5 text-[10.5px] font-bold tracking-[.04em] text-pub-soft">
                      {s.countryCode}
                    </span>
                    <span className="select-none text-[13px] font-semibold text-[#9aa39f]" title={t.hidden}>
                      <span className="blur-[3px]" aria-hidden>
                        voorbeeldsite
                      </span>
                      <span className="sr-only">{t.hidden}</span>
                      {s.tld ? `.${s.tld}` : ""}
                    </span>
                  </div>
                  {showPrice && (
                    <div className="mt-1.5 flex flex-wrap gap-x-3 text-[12.5px] text-[#4b5563]">
                      {s.dr != null && <b className="text-pub-ink">DR {s.dr}</b>}
                      {s.traffic != null && (
                        <span>
                          <b className="text-pub-ink">{num(s.traffic)}</b> {t.traffic}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                {showPrice ? (
                  <div className="shrink-0 text-right">
                    <div className="font-display text-[19px] leading-none tracking-[-.02em] text-pub-ink">€ {money(s.price)}</div>
                    <div className="mt-1 text-[10.5px] text-pub-soft">{t.excl}</div>
                  </div>
                ) : (
                  // Zonder prijs: cijfers rechts, alles op één regel (past boven de vouw).
                  <div className="shrink-0 text-right text-[12.5px] leading-tight text-[#4b5563]">
                    {s.dr != null && <b className="block text-[14px] text-pub-ink">DR {s.dr}</b>}
                    {s.traffic != null && (
                      <span className="whitespace-nowrap">
                        {num(s.traffic)} {t.traffic}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className={`text-[14px] leading-snug text-pub-ink ${show(3 + sites.length)}`}>{outro}</p>
      </div>
    </div>
  );
}
