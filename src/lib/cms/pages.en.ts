import type { BlockData, PageDef, SeoValue } from "./types";
import { CMS_PAGES, settingsPage, type CmsSlug } from "./pages";
import { PUBLIC_ROUTES, CMS_ROUTE } from "@/lib/i18n/locale";

// De Engelse standaardteksten van de publieke site (publito.nl/en). Zelfde
// pagina's, blokken en velden als src/lib/cms/pages.ts; alleen de teksten,
// de SEO en het adres verschillen. Het CMS bewaart Engelse aanpassingen apart
// (SitePage met slug "en:<pagina>"), dus Nederlandse en Engelse wijzigingen
// raken elkaar niet. Teksten via de chat aanpassen = dit bestand aanpassen.
// Tokens zoals {sites} werken hier ook.

type EnPage = { seo: SeoValue; blocks: Record<string, BlockData> };

const faq = (eyebrow: string, title: string, items: { q: string; a: string }[]): BlockData => ({ eyebrow, title, items });

export const EN_PAGES: Record<CmsSlug, EnPage> = {
  home: {
    seo: {
      title: "Publito — Backlinks straight from the source",
      description:
        "Backlinks on vetted sites with real visitors. Straight from the source, transparent metrics and the article included.",
      keyword: "buy backlinks",
    },
    blocks: {
      hero: {
        chips: ["{sites} sites", "NL · BE", "Content included"],
        title1: "Google finds you.",
        title2: "AI mentions you.",
        intro:
          "Backlinks on vetted sites with real visitors, so search engines and AI assistants know your brand. Article included, straight from the source.",
        button1: { label: "View {sites} sites", href: "/register?lang=en" },
        button2: { label: "Free link building analysis", href: "/en/contact" },
        stats: [
          { value: "{sites}", label: "sites" },
          { value: "{plaatsingen}", label: "placements" },
          { value: "€ {prijsBlog}", label: "from · incl. content" },
        ],
      },
      usps: {
        eyebrow: "Choose, order, live",
        title: "How we make link building simple.",
        items: [
          {
            title: "Choose from {sites} sites",
            text: "Filter by niche, DR, traffic and price. Everything visible up front, no surprises afterwards.",
            highlight: false,
          },
          {
            title: "Order on account",
            text: "For agencies: one consolidated invoice per month, no payment at the moment of ordering.",
            highlight: true,
          },
          {
            title: "Article included",
            text: "Supply your own text or let us write an editorial article, with an image.",
            highlight: false,
          },
          { title: "Placed quickly", text: "Status per placement in your dashboard, from order to live.", highlight: false },
        ],
      },
      steps: {
        eyebrow: "How it works",
        title: "Three steps. One dashboard.",
        items: [
          { label: "01 — Select", title: "Choose your sites", text: "Niche, DR, traffic and price per site." },
          { label: "02 — Fill in", title: "Supply your content", text: "Your own text, a Google Doc, or we write it." },
          { label: "03 — Confirm", title: "Confirm and follow", text: "On account or pay now. Live status per link." },
        ],
      },
      compare: {
        eyebrow: "Not a reseller",
        title: "Why ordering straight from the source is better.",
        goodLabel: "Publito",
        goodTitle: "Directly with the website",
        goodPoints: [
          "Vetted sites with their own visitors",
          "DR, traffic and niche visible up front",
          "Unique article, written for that publisher",
          "Price per site, no middleman margin",
        ],
        badLabel: "Reseller / link farm",
        badTitle: "Through a middle layer",
        badPoints: [
          "No idea where your link will end up",
          "Inflated metrics, hardly any visitors",
          "Spun or copied content",
          "Margin on margin, without insight",
        ],
      },
      prices: {
        eyebrow: "Pricing",
        title: "Fair prices, per placement.",
        intro: "No subscription, no setup fees. The article is included.",
      },
      faq: faq("FAQ", "Frequently asked questions", [
        {
          q: "Do I have to write the content myself?",
          a: "No. By default we write an editorial article with an image, at no extra cost. Supplying your own text or a Google Doc is possible too.",
        },
        {
          q: "Are these real sites with visitors?",
          a: "Yes. Every site in the marketplace is checked for real traffic, its own editorial team and a natural link profile. Sites that don't (or no longer) qualify are removed.",
        },
        {
          q: "How quickly will my link be live?",
          a: "Most placements go live within a few working days. You follow the status of each link in your dashboard and get a message as soon as the article is online.",
        },
        {
          q: "Can I order on account?",
          a: "Yes. Agencies and regular customers can order on account and receive one consolidated invoice per month. Paying straight away is of course possible too.",
        },
        {
          q: "What is the difference between a blog link and a homepage link?",
          a: "A blog link is an article with your link that stays online permanently. A homepage link sits on the site's front page and is purchased per year.",
        },
      ]),
    },
  },

  prijzen: {
    seo: {
      title: "Backlink pricing, per placement · Publito",
      description:
        "Transparent prices per placement. Blog links from € 35 (permanent), homepage links from € 67 per year. Article included, no subscription.",
      keyword: "backlink prices",
    },
    blocks: {
      header: {
        eyebrow: "Pricing",
        title: "Pay per placement. Nothing more.",
        intro:
          "No subscription, no setup fees, no hidden margin. You see per site what a link costs, and the article is included.",
      },
      cards: {},
      included: {
        eyebrow: "Included",
        title: "What you always get.",
        items: [
          { title: "Editorial article", text: "Written uniquely for the publisher, including an image. Or supply your own text." },
          { title: "Placement and check", text: "We arrange the placement and check that the link is live, correct and dofollow." },
          { title: "Dashboard and reporting", text: "Every link with status, URL and date in one place. Export whenever you like." },
          { title: "On account for agencies", text: "One consolidated invoice per month, so you don't have to pay per order." },
        ],
      },
      faq: faq("FAQ", "Questions about pricing", [
        {
          q: "Why do prices differ per site?",
          a: "Every publisher sets their own price, based on authority, traffic and niche. In the marketplace you see exactly what a placement costs per site, before you order.",
        },
        {
          q: "Are there subscription or setup fees?",
          a: "No. You pay per placement. An account is free and you can browse the full offer without any obligation.",
        },
        {
          q: "What happens if a link goes offline?",
          a: "Blog links stay online permanently. If a link does disappear, we place it again or refund your money.",
        },
        {
          q: "Do agencies get a discount?",
          a: "Agencies with regular volume get their own rate and can order on account. Get in touch to discuss the options.",
        },
      ]),
    },
  },

  uitbesteden: {
    seo: {
      title: "Outsource link building · Publito",
      description:
        "No time to pick sites yourself? We draw up a link plan, write the articles and place the links. You see everything in your dashboard.",
      keyword: "outsource link building",
    },
    blocks: {
      hero: {
        chips: ["Tailored link plan", "Articles included", "Monthly reporting"],
        title: "Leave link building to us.",
        intro:
          "No time to choose sites and have texts written? We draw up a link plan, write the articles and place the links. You see it all back in your dashboard.",
        button1: { label: "Free link building analysis", href: "/en/contact" },
        button2: { label: "View pricing", href: "/en/pricing" },
        cardLabel: "What you get",
        cardPoints: [
          "Analysis of your site and competitors",
          "Link plan with sites, anchor texts and pace",
          "Editorial articles, written by our editors",
          "Placement and check of every link",
          "Monthly reporting in your dashboard",
        ],
      },
      steps: {
        eyebrow: "How it works",
        title: "From intake to reporting.",
        items: [
          {
            title: "Intake and analysis",
            text: "We look at your site, your competitors and your current link profile. That tells us which niches and which type of links will deliver the most.",
          },
          {
            title: "Tailored link plan",
            text: "You get a concrete proposal: which sites, which anchor texts, what pace and what it costs. We only start placing after your approval.",
          },
          {
            title: "Writing and placing",
            text: "Our editors write the articles, we arrange the placement and check every link. Everything appears in your dashboard.",
          },
          {
            title: "Reporting and adjusting",
            text: "A monthly overview of placed links and results. Based on that, we adjust the plan.",
          },
        ],
      },
      forWho: {
        eyebrow: "Who it's for",
        title: "Outsourcing suits…",
        items: [
          {
            title: "Business owners",
            text: "You want to grow in Google and AI search engines, but have no time to buy links and have texts written yourself.",
          },
          { title: "Marketing teams", text: "Link building is one of your channels, not your day job. We deliver the links, you keep the overview." },
          { title: "Agencies", text: "White-label delivery for your clients, on account, with one consolidated invoice per month." },
        ],
      },
      faq: faq("FAQ", "Questions about outsourcing", [
        {
          q: "What does outsourcing link building cost?",
          a: "You pay per placed link, at the same prices as in the marketplace (blog links from € {prijsBlog}). The link plan and writing the articles are included. No subscription.",
        },
        {
          q: "Am I tied to anything?",
          a: "No. You approve each plan and can pause or stop at any time. Blog links that have been placed simply stay online.",
        },
        {
          q: "Can I follow along and make changes?",
          a: "Yes. You see every proposal in advance and every placement in your dashboard. Want a different site or anchor text? We'll change it.",
        },
        {
          q: "Do you work for agencies too?",
          a: "Yes, many agencies leave the execution to us. We work white-label and on account, with one invoice per month.",
        },
      ]),
    },
  },

  "over-ons": {
    seo: {
      title: "About Publito: link building without a middle layer",
      description:
        "Publito is a link building marketplace from the Netherlands. Vetted sites, fair prices and direct contact with the source, without a middle layer.",
      keyword: "link building marketplace",
    },
    blocks: {
      intro: {
        eyebrow: "About Publito",
        title: "Link building without a middle layer.",
        text: "Publito grew out of frustration with the link building market: unclear prices, copied content and links on sites nobody visits. We wanted a place where you order directly from the publisher, see up front what you get and receive an article that genuinely fits the site.\n\nToday we place links on {sites} vetted sites in {landen}, for business owners, marketing teams and agencies. Choose yourself in the marketplace or outsource everything: the price per link is the same.",
      },
      values: {
        eyebrow: "What we stand for",
        title: "Four promises we stick to.",
        items: [
          {
            title: "Straight from the source",
            text: "We are not a reseller. Every site in the marketplace is connected by the publisher themselves, with their own price. So you know exactly where your link will appear.",
          },
          {
            title: "Vetted offer",
            text: "Sites only enter the marketplace after a check for real traffic, their own editorial team and a natural link profile. Sites that don't (or no longer) qualify are removed.",
          },
          {
            title: "Transparent metrics",
            text: "DR, traffic, niche and price are shown up front for every site. No estimated values afterwards, no surprises on the invoice.",
          },
          {
            title: "Content that fits",
            text: "A link only works in an article that fits the site. That's why we write a unique, editorial article for every placement. Or you supply your own.",
          },
        ],
      },
      publishers: {
        eyebrow: "For publishers",
        title: "Do you run a site with visitors?",
        text: "Join as a publisher, set your own price and receive orders directly in your own dashboard. We take care of the customer, the payment and the content; you publish the article. Interested? Send us a message via the contact page and we'll go through the terms with you.",
      },
    },
  },

  contact: {
    seo: {
      title: "Contact and free link building analysis · Publito",
      description:
        "Request a free link building analysis, discuss outsourcing or register your site as a publisher. We reply within two working days.",
      keyword: "link building analysis",
    },
    blocks: {
      intro: {
        eyebrow: "Contact",
        title: "Let's talk.",
        text: "Want to know which links will help your site grow? Request a free analysis, or ask your question about outsourcing, working with us as an agency or registering your site as a publisher. We reply within two working days.",
        details: [
          { label: "Email", value: "{email}" },
          { label: "Available", value: "{uren}" },
          { label: "Region", value: "{landen}" },
        ],
      },
    },
  },

  // De Engelse site heeft nog geen blog; deze teksten staan klaar voor later.
  blog: {
    seo: {
      title: "Blog about link building and visibility in AI · Publito",
      description:
        "Practical articles about backlinks, link building and how your brand gets mentioned by Google and AI assistants. From the Publito team.",
      keyword: "link building blog",
    },
    blocks: {
      header: {
        eyebrow: "Blog",
        title: "Knowledge about link building and AI search.",
        intro: "Practical articles about backlinks, authority and how your brand gets mentioned by Google and AI assistants.",
      },
      list: { empty: "Our first articles will appear here soon." },
    },
  },

  privacy: {
    seo: { title: "Privacy policy · Publito", description: "", keyword: "" },
    blocks: {
      content: {
        eyebrow: "Legal",
        title: "Privacy policy",
        notice:
          "TODO: this is a placeholder. The actual, legally correct privacy statement still has to be drawn up by the platform owner (possibly with a lawyer) and published here before the platform goes live with real users.",
        text: "This page will describe which personal data Publito processes, for what purpose, on which legal basis, how long it is kept and which rights users have (access, correction, deletion — see also account deletion under Account settings). Questions about privacy: {email}.",
      },
    },
  },

  voorwaarden: {
    seo: { title: "Terms and conditions · Publito", description: "", keyword: "" },
    blocks: {
      content: {
        eyebrow: "Legal",
        title: "Terms and conditions",
        notice:
          "TODO: this is a placeholder. The actual terms and conditions (delivery, payment, cancellation/refunds, liability, applicable law) still have to be drawn up by the platform owner (possibly with a lawyer) and published here before the platform goes live with real users.",
        text: "This page will contain the terms that apply between Publito, customers (who buy links) and publishers (who offer websites).",
      },
    },
  },
};

