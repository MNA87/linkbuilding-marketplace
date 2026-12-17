import type { Locale } from "./locale";
import { PUBLIC_ROUTES } from "./locale";
import { PUBLIC_LINKS } from "@/lib/publicSite";

// Vaste teksten van de publieke site die niet in het CMS staan (menu, footer,
// knoppen, contactformulier), per taal. Pagina-inhoud staat in het CMS:
// Nederlands in src/lib/cms/pages.ts, Engels in src/lib/cms/pages.en.ts.

type Link = { href: string; label: string; badge?: string };

export type PublicDict = {
  nav: Link[];
  /** Zwevend venster rechtsonder dat de AI-koppeling aankondigt (AiWidget). */
  aiWidget: {
    title: string;
    badge: string;
    sub: string;
    prompt: string;
    tool: string;
    answer: string;
    cta: string;
    link: string;
    href: string;
    minimize: string;
    open: string;
  };
  loginHref: string;
  registerHref: string;
  login: string;
  toPlatform: string;
  homeAria: string;
  mainMenu: string;
  menuOpen: string;
  menuClose: string;
  menu: string;
  language: string;
  footer: {
    bandText: string;
    bandAccent: string;
    tagline: string;
    cols: { title: string; links: Link[] }[];
  };
  contact: {
    name: string;
    email: string;
    company: string;
    website: string;
    optional: string;
    websitePlaceholder: string;
    subject: string;
    message: string;
    messagePlaceholder: string;
    send: string;
    sending: string;
    privacyNote: string;
    privacyLink: string;
    privacyHref: string;
    genericError: string;
  };
};

const nl: PublicDict = {
  loginHref: PUBLIC_LINKS.login,
  registerHref: PUBLIC_LINKS.register,
  nav: [
    { href: PUBLIC_LINKS.register, label: "Marktplaats" },
    { href: PUBLIC_ROUTES.outsource.nl, label: "Uitbesteden" },
    { href: PUBLIC_ROUTES.ai.nl, label: "AI-koppeling", badge: "Nieuw" },
    { href: PUBLIC_ROUTES.prices.nl, label: "Prijzen" },
    { href: PUBLIC_ROUTES.blog.nl, label: "Blog" },
    { href: PUBLIC_ROUTES.googleUpdates.nl, label: "Google-updates" },
    { href: PUBLIC_ROUTES.about.nl, label: "Over ons" },
    { href: PUBLIC_ROUTES.contact.nl, label: "Contact" },
  ],
  aiWidget: {
    title: "Publito AI-koppeling",
    badge: "Nieuw",
    sub: "in Claude, Cursor en meer",
    prompt: "Zoek sterke sites voor een bloglink, liefst verschillende niches.",
    tool: "Publito · sites zoeken",
    answer: "Ik vond sterke sites in verschillende niches, met DR, verkeer en jouw prijs. Zal ik ze naast elkaar zetten?",
    cta: "Linkbuilding met je AI-assistent",
    link: "Bekijk hoe het werkt",
    href: PUBLIC_ROUTES.ai.nl,
    minimize: "Inklappen",
    open: "AI-koppeling openen",
  },
  login: "Inloggen",
  toPlatform: "Gratis account",
  homeAria: "Publito — naar de homepage",
  mainMenu: "Hoofdmenu",
  menuOpen: "Menu openen",
  menuClose: "Menu sluiten",
  menu: "Menu",
  language: "Taal",
  footer: {
    bandText: "Bouw aan autoriteit",
    bandAccent: "die blijft.",
    tagline: "Backlinks op gecontroleerde sites met echte bezoekers. Cijfers en prijs vooraf.",
    cols: [
      {
        title: "Platform",
        links: [
          { href: PUBLIC_LINKS.register, label: "Marktplaats" },
          { href: PUBLIC_ROUTES.prices.nl, label: "Prijzen" },
          { href: PUBLIC_ROUTES.outsource.nl, label: "Uitbesteden" },
          { href: PUBLIC_ROUTES.ai.nl, label: "AI-koppeling" },
          { href: PUBLIC_LINKS.login, label: "Inloggen" },
        ],
      },
      {
        title: "Bedrijf",
        links: [
          { href: PUBLIC_ROUTES.about.nl, label: "Over ons" },
          { href: PUBLIC_ROUTES.blog.nl, label: "Blog" },
          { href: PUBLIC_ROUTES.googleUpdates.nl, label: "Google-updates" },
          { href: PUBLIC_ROUTES.contact.nl, label: "Contact" },
        ],
      },
      {
        title: "Juridisch",
        links: [
          { href: PUBLIC_ROUTES.terms.nl, label: "Voorwaarden" },
          { href: PUBLIC_ROUTES.privacy.nl, label: "Privacy" },
        ],
      },
    ],
  },
  contact: {
    name: "Naam",
    email: "E-mailadres",
    company: "Bedrijf",
    website: "Website",
    optional: "(optioneel)",
    websitePlaceholder: "jouwsite.nl",
    subject: "Waar gaat het over?",
    message: "Bericht",
    messagePlaceholder: "Vertel kort over je site, je doel en waar je hulp bij zoekt.",
    send: "Verstuur bericht",
    sending: "Bezig…",
    privacyNote: "We gebruiken je gegevens alleen om te reageren op je bericht. Zie ons",
    privacyLink: "privacybeleid",
    privacyHref: PUBLIC_ROUTES.privacy.nl,
    genericError: "Er ging iets mis. Probeer het opnieuw.",
  },
};

