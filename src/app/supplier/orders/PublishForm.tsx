"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { markPlacementPublishedAction } from "./actions";
import { useAppLocale, useSay } from "@/components/AppLocale";

export default function PublishForm({ orderItemId }: { orderItemId: string }) {
  const router = useRouter();
  const en = useAppLocale() === "en";
  const say = useSay();
  const [liveUrl, setLiveUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await markPlacementPublishedAction({ orderItemId, liveUrl });
      if (!result.success) {
        setError(say(result.error ?? "Er ging iets mis."));
        return;
      }
      router.refresh();
    } catch {
      setError(say("Er ging iets mis. Probeer het opnieuw."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <input
        type="url"
        placeholder="https://... (live URL)"
        value={liveUrl}
        onChange={(e) => setLiveUrl(e.target.value)}
        required
        className="flex-1 border border-line rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
      />
      <button
        type="submit"
        disabled={loading}
        className="btn-primary rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-60 transition"
      >
        {loading ? (en ? "Working..." : "Bezig...") : en ? "Mark as live" : "Markeer als live"}
      </button>
    </form>
  );
}
