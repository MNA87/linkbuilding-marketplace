import type { BlockDef, BlockData, FieldDef, PageDef } from "./types";

// De pagina's van de publieke site met hun blokken, velden en standaardteksten.
// Dit is de bron van de teksten: het CMS bewaart alleen afwijkingen hiervan.
// Teksten mogen tokens bevatten die uit Site-instellingen komen:
//   {sites} {plaatsingen} {prijsSchrijven} {prijsBlog} {prijsHomepage} {email} {landen} {uren}
//   ({sites}, {plaatsingen} en {prijsSchrijven} komen live uit de database:
//   sites in de marktplaats, geplaatste links, prijs voor laten schrijven.)

const text = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "text", help });
const area = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "textarea", help });
const tags = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "tags", help });
const link = (key: string, label: string): FieldDef => ({ key, label, type: "link" });
const bool = (key: string, label: string, help?: string): FieldDef => ({ key, label, type: "bool", help });
const items = (key: string, label: string, itemLabel: string, itemFields: FieldDef[], help?: string): FieldDef => ({
  key,
  label,
  type: "items",
  itemLabel,
  itemFields,
  help,
});

const block = <D extends BlockData>(label: string, fields: FieldDef[], defaults: D): BlockDef<D> => ({ label, fields, defaults });
const definePage = <B extends Record<string, BlockDef>>(p: PageDef<B>): PageDef<B> => p;

const heading = [text("eyebrow", "Klein label boven de kop"), text("title", "Kop")];
const faqBlock = (eyebrow: string, title: string, list: { q: string; a: string }[]) =>
  block("Veelgestelde vragen", [...heading, items("items", "Vragen", "Vraag", [text("q", "Vraag"), area("a", "Antwoord")])], {
    eyebrow,
    title,
    items: list,
  });

// ---------------------------------------------------------------- instellingen

export const settingsPage = definePage({
  slug: "_instellingen",
  title: "Site-instellingen",
  path: "",
  canUnpublish: false,
  isPage: false,
  seo: { title: "", description: "", keyword: "" },
  blocks: {
    cijfers: block(
      "Cijfers",
      [
        text("priceBlogFrom", "Bloglink vanaf (reserve, €)", "Token {prijsBlog}. Komt normaal live uit de marktplaats (laagste prijs van een permanente bloglink); dit getal geldt alleen als daar niets beschikbaar is."),
        text("priceHomepageFrom", "Homepagelink vanaf (reserve, € per jaar)", "Token {prijsHomepage}. Komt normaal live uit de marktplaats (laagste jaarprijs van een homepagelink); dit getal geldt alleen als daar niets beschikbaar is."),
      ],
      { priceBlogFrom: "35", priceHomepageFrom: "67" }
    ),
    contact: block(
      "Contactgegevens",
      [
        text("contactEmail", "E-mailadres", "Token {email}. Ook het adres waar het contactformulier heen gaat als er geen admins zijn."),
        text("hours", "Bereikbaar", "Token {uren}."),
        text("countries", "Werkgebied", "Token {landen}."),
      ],
      { contactEmail: "info@publito.nl", hours: "Werkdagen van 9:00 tot 17:00", countries: "Nederland en België" }
    ),
    prijskaarten: block(
      "Prijskaarten",
      [
        items(
          "cards",
          "Kaarten",
          "Kaart",
          [
            text("badge", "Label"),
            text("title", "Naam"),
            text("price", "Prijs", "Bijvoorbeeld {prijsBlog}."),
            text("unit", "Onder de prijs"),
            tags("points", "Voordelen"),
            link("cta", "Knop"),
            bool("featured", "Uitgelicht", "Krijgt een donkere rand en een groene knop."),
          ],
          "Staan op de homepage en op de pagina Prijzen."
        ),
        text("note", "Regel onder de kaarten"),
      ],
      {
        cards: [
          {
            badge: "Meest gekozen",
            title: "Bloglink",
            price: "{prijsBlog}",
            unit: "vanaf · permanent",
            points: ["Artikel met jouw link", "Eigen tekst of laten schrijven", "Blijft permanent online"],
            cta: { label: "Bekijk bloglinks", href: "/register" },
            featured: true,
          },
          {
            badge: "Sterkste signaal",
            title: "Homepagelink",
            price: "{prijsHomepage}",
            unit: "vanaf · per jaar",
            points: ["Jouw link direct op de voorpagina", "Op sterke, relevante domeinen", "Jaarlijks verlengbaar"],
            cta: { label: "Bekijk homepagelinks", href: "/register" },
            featured: false,
          },
        ],
        note: "Alle prijzen zijn exclusief btw.",
      }
    ),
  },
});

// ---------------------------------------------------------------- homepage

