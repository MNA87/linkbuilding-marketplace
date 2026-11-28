"use client";

import { useState } from "react";
import { useSay, useTx } from "@/components/AppLocale";

type Photo = { id: number; thumbUrl: string; alt: string; photographer: string; pageUrl: string };


const EN: Record<string, string> = {
  "Typ minimaal 2 tekens.": "Type at least 2 characters.",
  "Zoeken lukte niet.": "Searching did not work.",
  "Zoeken lukte niet. Probeer het opnieuw.": "Searching did not work. Please try again.",
  "Deze foto kon niet worden toegevoegd.": "This photo could not be added.",
  "Deze foto kon niet worden toegevoegd. Probeer het opnieuw.": "This photo could not be added. Please try again.",
  "Bijv. energie, tuin, kantoor...": "E.g. energy, garden, office...",
  "Zoeken...": "Searching...",
  "Zoeken": "Search",
  "Geen foto's gevonden. Probeer een ander (of Engels) zoekwoord.": "No photos found. Try another search term.",
  "Foto van {name}": "Photo by {name}",
  "Toevoegen...": "Adding...",
  "Foto's van Pixabay": "Photos from Pixabay",
  "Laden...": "Loading...",
  "Meer foto's": "More photos",
};

export default function PhotoPicker({ onPicked }: { onPicked: (key: string) => void }) {
  const tx = useTx(EN);
  const say = useSay();
  const [term, setTerm] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [page, setPage] = useState(1);
  const [totalHits, setTotalHits] = useState(0);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);
  const [pickingId, setPickingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(nextPage: number) {
    if (term.trim().length < 2) {
      setError(tx("Typ minimaal 2 tekens."));
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/photos/search?q=${encodeURIComponent(term.trim())}&page=${nextPage}`);
      const body = await res.json();
      if (!res.ok) {
        setError(say(body.error ?? tx("Zoeken lukte niet.")));
        return;
      }
      setPhotos((prev) => (nextPage === 1 ? body.photos : [...prev, ...body.photos]));
      setTotalHits(body.totalHits);
      setPage(nextPage);
      setSearched(true);
    } catch {
      setError(tx("Zoeken lukte niet. Probeer het opnieuw."));
    } finally {
      setSearching(false);
    }
  }

  async function pick(photo: Photo) {
    setPickingId(photo.id);
    setError(null);
    try {
      const res = await fetch("/api/photos/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: photo.id }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(say(body.error ?? tx("Deze foto kon niet worden toegevoegd.")));
        return;
      }
      onPicked(body.key);
    } catch {
      setError(tx("Deze foto kon niet worden toegevoegd. Probeer het opnieuw."));
    } finally {
      setPickingId(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input
          type="text"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          // Enter must search here, not submit the whole order form.
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search(1);
            }
          }}
          placeholder={tx("Bijv. energie, tuin, kantoor...")}
          maxLength={100}
          className="min-w-0 flex-1 border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        />
        <button
          type="button"
          onClick={() => search(1)}
          disabled={searching}
          className="inline-flex shrink-0 items-center justify-center rounded-md border border-line bg-surface px-5 py-2 text-sm font-medium text-ink hover:bg-brandSoft disabled:opacity-60 transition"
        >
          {searching && page === 1 ? tx("Zoeken...") : tx("Zoeken")}
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {searched && photos.length === 0 && !error && (
        <p className="text-sm text-inkSoft">{tx("Geen foto's gevonden. Probeer een ander (of Engels) zoekwoord.")}</p>
      )}

      {photos.length > 0 && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {photos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => pick(photo)}
                disabled={pickingId !== null}
                title={photo.alt || tx("Foto van {name}", { name: photo.photographer })}
                className="relative aspect-[4/3] overflow-hidden rounded-md border border-line hover:ring-2 hover:ring-brand focus:outline-none focus:ring-2 focus:ring-brand disabled:cursor-wait"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.thumbUrl} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
                {pickingId === photo.id && (
                  <span className="absolute inset-0 flex items-center justify-center bg-white/70 text-xs font-medium text-ink">
                    {tx("Toevoegen...")}
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between text-xs text-inkSoft">
            <a href="https://pixabay.com/" target="_blank" rel="noopener noreferrer" className="hover:underline">
              {tx("Foto's van Pixabay")}
            </a>
            {photos.length < totalHits && (
              <button
                type="button"
                onClick={() => search(page + 1)}
                disabled={searching}
                className="text-brand hover:underline disabled:opacity-60"
              >
                {searching ? tx("Laden...") : tx("Meer foto's")}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
