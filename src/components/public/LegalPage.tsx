import { notFound } from "next/navigation";
import { getPublicPage, isAdminPreview } from "@/lib/cms/content";
import type { Locale } from "@/lib/i18n/locale";
import { Eyebrow, Section } from "./ui";
import { Blocks, asStr } from "./cms";

// Privacybeleid en voorwaarden: één kopblok met een optionele gele melding.
// De tekst: een lege regel = nieuwe alinea, "## " = tussenkop, "- " =
// opsomming (regels achter elkaar vormen één lijst).

export type LegalBlock = { kind: "h2"; text: string } | { kind: "p"; text: string } | { kind: "ul"; items: string[] };

export function parseLegal(text: string): LegalBlock[] {
  const out: LegalBlock[] = [];
  for (const chunk of text.split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let para: string[] = [];
    const flush = () => {
      if (para.length) out.push({ kind: "p", text: para.join(" ") });
      para = [];
    };
    for (const line of lines) {
      if (line.startsWith("## ")) {
        flush();
        out.push({ kind: "h2", text: line.slice(3).trim() });
      } else if (line.startsWith("- ")) {
        flush();
        const last = out[out.length - 1];
        if (last?.kind === "ul") last.items.push(line.slice(2).trim());
        else out.push({ kind: "ul", items: [line.slice(2).trim()] });
      } else para.push(line);
    }
    flush();
  }
  return out;
}

function LegalText({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[16px] leading-relaxed text-[#374151]">
      {parseLegal(text).map((b, i) =>
        b.kind === "h2" ? (
          <h2 key={i} className="!mt-10 font-display text-[24px] leading-tight tracking-[-.02em] text-pub-ink">
            {b.text}
          </h2>
        ) : b.kind === "ul" ? (
          <ul key={i} className="list-disc space-y-2 pl-5">
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.text}</p>
        )
      )}
    </div>
  );
}
export default async function LegalPage({
  slug,
  searchParams,
  locale = "nl",
}: {
  slug: "privacy" | "voorwaarden";
  searchParams: Record<string, string | string[] | undefined>;
  locale?: Locale;
}) {
  const preview = await isAdminPreview(searchParams);
  const page = await getPublicPage(slug, preview, locale);
  if (!page) notFound();
  const c = page.blocks.content;
  const notice = asStr(c.notice).trim();

  return (
    <Blocks
      page={page}
      preview={preview}
      render={{
        content: () => (
          <Section>
            <div className="mx-auto max-w-[720px]">
              <Eyebrow>{asStr(c.eyebrow)}</Eyebrow>
              <h1 className="mt-3 font-display text-[36px] leading-[1.06] tracking-[-.035em] text-pub-ink sm:text-[44px]">
                {asStr(c.title)}
              </h1>
              {notice && (
                <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{notice}</div>
              )}
              <div className="mt-6">
                <LegalText text={asStr(c.text)} />
              </div>
            </div>
          </Section>
        ),
      }}
    />
  );
}
