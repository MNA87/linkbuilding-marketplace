"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppLocale, useSay, useTx } from "@/components/AppLocale";
import { formatDate, formatDateTime } from "@/lib/i18n/format";
import { createApiKeyAction, revokeApiKeyAction } from "./actions";

const EN = {
  "Sleutels": "Keys",
  "Naam van de sleutel": "Key name",
  "bijv. Claude op mijn laptop": "e.g. Claude on my laptop",
  "Sleutel aanmaken": "Create key",
  "Bezig...": "Working...",
  "Je nieuwe sleutel": "Your new key",
  "Kopieer hem nu: je ziet hem maar één keer. Kwijt? Trek hem in en maak een nieuwe.":
    "Copy it now: you only see it once. Lost it? Revoke it and create a new one.",
  "Kopieer": "Copy",
  "Gekopieerd": "Copied",
  "Nog geen sleutels.": "No keys yet.",
  "Aangemaakt {d}": "Created {d}",
  "laatst gebruikt {d}": "last used {d}",
  "nog niet gebruikt": "not used yet",
  "Ingetrokken {d}": "Revoked {d}",
  "Intrekken": "Revoke",
  "Zeker weten? Apps met deze sleutel werken daarna niet meer.": "Are you sure? Apps using this key will stop working.",
  "Ja, intrekken": "Yes, revoke",
  "Annuleren": "Cancel",
  "Zo koppel je het": "How to connect",
  "Adres van de koppeling": "Connection address",
  "Plak in een terminal:": "Paste in a terminal:",
  "In Instellingen → Developer → Edit Config (claude_desktop_config.json), daarna Claude herstarten. Vraagt om Node.js.":
    "In Settings → Developer → Edit Config (claude_desktop_config.json), then restart Claude. Requires Node.js.",
  "In ~/.cursor/mcp.json (of Instellingen → MCP):": "In ~/.cursor/mcp.json (or Settings → MCP):",
  "Andere apps: gebruik het adres hierboven met de header Authorization: Bearer en je sleutel.":
    "Other apps: use the address above with the header Authorization: Bearer and your key.",
  "Probeer daarna: “Zoek drie woonsites in Nederland met DR 30+ onder € 200 via Publito.”":
    "Then try: “Find three home & living sites in the Netherlands with DR 30+ under € 200 on Publito.”",
  "JOUW-SLEUTEL": "YOUR-KEY",
  "Je hebt het maximum van {n} sleutels bereikt.": "You have reached the maximum of {n} keys.",
};

type Key = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt: string | null; revokedAt: string | null };

function CopyBlock({ text, label }: { text: string; label?: string }) {
  const tx = useTx(EN);
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative min-w-0">
      {label && <p className="text-xs text-inkSoft mb-1">{label}</p>}
      <pre className="bg-[#0f1a17] text-[#e6efe9] text-xs rounded-md p-3 pr-20 overflow-x-auto whitespace-pre">{text}</pre>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard
            ?.writeText(text)
            .then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            })
            .catch(() => undefined)
        }
        className={`absolute right-2 ${label ? "top-7" : "top-2"} rounded border border-white/20 bg-white/10 px-2 py-1 text-[11px] text-white hover:bg-white/20`}
      >
        {copied ? tx("Gekopieerd") : tx("Kopieer")}
      </button>
    </div>
  );
}

