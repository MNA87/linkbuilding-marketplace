import type { Metadata } from "next";
import { getPageSeo, isPagePublished } from "./content";
import type { CmsSlug } from "./pages";
import { alternatesFor, CMS_ROUTE, OG_LOCALE, type Locale } from "@/lib/i18n/locale";

// Metadata van een publieke CMS-pagina: titel en omschrijving uit het CMS,
// canonical op publito.nl, hreflang naar de andere taal (alleen als die
// pagina online staat) en Open Graph met de juiste taal.
export async function publicMetadata(slug: CmsSlug, locale: Locale): Promise<Metadata> {
  const [seo, nlLive, enLive] = await Promise.all([
    getPageSeo(slug, locale),
    isPagePublished(slug, "nl"),
    isPagePublished(slug, "en"),
  ]);
  const alternates = alternatesFor(CMS_ROUTE[slug], locale, { nl: nlLive, en: enLive });
  const other: Locale = locale === "nl" ? "en" : "nl";
  const hasOther = Boolean(alternates.languages);
  const canonical = typeof alternates.canonical === "string" ? alternates.canonical : undefined;
  return {
    title: { absolute: seo.title },
    description: seo.description || undefined,
    alternates,
    openGraph: {
      type: "website",
      siteName: "Publito",
      title: seo.title,
      description: seo.description || undefined,
      url: canonical,
      locale: OG_LOCALE[locale],
      alternateLocale: hasOther ? [OG_LOCALE[other]] : undefined,
    },
  };
}
