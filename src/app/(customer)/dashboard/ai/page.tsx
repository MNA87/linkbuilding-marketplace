import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getMcpEnabled } from "@/lib/siteSettings";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { makeTx } from "@/lib/i18n/tx";
import { appUrl } from "@/lib/mcp/tools";
import { MAX_KEYS_PER_USER } from "@/lib/mcp/apiKeys";
import KeyManager from "./KeyManager";

export const metadata: Metadata = { title: "AI-koppeling" };

const EN = {
  "AI-koppeling": "AI connection",
  "Vraag je AI-assistent (Claude, Cursor en andere apps die MCP ondersteunen) om sites in de marktplaats te zoeken of je bestellingen te volgen. Je ziet dezelfde sites en jouw eigen prijzen, net als hier in het dashboard.":
    "Ask your AI assistant (Claude, Cursor and other apps that support MCP) to search the marketplace or follow your orders. You see the same sites and your own prices, just like here in the dashboard.",
  "De AI-koppeling staat op dit moment uit. Wil je hem gebruiken? Neem contact met ons op.":
    "The AI connection is currently switched off. Would you like to use it? Get in touch with us.",
  "Wat kan je assistent?": "What can your assistant do?",
  "Sites zoeken op niche, land, DR, verkeer en prijs": "Search sites by niche, country, DR, traffic and price",
  "Alle gegevens van één site opvragen, met jouw prijs": "Look up all details of one site, with your price",
  "Je bestellingen volgen: status, live-URL en verloopdatum": "Follow your orders: status, live URL and expiry date",
  "Alleen lezen: bestellen en betalen doe je altijd hier in het platform (de assistent geeft je de link).":
    "Read-only: you always order and pay here in the platform (the assistant gives you the link).",
};

export default async function AiConnectionPage() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "customer") redirect("/login");
  const [locale, enabled, keys] = await Promise.all([
    getAppLocale(),
    getMcpEnabled(),
    prisma.apiKey.findMany({
      where: { userId: session.user.id },
      orderBy: [{ revokedAt: { sort: "asc", nulls: "first" } }, { createdAt: "desc" }],
      take: 20,
      select: { id: true, name: true, prefix: true, createdAt: true, lastUsedAt: true, revokedAt: true },
    }),
  ]);
  const tx = makeTx(locale, EN);

  return (
    <div className="max-w-3xl min-w-0">
      <h1 className="font-serif text-2xl text-ink mb-1">{tx("AI-koppeling")}</h1>
      <p className="text-sm text-inkSoft mb-6">
        {tx(
          "Vraag je AI-assistent (Claude, Cursor en andere apps die MCP ondersteunen) om sites in de marktplaats te zoeken of je bestellingen te volgen. Je ziet dezelfde sites en jouw eigen prijzen, net als hier in het dashboard."
        )}
      </p>

      {!enabled ? (
        <div className="bg-surface border border-line rounded-lg p-4 text-sm text-inkSoft">
          {tx("De AI-koppeling staat op dit moment uit. Wil je hem gebruiken? Neem contact met ons op.")}
        </div>
      ) : (
        <>
          <div className="bg-surface border border-line rounded-lg p-4 mb-6">
            <h2 className="text-sm font-medium text-ink mb-2">{tx("Wat kan je assistent?")}</h2>
            <ul className="text-sm text-inkSoft grid gap-1 list-disc pl-5">
              <li>{tx("Sites zoeken op niche, land, DR, verkeer en prijs")}</li>
              <li>{tx("Alle gegevens van één site opvragen, met jouw prijs")}</li>
              <li>{tx("Je bestellingen volgen: status, live-URL en verloopdatum")}</li>
            </ul>
            <p className="text-xs text-inkSoft mt-3">
              {tx("Alleen lezen: bestellen en betalen doe je altijd hier in het platform (de assistent geeft je de link).")}
            </p>
          </div>
          <KeyManager
            endpoint={`${appUrl()}/api/mcp`}
            maxKeys={MAX_KEYS_PER_USER}
            keys={keys.map((k) => ({
              id: k.id,
              name: k.name,
              prefix: k.prefix,
              createdAt: k.createdAt.toISOString(),
              lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
              revokedAt: k.revokedAt?.toISOString() ?? null,
            }))}
          />
        </>
      )}
    </div>
  );
}
