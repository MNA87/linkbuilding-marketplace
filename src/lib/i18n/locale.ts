import type { Metadata } from "next";

// Talen van de publieke site (publito.nl). Nederlands staat op de bestaande
// adressen (/, /prijzen, …) en blijft de hoofdtaal; Engels staat onder /en met
// Engelse adressen (/en/pricing, …). Zo veranderen de Nederlandse URL's niet en
// heeft elke taal een eigen, vaste pagina voor Google (geen automatische
// doorverwijzing op browsertaal: die zou Googlebot de Engelse pagina's kunnen
// laten missen).

export type Locale = "nl" | "en";
export const LOCALES: Locale[] = ["nl", "en"];
export const DEFAULT_LOCALE: Locale = "nl";

/** De canonieke host van de publieke site. Ook op mijn.publito.nl wijst de canonical hierheen. */
export const SITE_URL = "https://publito.nl";

/** Request-header die de proxy zet op /en-adressen (src/proxy.ts). */
export const LOCALE_HEADER = "x-publito-locale";

export const HTML_LANG: Record<Locale, string> = { nl: "nl", en: "en" };
export const OG_LOCALE: Record<Locale, string> = { nl: "nl_NL", en: "en_GB" };

// Elke publieke pagina met haar adres per taal. `null` = (nog) niet in die taal.
export const PUBLIC_ROUTES = {
  home: { nl: "/", en: "/en" },
  prices: { nl: "/prijzen", en: "/en/pricing" },
  outsource: { nl: "/uitbesteden", en: "/en/outsourcing" },
  about: { nl: "/over-ons", en: "/en/about-us" },
  contact: { nl: "/contact", en: "/en/contact" },
  blog: { nl: "/blog", en: "/en/blog" },
  googleUpdates: { nl: "/google-updates", en: "/en/google-updates" },
  privacy: { nl: "/privacy", en: "/en/privacy" },
  terms: { nl: "/voorwaarden", en: "/en/terms" },
} as const satisfies Record<string, Record<Locale, string | null>>;

export type RouteKey = keyof typeof PUBLIC_ROUTES;

/** CMS-pagina (src/lib/cms/pages.ts) → route. */
export const CMS_ROUTE: Record<string, RouteKey> = {
  home: "home",
  prijzen: "prices",
  uitbesteden: "outsource",
  "over-ons": "about",
  contact: "contact",
  blog: "blog",
  "google-updates": "googleUpdates",
  privacy: "privacy",
  voorwaarden: "terms",
};

export function pathFor(key: RouteKey, locale: Locale): string | null {
  return PUBLIC_ROUTES[key][locale];
}

export const absoluteUrl = (path: string) => (path === "/" ? `${SITE_URL}/` : `${SITE_URL}${path}`);

/** Welke taal hoort bij dit pad? */
export function localeFromPath(pathname: string): Locale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "nl";
}

/**
 * Het adres van dezelfde pagina in de andere taal. Een pagina die (nog) niet
 * in die taal bestaat, gaat naar de homepage van die taal; een blogbericht
 * naar het blogoverzicht (niet elk bericht heeft een vertaling).
 */
export function switchLocalePath(pathname: string, target: Locale): string {
  const clean = pathname.replace(/\/+$/, "") || "/";
  for (const route of Object.values(PUBLIC_ROUTES) as Record<Locale, string | null>[]) {
    if (route.nl === clean || route.en === clean) return route[target] ?? PUBLIC_ROUTES.home[target];
  }
  // Een pagina onder Google-updates (een update, bevestigen, afmelden): naar
  // het overzicht in de andere taal (de adressen per update verschillen).
  const gu = PUBLIC_ROUTES.googleUpdates;
  if (clean.startsWith(`${gu.nl}/`) || clean.startsWith(`${gu.en}/`)) return gu[target];
  const blog = PUBLIC_ROUTES.blog;
  if (clean.startsWith(`${blog.nl}/`) || clean.startsWith(`${blog.en}/`)) return blog[target];
  return PUBLIC_ROUTES.home[target];
}

/**
 * Canonical + hreflang voor een pagina. Een taal die er niet is of offline
 * staat (`available` false) krijgt geen hreflang, zodat Google geen
 * alternatief krijgt dat een 404 geeft. x-default = Nederlands.
 */
export function alternatesFor(
  key: RouteKey,
  locale: Locale,
  available: Partial<Record<Locale, boolean>> = {}
): NonNullable<Metadata["alternates"]> {
  const route = PUBLIC_ROUTES[key] as Record<Locale, string | null>;
  const own = route[locale] ?? route.nl ?? "/";
  const languages: Record<string, string> = {};
  for (const l of LOCALES) {
    const p = route[l];
    if (p && available[l] !== false) languages[HTML_LANG[l]] = absoluteUrl(p);
  }
  // Alleen hreflang als er echt meer dan één taal is.
  if (Object.keys(languages).length > 1 && route.nl && available.nl !== false) languages["x-default"] = absoluteUrl(route.nl);
  return {
    canonical: absoluteUrl(own),
    ...(Object.keys(languages).length > 1 ? { languages } : {}),
  };
}
