"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n/locale";
import { confirmAction, unsubscribeAction } from "@/app/(public)/google-updates/actions";

// Bevestigen of afmelden: één klik in de mail is genoeg. De actie loopt in de
// browser (JavaScript) zodra de pagina opent, niet op de server bij het
// openen van de link: virusscanners van mailprogramma's halen links op maar
// voeren meestal geen JavaScript uit. Lukt het automatisch niet, dan blijft
// er een knop staan.

const T = {
  confirm: {
    nl: {
      title: "Aanmelding bevestigen",
      busy: "Even bevestigen…",
      text: "Klik op de knop om je aanmelding te bevestigen. Daarna krijg je een mail zodra Google een nieuwe update start.",
      button: "Bevestigen",
      ok: "Gelukt! Je krijgt voortaan een mail zodra Google een nieuwe update start.",
      bad: "Deze link werkt niet (meer). Meld je opnieuw aan op de pagina Google-updates.",
    },
    en: {
      title: "Confirm your sign-up",
      busy: "Confirming…",
      text: "Click the button to confirm your sign-up. After that you'll get an email whenever Google starts a new update.",
      button: "Confirm",
      ok: "Done! From now on you'll get an email whenever Google starts a new update.",
      bad: "This link no longer works. Please sign up again on the Google updates page.",
    },
  },
  unsubscribe: {
    nl: {
      title: "Afmelden",
      busy: "Even afmelden…",
      text: "Klik op de knop om je af te melden. Je krijgt dan geen mails meer over Google-updates.",
      button: "Afmelden",
      ok: "Je bent afgemeld. Je krijgt geen mails meer over Google-updates.",
      bad: "Deze link werkt niet (meer). Je bent waarschijnlijk al afgemeld.",
    },
    en: {
      title: "Unsubscribe",
      busy: "Unsubscribing…",
      text: "Click the button to unsubscribe. You won't get any more emails about Google updates.",
      button: "Unsubscribe",
      ok: "You're unsubscribed. You won't get any more emails about Google updates.",
      bad: "This link no longer works. You're probably already unsubscribed.",
    },
  },
} as const;

const BACK: Record<Locale, { href: string; label: string }> = {
  nl: { href: "/google-updates", label: "Naar alle Google-updates" },
  en: { href: "/en/google-updates", label: "To all Google updates" },
};

export default function UpdateTokenAction({ mode, token, locale }: { mode: "confirm" | "unsubscribe"; token: string; locale: Locale }) {
  const t = T[mode][locale];
  const [state, setState] = useState<"idle" | "busy" | "ok" | "bad">(token ? "busy" : "bad");
  const started = useRef(false);

  async function run() {
    setState("busy");
    const ok = await (mode === "confirm" ? confirmAction(token) : unsubscribeAction(token)).catch(() => null);
    setState(ok === null ? "idle" : ok ? "ok" : "bad");
  }

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- één keer bij openen
  }, []);

  return (
    <div className="mx-auto max-w-[560px] rounded-2xl border border-pub-line bg-white p-7 text-center">
      <h1 className="font-display text-[32px] tracking-[-.02em] text-pub-ink">{t.title}</h1>
      {state === "ok" || state === "bad" ? (
        <p role="status" className={`mt-4 text-[15.5px] ${state === "ok" ? "text-pub-greenDark" : "text-[#b91c1c]"}`}>
          {state === "ok" ? t.ok : t.bad}
        </p>
      ) : state === "busy" ? (
        <p role="status" className="mt-4 text-[15.5px] text-[#4b5563]">
          {t.busy}
        </p>
      ) : (
        <>
          <p className="mt-3 text-[15.5px] leading-relaxed text-[#4b5563]">{t.text}</p>
          <button
            type="button"
            onClick={run}
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-pub-green px-6 py-3 text-[15px] font-semibold text-white hover:bg-pub-greenDark disabled:opacity-60"
          >
            {t.button}
          </button>
        </>
      )}
      <p className="mt-6">
        <Link href={BACK[locale].href} className="text-[14px] font-semibold text-pub-greenDark hover:underline">
          {BACK[locale].label}
        </Link>
      </p>
    </div>
  );
}
