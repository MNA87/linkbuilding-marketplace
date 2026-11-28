"use client";

import { useState } from "react";
import { sendMyPasswordResetAction } from "./actions";
import { useSay, useTx } from "@/components/AppLocale";

const EN: Record<string, string> = {
  "We hebben een link gestuurd naar {email}. Daarmee stel je een nieuw wachtwoord in; hij is 15 minuten geldig.":
    "We have sent a link to {email}. Use it to set a new password; it is valid for 15 minutes.",
  "Er ging iets mis.": "Something went wrong.",
  "Er ging iets mis. Probeer het opnieuw.": "Something went wrong. Please try again.",
  "Weet je je wachtwoord niet meer?": "Forgot your password?",
  "Bezig...": "Working...",
  "Stuur me een resetlink": "Send me a reset link",
};

// Under a "Huidig wachtwoord" field: forgot it? A link to set a new one
// goes to the account's own address.
export default function ForgotPassword() {
  const tx = useTx(EN);
  const say = useSay();
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function send() {
    setLoading(true);
    try {
      const result = await sendMyPasswordResetAction();
      setState(
        result.success
          ? {
              ok: true,
              text: tx("We hebben een link gestuurd naar {email}. Daarmee stel je een nieuw wachtwoord in; hij is 15 minuten geldig.", { email: result.email ?? "" }),
            }
          : { ok: false, text: say(result.error ?? tx("Er ging iets mis.")) }
      );
    } catch {
      setState({ ok: false, text: tx("Er ging iets mis. Probeer het opnieuw.") });
    } finally {
      setLoading(false);
    }
  }

  if (state?.ok) {
    return <p className="rounded-lg bg-[var(--pay-soft)] px-3 py-2 text-xs leading-relaxed text-ink">{state.text}</p>;
  }
  return (
    <p className="text-xs text-inkSoft">
      {tx("Weet je je wachtwoord niet meer?")}{" "}
      <button
        type="button"
        onClick={send}
        disabled={loading}
        className="font-semibold text-[var(--btn-pay-bg)] underline-offset-2 hover:underline disabled:opacity-60"
      >
        {loading ? tx("Bezig...") : tx("Stuur me een resetlink")}
      </button>
      {state && <span className="ml-1 text-red-600">{state.text}</span>}
    </p>
  );
}