export const homePage = definePage({
  slug: "home",
  title: "Homepage",
  path: "/",
  canUnpublish: false,
  isPage: true,
  seo: {
    title: "Publito — Backlinks op gecontroleerde sites",
    description:
      "Backlinks op gecontroleerde sites met echte bezoekers. Per site vooraf de cijfers en de prijs, geen abonnement.",
    keyword: "backlinks kopen",
  },
  blocks: {
    hero: block(
      "Hero",
      [
        tags("chips", "Kleine labels"),
        text("title1", "Kop · regel 1"),
        text("title2", "Kop · regel 2 (gemarkeerd)"),
        area("intro", "Introtekst"),
        link("button1", "Knop 1"),
        link("button2", "Knop 2"),
        items("stats", "Cijfers onder de knoppen", "Cijfer", [text("value", "Waarde"), text("label", "Omschrijving")]),
        text("demoPrompt", "AI-demo · vraag van de gebruiker", "Geanimeerde chat rechts in de hero, met drie echte sites uit de marktplaats (zonder domeinnaam en zonder prijs)."),
        text("demoTool", "AI-demo · label bij het opzoeken"),
        area("demoAnswer", "AI-demo · antwoord boven de sites"),
        area("demoOutro", "AI-demo · afsluitende zin"),
        text("demoNote", "AI-demo · regel eronder"),
        link("demoButton", "AI-demo · knop"),
      ],
      {
        chips: ["Echte sites", "Vaste prijs", "NL · BE"],
        title1: "Google vindt je.",
        title2: "AI noemt je.",
        intro:
          "Backlinks op gecontroleerde Nederlandse en Belgische sites met echte bezoekers. Je kiest zelf de site, ziet vooraf de cijfers en de prijs, en volgt elke link in je eigen dashboard.",
        button1: { label: "Gratis account aanmaken", href: "/register" },
        button2: { label: "Zo werkt het", href: "#zo-werkt-het" },
        stats: [
          { value: "€ 0", label: "abonnement" },
          { value: "€ {prijsSchrijven}", label: "artikel laten schrijven" },
          { value: "AI", label: "koppeling met Claude en Cursor" },
        ],
        demoPrompt: "Welke sites raad je aan voor een bloglink? Liefst verschillende niches.",
        demoTool: "Publito · sites zoeken",
        demoAnswer: "Dit zijn sterke sites die nu beschikbaar zijn, elk in een andere niche:",
        demoOutro: "Zal ik de bestellink van een van deze sites voor je openen?",
        demoNote: "Nieuw: zoek backlinks met je AI-assistent.",
        demoButton: { label: "Bekijk hoe het werkt", href: "/ai-koppeling" },
      }
    ),
    usps: block(
      "USP's",
      [
        ...heading,
        items("items", "Kaarten", "Kaart", [text("title", "Titel"), area("text", "Tekst"), bool("highlight", "Uitgelicht (zandkleur)")]),
      ],
      {
        eyebrow: "Waarom Publito",
        title: "Jij kiest, jij volgt, wij plaatsen.",
        items: [
          {
            title: "Na goedkeuring direct online",
            text: "De sites zijn rechtstreeks gekoppeld aan Publito. Is je artikel goedgekeurd, dan staat het binnen een minuut live. Liever later? Kies zelf de datum.",
            highlight: true,
          },
          {
            title: "Alles zelf in de hand",
            text: "Jij kiest de site, de categorie, de publicatiedatum en of de link dofollow of nofollow is. Vooraf zie je al hoe de URL van je artikel wordt.",
            highlight: false,
          },
          {
            title: "Elke link in je dashboard",
            text: "Status per link, de live-URL en een mail zodra hij online staat. Orden alles per project en verleng jaarlinks met één klik.",
            highlight: false,
          },
          {
            title: "Cijfers die bijblijven",
            text: "DR, DA, verkeer, Trust Flow en spamscore per site, elke maand automatisch bijgewerkt. Filter op niche, land, taal en prijs.",
            highlight: false,
          },
          {
            title: "Artikel naar keuze",
            text: "Typ je tekst, deel een Google Doc of lever later aan. Of laat ons een artikel met afbeelding schrijven voor € {prijsSchrijven}.",
            highlight: false,
          },
          {
            title: "Betalen zoals het uitkomt",
            text: "iDEAL of creditcard, met een nette factuur. Bedrijf in de EU? Dan verleggen we de btw. Bureaus kunnen na afspraak op rekening bestellen.",
            highlight: false,
          },
        ],
      }
    ),
    steps: block(
      "Zo werkt het",
      [
        ...heading,
        items(
          "items",
          "Stappen",
          "Stap",
          [text("label", "Label"), text("title", "Titel"), area("text", "Tekst")],
          "De eerste drie stappen tonen een schermafbeelding van het platform."
        ),
      ],
      {
        eyebrow: "Zo werkt het",
        title: "Drie stappen. Eén dashboard.",
        items: [
          { label: "01 — Selecteren", title: "Kies je sites", text: "Niche, DR, verkeer en prijs per site." },
          { label: "02 — Invullen", title: "Lever je inhoud", text: "Eigen tekst, Google Doc, of wij schrijven." },
          { label: "03 — Bevestigen", title: "Bevestig en volg", text: "Betaal met iDEAL of creditcard en volg in je dashboard wanneer de link live staat." },
        ],
      }
    ),
    compare: block(
      "Vergelijking",
      [
        ...heading,
        text("goodLabel", "Goede kant · label"),
        text("goodTitle", "Goede kant · titel"),
        tags("goodPoints", "Goede kant · punten"),
        text("badLabel", "Andere kant · label"),
        text("badTitle", "Andere kant · titel"),
        tags("badPoints", "Andere kant · punten"),
      ],
      {
        eyebrow: "Geen verrassingen",
        title: "Waarom je beter weet waar je link komt te staan.",
        goodLabel: "Publito",
        goodTitle: "Elke site vooraf bekend",
        goodPoints: [
          "Gecontroleerde sites met eigen bezoekers",
          "DR, verkeer en niche vooraf zichtbaar, elke maand bijgewerkt",
          "Een artikel dat bij de site past",
          "Vaste prijs per site, vóór je bestelt",
        ],
        badLabel: "Linkpakket / linkfarm",
        badTitle: "Een pakket zonder inzicht",
        badPoints: [
          "Onbekend waar je link komt te staan",
          "Opgeblazen metrics, nauwelijks bezoekers",
          "Gespinde of gekopieerde content",
          "Eén pakketprijs, zonder uitsplitsing",
        ],
      }
    ),
    proof: block(
      "Eigen data (Google-updates)",
      [...heading, area("text", "Tekst"), tags("points", "Punten"), link("button", "Knop")],
      {
        eyebrow: "Eigen data",
        title: "We meten zelf wat Google doet.",
        text: "Bij elke Google-update volgen we de posities van ruim 50 Nederlandse sites, zoekwoord voor zoekwoord. Zo zie je niet alleen dát er iets verandert, maar ook bij wie en hoeveel.",
        points: ["Elke update op één plek, met datum en duur", "Effect op Nederlandse sites, gemeten in posities", "Gratis melding in je mail bij een nieuwe update"],
        button: { label: "Bekijk de Google-updates", href: "/google-updates" },
      }
    ),
    reviews: block(
      "Klantervaringen",
      [
        ...heading,
        items(
          "items",
          "Ervaringen",
          "Ervaring",
          [area("quote", "Wat de klant zegt"), text("name", "Naam"), text("company", "Bedrijf of functie")],
          "Dit blok blijft verborgen zolang er geen ervaringen zijn. Alleen echte klanten, met toestemming."
        ),
      ],
      { eyebrow: "Klantervaringen", title: "Wat klanten zeggen.", items: [] }
    ),
    prices: block(
      "Prijzen",
      [...heading, area("intro", "Introtekst", "De prijskaarten zelf pas je aan in Site-instellingen.")],
      {
        eyebrow: "Prijzen",
        title: "Eerlijke prijzen, per plaatsing.",
        intro: "Geen abonnement, geen setupkosten. Je ziet per site wat een plaatsing kost.",
      }
    ),
    faq: faqBlock("FAQ", "Veelgestelde vragen", [
      {
        q: "Moet ik zelf de content schrijven?",
        a: "Dat mag, maar het hoeft niet. Lever je eigen tekst of Google Doc aan, of laat ons een redactioneel artikel met afbeelding schrijven voor € {prijsSchrijven} per plaatsing (excl. btw).",
      },
      {
        q: "Zijn dit echte sites met bezoekers?",
        a: "Ja. Elke site in de marktplaats is gecontroleerd op echt verkeer en een natuurlijk linkprofiel. Sites die niet (meer) voldoen, halen we eruit.",
      },
      {
        q: "Hoe snel staat mijn link live?",
        a: "Na je bestelling controleren we je artikel. Is het goedgekeurd, dan zet de koppeling met de site het automatisch online, meestal binnen een minuut. Wil je het op een later moment? Kies dan zelf een publicatiedatum. Je krijgt een mail zodra het artikel live staat.",
      },
      {
        q: "Kan ik op rekening bestellen?",
        a: "Na afspraak wel. Standaard reken je direct online af. Bureaus en vaste klanten kunnen na afspraak op rekening bestellen en krijgen dan één verzamelfactuur per maand. Neem contact op voor de mogelijkheden.",
      },
      {
        q: "Wat kan ik zelf regelen in het dashboard?",
        a: "Je kiest de site, de categorie en de publicatiedatum, en of de link dofollow of nofollow is. Daarna zie je per link de status en de live-URL, orden je plaatsingen per project, verleng je jaarlinks en download je je facturen.",
      },
      {
        q: "Wat is het verschil tussen een bloglink en een homepagelink?",
        a: "Een bloglink is een artikel met jouw link dat permanent online blijft. Een homepagelink staat op de voorpagina van de site en wordt per jaar afgenomen.",
      },
    ]),
  },
});

