"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { durationLabel } from "@/lib/placementPeriod";
import { renewAndCheckoutAction } from "./actions";
import { useAppLocale, useSay, useTx } from "@/components/AppLocale";

const EN: Record<string, string> = {
  "Er ging iets mis. Probeer het opnieuw.": "Something went wrong. Please try again.",
  "Afrekenen lukte niet. Probeer het opnieuw.": "Checkout did not work. Please try again.",
  "Nieuwe einddatum": "New end date",
  Bedrag: "Amount",
  "excl. BTW": "excl. VAT",
  "Je hebt al een verlenging klaarstaan (+{period}). Kies je hierboven iets anders, dan passen we dat aan.":
    "You already have a renewal ready (+{period}). If you choose something else above, we will update it.",
  "Bezig...": "Working...",
  "Verlengen en afrekenen →": "Renew and check out →",
  "Betalen met iDEAL · factuur met BTW": "Pay with iDEAL · invoice with VAT",
};

export type RenewOption = { years: number; price: string; newEnd: string };

// Pick +1, +2 or +3 years; the renewal goes into the cart, where it's paid
// like any other order.
export default function RenewPanel({
  orderItemId,
  options,
  inCartYears,
}: {
  orderItemId: string;
  options: RenewOption[];
  inCartYears: number | null;
}) {
  const router = useRouter();
  const tx = useTx(EN);
  const say = useSay();
  const locale = useAppLocale();
  const [years, setYears] = useState(inCartYears ?? options[0]?.years ?? 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = options.find((o) => o.years === years) ?? options[0];

  async function renew() {
    setLoading(true);
    setError(null);
    const res = await renewAndCheckoutAction(orderItemId, years).catch(() => null);
    if (!res || res.error) {
      setError(say(res?.error ?? tx("Er ging iets mis. Probeer het opnieuw.")));
      setLoading(false);
      return;
    }
    // Reguliere klant: door naar de betaalpagina (Stripe).
    if (res.checkoutUrl) {
      window.location.href = res.checkoutUrl;
      return;
    }
    // Bureau (op rekening) of testmodus: klaar — terug naar de plaatsing met
    // de nieuwe einddatum.
    if (res.onAccount || res.testMode) {
      router.push(`/dashboard/orders/${res.orderId}?checkout=success${res.onAccount ? "&rekening=1" : "&test=true"}`);
      router.refresh();
      return;
    }
    setError(tx("Afrekenen lukte niet. Probeer het opnieuw."));
    setLoading(false);
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => (
          <button
            key={o.years}
            type="button"
            onClick={() => setYears(o.years)}
            aria-pressed={o.years === years}
            className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
              o.years === years ? "border-brand bg-brandSoft/40 ring-1 ring-brand" : "border-line hover:bg-gray-50"
            }`}
          >
            <div className="text-sm font-semibold text-ink">+{durationLabel(o.years, locale)}</div>
            <div className="text-xs text-inkSoft mt-0.5">€{o.price}</div>
          </button>
        ))}
      </div>

      {chosen && (
        <div className="mt-4 text-sm">
          <div className="flex justify-between border-t border-dashed border-line py-2">
            <span className="text-inkSoft">{tx("Nieuwe einddatum")}</span>
            <span className="font-semibold text-ink">{chosen.newEnd}</span>
          </div>
          <div className="flex justify-between border-t border-dashed border-line py-2">
            <span className="text-inkSoft">{tx("Bedrag")}</span>
            <span className="font-semibold text-ink">€{chosen.price} {tx("excl. BTW")}</span>
          </div>
        </div>
      )}

      {inCartYears && (
        <p className="mt-1 text-xs text-emerald-700">
          {tx("Je hebt al een verlenging klaarstaan (+{period}). Kies je hierboven iets anders, dan passen we dat aan.", { period: durationLabel(inCartYears, locale) })}
        </p>
      )}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <button
        type="button"
        onClick={renew}
        disabled={loading}
        className="btn-pay mt-3 w-full rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
      >
        {loading ? tx("Bezig...") : tx("Verlengen en afrekenen →")}
      </button>
      <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-inkSoft">
        <Lock size={12} />
        {tx("Betalen met iDEAL · factuur met BTW")}
      </p>
    </div>
  );
}