/** De Engelse versie van een paginadefinitie: zelfde velden, Engelse standaardteksten, SEO en adres. */
function toEnglish<D extends PageDef>(def: D, en: EnPage): D {
  const route = CMS_ROUTE[def.slug];
  const enPath = route ? (PUBLIC_ROUTES[route] as { en: string | null }).en : null;
  const blocks = Object.fromEntries(
    Object.entries(def.blocks).map(([key, block]) => [key, { ...block, defaults: { ...block.defaults, ...(en.blocks[key] ?? {}) } }])
  );
  return { ...def, slug: `en:${def.slug}`, path: enPath ?? "", seo: en.seo, blocks } as D;
}

export const CMS_PAGES_EN = Object.fromEntries(
  (Object.keys(CMS_PAGES) as CmsSlug[]).map((slug) => [slug, toEnglish(CMS_PAGES[slug] as PageDef, EN_PAGES[slug])])
) as unknown as typeof CMS_PAGES;

// Site-instellingen in het Engels: alleen wat tekst is (bereikbaarheid,
// werkgebied, prijskaarten). Cijfers en het e-mailadres komen altijd uit de
// Nederlandse instellingen, zodat je die maar op één plek bijhoudt.
export const settingsPageEn = {
  ...settingsPage,
  slug: "en:_instellingen",
  title: "Site-instellingen (Engels)",
  blocks: {
    contact: {
      label: "Contactgegevens",
      fields: settingsPage.blocks.contact.fields.filter((f) => f.key !== "contactEmail"),
      defaults: { hours: "Working days from 9:00 to 17:00 (CET)", countries: "the Netherlands and Belgium" },
    },
    prijskaarten: {
      ...settingsPage.blocks.prijskaarten,
      defaults: {
        cards: [
          {
            badge: "Most popular",
            title: "Blog link",
            price: "{prijsBlog}",
            unit: "from · permanent",
            points: ["Editorial article with your link", "Text + image included", "Stays online permanently"],
            cta: { label: "View blog links", href: "/register?lang=en" },
            featured: true,
          },
          {
            badge: "Strongest signal",
            title: "Homepage link",
            price: "{prijsHomepage}",
            unit: "from · per year",
            points: ["Your link right on the front page", "On strong, relevant domains", "Renewable every year"],
            cta: { label: "View homepage links", href: "/register?lang=en" },
            featured: false,
          },
        ],
        note: "All prices exclude VAT.",
      },
    },
  },
} satisfies PageDef;
