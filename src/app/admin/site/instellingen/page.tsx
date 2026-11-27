import type { Metadata } from "next";
import { settingsPage } from "@/lib/cms/pages";
import { settingsPageEn } from "@/lib/cms/pages.en";
import { getEditorState } from "@/lib/cms/content";
import SiteEditor, { type EditorDef } from "../SiteEditor";

export const metadata: Metadata = { title: "Site-instellingen" };

// Cijfers, contactgegevens en prijskaarten van publito.nl. Dezelfde editor als
// de pagina's, zonder voorbeeld: deze waarden komen op meerdere pagina's terug.
// Met ?taal=en de Engelse teksten (bereikbaarheid, werkgebied, prijskaarten);
// cijfers en e-mailadres gelden voor beide talen en staan alleen in het Nederlands.
export default async function SiteSettingsPage({ searchParams }: { searchParams: Promise<{ taal?: string }> }) {
  const en = (await searchParams).taal === "en";
  const source = en ? settingsPageEn : settingsPage;
  const state = await getEditorState(source.slug);
  const def: EditorDef = {
    slug: source.slug,
    title: source.title,
    path: "",
    isPage: false,
    canUnpublish: false,
    blocks: Object.fromEntries(Object.entries(source.blocks).map(([id, b]) => [id, { label: b.label, fields: b.fields }])),
  };
  return (
    <SiteEditor
      key={source.slug}
      def={def}
      initial={{ full: state!.full, status: "published", hasDraft: state!.hasDraft, updatedAt: state!.updatedAt }}
      backHref="/admin/site/paginas"
      backLabel="Pagina's"
      language={{ current: en ? "en" : "nl", nlHref: "/admin/site/instellingen", enHref: "/admin/site/instellingen?taal=en" }}
    />
  );
}
