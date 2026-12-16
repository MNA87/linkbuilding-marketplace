import Link from "next/link";
import type { ReactNode } from "react";
import { parseInline, safeLink, type Block, type InlineNode } from "@/lib/cms/blog";

// Rendert de blokken van een blogbericht op de publieke site. De opmaak
// (klassen) komt overeen met de editor, zodat wat je schrijft is wat je ziet.

type Img = { url: string; alt: string; width?: number | null; height?: number | null };

export function Inline({ nodes }: { nodes: InlineNode[] }): ReactNode {
  return nodes.map((n, i) => {
    switch (n.kind) {
      case "text":
        return n.text;
      case "strong":
        return (
          <strong key={i} className="font-semibold text-pub-ink">
            <Inline nodes={n.children} />
          </strong>
        );
      case "em":
        return (
          <em key={i}>
            <Inline nodes={n.children} />
          </em>
        );
      case "link":
        return n.href.startsWith("/") ? (
          <Link key={i} href={n.href} className="font-medium text-pub-green underline decoration-pub-green/40 underline-offset-2 hover:decoration-pub-green">
            <Inline nodes={n.children} />
          </Link>
        ) : (
          <a key={i} href={n.href} rel="noopener" className="font-medium text-pub-green underline decoration-pub-green/40 underline-offset-2 hover:decoration-pub-green">
            <Inline nodes={n.children} />
          </a>
        );
    }
  });
}

export const Text = ({ text }: { text: string }) => <Inline nodes={parseInline(text)} />;

export default function BlogBlocks({ blocks, images }: { blocks: Block[]; images: Map<string, Img> | Record<string, Img> }) {
  const img = (id: string | null) => (id ? (images instanceof Map ? images.get(id) : images[id]) ?? null : null);
  return (
    <div className="grid gap-5">
      {blocks.map((b) => {
        switch (b.type) {
          case "paragraph":
            return b.text.trim() ? (
              <p key={b.id} className="text-[17px] leading-[1.7] text-[#374151]">
                <Text text={b.text} />
              </p>
            ) : null;
          case "heading":
            return b.level === 2 ? (
              <h2 key={b.id} className="mt-5 font-display text-[26px] font-extrabold leading-tight tracking-[-.02em] text-pub-ink">
                <Text text={b.text} />
              </h2>
            ) : (
              <h3 key={b.id} className="mt-3 font-display text-[21px] font-extrabold leading-tight tracking-[-.01em] text-pub-ink">
                <Text text={b.text} />
              </h3>
            );
          case "quote":
            return (
              <blockquote key={b.id} className="border-l-4 border-pub-green pl-5 text-[19px] italic leading-[1.6] text-pub-ink">
                <Text text={b.text} />
                {b.cite && <footer className="mt-1 text-[14px] not-italic text-pub-soft">— {b.cite}</footer>}
              </blockquote>
            );
          case "list": {
            const Tag = b.ordered ? "ol" : "ul";
            return (
              <Tag key={b.id} className={`grid gap-1.5 pl-6 text-[17px] leading-[1.7] text-[#374151] ${b.ordered ? "list-decimal" : "list-disc"} marker:text-pub-green`}>
                {b.items.filter((it) => it.trim()).map((it, i) => (
                  <li key={i}>
                    <Text text={it} />
                  </li>
                ))}
              </Tag>
            );
          }
          case "image": {
            const m = img(b.mediaId);
            if (!m) return null;
            return (
              <figure key={b.id} className="my-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={b.alt || m.alt} width={m.width ?? undefined} height={m.height ?? undefined} loading="lazy" className="w-full rounded-xl border border-pub-line" />
                {b.caption && <figcaption className="mt-2 text-center text-[13px] text-pub-soft">{b.caption}</figcaption>}
              </figure>
            );
          }
          case "table": {
            const [head, ...body] = b.rows.map((r) => r.map((c) => c.trim()));
            if (!head?.some(Boolean)) return null;
            // Getallen (ook +4,1 / −12 / 35%) rechts uitlijnen, zodat ze onder elkaar staan.
            const num = (c: string) => /^[+\-−]?\d[\d.,]*\s*(%|procent)?$/.test(c);
            const STICKY = "sticky left-0 z-[1] after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-pub-line sm:after:hidden";
            return (
              <figure key={b.id} className="my-2 min-w-0">
                {/* Past de tabel niet (telefoon), dan blijft de eerste kolom staan bij
                    vegen en geeft een schaduw rechts aan dat er meer is. De witte
                    "local"-laag schuift mee en dekt de schaduw aan het eind af. */}
                <div
                  className="overflow-x-auto rounded-xl border border-pub-line"
                  style={{
                    background:
                      "linear-gradient(to left, #fff 45%, rgba(255,255,255,0)) right center / 40px 100% no-repeat local, radial-gradient(farthest-side at 100% 50%, rgba(43,42,38,.18), rgba(43,42,38,0)) right center / 14px 100% no-repeat scroll, #fff",
                  }}
                >
                  <table className="w-full border-collapse text-left text-[15px] leading-snug text-[#374151]">
                    <thead className="bg-pub-mist text-[13px] font-semibold uppercase tracking-[.04em] text-pub-soft">
                      <tr>
                        {head.map((c, i) => (
                          <th key={i} scope="col" className={`px-4 py-3 align-bottom ${i > 0 && body.some((r) => num(r[i] ?? "")) ? "text-right" : ""} ${i === 0 ? STICKY + " bg-pub-mist" : ""}`}>
                            <Text text={c} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {body
                        .filter((r) => r.some(Boolean))
                        .map((r, ri) => (
                          <tr key={ri} className="border-t border-pub-line">
                            {head.map((_, i) => (
                              <td key={i} className={`px-4 py-2.5 ${num(r[i] ?? "") ? "whitespace-nowrap text-right tabular-nums" : ""} ${i === 0 ? STICKY + " min-w-[8.5rem] bg-white font-medium text-pub-ink sm:min-w-[10rem]" : ""}`}>
                                <Text text={r[i] ?? ""} />
                              </td>
                            ))}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {b.caption && <figcaption className="mt-2 text-[13px] text-pub-soft">{b.caption}</figcaption>}
              </figure>
            );
          }
          case "button": {
            const href = safeLink(b.href);
            if (!b.label || !href) return null;
            return (
              <p key={b.id} className="my-2">
                <Link href={href} className="inline-flex items-center rounded-xl bg-pub-green px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-pub-greenDark">
                  {b.label}
                </Link>
              </p>
            );
          }
        }
      })}
    </div>
  );
}
