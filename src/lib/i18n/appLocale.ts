import { cache } from "react";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Locale } from "./locale";

// De taal van het platform voor dit verzoek. Ingelogd: de voorkeur van de
// gebruiker (User.locale). Niet ingelogd (inloggen, registreren, wachtwoord
// vergeten): ?lang=en in het adres (de knoppen op publito.nl/en zetten dat)
// of anders de cookie van een eerdere keuze.

export const LANG_COOKIE = "publito-lang";

export const asLocale = (v: unknown): Locale => (v === "en" ? "en" : "nl");

export const getAppLocale = cache(async (): Promise<Locale> => {
  const session = await getServerSession(authOptions).catch(() => null);
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { locale: true } }).catch(() => null);
    if (user) return asLocale(user.locale);
  }
  return asLocale((await cookies()).get(LANG_COOKIE)?.value);
});

/** Voor pagina's zonder login: ?lang= gaat voor, dan de cookie. */
export async function getGuestLocale(lang: unknown): Promise<Locale> {
  if (lang === "en" || lang === "nl") return lang;
  return asLocale((await cookies()).get(LANG_COOKIE)?.value);
}
