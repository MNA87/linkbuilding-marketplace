import { z } from "zod";
import type { Locale } from "@/lib/i18n/locale";

// Het contactformulier op de publieke site (/contact en /en/contact). Gedeeld
// door het formulier (client) en de server action; meldingen in de taal van
// de pagina.
const MESSAGES = {
  nl: {
    name: "Vul je naam in",
    email: "Vul een geldig e-mailadres in",
    message: "Vertel in minstens een paar woorden waar het over gaat",
  },
  en: {
    name: "Please enter your name",
    email: "Please enter a valid email address",
    message: "Please tell us in at least a few words what it is about",
  },
} satisfies Record<Locale, Record<string, string>>;

export function contactSchemaFor(locale: Locale) {
  const m = MESSAGES[locale];
  return z.object({
    name: z.string().trim().min(2, m.name).max(100),
    email: z.string().trim().email(m.email).max(200),
    company: z.string().trim().max(100).default(""),
    website: z.string().trim().max(200).default(""),
    subject: z.enum(["analyse", "uitbesteden", "bureau", "publisher", "anders"]),
    message: z.string().trim().min(10, m.message).max(4000),
    // Honeypot: echte bezoekers laten dit veld leeg.
    fax: z.string().max(0).default(""),
  });
}

export const contactSchema = contactSchemaFor("nl");

export type ContactInput = z.input<typeof contactSchema>;
export type ContactSubject = ContactInput["subject"];

const SUBJECT_LABELS: Record<Locale, Record<ContactSubject, string>> = {
  nl: {
    analyse: "Gratis linkbuilding‑analyse",
    uitbesteden: "Linkbuilding uitbesteden",
    bureau: "Samenwerken als bureau",
    publisher: "Mijn site aanmelden als publisher",
    anders: "Iets anders",
  },
  en: {
    analyse: "Free link building analysis",
    uitbesteden: "Outsource link building",
    bureau: "Working with us as an agency",
    publisher: "Register my site as a publisher",
    anders: "Something else",
  },
};

export const contactSubjects = (locale: Locale): { value: ContactSubject; label: string }[] =>
  (Object.keys(SUBJECT_LABELS.nl) as ContactSubject[]).map((value) => ({ value, label: SUBJECT_LABELS[locale][value] }));

/** Nederlandse onderwerpen: ook gebruikt in de mail naar de admins. */
export const CONTACT_SUBJECTS = contactSubjects("nl");
