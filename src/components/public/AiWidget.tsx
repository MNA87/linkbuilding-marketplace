"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PUBLIC_ROUTES } from "@/lib/i18n/locale";
import type { PublicDict } from "@/lib/i18n/publicDict";

const STORE = "publito-ai-widget";
const TYPE_MS = 26;

/**
 * Zwevend venster rechtsonder (alleen op grote schermen) dat de AI-koppeling
 * aankondigt met een korte chat-animatie. Verbergt zich zolang de grote demo
 * (data-ai-demo, op home en /ai-koppeling) in beeld is, niet op de pagina
 * van de AI-koppeling zelf, en is in te klappen (onthouden per browser).
 */
export default function AiWidget({ t }: { t: PublicDict["aiWidget"] }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [demoInView, setDemoInView] = useState(false);
  const [typed, setTyped] = useState(0);
  const [step, setStep] = useState(0);

  const onAiPage = pathname === PUBLIC_ROUTES.ai.nl || pathname === PUBLIC_ROUTES.ai.en;

  // Ingeklapt? (per browser onthouden). Pas na een paar seconden tonen.
  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORE) === "dicht");
    } catch {}
    const id = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(id);
  }, []);

  // Grote demo in beeld? Dan dit venster weg.
  useEffect(() => {
    setDemoInView(false);
    const els = document.querySelectorAll("[data-ai-demo]");
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      setDemoInView(seen.size > 0);
    });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  const visible = ready && !onAiPage && !demoInView;

  // Animatie: vraag typen, opzoeken, antwoord. Daarna rustig herhalen.
  useEffect(() => {
    if (!visible || collapsed) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setTyped(t.prompt.length);
      setStep(2);
      return;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const play = (start: number) => {
      at(start, () => {
        setTyped(0);
        setStep(0);
      });
      for (let i = 1; i <= t.prompt.length; i++) at(start + 300 + i * TYPE_MS, () => setTyped(i));
      const end = start + 300 + t.prompt.length * TYPE_MS;
      at(end + 400, () => setStep(1));
      at(end + 1500, () => setStep(2));
      return end + 1500;
    };
    let ms = play(0);
    for (let r = 0; r < 3; r++) ms = play(ms + 9000);
    return () => timers.forEach(clearTimeout);
  }, [visible, collapsed, t.prompt]);

  const save = (dicht: boolean) => {
    setCollapsed(dicht);
    try {
      localStorage.setItem(STORE, dicht ? "dicht" : "open");
    } catch {}
  };

  if (!visible) return null;

  const pos =
    "fixed z-40 right-[max(20px,env(safe-area-inset-right,0px))] bottom-[max(20px,env(safe-area-inset-bottom,0px))] hidden lg:block";

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => save(false)}
        aria-label={t.open}
        className={`${pos} rounded-full border border-white/10 bg-pub-forest px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(5,59,48,.6)] hover:bg-pub-greenDark`}
      >
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#6ee7b7]" aria-hidden />
          {t.title}
          <span className="rounded-full bg-white/15 px-1.5 py-px text-[10.5px] font-bold uppercase tracking-[.04em]">{t.badge}</span>
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label={t.title}
      className={`${pos} w-[330px] overflow-hidden rounded-2xl bg-pub-forest text-white shadow-[0_24px_50px_-20px_rgba(5,59,48,.55)]`}
    >
      <div className="flex items-start justify-between gap-3 px-4 pb-2.5 pt-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[14px] font-bold">
            {t.title}
            <span className="rounded-full bg-[#6ee7b7] px-1.5 py-px text-[10.5px] font-bold uppercase tracking-[.04em] text-pub-forest">
              {t.badge}
            </span>
          </div>
          <div className="mt-0.5 text-[12px] text-white/70">{t.sub}</div>
        </div>
        <button
          type="button"
          onClick={() => save(true)}
          aria-label={t.minimize}
          title={t.minimize}
          className="-mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-[15px] leading-none hover:bg-white/20"
        >
          –
        </button>
      </div>

      <div className="mx-2.5 grid gap-2 rounded-xl bg-white p-3 text-pub-ink" aria-hidden>
        <div className="ml-6 rounded-xl rounded-br-sm bg-pub-green px-3 py-2 text-[12.5px] leading-snug text-white">
          {t.prompt.slice(0, typed)}
          <span className="text-transparent">{t.prompt.slice(typed)}</span>
        </div>
        <div
          className={`inline-flex items-center gap-1.5 self-start rounded-full border border-pub-line bg-pub-mist px-2.5 py-0.5 text-[11.5px] text-pub-soft transition-opacity duration-300 ${
            step >= 1 ? "opacity-100" : "opacity-0"
          }`}
        >
          {step === 1 ? (
            <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-pub-leaf border-t-transparent" />
          ) : (
            <span className="font-bold text-pub-green">✓</span>
          )}
          <span className="font-semibold text-pub-ink">{t.tool}</span>
        </div>
        <p className={`text-[12.5px] leading-snug transition-all duration-500 ${step >= 2 ? "opacity-100" : "translate-y-1 opacity-0"}`}>
          {t.answer}
        </p>
      </div>

      <Link href={t.href} className="block px-4 pb-3.5 pt-3 hover:bg-white/5">
        <div className="text-[14.5px] font-bold leading-tight">{t.cta}</div>
        <div className="mt-1 text-[12.5px] font-semibold text-[#6ee7b7]">{t.link} →</div>
      </Link>
    </aside>
  );
}
