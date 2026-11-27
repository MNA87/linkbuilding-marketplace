import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isCmsSlug } from "@/lib/cms/pages";
import { pageDef, storedSlug } from "@/lib/cms/defs";
import { getEditorState } from "@/lib/cms/content";
import type { Locale } from "@/lib/i18n/locale";
import SiteEditor, { type EditorDef } from "../../SiteEditor";

export const metadata: Metadata = { title: "Pagina bewerken" };

// Eén pagina bewerken, in het Nederlands of (met ?taal=en) in het Engels. De
// Engelse versie heeft eigen teksten en een eigen concept/live-stand.
export default async function EditPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ taal?: string }>;
}) {
  const { slug } = await params;
  if (!isCmsSlug(slug)) notFound();
  const locale: Locale = (await searchParams).taal === "en" ? "en" : "nl";
  // De blog is er nog niet in het Engels.
  if (locale === "en" && slug === "blog") notFound();
  const def = pageDef(slug, locale);
  const stored = storedSlug(slug, locale);
  const state = await getEditorState(stored);
  if (!state) notFound();
  const editorDef: EditorDef = {
    slug: stored,
    title: locale === "en" ? `${def.title} · English` : def.title,
    path: def.path,
    isPage: def.isPage,
    canUnpublish: def.canUnpublish,
    blocks: Object.fromEntries(Object.entries(def.blocks).map(([id, b]) => [id, { label: b.label, fields: b.fields }])),
  };
  const base = `/admin/site/paginas/${encodeURIComponent(slug)}`;
  return (
    <SiteEditor
      key={stored}
      def={editorDef}
      initial={{ full: state.full, status: state.status, hasDraft: state.hasDraft, updatedAt: state.updatedAt }}
      backHref="/admin/site/paginas"
      backLabel="Pagina's"
      language={slug === "blog" ? undefined : { current: locale, nlHref: base, enHref: `${base}?taal=en` }}
    />
  );
}