// ---------------------------------------------------------------- prijzen

export const pricesPage = definePage({
  slug: "prijzen",
  title: "Prijzen",
  path: "/prijzen",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Prijzen voor backlinks, per plaatsing · Publito",
    description:
      "Transparante prijzen per plaatsing. Bloglinks vanaf € {prijsBlog} (permanent), homepagelinks vanaf € {prijsHomepage} per jaar. Geen abonnement.",
    keyword: "backlinks prijzen",
  },
  blocks: {
    header: block("Kop van de pagina", [...heading, area("intro", "Introtekst")], {
      eyebrow: "Prijzen",
      title: "Betaal per plaatsing. Niets meer.",
      intro:
        "Geen abonnement en geen setupkosten. Je ziet per site wat een link kost, vóór je bestelt. Het artikel lever je zelf aan of laat je schrijven.",
    }),
    cards: block("Prijskaarten", [], {}),
    included: block(
      "Wat je altijd krijgt",
      [...heading, items("items", "Kaarten", "Kaart", [text("title", "Titel"), area("text", "Tekst")])],
      {
        eyebrow: "Bij elke plaatsing",
        title: "Wat je altijd krijgt.",
        items: [
          { title: "Jouw tekst of de onze", text: "Lever zelf een tekst aan, of laat ons een redactioneel artikel met afbeelding schrijven (€ {prijsSchrijven} extra)." },
          { title: "Plaatsing en controle", text: "Wij regelen de plaatsing en controleren of de link correct en dofollow live staat." },
          { title: "Dashboard en rapportage", text: "Elke link met status, URL en datum op één plek. Exporteer wanneer je wilt." },
          { title: "Makkelijk betalen", text: "Reken direct online af. Bureaus kunnen na afspraak op rekening bestellen, met één verzamelfactuur per maand." },
        ],
      }
    ),
    faq: faqBlock("FAQ", "Vragen over prijzen", [
      {
        q: "Waarom verschillen de prijzen per site?",
        a: "Elke site heeft een eigen prijs, op basis van autoriteit, verkeer en niche. In de marktplaats zie je per site precies wat een plaatsing kost, vóór je bestelt.",
      },
      {
        q: "Zijn er abonnements- of setupkosten?",
        a: "Nee. Je betaalt per plaatsing. Een account is gratis en je bekijkt het volledige aanbod zonder verplichtingen.",
      },
      {
        q: "Wat gebeurt er als een link offline gaat?",
        a: "Bloglinks blijven permanent staan. Verdwijnt een link toch, dan plaatsen we deze opnieuw of krijg je je geld terug.",
      },
      {
        q: "Krijgen bureaus korting?",
        a: "Bureaus met vaste afname krijgen een eigen tarief en kunnen op rekening bestellen. Neem contact op voor de mogelijkheden.",
      },
    ]),
  },
});

// ---------------------------------------------------------------- uitbesteden

export const outsourcePage = definePage({
  slug: "uitbesteden",
  title: "Uitbesteden",
  path: "/uitbesteden",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Linkbuilding uitbesteden · Publito",
    description:
      "Geen tijd om zelf sites te kiezen? Wij stellen een linkplan op, schrijven de artikelen en plaatsen de links. Jij ziet alles in je dashboard.",
    keyword: "linkbuilding uitbesteden",
  },
  blocks: {
    hero: block(
      "Hero",
      [
        tags("chips", "Kleine labels"),
        text("title", "Kop"),
        area("intro", "Introtekst"),
        link("button1", "Knop 1"),
        link("button2", "Knop 2"),
        text("cardLabel", "Kaart · label"),
        tags("cardPoints", "Kaart · punten"),
      ],
      {
        chips: ["Linkplan op maat", "Artikelen inbegrepen", "Maandelijkse rapportage"],
        title: "Laat linkbuilding aan ons over.",
        intro:
          "Geen tijd om zelf sites te kiezen en teksten te laten schrijven? Wij stellen een linkplan op, schrijven de artikelen en plaatsen de links. Jij ziet alles terug in je dashboard.",
        button1: { label: "Gratis linkbuilding‑analyse", href: "/contact" },
        button2: { label: "Bekijk prijzen", href: "/prijzen" },
        cardLabel: "Wat je krijgt",
        cardPoints: [
          "Analyse van je site en concurrenten",
          "Linkplan met sites, ankerteksten en tempo",
          "Redactionele artikelen, geschreven door onze redactie",
          "Plaatsing en controle van elke link",
          "Maandelijkse rapportage in je dashboard",
        ],
      }
    ),
    steps: block(
      "Zo werkt het",
      [...heading, items("items", "Stappen", "Stap", [text("title", "Titel"), area("text", "Tekst")])],
      {
        eyebrow: "Zo werkt het",
        title: "Van intake tot rapportage.",
        items: [
          {
            title: "Intake en analyse",
            text: "We kijken naar je site, je concurrenten en je huidige linkprofiel. Daaruit volgt welke niches en welk type links het meest opleveren.",
          },
          {
            title: "Linkplan op maat",
            text: "Je krijgt een concreet voorstel: welke sites, welke ankerteksten, welk tempo en wat het kost. Pas na jouw akkoord gaan we plaatsen.",
          },
          {
            title: "Schrijven en plaatsen",
            text: "Onze redactie schrijft de artikelen, wij regelen de plaatsing en controleren elke link. Alles verschijnt in je dashboard.",
          },
          {
            title: "Rapportage en bijsturen",
            text: "Maandelijks een overzicht van geplaatste links en resultaat. Op basis daarvan sturen we het plan bij.",
          },
        ],
      }
    ),
    forWho: block(
      "Voor wie",
      [...heading, items("items", "Kaarten", "Kaart", [text("title", "Titel"), area("text", "Tekst")])],
      {
        eyebrow: "Voor wie",
        title: "Uitbesteden past bij…",
        items: [
          {
            title: "Ondernemers",
            text: "Je wilt groeien in Google en AI‑zoekmachines, maar hebt geen tijd om zelf links te kopen en teksten te laten schrijven.",
          },
          { title: "Marketingteams", text: "Linkbuilding is één van je kanalen, niet je dagtaak. Wij leveren de links, jij houdt het overzicht." },
          { title: "Bureaus", text: "Whitelabel uitvoering voor jouw klanten, op rekening, met één verzamelfactuur per maand." },
        ],
      }
    ),
    faq: faqBlock("FAQ", "Vragen over uitbesteden", [
      {
        q: "Wat kost linkbuilding uitbesteden?",
        a: "Je betaalt per geplaatste link, tegen dezelfde prijzen als in de marktplaats (bloglinks vanaf € {prijsBlog}). Het linkplan en het schrijven van de artikelen zijn inbegrepen. Geen abonnement.",
      },
      {
        q: "Zit ik ergens aan vast?",
        a: "Nee. Je geeft per plan akkoord en kunt op elk moment pauzeren of stoppen. Geplaatste bloglinks blijven gewoon staan.",
      },
      {
        q: "Mag ik meekijken en bijsturen?",
        a: "Ja. Je ziet elk voorstel vooraf en elke plaatsing in je dashboard. Wil je een site of ankertekst anders? Dan passen we dat aan.",
      },
      {
        q: "Werken jullie ook voor bureaus?",
        a: "Ja, veel bureaus laten de uitvoering aan ons over. We werken whitelabel en op rekening, met één factuur per maand.",
      },
    ]),
  },
});

