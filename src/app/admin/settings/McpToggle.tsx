"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setMcpAction } from "./actions";

export default function McpToggle({ initialEnabled }: { initialEnabled: boolean }) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setLoading(true);
    setError(null);
    const next = !enabled;
    const result = await setMcpAction(next);
    if (!result.success) {
      setError(result.error ?? "Opslaan mislukt.");
    } else {
      setEnabled(next);
      router.refresh();
    }
    setLoading(false);
  }

  return (
    <div className="bg-surface border border-line rounded-lg p-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-ink">AI-koppeling (MCP) voor klanten</p>
          <p className="text-sm text-inkSoft mt-0.5">
            {enabled
              ? "Aan — klanten zien in hun dashboard ‘AI-koppeling’ en kunnen een sleutel aanmaken om Publito te koppelen aan Claude, Cursor e.d. Alleen lezen: sites zoeken en eigen orders bekijken."
              : "Uit — /api/mcp weigert alles en klanten zien de AI-koppeling niet."}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={loading}
          className={`shrink-0 rounded-md border px-3 py-2 text-sm disabled:opacity-60 ${
            enabled ? "border-brand bg-brandSoft text-brand" : "border-line text-inkSoft"
          }`}
        >
          {loading ? "Bezig..." : enabled ? "Zet uit" : "Zet aan"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
    </div>
  );
}
