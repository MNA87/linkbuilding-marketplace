"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { subscribeAction } from "@/app/(public)/google-updates/actions";

// "Mail me bij een nieuwe Google-update" (publito.nl/google-updates en de
// pagina per update). De teksten komen uit het CMS (blok "subscribe").

export type SubscribeTexts = { title: string; text: string; placeholder: string; button: string; note: string; done: string };

const BUSY: Record<Locale, string> = { nl: "Bezig…", en: "Sending…" };
const ERROR: Record<Locale, string> = { nl: "Er ging iets mis. Probeer het opnieuw.", en: "Something went wrong. Please try again." };
const LABEL: Record<Locale, string> = { nl: "E-mailadres", en: "Email address" };

export default function UpdateSubscribeForm({ texts, locale, compact = false }: { texts: SubscribeTexts; locale: Locale; compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [fax, setFax] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await subscribeAction({ email, fax }, locale);
      if (r.ok) setDone(true);
      else setError(r.message ?? ERROR[locale]);
    } catch {
      setError(ERROR[locale]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`rounded-2xl border border-pub-line bg-white ${compact ? "p-5" : "p-6 sm:p-8"}`}>
      <h2 className={`font-display tracking-[-.02em] text-pub-ink ${compact ? "text-[22px]" : "text-[26px] sm:text-[30px]"}`}>{texts.title}</h2>
      <p className="mt-2 max-w-[640px] text-[15px] leading-relaxed text-[#4b5563]">{texts.text}</p>
      {done ? (
        <p role="status" className="mt-5 rounded-xl border border-[#cfe3d8] bg-pub-mint p-4 text-[15px] text-pub-greenDark">
          {texts.done}
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor={`update-email-${compact ? "c" : "f"}`}>
            {LABEL[locale]}
          </label>
          <input
            id={`update-email-${compact ? "c" : "f"}`}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={texts.placeholder}
            className="w-full min-w-0 flex-1 rounded-xl border border-[#d6dadf] bg-white px-4 py-3 text-[15px] text-pub-ink outline-none transition placeholder:text-[#9aa3a0] focus:border-pub-green focus:ring-2 focus:ring-pub-green/20"
          />
          {/* Onzichtbaar voor mensen; robots vullen het in. */}
          <input type="text" name="fax" tabIndex={-1} autoComplete="off" value={fax} onChange={(e) => setFax(e.target.value)} className="hidden" aria-hidden />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-pub-green px-6 py-3 text-[15px] font-semibold text-white transition hover:bg-pub-greenDark disabled:opacity-60"
          >
            {busy ? BUSY[locale] : texts.button}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[14px] text-[#b91c1c]">
          {error}
        </p>
      )}
      {!done && <p className="mt-3 text-[13px] text-pub-soft">{texts.note}</p>}
    </div>
  );
}
