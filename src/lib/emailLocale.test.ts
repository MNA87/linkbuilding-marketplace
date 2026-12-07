import { beforeEach, describe, expect, it, vi } from "vitest";

// Een verzending van begin tot eind: de taal komt van de gebruiker bij het
// adres, een Engelse aanpassing ("en:<sleutel>") gaat voor op de standaard.
const sent: { to: string; subject: string; html: string; attachments?: { filename: string }[] }[] = [];
const users: Record<string, string> = { "en@example.com": "en", "nl@voorbeeld.nl": "nl" };
const overrides: Record<string, { subject: string; bodyHtml: string }> = {};

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findFirst: async ({ where }: { where: { OR: { email?: string; pendingEmail?: string }[] } }) => {
        const to = where.OR[0].email ?? "";
        return users[to] ? { locale: users[to] } : null;
      },
    },
    emailTemplate: { findUnique: async ({ where }: { where: { key: string } }) => overrides[where.key] ?? null },
    siteSettings: { findUnique: async () => null },
  },
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = {
      send: async (params: (typeof sent)[number]) => {
        sent.push(params);
        return { data: { id: "re_1" }, error: null };
      },
    };
  },
}));

process.env.RESEND_API_KEY = "test";
import { sendCollectiveInvoiceEmail, sendPasswordResetEmail, sendPlacementExpiringEmail } from "./email";

beforeEach(() => {
  sent.length = 0;
  for (const k of Object.keys(overrides)) delete overrides[k];
});

describe("mails in de taal van de ontvanger", () => {
  it("Engels voor een Engelse gebruiker, Nederlands voor de rest", async () => {
    await sendPasswordResetEmail("en@example.com", "https://x/reset");
    await sendPasswordResetEmail("nl@voorbeeld.nl", "https://x/reset");
    await sendPasswordResetEmail("onbekend@voorbeeld.nl", "https://x/reset");
    expect(sent.map((m) => m.subject)).toEqual(["Reset your password", "Wachtwoord resetten", "Wachtwoord resetten"]);
    expect(sent[0].html).toContain('<html lang="en">');
    expect(sent[0].html).toContain("Set a new password");
  });

  it("een Engelse aanpassing gaat voor; de Nederlandse geldt niet voor Engels", async () => {
    overrides["password_reset"] = { subject: "NL eigen", bodyHtml: "<p>nl</p>" };
    overrides["en:password_reset"] = { subject: "EN own", bodyHtml: "<p>en</p>" };
    await sendPasswordResetEmail("en@example.com", "https://x/reset");
    await sendPasswordResetEmail("nl@voorbeeld.nl", "https://x/reset");
    expect(sent.map((m) => m.subject)).toEqual(["EN own", "NL eigen"]);
  });

  it("datum in de onderwerpregel en factuur-bijlage in de taal", async () => {
    await sendPlacementExpiringEmail("en@example.com", "a.nl", "https://a.nl/x", new Date("2027-01-04T10:00:00Z"), "item1");
    expect(sent[0].subject).toBe("Your placement on a.nl expires on 4 Jan 2027");
    await sendCollectiveInvoiceEmail(
      "collective_invoice",
      "boekhouding@example.com",
      { invoiceNumber: "2026-0012", period: "November 2026", amount: "1,234.50", dueDate: "4 January 2027", iban: "NL00" },
      new Uint8Array([1]),
      "en"
    );
    expect(sent[1].subject).toBe("Invoice 2026-0012 — November 2026");
    expect(sent[1].attachments?.[0].filename).toBe("Invoice 2026-0012.pdf");
  });
});