// ---------------------------------------------------------------- ai-koppeling (MCP)

export const aiPage = definePage({
  slug: "ai-koppeling",
  title: "AI-koppeling",
  path: "/ai-koppeling",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Backlinks zoeken met Claude of Cursor (MCP) · Publito",
    description:
      "Koppel Publito aan je AI-assistent. Vraag in gewone taal welke sites passen, met DR, verkeer en prijs, en volg je eigen orders. Gratis voor klanten.",
    keyword: "backlinks mcp",
  },
  blocks: {
    hero: block(
      "Hero met demo",
      [
        tags("chips", "Kleine labels"),
        text("title", "Kop"),
        area("intro", "Introtekst"),
        link("button1", "Knop 1"),
        link("button2", "Knop 2"),
        text("demoPrompt", "Demo · vraag van de gebruiker"),
        text("demoTool", "Demo · label bij het opzoeken"),
        area("demoAnswer", "Demo · antwoord boven de sites"),
        area("demoOutro", "Demo · afsluitende zin"),
        text("demoNote", "Demo · kleine toelichting eronder"),
      ],
      {
        chips: ["MCP", "Claude · Cursor", "Gratis voor klanten"],
        title: "Vraag het gewoon aan je AI.",
        intro:
          "Koppel Publito aan Claude of Cursor en vraag in gewone taal welke sites passen bij je klant. Je krijgt echte sites uit de marktplaats terug, met DR, verkeer en jouw prijs, en ziet hoe je orders ervoor staan.",
        button1: { label: "Gratis account aanmaken", href: "/register" },
        button2: { label: "Zo koppel je het", href: "#koppelen" },
        demoPrompt: "Welke sites raad je aan voor een bloglink? Liefst verschillende niches.",
        demoTool: "Publito · sites zoeken",
        demoAnswer: "Dit zijn sterke sites die nu beschikbaar zijn, elk in een andere niche:",
        demoOutro: "Zal ik de bestellink van een van deze sites voor je openen?",
        demoNote: "Echte sites en prijzen uit de marktplaats. De domeinnaam zie je na het koppelen.",
      }
    ),
    can: block(
      "Wat kun je vragen",
      [
        ...heading,
        area("intro", "Introtekst"),
        items("items", "Kaarten", "Kaart", [text("title", "Titel"), area("text", "Tekst"), text("example", "Voorbeeldvraag")]),
      ],
      {
        eyebrow: "Wat kun je vragen",
        title: "Je marktplaats, in een gesprek.",
        intro: "De assistent zoekt in dezelfde gegevens als jij in je dashboard: alleen actieve sites, met de prijs die voor jou geldt.",
        items: [
          {
            title: "Sites zoeken",
            text: "Filter op niche, land, DR, verkeer, prijs en looptijd, of zoek op een onderwerp. Sorteer op DR, verkeer of prijs.",
            example: "Lifestyle-sites in Nederland met DR 30+ onder de € 200?",
          },
          {
            title: "Een site bekijken",
            text: "Alle cijfers van één site: DR, DA, Trust Flow, verkeer, verwijzende domeinen, maximaal aantal links en een voorbeeldartikel.",
            example: "Vertel me meer over de tweede site.",
          },
          {
            title: "Je orders volgen",
            text: "Welke links staan live, welke wachten nog op je artikel en welke lopen binnenkort af. Alleen jouw eigen orders.",
            example: "Welke van mijn links lopen deze maand af?",
          },
          {
            title: "Bestellen blijft bij jou",
            text: "De assistent geeft je de bestellink. Je rondt de bestelling zelf af op Publito, zoals altijd.",
            example: "Geef me de bestellink van die site.",
          },
        ],
      }
    ),
    steps: block(
      "Zo koppel je het",
      [
        ...heading,
        items("items", "Stappen", "Stap", [text("title", "Titel"), area("text", "Tekst")]),
        tags("clients", "Werkt met"),
        text("clientsLabel", "Label boven 'werkt met'"),
      ],
      {
        eyebrow: "Zo koppel je het",
        title: "In twee minuten gekoppeld.",
        items: [
          { title: "Maak een gratis account", text: "Registreren kost niets en je zit nergens aan vast." },
          {
            title: "Maak een sleutel aan",
            text: "In je dashboard onder AI-koppeling. Je ziet meteen de regel die je moet kopiëren, per programma.",
          },
          {
            title: "Plak hem in je AI",
            text: "Eén regel in Claude Code, of een paar regels in de instellingen van Claude Desktop of Cursor. Klaar.",
          },
        ],
        clientsLabel: "Werkt met",
        clients: ["Claude Code", "Claude Desktop", "Cursor", "Andere MCP-programma's"],
      }
    ),
    safe: block(
      "Veilig",
      [...heading, items("items", "Punten", "Punt", [text("title", "Titel"), area("text", "Tekst")])],
      {
        eyebrow: "Veilig",
        title: "Jij houdt de sleutel.",
        items: [
          { title: "Alleen lezen", text: "De koppeling kan zoeken en kijken. Bestellen, betalen of iets wijzigen kan niet." },
          { title: "Alleen jouw gegevens", text: "De assistent ziet je eigen orders en prijzen, nooit die van anderen." },
          { title: "Zelf intrekken", text: "Een sleutel trek je met één klik in. Hij werkt dan direct niet meer." },
        ],
      }
    ),
    faq: faqBlock("FAQ", "Vragen over de AI-koppeling", [
      {
        q: "Wat is MCP?",
        a: "MCP (Model Context Protocol) is een open standaard waarmee AI-assistenten veilig gegevens uit andere programma's kunnen opvragen. Publito is zo'n bron: je assistent mag met jouw sleutel in de marktplaats zoeken en je orders bekijken.",
      },
      {
        q: "Wat kost het?",
        a: "Niets. De koppeling is gratis voor iedereen met een Publito-account. Je betaalt alleen voor de links die je bestelt.",
      },
      {
        q: "Kan de assistent zelf bestellen?",
        a: "Nee. De koppeling kan alleen lezen. Je krijgt de bestellink en rondt de bestelling zelf af op Publito.",
      },
      {
        q: "Werkt het ook met ChatGPT of Claude in de browser?",
        a: "Nog niet. Die vragen een andere manier van inloggen dan een sleutel. Dat staat op de planning. Claude Code, Claude Desktop en Cursor werken nu al.",
      },
      {
        q: "Wat ziet de AI-aanbieder van mijn gegevens?",
        a: "Alleen wat de assistent bij Publito opvraagt voor jouw vraag, zoals de gevonden sites of je orders. Hoe de aanbieder daarmee omgaat, staat in hun eigen voorwaarden.",
      },
    ]),
  },
});

