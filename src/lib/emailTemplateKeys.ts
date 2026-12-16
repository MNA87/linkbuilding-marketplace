// De vaste mails die je in Admin → E-mails kunt aanpassen. Los van
// src/lib/email.ts, zodat de validatie (ook in de browser) de lijst kan
// gebruiken zonder de mailverzender mee te nemen.
export const EMAIL_TEMPLATE_KEYS = [
  "verification",
  "password_reset",
  "account_exists",
  "invite",
  "order_confirmation",
  "new_order_notification",
  "order_published",
  "placement_expiring",
  "content_reminder",
  "email_change",
  "email_changed",
  "password_changed",
  "admin_login",
  "account_locked",
  "new_message",
  "collective_invoice",
  "invoice_reminder",
  "update_subscribe_confirm",
  "update_new",
] as const;

export type EmailTemplateKey = (typeof EMAIL_TEMPLATE_KEYS)[number];

// Engelse aanpassingen staan apart in EmailTemplate, met "en:" voor de sleutel
// (zoals bij de publieke site: SitePage "en:<pagina>").
export const storedTemplateKey = (key: EmailTemplateKey, locale: "nl" | "en") => (locale === "en" ? `en:${key}` : key);
