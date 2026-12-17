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
      title: "Publito — Backlinks on vetted sites",
      description:
        "Backlinks on vetted sites with real visitors. Metrics and price per site up front, no subscription.",
      keyword: "buy backlinks",
    },
    blocks: {
      hero: {
        chips: ["Real sites", "Fixed price", "NL · BE"],
        title1: "Google finds you.",
        title2: "AI mentions you.",
        intro:
          "Backlinks on vetted Dutch and Belgian sites with real visitors. You choose the site, see the metrics and price up front, and follow every link in your own dashboard.",
        button1: { label: "Create a free account", href: "/register?lang=en" },
        button2: { label: "How it works", href: "#zo-werkt-het" },
        stats: [
          { value: "€ 0", label: "subscription" },
          { value: "€ {prijsSchrijven}", label: "article written for you" },
          { value: "AI", label: "connection with Claude and Cursor" },
        ],
        demoPrompt: "Which sites do you recommend for a blog link? Different niches, please.",
        demoTool: "Publito · search sites",
        demoAnswer: "These are strong sites available right now, each in a different niche:",
        demoOutro: "Shall I open the order link for one of these sites?",
        demoNote: "New: find backlinks with your AI assistant.",
        demoButton: { label: "See how it works", href: "/en/ai-connection" },
      },
      usps: {
        eyebrow: "Why Publito",
        title: "You choose, you follow, we place.",
        items: [
          {
            title: "Online right after approval",
            text: "The sites are connected directly to Publito. Once your article is approved, it goes live within a minute. Prefer later? Pick the date yourself.",
            highlight: true,
          },
          {
            title: "You're in control",
            text: "You choose the site, the category, the publication date and whether the link is dofollow or nofollow. You even see the article's URL up front.",
            highlight: false,
          },
          {
            title: "Every link in your dashboard",
            text: "Status per link, the live URL and an email as soon as it's online. Organise everything by project and renew yearly links in one click.",
            highlight: false,
          },
          {
            title: "Metrics that stay current",
            text: "DR, DA, traffic, Trust Flow and spam score per site, updated automatically every month. Filter by niche, country, language and price.",
            highlight: false,
          },
          {
            title: "Article your way",
            text: "Type your text, share a Google Doc or supply it later. Or let us write an article with an image for € {prijsSchrijven}.",
            highlight: false,
          },
          {
            title: "Pay the way that suits you",
            text: "iDEAL or credit card, with a proper invoice. Business in the EU? We reverse-charge the VAT. Agencies can order on account by arrangement.",
            highlight: false,
          },
        ],
      },
      steps: {
        eyebrow: "How it works",
        title: "Three steps. One dashboard.",
        items: [
          { label: "01 — Select", title: "Choose your sites", text: "Niche, DR, traffic and price per site." },
          { label: "02 — Fill in", title: "Supply your content", text: "Your own text, a Google Doc, or we write it." },
          { label: "03 — Confirm", title: "Confirm and follow", text: "Pay with iDEAL or credit card and see in your dashboard when the link goes live." },
        ],
      },
      compare: {
        eyebrow: "No surprises",
        title: "Why you should know where your link will appear.",
        goodLabel: "Publito",
        goodTitle: "Every site known up front",
        goodPoints: [
          "Vetted sites with their own visitors",
          "DR, traffic and niche visible up front, updated monthly",
          "An article that fits the site",
          "A fixed price per site, before you order",
        ],
        badLabel: "Link package / link farm",
        badTitle: "A package without insight",
        badPoints: [
          "No idea where your link will end up",
          "Inflated metrics, hardly any visitors",
          "Spun or copied content",
          "One package price, no breakdown",
        ],
      },
      proof: {
        eyebrow: "Our own data",
        title: "We measure what Google does.",
        text: "With every Google update we track the rankings of more than 50 Dutch sites, keyword by keyword. So you see not just that something changes, but for whom and by how much.",
        points: ["Every update in one place, with date and duration", "Effect on Dutch sites, measured in rankings", "Free email alert when a new update starts"],
        button: { label: "View the Google updates", href: "/en/google-updates" },
      },
      reviews: { eyebrow: "Customer reviews", title: "What customers say.", items: [] },
      prices: {
        eyebrow: "Pricing",
        title: "Fair prices, per placement.",
        intro: "No subscription, no setup fees. You see per site what a placement costs.",
      },
      faq: faq("FAQ", "Frequently asked questions", [
        {
          q: "Do I have to write the content myself?",
          a: "You can, but you don't have to. Supply your own text or a Google Doc, or let us write an editorial article with an image for € {prijsSchrijven} per placement (excl. VAT).",
        },
        {
          q: "Are these real sites with visitors?",
          a: "Yes. Every site in the marketplace is checked for real traffic and a natural link profile. Sites that don't (or no longer) qualify are removed.",
        },
        {
          q: "How quickly will my link be live?",
          a: "After you order, we check your article. Once it's approved, the connection with the site publishes it automatically, usually within a minute. Want it later? Pick a publication date yourself. You get an email as soon as the article is live.",
        },
        {
          q: "Can I order on account?",
          a: "By arrangement, yes. By default you pay online straight away. Agencies and regular customers can order on account by arrangement and then receive one consolidated invoice per month. Get in touch to discuss the options.",
        },
        {
          q: "What can I manage myself in the dashboard?",
          a: "You choose the site, the category and the publication date, and whether the link is dofollow or nofollow. After that you see the status and live URL of every link, organise placements by project, renew yearly links and download your invoices.",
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
        "Transparent prices per placement. Blog links from € {prijsBlog} (permanent), homepage links from € {prijsHomepage} per year. No subscription.",
      keyword: "backlink prices",
    },
    blocks: {
      header: {
        eyebrow: "Pricing",
        title: "Pay per placement. Nothing more.",
        intro:
          "No subscription and no setup fees. You see per site what a link costs, before you order. Supply the article yourself or have it written.",
      },
      cards: {},
      included: {
        eyebrow: "With every placement",
        title: "What you always get.",
        items: [
          { title: "Your text or ours", text: "Supply your own text, or let us write an editorial article with an image (€ {prijsSchrijven} extra)." },
          { title: "Placement and check", text: "We arrange the placement and check that the link is live, correct and dofollow." },
          { title: "Dashboard and reporting", text: "Every link with status, URL and date in one place. Export whenever you like." },
          { title: "Easy payment", text: "Pay online straight away. Agencies can order on account by arrangement, with one consolidated invoice per month." },
        ],
      },
      faq: faq("FAQ", "Questions about pricing", [
        {
          q: "Why do prices differ per site?",
          a: "Every site has its own price, based on authority, traffic and niche. In the marketplace you see exactly what a placement costs per site, before you order.",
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
        "Publito is a link building marketplace from the Netherlands. Vetted sites, a fixed price per site and all metrics up front.",
      keyword: "link building marketplace",
    },
    blocks: {
      intro: {
        eyebrow: "About Publito",
        title: "Link building where you know what you get.",
        text: "Publito grew out of frustration with the link building market: unclear prices, copied content and links on sites nobody visits. We wanted a place where you see up front where your link will appear and what it costs, with an article that genuinely fits the site.\n\nToday we place links on vetted sites in {landen}, for business owners, marketing teams and agencies. Choose yourself in the marketplace or outsource everything: the price per link is the same.",
      },
      values: {
        eyebrow: "What we stand for",
        title: "Four promises we stick to.",
        items: [
          {
            title: "You know where your link is",
            text: "For every site you see the name, the metrics and the price up front. No packages where you only find out afterwards where your link ended up.",
          },
          {
            title: "Vetted offer",
            text: "Sites only enter the marketplace after a check for real traffic and a natural link profile. Sites that don't (or no longer) qualify are removed.",
          },
          {
            title: "Transparent metrics",
            text: "DR, traffic, niche and price are shown up front for every site. No estimated values afterwards, no surprises on the invoice.",
          },
          {
            title: "Content that fits",
            text: "A link works best in an article that fits the site. Supply your own text, or let us write an editorial article that fits that site.",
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

  "google-updates": {
    seo: {
      title: "Every Google update in one place (core, spam) · Publito",
      description:
        "Every Google update since 2022 with start, end and duration, updated hourly. With what a core, spam or link spam update means for your site.",
      keyword: "google update",
    },
    blocks: {
      header: {
        eyebrow: "Google updates",
        title: "Every Google update in one place.",
        intro:
          "Every update to Google's search results since 2022, with start, end and how long the rollout took. Updated hourly from Google's own status page, with an explanation of what it means for your site.",
      },
      status: {
        activeLabel: "Rolling out",
        activeText:
          "Google is rolling out the {update}, since {datum} ({dagen} days). Ranking swings are normal until the rollout ends: don't draw conclusions yet.",
        announcedLabel: "Announced",
        announcedText:
          "Google announced the {update} on {datum}. The rollout hasn't started yet; as soon as it does, you'll see it here and get an email if you signed up.",
        calmLabel: "Quiet",
        calmText: "No update is rolling out right now. The latest was the {update}, completed on {datum}.",
        barActive: "The {update} is rolling out, since {datum} ({dagen} days). Ranking swings are normal for now.",
        barAnnounced: "Google has announced the {update}. The rollout hasn't started yet.",
        barLink: "What does it mean?",
      },
      subscribe: {
        title: "Email me when Google starts an update",
        text: "One short email per update, with what it means for your site. A few times a year, nothing else.",
        placeholder: "you@company.com",
        button: "Email me",
        note: "You confirm by email first. Unsubscribe any time.",
        done: "Almost done: we've sent you an email. Click the button in that email to confirm your sign-up.",
      },
      list: {
        eyebrow: "Timeline",
        title: "Every update, newest first.",
        note: "Source: Google Search Status Dashboard. Times in Amsterdam time; for updates before December 2025 Google only gives the day.",
      },
      kinds: {
        eyebrow: "Explained",
        title: "What does each update mean?",
        items: [
          {
            key: "core",
            title: "Core update",
            text: "A broad change to how Google weighs quality and relevance. Not a penalty for one mistake: pages that better match what searchers want rise, others drop. Wait until the rollout is complete, then compare your rankings with the period before and improve the pages that dropped.",
          },
          {
            key: "spam",
            title: "Spam update",
            text: "Google improves the systems that detect spam, such as automatically generated junk, expired domain abuse and links bought to manipulate rankings. Dropped along with it? Review Google's spam policies. Paid links should be marked with rel=\"sponsored\".",
          },
          {
            key: "link-spam",
            title: "Link spam update",
            text: "Aimed specifically at links meant to manipulate rankings. Google often prefers to ignore such links rather than penalise: their value disappears. So choose sites with real visitors and their own editorial team, and keep your link profile natural.",
          },
          {
            key: "helpful-content",
            title: "Helpful content update",
            text: "Rewards content written for people rather than primarily for search engines. Since the March 2024 core update this is part of Google's regular ranking and no longer appears as a separate update.",
          },
          {
            key: "reviews",
            title: "Reviews update",
            text: "Aimed at reviews and comparisons: first-hand experience, your own photos and measurements beat summaries of other people's reviews.",
          },
          {
            key: "discover",
            title: "Discover update",
            text: "Concerns Google Discover, the article feed in the Google app, not the regular search results.",
          },
          {
            key: "page-experience",
            title: "Page experience update",
            text: "Made signals such as loading speed (Core Web Vitals), mobile-friendliness and https count; in February 2022 on desktop too.",
          },
          {
            key: "issue",
            title: "Incident",
            text: "Not an update but an incident at Google that affected rankings. Swings during that period say little about your own site.",
          },
        ],
      },
      faq: faq("FAQ", "Questions about Google updates", [
        {
          q: "What is a Google core update?",
          a: "A broad change to the systems Google uses to rank pages. Google announces them and runs them a few times a year. They don't target one site or one mistake: Google re-weighs quality and relevance, so some pages rise and others drop.",
        },
        {
          q: "How long does a rollout take?",
          a: "Usually one to three weeks. The list above shows how long each update took; the longest was the March 2024 core update, at 45 days.",
        },
        {
          q: "My traffic dropped during an update. What now?",
          a: "Wait until the rollout is complete: rankings often swing in between. Then compare a week after the end with a week before the start, per page and per query (Search Console). See which pages dropped and who ranks on top now, and make your page better than theirs. Making lots of quick changes during the rollout rarely helps.",
        },
        {
          q: "Do backlinks matter during an update?",
          a: "Yes. Links remain an important signal, but spam and link spam updates make links from link networks and from sites without real visitors worthless. Links from real, relevant sites with their own editorial team keep their value.",
        },
        {
          q: "How often is there an update?",
          a: "Announced updates come several times a year: core updates usually three or four times, spam updates in between. On top of that Google makes small changes every day without announcing them.",
        },
        {
          q: "Where does this list come from?",
          a: "From Google's own Search Status Dashboard. We check every hour whether a new update has started or completed. Google only shows the last twelve months there; we keep everything, so you'll find older updates here too.",
        },
      ]),
      detail: {
        seoTitle: "{Update}: what you need to know · Publito",
        seoDescription:
          "All about the {update}: what Google changes, how long the rollout takes and what to do if your rankings move.",
        back: "All Google updates",
        running:
          "Google is rolling out the {update}, since {datum} ({dagen} days). Ranking swings are normal until the rollout ends: don't draw conclusions yet.",
        done: "The {update} ran from {datum} to {einde} ({dagen} days). The rollout is complete: now you see the real effect.",
        announced: "Google announced the {update} on {datum}. The rollout hasn't started yet; as soon as Google starts it, you'll see it here.",
        meaningTitle: "What is a {soort}?",
        noteTitle: "What we know about this update",
        stepsTitle: "What to do now",
        steps: [
          {
            title: "Wait until the rollout is complete",
            text: "While the {update} is rolling out, rankings move back and forth. Only after the end do you see the real effect.",
          },
          {
            title: "Compare before and after",
            text: "In Google Search Console, put a week after the end next to a week before the start, per page and per query.",
          },
          {
            title: "See who ranks above you now",
            text: "Open the results where you dropped and see what those pages do better: more current, more complete, more first-hand experience.",
          },
          {
            title: "Improve, don't rebuild",
            text: "Update the pages that dropped. Big, quick rebuilds during or right after an update rarely help.",
          },
          {
            title: "Check your links",
            text: "Links from link networks or from sites without real visitors can lose their value. Links from real sites with their own editorial team keep it.",
          },
        ],
        faqTitle: "Questions about the {update}",
        faq: [
          { q: "When did the {update} start?", a: "{status}" },
          { q: "How long does the {update} take?", a: "{duur}" },
          {
            q: "Should I do anything during the {update}?",
            a: "Usually not right away. Wait until the rollout is complete, then compare your traffic with the period before. Making lots of quick changes during an update rarely helps.",
          },
          {
            q: "How do I know whether the {update} affected my site?",
            a: "In Google Search Console, compare clicks and impressions of a week before {datum} with a week after the end, per page. If mainly one type of page dropped, you know where to start.",
          },
        ],
        moreTitle: "Other updates",
      },
      cta: {
        title: "Links that survive an update.",
        text: "Real sites with real visitors and their own editorial team: an update changes little there. See each site's metrics and price before you order.",
        button: { label: "View the marketplace", href: "/register?lang=en" },
      },
    },
  },

  "ai-koppeling": {
    seo: {
      title: "Find backlinks with Claude or Cursor (MCP) · Publito",
      description:
        "Connect Publito to your AI assistant. Ask in plain language which sites fit, with DR, traffic and price, and follow your own orders. Free for customers.",
      keyword: "backlinks mcp",
    },
    blocks: {
      hero: {
        chips: ["MCP", "Claude · Cursor", "Free for customers"],
        title: "Just ask your AI.",
        intro:
          "Connect Publito to Claude or Cursor and ask in plain language which sites suit your client. You get real sites from the marketplace back, with DR, traffic and your price, and see how your orders are doing.",
        button1: { label: "Create a free account", href: "/register?lang=en" },
        button2: { label: "How to connect", href: "#koppelen" },
        demoPrompt: "Which sites do you recommend for a blog link? Different niches, please.",
        demoTool: "Publito · search sites",
        demoAnswer: "These are strong sites available right now, each in a different niche:",
        demoOutro: "Shall I open the order link for one of these sites?",
        demoNote: "Real sites and prices from the marketplace. You see the domain once connected.",
      },
      can: {
        eyebrow: "What you can ask",
        title: "Your marketplace, in a conversation.",
        intro: "The assistant searches the same data you see in your dashboard: only active sites, at the price that applies to you.",
        items: [
          {
            title: "Search sites",
            text: "Filter by niche, country, DR, traffic, price and duration, or search by topic. Sort by DR, traffic or price.",
            example: "Lifestyle sites in the Netherlands with DR 30+ under € 200?",
          },
          {
            title: "Look at a site",
            text: "All metrics for one site: DR, DA, Trust Flow, traffic, referring domains, maximum number of links and an example article.",
            example: "Tell me more about the second site.",
          },
          {
            title: "Follow your orders",
            text: "Which links are live, which are still waiting for your article and which expire soon. Only your own orders.",
            example: "Which of my links expire this month?",
          },
          {
            title: "Ordering stays with you",
            text: "The assistant gives you the order link. You complete the order yourself on Publito, as always.",
            example: "Give me the order link for that site.",
          },
        ],
      },
      steps: {
        eyebrow: "How to connect",
        title: "Connected in two minutes.",
        items: [
          { title: "Create a free account", text: "Signing up costs nothing and there is no commitment." },
          {
            title: "Create a key",
            text: "In your dashboard under AI connection. You immediately see the line to copy, per program.",
          },
          {
            title: "Paste it into your AI",
            text: "One line in Claude Code, or a few lines in the settings of Claude Desktop or Cursor. Done.",
          },
        ],
        clientsLabel: "Works with",
        clients: ["Claude Code", "Claude Desktop", "Cursor", "Other MCP programs"],
      },
      safe: {
        eyebrow: "Safe",
        title: "You hold the key.",
        items: [
          { title: "Read only", text: "The connection can search and look. Ordering, paying or changing anything is not possible." },
          { title: "Only your data", text: "The assistant sees your own orders and prices, never anyone else's." },
          { title: "Revoke it yourself", text: "Revoke a key with one click. It stops working immediately." },
        ],
      },
      faq: faq("FAQ", "Questions about the AI connection", [
        {
          q: "What is MCP?",
          a: "MCP (Model Context Protocol) is an open standard that lets AI assistants safely request data from other programs. Publito is such a source: with your key, your assistant may search the marketplace and look at your orders.",
        },
        {
          q: "What does it cost?",
          a: "Nothing. The connection is free for everyone with a Publito account. You only pay for the links you order.",
        },
        {
          q: "Can the assistant order by itself?",
          a: "No. The connection is read only. You get the order link and complete the order yourself on Publito.",
        },
        {
          q: "Does it work with ChatGPT or Claude in the browser?",
          a: "Not yet. Those need a different way of signing in than a key. It is on our roadmap. Claude Code, Claude Desktop and Cursor work today.",
        },
        {
          q: "What does the AI provider see of my data?",
          a: "Only what the assistant requests from Publito for your question, such as the sites found or your orders. How the provider handles that is set out in their own terms.",
        },
      ]),
    },
  },

  privacy: {
    seo: { title: "Privacy policy · Publito", description: "", keyword: "" },
    blocks: {
      content: {
        eyebrow: "Legal",
        title: "Privacy policy",
        notice: "Draft: this privacy statement will be reviewed by a lawyer before launch.",
        text: `Publito (publito.nl) is a marketplace for sponsored articles and links on Dutch and Belgian websites. This privacy statement explains which personal data we process, why, how long we keep it and which rights you have. Questions about privacy can be sent to {email}.

## Who is responsible

Publito is the controller for the processing of your personal data as described in this statement. You can reach us at {email} or through the contact page.

## Which data we process

- Account: your name, email address, password (stored encrypted only), language, phone number if you enter one, and your two-factor authentication settings.
- Company and billing: company name, billing address, invoice email address and VAT number. We check the VAT number with the European Commission (VIES).
- Orders and publications: what you order or offer, the texts and links of an order, messages with us about an order, and emails you send to our orders address.
- Payments and payouts: amounts, invoices and the status of a payment. Card and bank details are handled by Stripe; we never see them in full.
- Publishers' websites: domain name, prices and the connection to your WordPress site if you set one up.
- Contact form: your name, email address and message. We email that message to our team; we don't store it separately in the platform.
- Email about a new Google update: your email address, your language and when you signed up or unsubscribed.
- Technical and security data: your IP address, browser details and times in server logs and error reports, and failed login attempts (to protect your account).

## Why, and on what legal basis

- To manage your account, orders, payments and payouts: necessary for our contract with you.
- To keep invoices and our accounts: a legal obligation.
- To email you about a new Google update and, if you sign up for it, our newsletter: with your consent. You can withdraw it at any time with the unsubscribe link in every email.
- To keep the platform secure and working (login security, preventing abuse, finding errors) and to answer questions sent through the contact form: our legitimate interest.

## Who we share data with

We don't sell personal data. We use these service providers, which only process data on our behalf:

- A hosting service: the platform and the database (servers in the Netherlands).
- Stripe: payments from customers and payouts to publishers.
- An email service: sending the platform's emails.
- Enormail (the Netherlands): the mailing list for the Google update email and the newsletter. Only addresses that confirmed their sign-up are sent to Enormail; unsubscribing works both ways.
- Sentry: finding technical errors.
- A service for cookie-free visitor statistics (see Cookies).
- An AI service: help with writing and translating texts. We don't send it any data to identify you as a person.
- A secure storage service for database backups.

Want to know exactly which parties these are? Ask us via the contact page and we'll send you the list.

For website data (such as Domain Rating and traffic) we use Ahrefs and SEO Metrics Checker; we only share domain names with them, no personal data.

Some of these services are (also) located outside the European Economic Area, for example in the United States. In that case we rely on the safeguards the GDPR requires, such as the EU-US Data Privacy Framework or the European Commission's standard contractual clauses.

## How long we keep data

- Account: as long as your account exists. If you delete your account (Account settings), we remove your name, email address and other personal data straight away.
- Invoices and accounts: 7 years, as required by law. Orders and invoices therefore remain, without leading back to you as a person.
- Email about a new Google update: until you unsubscribe. A sign-up that isn't confirmed within 30 days, and an unsubscribed address after 30 days, are deleted.
- Server logs and error reports: a short time, only as long as needed to fix problems.

## Cookies

We only use functional cookies, to keep you logged in. Your choice in the cookie notice is stored in your own browser. We don't use analytics or marketing cookies; if we start doing so, we'll ask for your consent first.

We also count visits without cookies: which pages are viewed, for how long, where you came from and on what kind of device. We don't use your IP address for this, or any data that identifies you.

## Security

Passwords and connection keys are stored encrypted, the site only works over a secure connection (https), and you can turn on two-factor authentication. It is mandatory for administrators.

## Your rights

You have the right to access, correct or delete your data, to object to processing, to restrict processing and to receive your data in a common file format. You can withdraw consent at any time. Send your request to {email}; we'll respond within one month. You can also change much of your data yourself in your account.

Not happy with how we handle your data? Please let us know first. You can also file a complaint with the Dutch Data Protection Authority (Autoriteit Persoonsgegevens, autoriteitpersoonsgegevens.nl).

## Changes

We update this statement when the platform changes. The latest version is always on this page.

Last updated: 16 December 2026.`,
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
            points: ["Article with your link", "Your own text or we write it", "Stays online permanently"],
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
