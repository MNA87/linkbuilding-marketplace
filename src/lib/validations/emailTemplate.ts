import { z } from "zod";
import { EMAIL_TEMPLATE_KEYS } from "@/lib/emailTemplateKeys";

// Alle aanpasbare mails (de lijst in src/lib/emailTemplateKeys.ts), in het
// Nederlands of het Engels.
export const setEmailTemplateSchema = z.object({
  key: z.enum(EMAIL_TEMPLATE_KEYS),
  locale: z.enum(["nl", "en"]).default("nl"),
  subject: z.string().trim().min(1, "Onderwerp is verplicht").max(300),
  bodyHtml: z.string().trim().min(1, "Inhoud is verplicht").max(20000),
});
