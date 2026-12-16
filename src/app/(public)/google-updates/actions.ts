"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { isRateLimited } from "@/lib/rateLimit";
import { confirmSubscription, subscribe, unsubscribe } from "@/lib/updateSubscribers";
import type { Locale } from "@/lib/i18n/locale";

// Aanmelden voor een mail bij een nieuwe Google-update, en de knoppen op de
// pagina's bevestigen/afmelden (src/lib/updateSubscribers.ts).

const TEXT = {
  nl: {
    invalid: "Vul een geldig e-mailadres in.",
    tooSoon: "Je hebt je net al aangemeld. Kijk in je mail, of probeer het over een paar minuten opnieuw.",
    failed: "Aanmelden lukte niet. Probeer het later opnieuw.",
  },
  en: {
    invalid: "Please enter a valid email address.",
    tooSoon: "You just signed up. Check your email, or try again in a few minutes.",
    failed: "Signing up failed. Please try again later.",
  },
};

const emailSchema = z.string().trim().toLowerCase().email().max(254);

export async function subscribeAction(input: { email: unknown; fax?: unknown }, localeInput: unknown): Promise<{ ok: boolean; message?: string }> {
  const locale: Locale = localeInput === "en" ? "en" : "nl";
  const t = TEXT[locale];
  // Een ingevuld onzichtbaar veld = een robot: doe alsof het gelukt is.
  if (typeof input.fax === "string" && input.fax.trim()) return { ok: true };
  const parsed = emailSchema.safeParse(input.email);
  if (!parsed.success) return { ok: false, message: t.invalid };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`update-subscribe:${ip}`, 5, 10 * 60_000)) return { ok: false, message: t.tooSoon };
  try {
    await subscribe(parsed.data, locale);
    return { ok: true };
  } catch (err) {
    console.error("google-updates: aanmelden mislukt", err);
    return { ok: false, message: t.failed };
  }
}

export async function confirmAction(token: string): Promise<boolean> {
  return confirmSubscription(String(token ?? "").slice(0, 100));
}

export async function unsubscribeAction(token: string): Promise<boolean> {
  return unsubscribe(String(token ?? "").slice(0, 100));
}
