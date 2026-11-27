import type { PageDef } from "./types";
import { ALL_DEFS, CMS_PAGES, type CmsSlug } from "./pages";
import { CMS_PAGES_EN, settingsPageEn } from "./pages.en";
import type { Locale } from "@/lib/i18n/locale";

// Alle definities die de editor kent: de Nederlandse pagina's (slug "home"),
// hun Engelse versies (slug "en:home") en de instellingen in beide talen.

const EN_DEFS: Record<string, PageDef> = Object.fromEntries(
  (Object.keys(CMS_PAGES_EN) as CmsSlug[]).map((slug) => [`en:${slug}`, CMS_PAGES_EN[slug] as PageDef])
);

export const EDITOR_DEFS: Record<string, PageDef> = {
  ...ALL_DEFS,
  ...EN_DEFS,
  "en:_instellingen": settingsPageEn as unknown as PageDef,
};

/** De opslag-slug van een pagina in een taal ("home" / "en:home"). */
export const storedSlug = (slug: string, locale: Locale) => (locale === "en" ? `en:${slug}` : slug);

/** Taal en Nederlandse basis-slug uit een opslag-slug. */
export function splitSlug(stored: string): { locale: Locale; base: string } {
  return stored.startsWith("en:") ? { locale: "en", base: stored.slice(3) } : { locale: "nl", base: stored };
}

export const pageDef = <S extends CmsSlug>(slug: S, locale: Locale) =>
  (locale === "en" ? CMS_PAGES_EN[slug] : CMS_PAGES[slug]) as unknown as PageDef<(typeof CMS_PAGES)[S]["blocks"]>;
