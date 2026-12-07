"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { setEmailTemplateSchema } from "@/lib/validations/emailTemplate";
import { EMAIL_TEMPLATE_KEYS, storedTemplateKey, type EmailTemplateKey } from "@/lib/emailTemplateKeys";

export type EmailTemplateActionState = { error: string | null; success: boolean };

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  return session?.user.role === "admin";
}

export async function adminSetEmailTemplateAction(input: unknown): Promise<EmailTemplateActionState> {
  if (!(await requireAdmin())) return { error: "Niet toegestaan.", success: false };

  const parsed = setEmailTemplateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Ongeldige invoer", success: false };
  }
  const { subject, bodyHtml } = parsed.data;
  // Engels staat apart ("en:<sleutel>"), naast de Nederlandse aanpassing.
  const key = storedTemplateKey(parsed.data.key, parsed.data.locale);

  await prisma.emailTemplate.upsert({
    where: { key },
    create: { key, subject, bodyHtml },
    update: { subject, bodyHtml },
  });

  return { error: null, success: true };
}

// Deleting the override row is exactly "reset to default" — the sender in
// src/lib/email.ts falls back to the built-in text the moment no row
// exists for this key.
export async function adminResetEmailTemplateAction(
  key: string,
  locale: "nl" | "en" = "nl"
): Promise<EmailTemplateActionState> {
  if (!(await requireAdmin())) return { error: "Niet toegestaan.", success: false };
  if (!(EMAIL_TEMPLATE_KEYS as readonly string[]).includes(key)) return { error: "Onbekende e-mail.", success: false };

  await prisma.emailTemplate.deleteMany({ where: { key: storedTemplateKey(key as EmailTemplateKey, locale === "en" ? "en" : "nl") } });
  return { error: null, success: true };
}
