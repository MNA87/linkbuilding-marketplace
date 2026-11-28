"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { deleteAccountAction } from "@/lib/actions/account";
import { inputClass } from "./ui";
import { useSay, useTx } from "@/components/AppLocale";

const EN: Record<string, string> = {
  "Er ging iets mis.": "Something went wrong.",
  "Er ging iets mis. Probeer het opnieuw.": "Something went wrong. Please try again.",
  "Account verwijderen": "Delete account",
  "Je persoonsgegevens worden gewist. Orders en facturen blijven geanonimiseerd bewaard, zoals de wet vereist.":
    "Your personal data will be erased. Orders and invoices are kept anonymised, as required by law.",
  Verwijderen: "Delete",
  "Dit kan niet ongedaan worden gemaakt. Typ je e-mailadres": "This cannot be undone. Type your email address",
  "ter bevestiging:": "to confirm:",
  "Bezig...": "Working...",
  "Definitief verwijderen": "Delete permanently",
  Annuleren: "Cancel",
};

// "Account verwijderen" in the Privacy tab: confirmed by typing the e-mail
// address, right there in the row.
export default function DeleteAccount({ email }: { email: string }) {
  const tx = useTx(EN);
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    setError(null);
    setLoading(true);
    try {
      const result = await deleteAccountAction(confirmEmail);
      if (!result.success) {
        setError(say(result.error ?? tx("Er ging iets mis.")));
        return;
      }
      await signOut({ callbackUrl: "/login" });
    } catch {
      setError(tx("Er ging iets mis. Probeer het opnieuw."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border-t border-line pt-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-red-700">{tx("Account verwijderen")}</p>
          <p className="text-sm text-inkSoft">
            {tx("Je persoonsgegevens worden gewist. Orders en facturen blijven geanonimiseerd bewaard, zoals de wet vereist.")}
          </p>
        </div>
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="shrink-0 self-start rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 sm:self-auto"
          >
            {tx("Verwijderen")}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50/60 p-4">
          <label className="block text-sm text-ink">
            {tx("Dit kan niet ongedaan worden gemaakt. Typ je e-mailadres")} (<strong className="font-semibold">{email}</strong>
            ) {tx("ter bevestiging:")}
            <input
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              className={`${inputClass} mt-2`}
            />
          </label>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading || confirmEmail.trim().toLowerCase() !== email.toLowerCase()}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {loading ? tx("Bezig...") : tx("Definitief verwijderen")}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setError(null);
                setConfirmEmail("");
              }}
              className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-gray-50"
            >
              {tx("Annuleren")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
