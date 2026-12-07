import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { EMAIL_TEMPLATES } from "@/lib/email";
import { EMAIL_TEMPLATES_EN } from "@/lib/emailTemplates.en";
import { storedTemplateKey } from "@/lib/emailTemplateKeys";
import { emailSenderFrom } from "@/lib/emailLayout";
import EmailTemplateEditor from "./EmailTemplateEditor";

export const metadata: Metadata = { title: "E-mails" };

// Met ?taal=en de Engelse versie van elke mail: die gaat naar gebruikers met
// Engels als taal (zij kiezen dat in hun accountmenu). Een Engelse aanpassing
// staat los van de Nederlandse.
export default async function AdminEmailsPage({ searchParams }: { searchParams: Promise<{ taal?: string }> }) {
  const locale = (await searchParams).taal === "en" ? "en" : "nl";
  const [overrides, settings] = await Promise.all([
    prisma.emailTemplate.findMany(),
    prisma.siteSettings.findUnique({ where: { id: 1 } }),
  ]);
  const sender = emailSenderFrom(settings);
  const appUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const overrideByKey = new Map(overrides.map((o) => [o.key, o]));

  const keys = Object.keys(EMAIL_TEMPLATES) as (keyof typeof EMAIL_TEMPLATES)[];
  const tab = (l: "nl" | "en", label: string) => (
    <Link
      href={l === "en" ? "/admin/emails?taal=en" : "/admin/emails"}
      aria-current={locale === l ? "page" : undefined}
      className={`rounded-md px-3 py-1.5 ${locale === l ? "bg-white text-ink shadow-sm" : "text-gray-600 hover:text-ink"}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="max-w-2xl">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl text-ink">E-mails</h1>
        <div className="inline-flex rounded-lg bg-gray-100 p-0.5 text-[13px] font-semibold" role="tablist" aria-label="Taal">
          {tab("nl", "Nederlands")}
          {tab("en", "English")}
        </div>
      </div>
      <p className="text-sm text-inkSoft mb-6">
        {locale === "en" ? (
          <>
            De Engelse versie van elke mail. Die gaat naar klanten die in hun accountmenu English hebben gekozen (of zich
            via publito.nl/en hebben aangemeld). Pas je hier iets aan, dan blijft de Nederlandse mail zoals hij is.
          </>
        ) : (
          <>
            Pas hier het onderwerp en de inhoud aan van elke e-mail die het systeem automatisch verstuurt. Elke mail krijgt
            dezelfde opmaak: de naam bovenaan, en onderaan de links en je adres uit Instellingen → Bedrijfsgegevens.
          </>
        )}
      </p>

      <div className="space-y-4">
        {keys.map((key) => {
          const template = EMAIL_TEMPLATES[key];
          const base = locale === "en" ? EMAIL_TEMPLATES_EN[key] : template;
          const override = overrideByKey.get(storedTemplateKey(key, locale));
          return (
            <EmailTemplateEditor
              key={`${locale}-${key}`}
              templateKey={key}
              locale={locale}
              label={template.label}
              description={template.description}
              placeholders={template.placeholders}
              subject={override?.subject ?? base.subject}
              bodyHtml={override?.bodyHtml ?? base.bodyHtml}
              isOverridden={Boolean(override)}
              sender={sender}
              appUrl={appUrl}
            />
          );
        })}
      </div>
    </div>
  );
}
