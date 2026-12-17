"use client";

import { useState } from "react";
import { setShowInDemoAction } from "../actions";

/**
 * Vinkje "Toon in demo": de site verschijnt (zonder domeinnaam en prijs) in
 * de AI-demo op de homepage en /ai-koppeling. Staat er minstens één site aan,
 * dan toont de demo alleen de aangevinkte (max 3, meeste bezoekers eerst).
 */
export default function ShowInDemoToggle({ websiteId, initial, hint }: { websiteId: string; initial: boolean; hint: string | null }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setBusy(true);
    setError(null);
    setOn(next); // meteen tonen; bij een fout terugzetten
    const res = await setShowInDemoAction(websiteId, next).catch(() => ({ ok: false, message: "Opslaan mislukt." }));
    if (!res.ok) {
      setOn(!next);
      setError(res.message);
    }
    setBusy(false);
  }

  return (
    <div className="mt-2 text-sm">
      <label className="inline-flex cursor-pointer items-center gap-2 text-ink">
        <input
          type="checkbox"
          checked={on}
          disabled={busy}
          onChange={(e) => toggle(e.target.checked)}
          className="h-4 w-4 accent-[var(--btn-pay-bg)]"
        />
        Toon in demo op de homepage
      </label>
      <p className="mt-0.5 text-xs text-inkSoft">
        {on && hint
          ? hint
          : "Zonder domeinnaam en prijs. Vink je één of meer sites aan, dan toont de demo alleen die (max 3, meeste bezoekers eerst); anders kiest Publito zelf sites met 500+ bezoekers."}
      </p>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
