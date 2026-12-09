"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { editWebsiteSchema } from "@/lib/validations/websiteEdit";
import { editWebsiteAction } from "../actions";
import { useSay, useTx } from "@/components/AppLocale";

type Option = { id: string; name: string };
type WebsiteData = {
  id: string;
  domain: string;
  description: string;
  categoryId: string;
  countryId: string;
  languageId: string;
};

const EN: Record<string, string> = {
  "Website-gegevens bewerken": "Edit website details",
  Domein: "Domain",
  "Een domeinwijziging zet de website terug naar “in beoordeling”.": "Changing the domain puts the website back “under review”.",
  Omschrijving: "Description",
  Categorie: "Category",
  Land: "Country",
  Taal: "Language",
  "Bezig...": "Working...",
  Opslaan: "Save",
  Annuleren: "Cancel",
};

export default function EditWebsiteSection({
  website,
  categories,
  countries,
  languages,
}: {
  website: WebsiteData;
  categories: Option[];
  countries: Option[];
  languages: Option[];
}) {
  const router = useRouter();
  const tx = useTx(EN);
  const say = useSay();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    domain: website.domain,
    description: website.description,
    categoryId: website.categoryId,
    countryId: website.countryId,
    languageId: website.languageId,
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const input = { websiteId: website.id, ...form };
    const parsed = editWebsiteSchema.safeParse(input);
    if (!parsed.success) {
      setError(say(parsed.error.issues[0]?.message ?? "Ongeldige invoer"));
      return;
    }

    setLoading(true);
    try {
      const result = await editWebsiteAction(input);
      if (!result.success) {
        setError(say(result.error ?? "Er ging iets mis."));
        return;
      }
      router.refresh();
      setOpen(false);
    } catch {
      setError(say("Er ging iets mis. Probeer het opnieuw."));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full border border-line rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand";

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-sm text-brand hover:underline">
        {tx("Website-gegevens bewerken")}
      </button>
    );
  }

  return (
    <div className="bg-surface border border-line rounded-lg p-4">
      <h2 className="font-medium text-ink mb-3">{tx("Website-gegevens bewerken")}</h2>
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</div>
        )}
        <div>
          <label className="block text-sm text-ink mb-1">{tx("Domein")}</label>
          <input value={form.domain} onChange={(e) => set("domain", e.target.value)} className={inputClass} required />
          <p className="text-xs text-inkSoft mt-1">
            {tx("Een domeinwijziging zet de website terug naar “in beoordeling”.")}
          </p>
        </div>
        <div>
          <label className="block text-sm text-ink mb-1">{tx("Omschrijving")}</label>
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={3}
            className={inputClass}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm text-ink mb-1">{tx("Categorie")}</label>
            <select value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputClass}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-ink mb-1">{tx("Land")}</label>
            <select value={form.countryId} onChange={(e) => set("countryId", e.target.value)} className={inputClass}>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-ink mb-1">{tx("Taal")}</label>
            <select value={form.languageId} onChange={(e) => set("languageId", e.target.value)} className={inputClass}>
              {languages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary rounded-md px-4 py-2 text-sm font-medium disabled:opacity-60 transition"
          >
            {loading ? tx("Bezig...") : tx("Opslaan")}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="border border-line text-inkSoft rounded-md px-4 py-2 text-sm hover:bg-brandSoft transition-colors"
          >
            {tx("Annuleren")}
          </button>
        </div>
      </form>
    </div>
  );
}