// ---------------------------------------------------------------- over ons

export const aboutPage = definePage({
  slug: "over-ons",
  title: "Over ons",
  path: "/over-ons",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Over Publito: linkbuilding zonder tussenlaag",
    description:
      "Publito is een linkbuilding marktplaats uit Nederland. Gecontroleerde sites, een vaste prijs per site en alle cijfers vooraf.",
    keyword: "linkbuilding marktplaats",
  },
  blocks: {
    intro: block("Introductie", [...heading, area("text", "Tekst", "Een lege regel begint een nieuwe alinea.")], {
      eyebrow: "Over Publito",
      title: "Linkbuilding waarbij je weet wat je krijgt.",
      text: "Publito is ontstaan uit frustratie over de linkbuildingmarkt: onduidelijke prijzen, gekopieerde content en links op sites die niemand bezoekt. Wij wilden een plek waar je vooraf ziet waar je link komt te staan en wat hij kost, met een artikel dat écht bij de site past.\n\nVandaag plaatsen we links op gecontroleerde sites in {landen}, voor ondernemers, marketingteams en bureaus. Zelf kiezen in de marktplaats of alles uitbesteden: de prijs per link is hetzelfde.",
    }),
    values: block(
      "Waar we voor staan",
      [...heading, items("items", "Afspraken", "Afspraak", [text("title", "Titel"), area("text", "Tekst")])],
      {
        eyebrow: "Waar we voor staan",
        title: "Vier afspraken die we niet loslaten.",
        items: [
          {
            title: "Je weet waar je link staat",
            text: "Bij elke site zie je vooraf de naam, de cijfers en de prijs. Geen pakketten waarbij je pas achteraf ontdekt waar je link terechtkwam.",
          },
          {
            title: "Gecontroleerd aanbod",
            text: "Sites komen pas in de marktplaats na controle op echt verkeer en een natuurlijk linkprofiel. Wie niet (meer) voldoet, gaat eruit.",
          },
          {
            title: "Transparante cijfers",
            text: "DR, verkeer, niche en prijs staan vooraf bij elke site. Geen geschatte waarden achteraf, geen verrassingen op de factuur.",
          },
          {
            title: "Content die past",
            text: "Een link werkt het best in een artikel dat bij de site past. Lever zelf een tekst aan, of laat ons een redactioneel artikel schrijven dat bij die site past.",
          },
        ],
      }
    ),
    publishers: block("Voor publishers", [...heading, area("text", "Tekst")], {
      eyebrow: "Voor publishers",
      title: "Heb je zelf een site met bezoekers?",
      text: "Sluit je aan als publisher, bepaal zelf je prijs en ontvang bestellingen rechtstreeks in je eigen dashboard. Wij regelen de klant, de betaling en de content; jij plaatst het artikel. Interesse? Stuur een bericht via de contactpagina, dan nemen we de voorwaarden met je door.",
    }),
  },
});

// ---------------------------------------------------------------- contact

export const contactPage = definePage({
  slug: "contact",
  title: "Contact",
  path: "/contact",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Contact en gratis linkbuilding-analyse · Publito",
    description:
      "Vraag een gratis linkbuilding‑analyse aan, overleg over uitbesteden of meld je site aan als publisher. We reageren binnen twee werkdagen.",
    keyword: "linkbuilding analyse",
  },
  blocks: {
    intro: block(
      "Contact",
      [
        ...heading,
        area("text", "Tekst"),
        items("details", "Gegevens naast het formulier", "Gegeven", [text("label", "Label"), text("value", "Waarde")]),
      ],
      {
        eyebrow: "Contact",
        title: "Laten we even sparren.",
        text: "Wil je weten welke links jouw site verder helpen? Vraag een gratis analyse aan, of stel je vraag over uitbesteden, samenwerken als bureau of je site aanmelden als publisher. We reageren binnen twee werkdagen.",
        details: [
          { label: "E-mail", value: "{email}" },
          { label: "Bereikbaar", value: "{uren}" },
          { label: "Werkgebied", value: "{landen}" },
        ],
      }
    ),
  },
});

// ---------------------------------------------------------------- blog

export const blogPage = definePage({
  slug: "blog",
  title: "Blog",
  path: "/blog",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Blog over linkbuilding en zichtbaarheid in AI · Publito",
    description:
      "Praktische artikelen over backlinks, linkbuilding en hoe je merk genoemd wordt door Google én AI-assistenten. Van het team van Publito.",
    keyword: "linkbuilding blog",
  },
  blocks: {
    header: block("Kop van de pagina", [...heading, area("intro", "Introtekst")], {
      eyebrow: "Blog",
      title: "Kennis over linkbuilding en AI‑zoeken.",
      intro: "Praktische artikelen over backlinks, autoriteit en hoe je merk genoemd wordt door Google én AI‑assistenten.",
    }),
    list: block("Berichten", [text("empty", "Tekst als er nog geen berichten zijn")], {
      empty: "Binnenkort verschijnen hier onze eerste artikelen.",
    }),
  },
});

// ---------------------------------------------------------------- google-updates

