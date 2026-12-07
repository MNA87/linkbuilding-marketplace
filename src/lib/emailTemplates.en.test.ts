import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { EMAIL_TEMPLATES, mailAmount, mailDate } from "./email";
import { EMAIL_TEMPLATES_EN } from "./emailTemplates.en";
import { EMAIL_TEMPLATE_KEYS, storedTemplateKey } from "./emailTemplateKeys";
import { emailLayout } from "./emailLayout";
import { stillToCome } from "./liveMails";
import { setEmailTemplateSchema } from "./validations/emailTemplate";

const fields = (s: string) => Array.from(new Set(s.match(/\{\{\w+\}\}/g) ?? [])).sort();
const sender = { name: "Publito", address: "Straat 1", postcode: "1234 AB", city: "Amsterdam", email: "info@publito.nl" };

describe("Engelse mails", () => {
  it("elke mail heeft een Engelse versie met dezelfde velden", () => {
    for (const key of EMAIL_TEMPLATE_KEYS) {
      const nl = EMAIL_TEMPLATES[key];
      const en = EMAIL_TEMPLATES_EN[key];
      expect(en, key).toBeDefined();
      expect(fields(en.subject + en.bodyHtml), key).toEqual(fields(nl.subject + nl.bodyHtml));
    }
  });

  it("de validatie kent alle mails en beide talen", () => {
    for (const key of EMAIL_TEMPLATE_KEYS) {
      expect(setEmailTemplateSchema.safeParse({ key, locale: "en", subject: "x", bodyHtml: "y" }).success, key).toBe(true);
    }
    expect(setEmailTemplateSchema.parse({ key: "invite", subject: "x", bodyHtml: "y" }).locale).toBe("nl");
  });

  it("Engelse aanpassingen staan apart", () => {
    expect(storedTemplateKey("invite", "nl")).toBe("invite");
    expect(storedTemplateKey("invite", "en")).toBe("en:invite");
  });

  it("layout en voettekst in het Engels", () => {
    const html = emailLayout({ body: "<p>Hi</p>", subject: "S", to: "a@b.com", sender, appUrl: "https://x", locale: "en" });
    expect(html).toContain('<html lang="en">');
    expect(html).toContain("This message was sent to");
    expect(html).toContain("https://publito.nl/en/terms");
    expect(html).toContain(">Terms<");
    const nl = emailLayout({ body: "<p>Hoi</p>", subject: "S", to: "a@b.nl", sender, appUrl: "https://x" });
    expect(nl).toContain('<html lang="nl">');
    expect(nl).toContain("Dit bericht is verstuurd naar");
    expect(nl).toContain("https://publito.nl/voorwaarden");
  });

  it("bedragen en data in de notatie van de taal", () => {
    expect(mailAmount("1234.50", "en")).toBe("1,234.50");
    expect(mailAmount("1234.50", "nl")).toBe("1.234,50");
    expect(mailAmount("1.234,50", "en")).toBe("1,234.50");
    const d = new Date("2027-01-04T10:00:00Z");
    expect(mailDate(d, "nl")).toBe("4-1-2027");
    expect(mailDate(d, "en")).toBe("4 Jan 2027");
    expect(mailDate(d, "en", "long")).toBe("4 January 2027");
  });

  it("'nog te gaan' in het Engels", () => {
    const now = new Date("2026-10-01T10:00:00Z");
    expect(stillToCome([{ domain: "a2f.nl", publishAt: new Date("2026-10-05T06:00:00Z") }], now, "en")).toEqual([
      "a2f.nl goes online on 5 October",
    ]);
    expect(stillToCome([{ domain: "x.nl", publishAt: null }], now, "en")).toEqual(["x.nl follows soon"]);
  });
});