export default function KeyManager({ endpoint, keys, maxKeys }: { endpoint: string; keys: Key[]; maxKeys: number }) {
  const router = useRouter();
  const tx = useTx(EN);
  const say = useSay();
  const locale = useAppLocale();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  const active = keys.filter((k) => !k.revokedAt).length;
  const shown = newKey ?? `pub_${tx("JOUW-SLEUTEL")}`;

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createApiKeyAction(name);
    setBusy(false);
    if (res.error) return setError(say(res.error));
    setNewKey(res.key ?? null);
    setName("");
    router.refresh();
  }

  async function revoke(id: string) {
    setBusy(true);
    const res = await revokeApiKeyAction(id);
    setBusy(false);
    setConfirm(null);
    if (res.error) return setError(say(res.error));
    router.refresh();
  }

  return (
    <div className="grid gap-6 [&>*]:min-w-0">
      <section className="bg-surface border border-line rounded-lg p-4">
        <h2 className="text-sm font-medium text-ink mb-3">{tx("Sleutels")}</h2>
        {active < maxKeys ? (
          <form onSubmit={create} className="flex flex-wrap gap-2 mb-4">
            <label className="sr-only" htmlFor="key-name">
              {tx("Naam van de sleutel")}
            </label>
            <input
              id="key-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder={tx("bijv. Claude op mijn laptop")}
              className="min-w-0 flex-1 rounded-md border border-line px-3 py-2 text-sm"
            />
            <button type="submit" disabled={busy} className="rounded-md bg-brand px-4 py-2 text-sm text-white disabled:opacity-60">
              {busy ? tx("Bezig...") : tx("Sleutel aanmaken")}
            </button>
          </form>
        ) : (
          <p className="text-sm text-inkSoft mb-4">{tx("Je hebt het maximum van {n} sleutels bereikt.", { n: maxKeys })}</p>
        )}
        {error && <p className="text-sm text-red-600 mb-3">{error}</p>}

        {newKey && (
          <div className="mb-4 rounded-md border border-brand bg-brandSoft/40 p-3">
            <p className="text-sm font-medium text-ink">{tx("Je nieuwe sleutel")}</p>
            <p className="text-xs text-inkSoft mb-2">{tx("Kopieer hem nu: je ziet hem maar één keer. Kwijt? Trek hem in en maak een nieuwe.")}</p>
            <CopyBlock text={newKey} />
          </div>
        )}

        {keys.length === 0 ? (
          <p className="text-sm text-inkSoft">{tx("Nog geen sleutels.")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className={`text-sm ${k.revokedAt ? "text-inkSoft line-through" : "text-ink"}`}>
                    {k.name} <span className="font-mono text-xs text-inkSoft">{k.prefix}…</span>
                  </p>
                  <p className="text-xs text-inkSoft">
                    {k.revokedAt
                      ? tx("Ingetrokken {d}", { d: formatDate(k.revokedAt, locale) })
                      : `${tx("Aangemaakt {d}", { d: formatDate(k.createdAt, locale) })} · ${
                          k.lastUsedAt ? tx("laatst gebruikt {d}", { d: formatDateTime(k.lastUsedAt, locale) }) : tx("nog niet gebruikt")
                        }`}
                  </p>
                </div>
                {!k.revokedAt &&
                  (confirm === k.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-inkSoft">{tx("Zeker weten? Apps met deze sleutel werken daarna niet meer.")}</span>
                      <button type="button" onClick={() => revoke(k.id)} disabled={busy} className="rounded-md border border-red-300 px-2.5 py-1 text-xs text-red-700">
                        {tx("Ja, intrekken")}
                      </button>
                      <button type="button" onClick={() => setConfirm(null)} className="rounded-md border border-line px-2.5 py-1 text-xs text-inkSoft">
                        {tx("Annuleren")}
                      </button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirm(k.id)} className="rounded-md border border-line px-2.5 py-1 text-xs text-inkSoft hover:text-ink">
                      {tx("Intrekken")}
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-surface border border-line rounded-lg p-4 grid gap-4 [&>*]:min-w-0">
        <h2 className="text-sm font-medium text-ink">{tx("Zo koppel je het")}</h2>
        <CopyBlock label={tx("Adres van de koppeling")} text={endpoint} />
        <div>
          <p className="text-sm font-medium text-ink mb-1">Claude Code</p>
          <CopyBlock
            label={tx("Plak in een terminal:")}
            text={`claude mcp add --transport http publito ${endpoint} --header "Authorization: Bearer ${shown}"`}
          />
        </div>
        <div>
          <p className="text-sm font-medium text-ink mb-1">Claude Desktop</p>
          <CopyBlock
            label={tx("In Instellingen → Developer → Edit Config (claude_desktop_config.json), daarna Claude herstarten. Vraagt om Node.js.")}
            text={JSON.stringify(
              {
                mcpServers: {
                  publito: {
                    command: "npx",
                    args: ["-y", "mcp-remote", endpoint, "--header", "Authorization:${PUBLITO_AUTH}"],
                    env: { PUBLITO_AUTH: `Bearer ${shown}` },
                  },
                },
              },
              null,
              2
            )}
          />
        </div>
        <div>
          <p className="text-sm font-medium text-ink mb-1">Cursor</p>
          <CopyBlock
            label={tx("In ~/.cursor/mcp.json (of Instellingen → MCP):")}
            text={JSON.stringify({ mcpServers: { publito: { url: endpoint, headers: { Authorization: `Bearer ${shown}` } } } }, null, 2)}
          />
        </div>
        <p className="text-xs text-inkSoft">{tx("Andere apps: gebruik het adres hierboven met de header Authorization: Bearer en je sleutel.")}</p>
        <p className="text-sm text-ink">{tx("Probeer daarna: “Zoek drie woonsites in Nederland met DR 30+ onder € 200 via Publito.”")}</p>
      </section>
    </div>
  );
}
