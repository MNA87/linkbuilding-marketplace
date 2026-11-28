"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LANG_COOKIE, asLocale } from "./appLocale";

// Taal kiezen in het platform (accountmenu). Ingelogd: opgeslagen bij de
// gebruiker, zodat ook de mails in die taal gaan. Altijd ook een cookie, voor
// de pagina's zonder login (inloggen, wachtwoord vergeten).
export async function setLocaleAction(input: unknown): Promise<{ ok: boolean }> {
  const locale = asLocale(input);
  const session = await getServerSession(authOptions);
  if (session?.user?.id) {
    await prisma.user.update({ where: { id: session.user.id }, data: { locale } });
  }
  (await cookies()).set(LANG_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true };
}
