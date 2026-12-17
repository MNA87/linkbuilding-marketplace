import { after } from "next/server";
import { isRateLimited } from "@/lib/rateLimit";
import { cleanSignal, STAT_DEFAULT_URL, STAT_MAX_BYTES } from "@/lib/stat";

// Ontvangt de statistiek-seintjes van de publieke site (zie src/lib/stat.ts)
// en stuurt ze door naar de statistiekapp van de eigenaar, met de
// User-Agent van de bezoeker erbij (voor apparaat/browser en botfilter).
// Het IP-adres gaat niet mee en wordt niet bewaard (alleen kort in het
// geheugen voor de limiet hieronder). Antwoordt altijd 204: de browser
// hoeft niets te weten.
//
// STAT_URL (omgeving) kan het doel vervangen, bv. voor een lokale test;
// "uit" zet het doorsturen uit.

const OWN_HOSTS = new Set(["publito.nl", "www.publito.nl", "mijn.publito.nl"]);

function sameSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  if (OWN_HOSTS.has(host)) return true;
  const own = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  return own !== "" && host === own;
}

const done = () => new Response(null, { status: 204 });

export async function POST(req: Request) {
  const target = process.env.STAT_URL ?? STAT_DEFAULT_URL;
  if (target === "uit" || !sameSite(req)) return done();

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`stat:${ip}`, 120, 60_000)) return done();

  const text = await req.text();
  if (!text || text.length > STAT_MAX_BYTES) return done();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return done();
  }
  const signal = cleanSignal(body);
  if (!signal) return done();

  const ua = (req.headers.get("user-agent") ?? "").slice(0, 400);
  after(async () => {
    try {
      await fetch(target, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...signal, ua }),
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // Statistiek mag nooit iets breken; een gemist seintje is geen probleem.
    }
  });
  return done();
}