export const googleUpdatesPage = definePage({
  slug: "google-updates",
  title: "Google-updates",
  path: "/google-updates",
  canUnpublish: true,
  isPage: true,
  seo: {
    title: "Alle Google-updates op een rij (core, spam) · Publito",
    description:
      "Elke Google-update sinds 2022 met start, einde en duur, elk uur bijgewerkt. Met uitleg wat een core-, spam- of linkspam-update voor je site betekent.",
    keyword: "google update",
  },
  blocks: {
    header: block("Kop van de pagina", [...heading, area("intro", "Introtekst")], {
      eyebrow: "Google-updates",
      title: "Alle Google-updates op een rij.",
      intro:
        "Elke update van Google's zoekresultaten sinds 2022, met start, einde en hoe lang het uitrollen duurde. Elk uur bijgewerkt vanuit Google's eigen statuspagina, met uitleg wat het voor jouw site betekent.",
    }),
    status: block(
      "Melding: is er nu een update bezig?",
      [
        text("activeLabel", "Label als er een update bezig is"),
        area("activeText", "Tekst als er een update bezig is", "Tokens: {update} (naam), {datum} (start), {dagen} (dagen bezig)."),
        text("announcedLabel", "Label als een update alleen is aangekondigd"),
        area("announcedText", "Tekst als een update alleen is aangekondigd", "Tokens: {update}, {datum} (aangekondigd op)."),
        text("calmLabel", "Label als er geen update bezig is"),
        area("calmText", "Tekst als er geen update bezig is", "Tokens: {update} (laatste update), {datum} (afgerond op)."),
        area("barActive", "Balk op home en blog: update bezig", "Smalle balk bovenaan de homepage en de blog. Tokens: {Update} (naam met hoofdletter), {update}, {datum}, {dagen}."),
        area("barAnnounced", "Balk op home en blog: update aangekondigd", "Tokens: {Update}, {update}, {datum}. Leeg laten = geen balk bij een aankondiging."),
        text("barLink", "Balk: linktekst"),
      ],
      {
        activeLabel: "Nu bezig",
        activeText:
          "Google rolt de {update} uit, sinds {datum} ({dagen} dagen). Schommelingen in je posities zijn tot het einde van het uitrollen normaal: trek nog geen conclusies.",
        announcedLabel: "Aangekondigd",
        announcedText:
          "Google heeft op {datum} de {update} aangekondigd. Het uitrollen is nog niet begonnen; zodra dat gebeurt, staat het hier en krijg je een mail als je je hebt aangemeld.",
        calmLabel: "Rustig",
        calmText: "Er is op dit moment geen update bezig. De laatste was de {update}, afgerond op {datum}.",
        barActive: "{Update} rolt nu uit, sinds {datum} ({dagen} dagen). Schommelingen in je posities zijn normaal.",
        barAnnounced: "Google heeft de {update} aangekondigd. Het uitrollen is nog niet begonnen.",
        barLink: "Wat betekent dit?",
      }
    ),
    subscribe: block(
      "Aanmelden: mail bij een nieuwe update",
      [
        text("title", "Kop"),
        area("text", "Tekst"),
        text("placeholder", "Voorbeeldtekst in het veld"),
        text("button", "Knop"),
        area("note", "Regel onder het veld"),
        area("done", "Melding na aanmelden"),
      ],
      {
        title: "Mail me als Google een update start",
        text: "Eén korte mail per update, met wat het voor je site betekent. Een paar keer per jaar, verder niets.",
        placeholder: "jij@bedrijf.nl",
        button: "Mail me",
        note: "Je bevestigt eerst via een mail. Afmelden kan altijd.",
        done: "Bijna klaar: we hebben je een mail gestuurd. Klik op de knop in die mail om je aanmelding te bevestigen.",
      }
    ),
    list: block("Lijst met updates", [...heading, area("note", "Regel onder de lijst")], {
      eyebrow: "Tijdlijn",
      title: "Elke update, nieuwste eerst.",
      note: "Bron: Google Search Status Dashboard. Datums in Nederlandse tijd; bij updates van vóór december 2025 noemt Google alleen de dag.",
    }),
    kinds: block(
      "Soorten updates",
      [
        ...heading,
        items(
          "items",
          "Soorten",
          "Soort",
          [
            { ...text("key", "Code (niet wijzigen)", "core, spam, link-spam, helpful-content, reviews, discover, page-experience of issue."), noTranslate: true },
            text("title", "Naam"),
            area("text", "Uitleg"),
          ],
          "De uitleg staat ook bij elke update van die soort in de lijst."
        ),
      ],
      {
        eyebrow: "Uitleg",
        title: "Wat betekent welke update?",
        items: [
          {
            key: "core",
            title: "Core-update",
            text: "Een brede aanpassing van hoe Google kwaliteit en relevantie weegt. Geen straf voor één fout: pagina's die beter aansluiten bij wat zoekers willen stijgen, andere dalen. Wacht tot het uitrollen klaar is, vergelijk dan je posities met de periode ervoor en verbeter de pagina's die daalden.",
          },
          {
            key: "spam",
            title: "Spam-update",
            text: "Google verbetert de systemen die spam herkennen, zoals automatisch gegenereerde rommel, misbruik van verlopen domeinen en links die gekocht zijn om de ranking te beïnvloeden. Daalde je mee? Loop Google's spambeleid na. Betaalde links horen gemarkeerd te zijn met rel=\"sponsored\".",
          },
          {
            key: "link-spam",
            title: "Linkspam-update",
            text: "Specifiek gericht op links die bedoeld zijn om de ranking te beïnvloeden. Google negeert zulke links vaak liever dan dat het straft: hun waarde valt weg. Kies daarom sites met echte bezoekers en een eigen redactie, en houd je linkprofiel natuurlijk.",
          },
          {
            key: "helpful-content",
            title: "Helpful content-update",
            text: "Beloont inhoud die voor mensen is geschreven en niet in de eerste plaats voor zoekmachines. Sinds de core-update van maart 2024 is dit onderdeel van Google's gewone ranking en verschijnt het niet meer als losse update.",
          },
          {
            key: "reviews",
            title: "Reviews-update",
            text: "Gericht op reviews en vergelijkingen: eigen ervaring, eigen foto's en metingen winnen het van samenvattingen van andermans reviews.",
          },
          {
            key: "discover",
            title: "Discover-update",
            text: "Gaat over Google Discover, de artikelfeed in de Google-app, en niet over de gewone zoekresultaten.",
          },
          {
            key: "page-experience",
            title: "Page experience-update",
            text: "Liet signalen zoals laadsnelheid (Core Web Vitals), mobielvriendelijkheid en https meetellen; in februari 2022 ook op desktop.",
          },
          {
            key: "issue",
            title: "Storing",
            text: "Geen update maar een storing bij Google die de ranking raakte. Schommelingen in die periode zeggen weinig over je eigen site.",
          },
        ],
      }
    ),
    faq: faqBlock("FAQ", "Vragen over Google-updates", [
      {
        q: "Wat is een Google core-update?",
        a: "Een brede aanpassing van de systemen waarmee Google pagina's rangschikt. Google kondigt ze aan en doet ze enkele keren per jaar. Ze zijn niet gericht op één site of één fout: Google weegt kwaliteit en relevantie opnieuw, waardoor sommige pagina's stijgen en andere dalen.",
      },
      {
        q: "Hoe lang duurt het uitrollen van een update?",
        a: "Meestal één tot drie weken. In de lijst hierboven zie je per update hoe lang het duurde; de langste was de core-update van maart 2024, met 45 dagen.",
      },
      {
        q: "Mijn verkeer daalde tijdens een update. Wat nu?",
        a: "Wacht tot het uitrollen klaar is: tussendoor schommelen posities vaak. Vergelijk daarna een week na het einde met een week vóór de start, per pagina en per zoekwoord (Search Console). Kijk welke pagina's daalden en wie er nu bovenaan staat, en maak jouw pagina beter dan die. Snel veel aanpassen tijdens het uitrollen helpt meestal niet.",
      },
      {
        q: "Hebben backlinks invloed bij een update?",
        a: "Ja. Links blijven een belangrijk signaal, maar spam- en linkspam-updates maken links uit linknetwerken en van sites zonder echte bezoekers waardeloos. Links van echte, relevante sites met een eigen redactie houden hun waarde.",
      },
      {
        q: "Hoe vaak komt er een update?",
        a: "Aangekondigde updates komen meerdere keren per jaar: core-updates meestal drie à vier keer, spam-updates daartussen. Daarnaast past Google dagelijks kleine dingen aan zonder aankondiging.",
      },
      {
        q: "Waar komt deze lijst vandaan?",
        a: "Uit Google's eigen Search Status Dashboard. We kijken elk uur of er een nieuwe update is gestart of afgerond. Google toont daar alleen de laatste twaalf maanden; wij bewaren alles, zodat je hier ook de oudere updates vindt.",
      },
    ]),
    detail: block(
      "Pagina per update (/google-updates/<update>)",
      [
        text("seoTitle", "SEO-titel", "Tokens: {Update} (met hoofdletter, voor het begin van een zin), {update}."),
        area("seoDescription", "Meta-omschrijving", "Tokens: {update}."),
        text("back", "Link terug naar het overzicht"),
        area("running", "Tekst als de update nog loopt", "Tokens: {update}, {datum}, {dagen}."),
        area("done", "Tekst als de update klaar is", "Tokens: {update}, {datum}, {einde}, {dagen}."),
        area("announced", "Tekst als de update alleen is aangekondigd", "Tokens: {update}, {datum} (aangekondigd op)."),
        text("meaningTitle", "Kop boven de uitleg", "Tokens: {soort}."),
        text("noteTitle", "Kop boven de eigen uitleg (als die er is)"),
        text("stepsTitle", "Kop boven het stappenplan", "Tokens: {update}."),
        items("steps", "Stappen", "Stap", [text("title", "Titel"), area("text", "Tekst", "Tokens: {update}.")]),
        text("faqTitle", "Kop boven de vragen", "Tokens: {update}."),
        items("faq", "Vragen", "Vraag", [text("q", "Vraag"), area("a", "Antwoord")], "Tokens: {update}, {datum}, {einde}, {dagen}, {status}, {duur}."),
        text("moreTitle", "Kop boven andere updates", "Tokens: {soort}."),
      ],
      {
        seoTitle: "{Update}: wat je moet weten · Publito",
        seoDescription:
          "Alles over de {update}: wat Google verandert, hoe lang het uitrollen duurt en wat je doet als je posities schuiven.",
        back: "Alle Google-updates",
        running:
          "Google rolt de {update} uit, sinds {datum} ({dagen} dagen). Schommelingen in je posities zijn tot het einde van het uitrollen normaal: trek nog geen conclusies.",
        done: "De {update} liep van {datum} tot {einde} ({dagen} dagen). Het uitrollen is klaar: nu zie je het echte effect.",
        announced:
          "Google heeft de {update} op {datum} aangekondigd. Het uitrollen is nog niet begonnen; zodra Google het start, staat het hier.",
        meaningTitle: "Wat is een {soort}?",
        noteTitle: "Wat we weten over deze update",
        stepsTitle: "Wat je nu doet",
        steps: [
          {
            title: "Wacht tot het uitrollen klaar is",
            text: "Zolang de {update} uitrolt, schuiven posities heen en weer. Pas na het einde zie je het echte effect.",
          },
          {
            title: "Vergelijk vóór en na",
            text: "Zet in Google Search Console een week na het einde naast een week vóór de start, per pagina en per zoekwoord.",
          },
          {
            title: "Kijk wie er nu boven je staat",
            text: "Open de zoekresultaten waar je zakte en bekijk wat die pagina's beter doen: actueler, completer, meer eigen ervaring.",
          },
          {
            title: "Verbeter, niet verbouw",
            text: "Werk de pagina's bij die daalden. Grote, snelle verbouwingen tijdens of vlak na een update helpen zelden.",
          },
          {
            title: "Check je links",
            text: "Links uit linknetwerken of van sites zonder echte bezoekers kunnen hun waarde verliezen. Links van echte sites met een eigen redactie houden die.",
          },
        ],
        faqTitle: "Vragen over de {update}",
        faq: [
          { q: "Wanneer begon de {update}?", a: "{status}" },
          { q: "Hoe lang duurt de {update}?", a: "{duur}" },
          {
            q: "Moet ik iets doen tijdens de {update}?",
            a: "Meestal niet meteen. Wacht tot het uitrollen klaar is en vergelijk dan je verkeer met de periode ervoor. Snel veel aanpassen tijdens een update helpt zelden.",
          },
          {
            q: "Hoe weet ik of de {update} mijn site raakte?",
            a: "Vergelijk in Google Search Console de klikken en vertoningen van een week vóór {datum} met een week na het einde, per pagina. Daalt vooral één type pagina, dan weet je waar je moet beginnen.",
          },
        ],
        moreTitle: "Andere updates",
      }
    ),
    cta: block("Afsluiter met knop", [text("title", "Kop"), area("text", "Tekst"), link("button", "Knop")], {
      title: "Links die een update overleven.",
      text: "Echte sites met echte bezoekers en een eigen redactie: daar verandert een update weinig aan. Bekijk per site de cijfers en de prijs voordat je bestelt.",
      button: { label: "Bekijk het aanbod", href: "/register" },
    }),
  },
});

