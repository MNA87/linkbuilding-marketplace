import type { Metadata } from "next";
import { headers } from "next/headers";
import localFont from "next/font/local";
import PublicNav from "@/components/public/PublicNav";
import PublicFooter from "@/components/public/PublicFooter";
import AiWidget from "@/components/public/AiWidget";
import { publicDict } from "@/lib/i18n/publicDict";
import SiteStats from "@/components/public/SiteStats";
import { LOCALE_HEADER, SITE_URL, type Locale } from "@/lib/i18n/locale";

// De publieke site (publito.nl): homepage, prijzen, uitbesteden, over ons,
// contact. Eigen nav/footer en eigen typografie; de ingelogde app houdt
// haar eigen shell en huisstijl.

// Inter, zelf gehost (Latin-subset) — geen externe font-aanvraag, past
// binnen de CSP (font-src 'self').
const inter = localFont({
  src: [
    { path: "./fonts/inter-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/inter-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/inter-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/inter-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-inter",
  display: "swap",
});

const display = localFont({
  src: "./fonts/inter-display-800.woff2",
  weight: "800",
  style: "normal",
  variable: "--font-display",
  display: "swap",
});

// De taal van dit verzoek: Engels op /en (de proxy zet de header), anders Nederlands.
async function requestLocale(): Promise<Locale> {
  return (await headers()).get(LOCALE_HEADER) === "en" ? "en" : "nl";
}

export async function generateMetadata(): Promise<Metadata> {
  const en = (await requestLocale()) === "en";
  return {
    // Canonical- en hreflang-links worden absoluut op publito.nl, ook als de
    // pagina via mijn.publito.nl wordt geopend (geen dubbele inhoud voor Google).
    metadataBase: new URL(SITE_URL),
    title: {
      default: en ? "Publito — Link building marketplace" : "Publito — Linkbuilding marktplaats",
      template: "%s · Publito",
    },
    description: en
      ? "Backlinks on vetted sites with real visitors. Metrics and price per site up front, no subscription."
      : "Backlinks op gecontroleerde sites met echte bezoekers. Per site vooraf de cijfers en de prijs, geen abonnement.",
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const locale = await requestLocale();
  return (
    <div className={`pub-site ${inter.variable} ${display.variable} bg-white font-inter text-pub-body antialiased`}>
      <PublicNav locale={locale} />
      {/* De laatste sectie krijgt extra ruimte onderin: daar valt de band van de footer overheen. */}
      <main className="[&>section:last-child]:pb-28 sm:[&>section:last-child]:pb-32">{children}</main>
      <PublicFooter locale={locale} />
      {/* Zwevend venster rechtsonder: de AI-koppeling (alleen grote schermen). */}
      <AiWidget t={publicDict(locale).aiWidget} />
      {/* Bezoekstatistiek zonder cookies (src/lib/stat.ts). */}
      <SiteStats />
    </div>
  );
}
