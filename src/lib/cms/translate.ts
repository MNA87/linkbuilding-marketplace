import type { BlockDef, FieldDef, PageDef, Resolved, SeoValue } from "./types";
import { PUBLIC_ROUTES } from "@/lib/i18n/locale";

// "Vertaal met AI" in de Engelse editor (Admin → Publieke site → English):
// de huidige Nederlandse teksten van een pagina gaan naar OpenAI en komen als
// Engels voorstel terug in de editor. Niets gaat vanzelf live: de eigenaar
// leest het na en klikt zelf op Bijwerken. Zelfde sleutel als de AI-schrijver.

type Full = Resolved<Record<string, BlockDef>>;
type Path = (string | number)[];
type Piece = { path: Path; text: string };

export class TranslateError extends Error {}

export const translateConfigured = () => Boolean(process.env.OPENAI_API_KEY);

/** Alle vertaalbare teksten van de velden (geen links-adressen, geen aan/uit). */
export function collectTexts(fields: FieldDef[], data: Record<string, unknown>, path: Path, out: Piece[]) {
  for (const f of fields) {
    const v = data?.[f.key];
    if (f.noTranslate) continue;
    if (f.type === "text" || f.type === "textarea") {
      if (typeof v === "string" && v.trim()) out.push({ path: [...path, f.key], text: v });
    } else if (f.type === "tags") {
      if (Array.isArray(v)) v.forEach((t, i) => typeof t === "string" && t.trim() && out.push({ path: [...path, f.key, i], text: t }));
    } else if (f.type === "link") {
      const label = (v as { label?: unknown } | undefined)?.label;
      if (typeof label === "string" && label.trim()) out.push({ path: [...path, f.key, "label"], text: label });
    } else if (f.type === "items" && Array.isArray(v) && f.itemFields) {
      v.forEach((item, i) => collectTexts(f.itemFields!, item as Record<string, unknown>, [...path, f.key, i], out));
    }
  }
}

// Een Nederlandse pagina-link wordt de Engelse ("/contact" → "/en/contact").
// Andere adressen (zoals /register van het platform) blijven gelijk.
const NL_TO_EN = new Map<string, string>(
  (Object.values(PUBLIC_ROUTES) as { nl: string | null; en: string | null }[])
    .filter((r) => r.nl && r.en)
    .map((r) => [r.nl!, r.en!])
);
// Inloggen en registreren in het Engels: ?lang=en.
NL_TO_EN.set("/register", "/register?lang=en");
NL_TO_EN.set("/login", "/login?lang=en");
export const englishHref = (href: string) => NL_TO_EN.get(href) ?? href;

function mapLinks(fields: FieldDef[], data: Record<string, unknown>) {
  for (const f of fields) {
    const v = data?.[f.key];
    if (f.type === "link" && v && typeof v === "object") {
      const link = v as { href?: unknown };
      if (typeof link.href === "string") link.href = englishHref(link.href);
    } else if (f.type === "items" && Array.isArray(v) && f.itemFields) {
      v.forEach((item) => mapLinks(f.itemFields!, item as Record<string, unknown>));
    }
  }
}

function setAt(root: Record<string, unknown>, path: Path, value: string) {
  let node: Record<string | number, unknown> = root;
  for (let i = 0; i < path.length - 1; i++) node = node[path[i]] as Record<string | number, unknown>;
  node[path[path.length - 1]] = value;
}

const SYSTEM = [
  "You translate website copy from Dutch to natural, professional English for Publito, a B2B link building marketplace.",
  "Rules: keep the meaning and tone (clear, concrete, no hype); keep it about as long as the original;",
  "keep tokens in curly braces exactly as they are, e.g. {sites}, {plaatsingen}, {prijsSchrijven}, {prijsBlog}, {prijsHomepage}, {email}, {landen}, {uren};",
  "keep brand and product names (Publito, Google, ChatGPT), amounts with € and abbreviations like DR, NL, BE unchanged;",
  "keep line breaks; use British English spelling; translate SEO titles and descriptions into English search phrasing.",
  "Reply only with a JSON object that has exactly the same keys as the input, each value the English translation.",
].join(" ");

async function translateStrings(texts: Record<string, string>): Promise<Record<string, string>> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new TranslateError("Er is geen OpenAI-sleutel ingesteld.");
  const url = `${(process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "")}/chat/completions`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-5-mini",
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: JSON.stringify(texts) },
        ],
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (err) {
    console.error("OpenAI (vertalen) niet bereikbaar", err);
    throw new TranslateError("OpenAI is niet bereikbaar. Probeer het zo opnieuw.");
  }
  if (!res.ok) {
    console.error(`OpenAI (vertalen) gaf ${res.status}`, (await res.text().catch(() => "")).slice(0, 300));
    throw new TranslateError(res.status === 429 ? "OpenAI-limiet bereikt (of tegoed op). Probeer het later opnieuw." : "OpenAI gaf een fout. Probeer het opnieuw.");
  }
  const body = (await res.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
  try {
    const parsed = JSON.parse(body?.choices?.[0]?.message?.content ?? "") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === "string")) as Record<string, string>;
  } catch {
    throw new TranslateError("De vertaling kwam niet goed terug. Probeer het opnieuw.");
  }
}

/**
 * Engels voorstel voor een pagina: de Nederlandse inhoud (`nl`), vertaald,
 * in de vorm van de Engelse definitie (`enDef`). Een tekst die niet terugkomt,
 * blijft Nederlands staan zodat je ziet wat er nog mist.
 */
export async function translatePage(enDef: PageDef, nl: Full): Promise<{ blocks: Full["blocks"]; seo: SeoValue }> {
  const blocks: Record<string, Record<string, unknown>> = {};
  const pieces: Piece[] = [];
  for (const [id, block] of Object.entries(enDef.blocks)) {
    const data = JSON.parse(JSON.stringify(nl.blocks[id] ?? block.defaults)) as Record<string, unknown>;
    // Alleen de velden die de Engelse definitie kent (bij de instellingen bv. geen cijfers).
    blocks[id] = Object.fromEntries(block.fields.map((f) => [f.key, data[f.key]]).filter(([, v]) => v !== undefined));
    collectTexts(block.fields, blocks[id], ["blocks", id], pieces);
    mapLinks(block.fields, blocks[id]);
  }
  const seo: SeoValue = { ...nl.seo };
  if (enDef.isPage) {
    (["title", "description", "keyword"] as const).forEach((k) => seo[k].trim() && pieces.push({ path: ["seo", k], text: seo[k] }));
  }
  if (pieces.length === 0) return { blocks: blocks as Full["blocks"], seo };

  const input = Object.fromEntries(pieces.map((p, i) => [`t${i}`, p.text]));
  const out = await translateStrings(input);
  const root = { blocks, seo } as unknown as Record<string, unknown>;
  pieces.forEach((p, i) => {
    const t = out[`t${i}`];
    if (typeof t === "string" && t.trim()) setAt(root, p.path, t);
  });
  return { blocks: blocks as Full["blocks"], seo };
}