// ---------------------------------------------------------------- juridisch

const legal = (slug: string, title: string, pageTitle: string, notice: string, body: string) =>
  definePage({
    slug,
    title,
    path: `/${slug}`,
    canUnpublish: true,
    isPage: true,
    seo: { title: `${pageTitle} · Publito`, description: "", keyword: "" },
    blocks: {
      content: block(
        "Inhoud",
        [
          text("eyebrow", "Klein label boven de kop"),
          text("title", "Kop"),
          area("notice", "Gele melding bovenaan", "Leeg laten om de melding te verbergen."),
          area("text", "Tekst", 'Een lege regel begint een nieuwe alinea. Begin een regel met "## " voor een tussenkop en met "- " voor een opsomming.'),
        ],
        { eyebrow: "Juridisch", title: pageTitle, notice, text: body }
      ),
    },
  });

export const privacyPage = legal(
  "privacy",
  "Privacybeleid",
  "Privacybeleid",
  "Concept: deze privacyverklaring wordt vóór de lancering nog juridisch nagekeken.",
  // Opgesteld op basis van wat het platform doet (dec 2026); nog laten
  // nalezen. "## " = tussenkop, "- " = opsomming (zie LegalPage).
  `Publito (publito.nl) is een marktplaats voor gesponsorde artikelen en links op Nederlandse en Belgische websites. In deze privacyverklaring lees je welke persoonsgegevens we verwerken, waarom, hoe lang we ze bewaren en welke rechten je hebt. Vragen over privacy stuur je naar {email}.

## Wie is verantwoordelijk

Publito is verantwoordelijk voor de verwerking van je persoonsgegevens zoals in deze verklaring beschreven. Je bereikt ons via {email} of via de contactpagina.

## Welke gegevens we verwerken

- Account: je naam, e-mailadres, wachtwoord (alleen versleuteld opgeslagen), taalkeuze, telefoonnummer als je dat invult, en de instellingen voor tweestapsverificatie.
- Bedrijf en facturatie: bedrijfsnaam, factuuradres, e-mailadres voor facturen en btw-nummer. Het btw-nummer controleren we bij de Europese Commissie (VIES).
- Bestellingen en publicaties: wat je bestelt of aanbiedt, de teksten en links van een bestelling, berichten met ons over een bestelling, en mails die je naar ons bestellingenadres stuurt.
- Betalingen en uitbetalingen: bedragen, facturen en de status van een betaling. Kaart- en bankgegevens voert Stripe zelf af; die zien wij niet volledig.
- Websites van publishers: domeinnaam, prijzen en de koppeling met je WordPress-site als je die maakt.
- Contactformulier: je naam, e-mailadres en bericht. Dat bericht mailen we naar ons team; we slaan het niet apart op in het platform.
- Mail bij een nieuwe Google-update: je e-mailadres, je taal en wanneer je je aan- of afmeldde.
- Techniek en beveiliging: je IP-adres, browsergegevens en tijdstippen in serverlogboeken en bij foutmeldingen, en mislukte inlogpogingen (om je account te beschermen).

## Waarom en op welke grond

- Om je account, bestellingen, betalingen en uitbetalingen te regelen: nodig voor de overeenkomst met jou.
- Om facturen en de administratie te bewaren: een wettelijke plicht.
- Om je te mailen over een nieuwe Google-update en, als je je daarvoor aanmeldt, onze nieuwsbrief: met jouw toestemming. Die kun je altijd intrekken met de afmeldlink in elke mail.
- Om het platform veilig en werkend te houden (inlogbeveiliging, misbruik tegengaan, fouten opsporen) en vragen via het contactformulier te beantwoorden: ons gerechtvaardigd belang.

## Met wie we gegevens delen

We verkopen geen persoonsgegevens. We schakelen deze dienstverleners in, die gegevens alleen voor ons verwerken:

- Een hostingdienst: het platform en de database (servers in Nederland).
- Stripe: betalingen van klanten en uitbetalingen aan publishers.
- Een e-maildienst: het versturen van e-mails van het platform.
- Enormail (Nederland): de verzendlijst voor de Google-update-mail en de nieuwsbrief. Alleen adressen die hun aanmelding hebben bevestigd gaan naar Enormail; afmelden werkt in beide richtingen.
- Sentry: het opsporen van technische fouten.
- Een dienst voor bezoekstatistiek zonder cookies (zie Cookies).
- Een AI-dienst: hulp bij het schrijven en vertalen van teksten. We sturen daar geen gegevens heen om jou als persoon te herkennen.
- Een beveiligde opslagdienst voor reservekopieën van de database.

Wil je weten welke partijen dit precies zijn? Vraag het ons via de contactpagina, dan sturen we je de lijst.

Voor gegevens over websites (zoals Domain Rating en verkeer) gebruiken we Ahrefs en SEO Metrics Checker; daarvoor delen we alleen domeinnamen, geen persoonsgegevens.

Sommige van deze diensten zitten (ook) buiten de Europese Economische Ruimte, zoals in de Verenigde Staten. Dan gebruiken we de waarborgen die de AVG voorschrijft, zoals het EU-VS Data Privacy Framework of de standaardcontractbepalingen van de Europese Commissie.

## Hoe lang we gegevens bewaren

- Account: zolang je account bestaat. Verwijder je je account (Account-instellingen), dan halen we je naam, e-mailadres en andere persoonsgegevens er meteen uit.
- Facturen en administratie: 7 jaar, omdat de wet dat vraagt. Bestellingen en facturen blijven daarom bestaan, zonder dat ze nog naar jou als persoon leiden.
- Mail bij een nieuwe Google-update: tot je je afmeldt. Een aanmelding die niet binnen 30 dagen is bevestigd, en een afmelding na 30 dagen, verwijderen we.
- Serverlogboeken en foutmeldingen: korte tijd, alleen zolang nodig om problemen op te lossen.

## Cookies

We gebruiken alleen functionele cookies, om je ingelogd te houden. Je keuze in de cookiemelding bewaren we in je eigen browser. We gebruiken geen analytische of marketingcookies; gaan we dat wel doen, dan vragen we eerst je toestemming.

Daarnaast tellen we bezoeken zonder cookies: welke pagina's bekeken worden, hoe lang, waar je vandaan kwam en met welk soort apparaat. Daarvoor gebruiken we geen IP-adres en geen gegevens waarmee we je herkennen.

## Beveiliging

Wachtwoorden en koppelingssleutels slaan we versleuteld op, de site werkt alleen via een beveiligde verbinding (https), en je kunt tweestapsverificatie aanzetten. Voor beheerders is die verplicht.

## Je rechten

Je mag je gegevens inzien, laten verbeteren of laten verwijderen, bezwaar maken tegen een verwerking, de verwerking laten beperken en je gegevens in een gangbaar bestand meekrijgen. Een toestemming kun je altijd intrekken. Stuur je verzoek naar {email}; we reageren binnen een maand. Veel gegevens pas je ook zelf aan in je account.

Ben je het niet eens met hoe we met je gegevens omgaan? Laat het ons eerst weten. Je kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens (autoriteitpersoonsgegevens.nl).

## Wijzigingen

We passen deze verklaring aan als het platform verandert. De nieuwste versie staat altijd op deze pagina.

Laatst bijgewerkt: 16 december 2026.`
);

