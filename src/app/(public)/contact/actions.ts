"use server";

import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sendContactFormEmail } from "@/lib/email";
import { isRateLimited } from "@/lib/rateLimit";
import { getSiteSettings } from "@/lib/cms/content";
import { CONTACT_SUBJECTS, contactSchemaFor } from "@/lib/validations/contact";
import type { Locale } from "@/lib/i18n/locale";

const TEXT = {
  nl: {
    invalid: "Ongeldige invoer",
    tooSoon: "Je hebt net al een bericht gestuurd. Probeer het over een paar minuten opnieuw.",
    failed: (email: string) => `Versturen lukte niet. Mail ons direct op ${email}.`,
    thanks: "Bedankt! We nemen binnen twee werkdagen contact met je op.",
  },
  en: {
    invalid: "Invalid input",
    tooSoon: "You just sent a message. Please try again in a few minutes.",
    failed: (email: string) => `Sending failed. Please email us directly at ${email}.`,
    thanks: "Thank you! We will get back to you within two working days.",
  },
};

export async function contactAction(input: unknown, localeInput: unknown = "nl"): Promise<{ ok: boolean; message: string }> {
  const locale: Locale = localeInput === "en" ? "en" : "nl";
  const t = TEXT[locale];
  const parsed = contactSchemaFor(locale).safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? t.invalid };
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (isRateLimited(`contact:${ip}`, 3, 10 * 60_000)) {
    return { ok: false, message: t.tooSoon };
  }

  const { settings } = await getSiteSettings();
  const fallbackEmail = settings.contact.contactEmail;
  const label = CONTACT_SUBJECTS.find((s) => s.value === parsed.data.subject)?.label ?? parsed.data.subject;
  const admins = await prisma.user
    .findMany({ where: { role: { name: "admin" } }, select: { email: true } })
    .catch(() => [] as { email: string }[]);
  const recipients = admins.length ? admins.map((a) => a.email) : [fallbackEmail];

  const results = await Promise.all(
    recipients.map((to) => sendContactFormEmail(to, { ...parsed.data, subject: locale === "en" ? `${label} (Engelse site)` : label }))
  );
  if (!results.some(Boolean)) {
    return { ok: false, message: t.failed(fallbackEmail) };
  }
  return { ok: true, message: t.thanks };
}
