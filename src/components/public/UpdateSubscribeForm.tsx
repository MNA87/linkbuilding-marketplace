"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { subscribeAction } from "@/app/(public)/google-updates/actions";
import { statEvent } from "@/lib/statClient";

// "Mail me bij een nieuwe Google-update" (publito.nl/google-updates en de
// pagina per update). De teksten komen uit het CMS (blok "subscribe").

export type SubscribeTexts = { title: string; text: string; placeholder: string; button: string; note: string; done: string };

const BUSY: Record<Locale, string> = { nl: "Bezig…", en: "Sending…" };
const ERROR: Record<Locale, string> = { nl: "Er ging iets mis. Probeer het opnieuw.", en: "Something went wrong. Please try again." };
const LABEL: Record<Locale, string> = { nl: "E-mailadres", en: "Email address" };

export default function UpdateSubscribeForm({ texts, locale, id = "a" }: { texts: SubscribeTexts; locale: Locale; id?: string }) {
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
      if (r.ok) {
        setDone(true);
        statEvent("nieuwsbrief");
      }
      else setError(r.message ?? ERROR[locale]);
    } catch {
      setError(ERROR[locale]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-pub-line bg-pub-mist px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:gap-6">
      <div className="min-w-0 lg:flex-1">
        <p className="text-[15.5px] font-semibold text-pub-ink">{texts.title}</p>
        <p className="mt-0.5 text-[13.5px] leading-snug text-[#4b5563]">{texts.text}</p>
      </div>
      <div className="w-full lg:w-[440px] lg:shrink-0">
        {done ? (
          <p role="status" className="rounded-lg border border-[#cfe3d8] bg-pub-mint px-3 py-2.5 text-[14px] text-pub-greenDark">
            {texts.done}
          </p>
        ) : (
          <form onSubmit={submit} noValidate className="flex gap-2">
            <label className="sr-only" htmlFor={`update-email-${id}`}>
              {LABEL[locale]}
            </label>
            <input
              id={`update-email-${id}`}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={texts.placeholder}
              className="w-full min-w-0 flex-1 rounded-lg border border-[#d6dadf] bg-white px-3 py-2.5 text-[14.5px] text-pub-ink outline-none transition placeholder:text-[#9aa3a0] focus:border-pub-green focus:ring-2 focus:ring-pub-green/20"
            />
            {/* Onzichtbaar voor mensen; robots vullen het in. */}
            <input type="text" name="fax" tabIndex={-1} autoComplete="off" value={fax} onChange={(e) => setFax(e.target.value)} className="hidden" aria-hidden />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-pub-green px-4 py-2.5 text-[14.5px] font-semibold text-white transition hover:bg-pub-greenDark disabled:opacity-60"
            >
              {busy ? BUSY[locale] : texts.button}
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="mt-2 text-[13px] text-[#b91c1c]">
            {error}
          </p>
        )}
        {!done && <p className="mt-1.5 text-[12px] text-pub-soft">{texts.note}</p>}
      </div>
    </div>
  );
}
