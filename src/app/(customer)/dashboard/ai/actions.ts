"use server";

import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateApiKey, MAX_KEYS_PER_USER } from "@/lib/mcp/apiKeys";
import { getMcpEnabled } from "@/lib/siteSettings";
import { isRateLimited } from "@/lib/rateLimit";

const nameSchema = z.string().trim().min(2, "Geef de sleutel een naam van minimaal 2 tekens.").max(60);

/** Nieuwe sleutel voor de AI-koppeling. De sleutel zelf komt alleen nu terug. */
export async function createApiKeyAction(input: unknown): Promise<{ error: string | null; key?: string }> {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "customer") return { error: "Niet toegestaan." };
  if (!(await getMcpEnabled())) return { error: "De AI-koppeling staat op dit moment uit." };
  if (isRateLimited(`apikey:${session.user.id}`, 10, 15 * 60_000)) {
    return { error: "Te vaak aangevraagd. Probeer het over een kwartier opnieuw." };
  }
  const parsed = nameSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ongeldige invoer" };

  const active = await prisma.apiKey.count({ where: { userId: session.user.id, revokedAt: null } });
  if (active >= MAX_KEYS_PER_USER) {
    return { error: `Je hebt al ${MAX_KEYS_PER_USER} sleutels. Trek er eerst een in.` };
  }
  const { key, prefix, hash } = generateApiKey();
  await prisma.apiKey.create({ data: { name: parsed.data, prefix, hash, userId: session.user.id } });
  revalidatePath("/dashboard/ai");
  return { error: null, key };
}

/** Sleutel intrekken: werkt meteen, en kan niet ongedaan worden gemaakt. */
export async function revokeApiKeyAction(id: unknown): Promise<{ error: string | null }> {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "customer") return { error: "Niet toegestaan." };
  if (typeof id !== "string") return { error: "Ongeldige invoer" };
  await prisma.apiKey.updateMany({ where: { id, userId: session.user.id, revokedAt: null }, data: { revokedAt: new Date() } });
  revalidatePath("/dashboard/ai");
  return { error: null };
}
