import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

// Sleutels voor de AI-koppeling (MCP). Formaat "pub_" + 43 tekens base64url
// (32 willekeurige bytes). In de database staat alleen de SHA-256; een
// gelekte database geeft dus geen bruikbare sleutels.
export const KEY_PREFIX = "pub_";
export const MAX_KEYS_PER_USER = 5;

export function generateApiKey(): { key: string; prefix: string; hash: string } {
  const key = KEY_PREFIX + randomBytes(32).toString("base64url");
  return { key, prefix: key.slice(0, 8), hash: hashApiKey(key) };
}

export function hashApiKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

/** Haalt de sleutel uit "Authorization: Bearer pub_…" (of alleen "pub_…"). */
export function keyFromHeader(header: string | null): string | null {
  if (!header) return null;
  const raw = header.replace(/^Bearer\s+/i, "").trim();
  return /^pub_[A-Za-z0-9_-]{43}$/.test(raw) ? raw : null;
}

export type McpCaller = { keyId: string; userId: string; companyId: string | null; locale: "nl" | "en" };

/**
 * De klant achter een sleutel: alleen een actieve klant (rol customer) met
 * een niet-ingetrokken sleutel. lastUsedAt hooguit eens per minuut bijwerken.
 */
export async function authenticateApiKey(key: string): Promise<McpCaller | null> {
  const row = await prisma.apiKey.findUnique({
    where: { hash: hashApiKey(key) },
    select: {
      id: true,
      revokedAt: true,
      lastUsedAt: true,
      user: { select: { id: true, status: true, companyId: true, locale: true, role: { select: { name: true } } } },
    },
  });
  if (!row || row.revokedAt) return null;
  if (row.user.status !== "active" || row.user.role.name !== "customer") return null;
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60_000) {
    await prisma.apiKey.update({ where: { id: row.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  }
  return { keyId: row.id, userId: row.user.id, companyId: row.user.companyId, locale: row.user.locale === "en" ? "en" : "nl" };
}
