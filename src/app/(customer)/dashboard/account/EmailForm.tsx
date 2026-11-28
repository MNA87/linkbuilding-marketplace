"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelEmailChangeAction, requestEmailChangeAction, resendEmailChangeAction } from "./actions";
import { Card, Field, Message, SubmitButton } from "./ui";
import ForgotPassword from "./ForgotPassword";
import { PasswordField } from "@/components/PasswordField";
import { useSay, useTx } from "@/components/AppLocale";

const EN: Record<string, string> = {
  "Er ging iets mis.": "Something went wrong.",
  "Er ging iets mis. Probeer het opnieuw.": "Something went wrong. Please try again.",
  "E-mailadres": "Email address",
  "Hiermee log je in en hierop krijg je onze e-mails.": "You log in with this address and receive our emails on it.",
  "Bevestigingslink sturen": "Send confirmation link",
  "Bijna klaar:": "Almost done:",
  "we hebben een link gestuurd naar": "we have sent a link to",
  "Klik erop om je nieuwe e-mailadres te bevestigen. Tot die tijd log je in met je huidige adres.":
    "Click it to confirm your new email address. Until then you log in with your current address.",
  "De link is opnieuw gestuurd.": "The link has been sent again.",
  "Opnieuw sturen": "Send again",
  Annuleren: "Cancel",
  "Huidig e-mailadres": "Current email address",
  "Nieuw e-mailadres": "New email address",
  "naam@bedrijf.nl": "name@company.com",
  "Huidig wachtwoord": "Current password",
  "Ter controle dat jij het bent. We sturen een link naar je nieuwe adres om het te bevestigen.":
    "To check that it is you. We send a link to your new address to confirm it.",
  "Bezig...": "Working...",
};

// Changing the login address: a link goes to the new address, and only
// once that's opened does it change (see /confirm-email).
export default function EmailForm({ email, pendingEmail }: { email: string; pendingEmail: string | null }) {
  const router = useRouter();
  const tx = useTx(EN);
  const say = useSay();
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function run(action: () => Promise<{ error: string | null; success: boolean }>, done: string) {
    setLoading(true);
    setMessage(null);
    try {
      const result = await action();
      if (result.success) {
        setNewEmail("");
        setCurrentPassword("");
        setMessage(done ? { ok: true, text: done } : null);
        router.refresh();
      } else {
        setMessage({ ok: false, text: say(result.error ?? tx("Er ging iets mis.")) });
      }
    } catch {
      setMessage({ ok: false, text: tx("Er ging iets mis. Probeer het opnieuw.") });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => requestEmailChangeAction({ newEmail, currentPassword }), "");
      }}
    >
      <Card
        title={tx("E-mailadres")}
        description={tx("Hiermee log je in en hierop krijg je onze e-mails.")}
        footer={
          <>
            <Message message={message} />
            <SubmitButton loading={loading} busyLabel={tx("Bezig...")}>{tx("Bevestigingslink sturen")}</SubmitButton>
          </>
        }
      >
        {pendingEmail && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
            <strong className="font-semibold">{tx("Bijna klaar:")}</strong> {tx("we hebben een link gestuurd naar")}{" "}
            <strong className="font-semibold">{pendingEmail}</strong>. {tx("Klik erop om je nieuwe e-mailadres te bevestigen. Tot die tijd log je in met je huidige adres.")}
            <span className="mt-1.5 flex gap-4">
              <button
                type="button"
                disabled={loading}
                onClick={() => run(resendEmailChangeAction, tx("De link is opnieuw gestuurd."))}
                className="font-semibold underline underline-offset-2 hover:no-underline"
              >
                {tx("Opnieuw sturen")}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => run(cancelEmailChangeAction, "")}
                className="font-semibold underline underline-offset-2 hover:no-underline"
              >
                {tx("Annuleren")}
              </button>
            </span>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={tx("Huidig e-mailadres")} value={email} readOnly tabIndex={-1} />
          <Field
            label={tx("Nieuw e-mailadres")}
            type="email"
            required
            autoComplete="email"
            placeholder={tx("naam@bedrijf.nl")}
            value={newEmail}
            onChange={(e) => {
              setNewEmail(e.target.value);
              setMessage(null);
            }}
          />
          <div className="sm:col-span-2">
            <PasswordField
              label={tx("Huidig wachtwoord")}
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                setMessage(null);
              }}
            >
              <p className="mt-1 text-xs text-inkSoft">
                {tx("Ter controle dat jij het bent. We sturen een link naar je nieuwe adres om het te bevestigen.")}
              </p>
              <div className="mt-1">
                <ForgotPassword />
              </div>
            </PasswordField>
          </div>
        </div>
      </Card>
    </form>
  );
}
