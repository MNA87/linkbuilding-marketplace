import { authenticateApiKey, keyFromHeader } from "@/lib/mcp/apiKeys";
import { handleBody } from "@/lib/mcp/protocol";
import { getMcpEnabled } from "@/lib/siteSettings";
import { isRateLimited } from "@/lib/rateLimit";

// AI-koppeling (MCP) voor klanten: zie src/lib/mcp/. Alleen POST met
// "Authorization: Bearer pub_…" (sleutel uit het klantdashboard). Geen
// sessies en geen server-events: elk verzoek krijgt direct een JSON-antwoord.
// Alleen lezen; de klant ziet niets wat hij in zijn dashboard niet ook ziet.

export const dynamic = "force-dynamic";

const MAX_BYTES = 64 * 1024;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

const rpcError = (status: number, code: number, message: string, headers: Record<string, string> = {}) =>
  json({ jsonrpc: "2.0", id: null, error: { code, message } }, status, headers);

const OWN_HOSTS = new Set(["publito.nl", "www.publito.nl", "mijn.publito.nl"]);

// Browsers sturen een Origin mee; AI-apps en terminals niet. Een vreemde
// Origin weigeren we (bescherming tegen DNS-rebinding, zoals de MCP-spec vraagt).
function originAllowed(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = new URL(origin).host.toLowerCase();
    const own = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
    return OWN_HOSTS.has(host) || host === own;
  } catch {
    return false;
  }
}

const UNAUTHORIZED = { "www-authenticate": 'Bearer realm="publito"' };

export async function POST(req: Request) {
  if (!originAllowed(req)) return rpcError(403, -32000, "Origin not allowed");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`mcp-ip:${ip}`, 300, 60_000)) return rpcError(429, -32000, "Too many requests");

  if (!(await getMcpEnabled())) return rpcError(503, -32000, "De AI-koppeling van Publito staat (nog) uit.");

  const key = keyFromHeader(req.headers.get("authorization"));
  if (!key) return rpcError(401, -32001, "Geef je Publito-sleutel mee: Authorization: Bearer pub_…", UNAUTHORIZED);
  // Een sleutel raden is onmogelijk (256 bits); de limiet per IP hierboven
  // houdt de database rustig.
  const caller = await authenticateApiKey(key);
  if (!caller) return rpcError(401, -32001, "Deze sleutel is ongeldig of ingetrokken.", UNAUTHORIZED);
  if (isRateLimited(`mcp-key:${caller.keyId}`, 60, 60_000)) return rpcError(429, -32000, "Te veel verzoeken, probeer het over een minuut opnieuw.");

  const text = await req.text();
  if (text.length > MAX_BYTES) return rpcError(413, -32600, "Request too large");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return rpcError(400, -32700, "Parse error");
  }

  const result = await handleBody(body, caller);
  // Alleen notificaties: 202 zonder inhoud (zo vraagt de spec het).
  if (result === null) return new Response(null, { status: 202 });
  return json(result);
}

// Geen server-events en geen sessies om af te sluiten.
export function GET() {
  return new Response(null, { status: 405, headers: { allow: "POST" } });
}

export function DELETE() {
  return new Response(null, { status: 405, headers: { allow: "POST" } });
}