export const termsPage = legal(
  "voorwaarden",
  "Algemene voorwaarden",
  "Algemene voorwaarden",
  "TODO: dit is een placeholder. De daadwerkelijke algemene voorwaarden (leveringsvoorwaarden, betaling, annulering/restitutie, aansprakelijkheid, toepasselijk recht) moeten nog door de platformeigenaar (eventueel met een jurist) worden opgesteld en hier worden geplaatst, vóórdat het platform live gaat met echte gebruikers.",
  "Hier komen de voorwaarden die gelden tussen Publito, klanten (die links inkopen) en publishers (die websites aanbieden)."
);

// ---------------------------------------------------------------- register

export const CMS_PAGES = {
  home: homePage,
  prijzen: pricesPage,
  uitbesteden: outsourcePage,
  "over-ons": aboutPage,
  contact: contactPage,
  blog: blogPage,
  "google-updates": googleUpdatesPage,
  "ai-koppeling": aiPage,
  privacy: privacyPage,
  voorwaarden: termsPage,
} as const;

export type CmsSlug = keyof typeof CMS_PAGES;
export const CMS_SLUGS = Object.keys(CMS_PAGES) as CmsSlug[];
export const isCmsSlug = (s: string): s is CmsSlug => s in CMS_PAGES;

/** Alle definities, inclusief de instellingen (voor de editor). */
export const ALL_DEFS: Record<string, PageDef> = { ...CMS_PAGES, _instellingen: settingsPage };