// De Engelse site heeft (nog) geen blog: die staat er dus niet in, zodat er
// geen links naar Nederlandse pagina's tussen de Engelse staan.
const EN_LOGIN = `${PUBLIC_LINKS.login}?lang=en`;
const EN_REGISTER = `${PUBLIC_LINKS.register}?lang=en`;

const en: PublicDict = {
  loginHref: EN_LOGIN,
  registerHref: EN_REGISTER,
  nav: [
    { href: EN_REGISTER, label: "Marketplace" },
    { href: PUBLIC_ROUTES.outsource.en, label: "Outsourcing" },
    { href: PUBLIC_ROUTES.ai.en, label: "AI connection", badge: "New" },
    { href: PUBLIC_ROUTES.prices.en, label: "Pricing" },
    { href: PUBLIC_ROUTES.googleUpdates.en, label: "Google updates" },
    { href: PUBLIC_ROUTES.about.en, label: "About us" },
    { href: PUBLIC_ROUTES.contact.en, label: "Contact" },
  ],
  aiWidget: {
    title: "Publito AI connection",
    badge: "New",
    sub: "in Claude, Cursor and more",
    prompt: "Find strong sites for a blog link, different niches please.",
    tool: "Publito · search sites",
    answer: "I found strong sites in different niches, with DR, traffic and your price. Shall I put them side by side?",
    cta: "Link building with your AI assistant",
    link: "See how it works",
    href: PUBLIC_ROUTES.ai.en,
    minimize: "Collapse",
    open: "Open AI connection",
  },
  login: "Log in",
  toPlatform: "Free account",
  homeAria: "Publito — go to the homepage",
  mainMenu: "Main menu",
  menuOpen: "Open menu",
  menuClose: "Close menu",
  menu: "Menu",
  language: "Language",
  footer: {
    bandText: "Build authority",
    bandAccent: "that lasts.",
    tagline: "Backlinks on vetted sites with real visitors. Metrics and price up front.",
    cols: [
      {
        title: "Platform",
        links: [
          { href: EN_REGISTER, label: "Marketplace" },
          { href: PUBLIC_ROUTES.prices.en, label: "Pricing" },
          { href: PUBLIC_ROUTES.outsource.en, label: "Outsourcing" },
          { href: PUBLIC_ROUTES.ai.en, label: "AI connection" },
          { href: EN_LOGIN, label: "Log in" },
        ],
      },
      {
        title: "Company",
        links: [
          { href: PUBLIC_ROUTES.about.en, label: "About us" },
          { href: PUBLIC_ROUTES.googleUpdates.en, label: "Google updates" },
          { href: PUBLIC_ROUTES.contact.en, label: "Contact" },
        ],
      },
      {
        title: "Legal",
        links: [
          { href: PUBLIC_ROUTES.terms.en, label: "Terms" },
          { href: PUBLIC_ROUTES.privacy.en, label: "Privacy" },
        ],
      },
    ],
  },
  contact: {
    name: "Name",
    email: "Email address",
    company: "Company",
    website: "Website",
    optional: "(optional)",
    websitePlaceholder: "yoursite.com",
    subject: "What is it about?",
    message: "Message",
    messagePlaceholder: "Tell us briefly about your site, your goal and what you need help with.",
    send: "Send message",
    sending: "Sending…",
    privacyNote: "We only use your details to reply to your message. See our",
    privacyLink: "privacy policy",
    privacyHref: PUBLIC_ROUTES.privacy.en,
    genericError: "Something went wrong. Please try again.",
  },
};

export const PUBLIC_DICT: Record<Locale, PublicDict> = { nl, en };
export const publicDict = (locale: Locale) => PUBLIC_DICT[locale];
