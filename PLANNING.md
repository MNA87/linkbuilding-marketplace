# Planning & backlog

Levende lijst van wat er nog te doen is. Geen urgentie-dwang — we pakken op
wat jij kiest. Afgeronde punten mogen hieruit (of naar "Gedaan").

> Dit is de **ontwerp-/dev-backlog**. De **livegang-, beveiligings- en
> Nice-to-have-lijst** leven in **Admin → Livegang** (de bron van waarheid);
> die dupliceren we hier bewust niet. Zie ook `docs/beveiliging.md`.

## Toekomst / groot

- [ ] **Certificaat voor `www.publito.nl` (SiteGround).** De 301 van www naar
  https://publito.nl werkt (TransIP `www` A → SiteGround 34.1.230.193,
  redirect in Site Tools). Nog: Let's Encrypt voor www aanvragen in
  SiteGround → Security → SSL Manager, zodat ook https://www zonder
  waarschuwing werkt. Lukt dat niet: TransIP Doorstuurservice (€ 6,99 p.j.,
  alléén www-regels met de hand) of Cloudflare (gratis) als DNS. Werkt alleen
  zolang de SiteGround-site blijft bestaan.

- [ ] **AI-koppeling (MCP) fase 2: OAuth + winkelmandje.** Fase 1 staat
  (17 dec, zie Gedaan: sleutels, alleen lezen, werkt in Claude Code, Claude
  Desktop en Cursor). Nog: OAuth zodat ChatGPT en claude.ai (browser) ook
  kunnen, "zet in winkelmandje", zoeken op relevantie voor de site van de
  klant, logging per sleutel. Oorspronkelijk plan: **"laat AI de juiste backlinks
  vinden".** Idee van Backlinks.nl (mail dec 2026, server op
  mijn.backlinks.nl/mcp). Klant koppelt ChatGPT of Claude als eigen
  connector aan `https://mijn.publito.nl/mcp`, logt in bij Publito en geeft
  toegang (OAuth; wachtwoord gaat niet naar de AI, koppeling later in te
  trekken). De AI ziet alleen het aanbod en de gegevens van díe klant.
  Wat de AI moet kunnen:
  - **Aanbod doorzoeken**: sites zoeken op relevantie voor de site van de
    klant, niche, land/taal, DR/DA/TF, verkeer, prijs (met de prijzen van
    die klant, incl. korting/onderwerp), blog- of homepage-link, exclusief.
    Voorbeelden: "20 beste homepage-links over zonnepanelen tot €500",
    "hoogste DR per euro", "top 20 op relevantie, metrics en prijs".
  - **Eigen plaatsingen**: orders, links, status, live-URL's en
    verloopdatums ("welke links lopen binnenkort af?").
  - **Selectie klaarzetten**: een gekozen lijst als importbestand, of
    (beter voor ons) direct in het winkelmandje/de bulkbestelling zetten,
    zodat de klant alleen nog invult en afrekent. Nooit zelf afrekenen.
  Nodig: MCP-endpoint (Streamable HTTP) in de app, OAuth-autorisatie per
  klant (toestemmingsscherm + intrekken onder Account), alleen-lezen tools
  plus één "zet in winkelmandje", rate limits en logging, een pagina
  "AI koppelen" met de URL en uitleg voor ChatGPT (Plugins → Aangepaste
  MCP-server) en Claude (Customize → Connectors → Add → Custom → Web), en
  eventueel een importfunctie (CSV) in de marktplaats. Goed verkoopargument
  voor bureaus; mooi voor de Engelse markt.

- [ ] **Idee: uitgelichte site als actie met bundel (voorbeeld Backlinks.nl,
  mail dec 2026).** Zij lichten één sterke site uit ("Backlink op NCDO.nl +
  3 gratis blogartikelen", €149) met: de SEO-waarden groot in beeld (TF 58,
  DR 46, DA 41), een selectie bekende verwijzende domeinen als bewijs ("wie
  linkt naar deze site": NRC, Wikipedia, universiteiten, Frankwatching …),
  een bundel (backlink + 3 gratis blogartikelen op zelf te kiezen sites,
  daarna door hen kosteloos geactiveerd) en de tip om één gratis artikel op
  de uitgelichte site zelf te zetten. Artikelen maak je in hun flow zelf of
  laat je automatisch genereren, max. 2 links per artikel. Bruikbaar voor
  Publito:
  - een "Uitgelicht"-actie per maand (mail + banner in de marktplaats) voor
    een exclusieve site, met de cijfers en de bekendste verwijzende domeinen
    (Ahrefs) op de sitekaart;
  - een bundelprijs of gratis extra artikel(en) als actie, bij voorkeur als
    tegoed in het winkelmandje i.p.v. "antwoord met Activeer";
  - "verwijzende domeinen" als vast blok in de sitedetails van de
    marktplaats (vertrouwen, verkoopargument).
  Eerst beslissen of en welke actie past bij onze marges.
  Ook: NCDO.nl had de eigenaar zelf kunnen kopen. Kans om verlopen of te
  koop staande domeinen met een sterk linkprofiel (nieuws, onderwijs,
  kennisorganisaties) tijdig op te sporen en als eigen exclusieve site in
  de marktplaats te zetten.

- [ ] **2027: nieuwe domeinen kopen via veilingen, met open data als
  waarde.** Plan van de eigenaar: in 2027 weer domeinen kopen op veilingen
  (verlopen domeinen met een sterk, schoon linkprofiel). Waarde toevoegen
  door open data aan de site te koppelen, zodat het een echte, nuttige site
  wordt en geen dunne linksite: bv. CBS (StatLine), data.overheid.nl, RIVM,
  KNMI, RDW, Kadaster/PDOK, passend bij het onderwerp van het domein. Denk
  aan actuele cijfers, kaarten, vergelijkers en rekenhulpen die automatisch
  bijblijven. Voor de keuze per domein: linkprofiel (Ahrefs: DR, verwijzende
  domeinen, geen spam/PBN-sporen), oude onderwerp en de open data die daar
  logisch bij past. De sites daarna als exclusieve sites in de marktplaats.

- [ ] **Later: eigen Publito-score (0–100) + prijs-kwaliteit.** Plan van de
  eigenaar ("komt wel", geparkeerd 16 dec). Eigen maat zoals DR/DA/TF, uit
  wat we al per site opslaan (`WebsiteMetric`: DR, DA, verkeer, verwijzende
  domeinen, TF/CF, spamscore, AI-geciteerd) plus wat alleen een marktplaats
  kent: de prijs (score en verkeer per euro). Eerst intern in de
  marktplaats (sorteren/filteren, formule bijstellen), daarna een gratis
  publieke check op publito.nl en een openbare uitlegpagina over de
  opbouw (geloofwaardigheid; daar linken anderen en AI-assistenten naar).
  Let op: units van Ahrefs/Majestic (limiet per bezoeker + cache), en een
  stabiele score.

- [ ] **Gratis tools die bezoekers trekken (voorstel 16 dec).** Eigen pagina
  per tool met uitleg en vragen en antwoorden: ankertekst-checker
  (natuurlijke verdeling?), check op herkenbare reclame (`rel="sponsored"`
  + vermelding, Reclamecode), "staat mijn site goed in Bing?" (sitemap,
  IndexNow, robots.txt), btw-nummercheck via VIES (publishers, btw
  verlegd). Plus blog "Bing Webmaster Tools: het verkeer dat je laat
  liggen" (Bing voedt ook ChatGPT-zoeken en Copilot); Publito zelf
  aanmelden bij Bing Webmaster Tools zodra noindex uit staat. Concurrenten
  winnen bezoekers met kennis en tools, niet met de marktplaats zelf
  (Ahrefs, dec: rankingmasters ~7.300/mnd, roxtar ~6.300, backlink.nl ~430).

- [ ] **Google-updates: vervolg.** (1) ~~Privacyverklaring~~ (gedaan: volledig
  concept, zie Gedaan; nog juridisch laten nalezen); (2) de nieuwsronde levert bij een nieuwe update een concepttekst voor de
  eigen uitleg (Admin → Google-updates); (3) ~~"Nu bezig"-balk op home en
  blog~~ (gedaan); (4) Ahrefs vragen of afgeleide
  groepscijfers en sitenamen publiek mogen (sitenamen staan sinds 16 dec
  weer uit; aanzetten in Admin → Google-updates); (5) ±15
  kleinere niche-sites aan het panel toevoegen (kleine sites schommelen
  sterker); (6) vergelijken met dezelfde weken vorig jaar kan niet met
  Ahrefs Lite (± 6 maanden terug, getest 16 dec): pas bij een hoger
  abonnement, of zelf via Search Console (16 maanden).

- [ ] **Engelse versie: restpunten.** Publieke site, klantplatform, mails en
  leveranciers zijn Engels (fase 1–2c, zie "Gedaan"). Nog: Engelse
  schermafbeeldingen op /en (nu tonen ze het Nederlandse platform),
  Engelse namen voor niches/onderwerpen
  (database), en eventueel de factuur-pdf in het Engels. Admin en mails aan
  admins blijven Nederlands.
  - **Engelse blog (/en/blog) — gebouwd, wacht op sein (16 dec).** Per
    bericht een taal, en bij Engels "Vertaling van" een Nederlands bericht
    (hreflang over en weer, ook in de sitemap); "Blog" in het Engelse menu
    en de footer. Eerste bericht klaar: de Engelse versie van het
    core-update-artikel met Engelse grafieken
    (/en/blog/november-2026-core-update-dutch-websites). Code en migratie
    staan op branch `claude/engelse-blog` (nog niet in main). Bij
    oppakken: branch bijwerken met main, migratie een nieuwe datum geven,
    cijfers/teksten nalopen, dan live.

## Gedaan (recent)

- **Nieuwsbronnen rechtstreeks openen (17 dec).** `scripts/web/open.py`
  opent een bericht eerlijk (robots.txt, geen omzeiling); volgorde per bron
  in CLAUDE.md. `scripts/nieuws.py` leest ACM en de Reclame Code Commissie
  nu van hun eigen nieuwspagina (i.p.v. Google Nieuws) en volgt RCC-uitspraken
  via hun feed, gefilterd op wat Publito raakt.

- **AI-koppeling (MCP), fase 1 (17 dec).** Klanten koppelen Publito aan
  Claude Code, Claude Desktop (via mcp-remote) of Cursor met een eigen
  sleutel (Dashboard → AI-koppeling; max 5, intrekbaar, alleen de hash in de
  database, tabel `ApiKey`). Endpoint `/api/mcp` (Streamable HTTP, zonder
  sessies, `src/lib/mcp`): `search_sites`, `get_site`, `list_filters`,
  `list_orders`. Alleen lezen, klantprijzen, alleen eigen orders; bestellen
  gaat via de `order_url`. Rate limits per IP en per sleutel, Origin-check.
  Aan/uit in Admin → Instellingen → Algemeen (`SiteSettings.mcpEnabled`,
  standaard uit; uit = endpoint 503 en geen menu-item). Publieke pagina
  /ai-koppeling en /en/ai-connection (CMS) met geanimeerde chat-demo op
  echte sites uit de marktplaats (domein vervaagd); link in de footer.
  Getest met de officiële MCP-client-SDK.
  Zelfde dag bijgesteld: geen linkprijzen meer op de homepage; de hero toont
  nu de AI-demo (niche, DR, verkeer, zonder bedrag, ook niet in de broncode).
  Zwevend venster rechtsonder (`AiWidget`, alleen desktop, in te klappen,
  teksten in `publicDict.ts`) dat verdwijnt zolang de grote demo in beeld
  is. Menu-item "AI-koppeling · Nieuw"; desktopmenu vanaf 1280 px, daaronder
  het hamburgermenu; "Marktplaats" staat alleen nog in het mobiele menu en
  de footer (de knop "Gratis account" gaat naar dezelfde plek).
  Voorbeeldsites (home + /ai-koppeling) gekozen op meeste bezoekers, minimaal
  500 p/m (`pickSample`); demo vanaf 1 zo'n site, zonder = geen demo (home
  valt terug op de schermafbeeldingen). Demo compacter (past boven de vouw
  vanaf 1280×720) en start pas als hij in beeld komt.
  Vinkje "Toon in demo op de homepage" per site (Admin → Websites → site;
  label "Demo" in de lijst, `Website.showInDemo`): staat er minstens één aan,
  dan toont de demo alleen de aangevinkte (max 3), zonder ondergrens.

- **Eerlijke teksten publieke site (17 dec).** Geen beloftes meer die niet
  kloppen: geen "500+ sites" of aantal sites, artikel niet "inbegrepen"
  (zelf aanleveren of laten schrijven voor € {prijsSchrijven}), op rekening
  alleen "na afspraak", "bij de bron" weg. Labels homepage: "Echte sites ·
  Vaste prijs · NL · BE"; cijfers: bloglink vanaf, € 0 abonnement, artikel
  laten schrijven. Tokens {sites}, {plaatsingen}, {prijsSchrijven},
  {prijsBlog} en {prijsHomepage} komen live uit de database
  (`src/lib/cms/content.ts`, `liveNumbers`); de vanaf-prijzen in Admin →
  Site-instellingen → Cijfers zijn alleen nog reserve. Knop "Registreren"
  in de kop (ook op mobiel, naast het menu). Balk "Nu bezig" op mobiel
  netter (hele balk klikbaar, "1 dag" i.p.v. "1 dagen"). Nog open:
  Uitbesteden-pagina ("artikelen inbegrepen"), knop "Gratis
  linkbuilding-analyse", "binnen enkele werkdagen" en de
  terugbetaal-/vervangbelofte nalopen; bestaan er homepagelinks in de
  marktplaats (anders toont de prijskaart de reserve van € 67)?
- **Bezoekstatistiek zonder cookies (17 dec).** De publieke site stuurt
  seintjes naar `/api/m` (`src/components/public/SiteStats.tsx`,
  `src/lib/statClient.ts`); de server controleert ze (`src/lib/stat.ts`) en
  stuurt ze met de User-Agent door naar de gezamenlijke statistiekapp van
  de eigenaar (offertes.kvinl.nl/statistiek, sitecode `publito`). Per
  pagina: bezoek (pad, vorige pagina, verwijzer, utm, soort klik-id,
  schermbreedte) en einde (tijd, scrolldiepte); handelingen: aanmelden,
  inloggen, mail, bellen, contact, nieuwsbrief (eigen naam via
  `data-stat="…"` op een link). Geen cookies, geen IP-adres; bezoek-id in
  sessionStorage. `?proef=ja` stuurt dat tabblad niets meer. Alleen
  seintjes van de eigen site; max. 120 per minuut per bezoeker.
  Omgeving `STAT_URL` vervangt het doel (bv. lokale test), `uit` zet het
  uit. Privacyverklaring (NL en EN, onder Cookies) noemt de meting.

- **Google-updates gemeten op posities in plaats van verkeer (16 dec).**
  Geschat verkeer volgde te veel het seizoen (Black Friday, Sinterklaas,
  minder reizen): het artikel over de core-update van november noemde
  daardoor verkeerde winnaars en verliezers. Nu, zoals Sistrix en de meeste
  update-analyses: het aantal zoekwoorden in de top 10 van Google NL
  (Ahrefs keywords-history), vlak vóór de start tegenover de eerste week na
  het einde, naast even veel weken ervoor zonder update ("normaal").
  Artikel herschreven (tabel per niche, #1/#2 en AI-overzicht, werkwijze,
  vragen; geen sitenamen; nieuwe grafiek), panel omgezet (oude cijfers
  gewist, vult zich in ± 8 uur opnieuw, ± 4.500 units eenmalig), sitenamen
  publiek uit tot Ahrefs akkoord is. Nieuw blok in de blog-editor:
  **Tabel** (één regel per rij, cellen met |). Een alleen aangekondigde
  update (zoals de december-core-update, aangekondigd op 24 nov) telt niet
  meer als "liep in dezelfde periode".

- **Blog op mobiel (16 dec).** Tabelblok: op een telefoon blijft de eerste
  kolom staan bij vegen, met een schaduw rechts zolang er meer kolommen
  zijn. Uitgelichte afbeelding kan een **versie voor telefoons** krijgen
  (blog-editor, onder de afbeelding; bv. een staande grafiek), die de
  berichtpagina onder 640px toont. Het core-update-artikel heeft er een.

- **"Nu bezig"-balk op home en blog (16 dec).** Smalle balk bovenaan de
  homepage (NL en EN) en de blog zodra Google een update uitrolt (oranje,
  "Nu bezig", met het aantal dagen) of heeft aangekondigd (geel); geen balk
  bij rust of storingen. Link naar de pagina van die update. Teksten in het
  CMS: Google-updates → blok "Melding" (barActive, barAnnounced, barLink;
  barAnnounced leeg = geen balk bij een aankondiging).

- **Privacyverklaring, afbeelding blog, planning (16 dec).** Op
  publito.nl/privacy stond alleen een placeholder; nu een volledig concept
  (NL en EN, `pages.ts`/`pages.en.ts`) op basis van wat het platform echt
  doet (Stripe, Resend, Enormail, Railway, Sentry, OpenAI, VIES, cookies,
  bewaartermijnen, rechten), met de gele melding "Concept". Juridische
  pagina's tonen nu tussenkoppen ("## ") en opsommingen ("- "). Aanmeldingen
  voor de update-mail die niet bevestigd zijn, en afmeldingen, gaan na 30
  dagen weg (uurlijks). Het blogartikel over de core-update van november
  kreeg een eigen grafiek per niche als afbeelding, en de punten van vandaag
  staan op Admin → Planning (migratie 20261216200000).

- **Google-update-mail: één klik bevestigt, Enormail gekoppeld (16 dec).**
  De link in de bevestigings- of afmeldmail doet het meteen (in de browser,
  zodat virusscanners die links openen niets bevestigen); geen tweede knop
  meer. Enormail: sleutel in Instellingen → Koppelingen → Enormail, lijst
  kiezen in Admin → Google-updates. Bevestigd → op de Enormail-lijst;
  afgemeld via Publito → meteen ook in Enormail; afgemeld of bounce in
  Enormail → elk uur (vóór het mailen) ook bij Publito gestopt
  (`src/lib/enormail.ts`). Nog te doen door de eigenaar: sleutel en lijst
  instellen. Waarschuwing bij verdacht veel aanmeldingen (bots): elk uur
  gecheckt (≥ 20 bevestigingsmails in een uur, of ≥ 40 in 24 uur met < 10%
  bevestigd) → systeemmelding per mail aan de admins (hooguit eens per 6
  uur) en een geel blok in Admin → Google-updates. Nog niet gebouwd (op
  afroep): plafond op bevestigingsmails per uur en tijdcheck op het
  formulier.

- **Google-updates beter vindbaar (16 dec).** In het hoofdmenu (NL en EN);
  op het overzicht is de naam van elke update direct een link naar zijn
  pagina, en de melding bovenaan (Nu bezig / Aangekondigd / Rustig) heeft
  een link "Lees meer".

- **Google-updates: inhoud live gezet (16 dec, op verzoek van de eigenaar).**
  Via migratie 20261216180000: eigen uitleg (NL/EN) bij de core-updates van
  november en december, "Publiek tonen" en "Sitenamen publiek" aan, en het
  blogartikel "Core-update november 2026: zo reageerden 54 Nederlandse
  sites". Overschrijft niets dat er al stond. Terugzetten: in Admin →
  Google-updates de schakelaars uit, en het artikel in Admin → Blog.

- **Google-updates: aangekondigd ≠ gestart (16 dec).** Google kondigde de
  core-update van december op 24 nov alleen aan ("Preannounced …, scheduled
  to be released in December 2026"); de site toonde dat als "Nu bezig sinds
  24 november". Nu: status "Aangekondigd" (overzicht, update-pagina, Admin)
  tot Google "Released …" meldt; dan wordt de starttijd die melding, gaat
  de update naar "Nu bezig" en pas dan gaat de mail naar de abonnees. De
  mail neemt van een eigen uitleg alleen de eerste alinea.
  Plus: blok "Winnaars en verliezers" (grootste stijgers en dalers met
  naam, zonder interne sites) op de update-pagina, achter een eigen
  schakelaar "Sitenamen publiek" in Admin (standaard uit; alleen samen met
  "Publiek tonen").

- **Pagina per Google-update + mail bij een nieuwe update (16 dec, nog niet
  live).** Elke update (behalve storingen) heeft een eigen pagina:
  /google-updates/<update> (bv. core-update-december-2026) en
  /en/google-updates/<update>, met status, uitleg van de soort, eigen uitleg
  (Admin → Google-updates), effect op het panel (als publiek), stappenplan,
  vragen en antwoorden (FAQPage), andere updates van die soort en de
  afsluiter; Article- en BreadcrumbList-gegevens, canonical en hreflang.
  Alleen updates van de laatste 12 maanden of met een eigen uitleg worden
  geïndexeerd en staan in de sitemap; oudere staan op noindex. Knop "Mail
  me" op het overzicht en elke update-pagina: dubbele bevestiging, afmelden
  met een knop (geen automatische actie, i.v.m. virusscanners), afmeldlink
  en List-Unsubscribe in elke mail; de uurlijkse sync mailt bevestigde
  abonnees alleen over updates die < 3 dagen geleden begonnen (nooit een
  stapel oude). Mails in Admin → E-mails ("Google-updates: …", NL/EN);
  teksten in het CMS (blokken "Aanmelden" en "Pagina per update"); aantal
  aanmeldingen in Admin → Google-updates.

- **Google-updates: effect op een panel Nederlandse sites (16 dec, nog niet
  live).** Vast panel van 54 publieke sites in 14 niches + 4 SEO-concurrenten
  (intern), goedgekeurd door de eigenaar; lijst in `src/lib/updatePanel.ts`.
  Geschat weekverkeer uit Google NL (Ahrefs metrics-history) in tabel
  `PanelTraffic`: eenmalig aanvullen vanaf 24 nov 2025, daarna elke week
  ververst, een paar sites per uur, via de Ahrefs-sleutel van de app. Per
  afgeronde update: laatste volle week vóór de start tegenover de eerste
  volle week na het einde (stijgers/dalers, mediaan, per niche, melding bij
  overlappende updates). Admin → Publieke site → Google-updates: alles per
  site (intern), eigen uitleg NL/EN of verbergen per update, schakelaar
  "publiek tonen" (standaard uit; aanzetten pas na akkoord van Ahrefs).
  Publiek alleen groepscijfers met "Data: Ahrefs". Maandgrens voor de
  Ahrefs-units van het panel (standaard 40.000 per Ahrefs-maand vanaf de
  16e, aan te passen in Admin); Lite heeft 200.000 units per maand voor
  alles samen. De "403 Insufficient permissions" van 16 dec kwam doordat
  het panel verder terugvroeg dan Ahrefs Lite toestaat (± 6 maanden); nu
  maximaal 170 dagen terug. Niet via de MCP-sleutel ophalen: Ahrefs
  verbiedt dat voor scripts/websites. Een weigering staat als melding in
  Admin (geen foutpagina, geen foutmails).

- **Pagina Google-updates (16 dec, nog niet live).** publito.nl/google-updates
  en /en/google-updates: alle 42 Google-updates sinds feb 2022 (core, spam,
  linkspam, reviews, …) met start, einde en duur, filter per soort, melding
  "Nu bezig" als er een update uitrolt, uitleg per soort, FAQ (met
  FAQPage-gegevens), afsluiter naar de marktplaats; in sitemap, footer,
  CMS (NL/EN) en dus ook IndexNow/llms.txt. Data: tabel `GoogleUpdate`,
  geschiedenis in `src/lib/googleUpdates.ts`, elk uur bijgewerkt uit Google's
  Search Status Dashboard (incidents.json; wij bewaren ook wat Google na 12
  maanden weghaalt). Nieuw CMS-veldvlag `noTranslate` voor codes.

- **Concurrenten volgen in de nieuwsrondes (16 dec).** `scripts/nieuws.py`
  toont onder "Concurrenten" wat 12 concurrenten publiceren (eigen feed,
  sitemap of Google Nieuws; zie `docs/werkwijze-nieuws.md`), met een
  bewaking voor sitemaps die alles opnieuw dateren.

- **IndexNow en llms.txt (dec).** De site meldt nieuwe, gewijzigde en
  verdwenen pagina's zelf bij IndexNow (Bing, Yandex, Seznam, Naver, Yep;
  Bing voedt ook ChatGPT-zoeken): 90 s na het opstarten en daarna elk uur,
  per sitemap-URL een vingerafdruk van de zichtbare tekst (volgorde- en
  build-onafhankelijk), alleen echte wijzigingen, opgeslagen in
  `SiteSettings.indexNowHashes` (migratie `add_indexnow_state`). Sleutel:
  `/e7f51938b199318010f79d9d09e41915.txt`. Alleen in productie op
  publito.nl, niet bij noindex, uit met `INDEXNOW=uit`; resultaat in de
  logs ("IndexNow: N gemeld, status 202"). Nieuw: `/llms.txt` (llmstxt.org)
  met de pagina's uit de sitemap, titels/omschrijvingen uit het CMS; 404
  zolang de site op noindex staat. Code: `src/lib/indexNow.ts`,
  `src/lib/llmsTxt.ts`.
  Dubbelcheck na live zetten (en bij een overstap naar een andere server of
  site): (1) `/<sleutel>.txt` geeft 200 met de sleutel; (2) de melding in de
  logs geeft 200/202, geen 4xx; (3) geen noindex-pagina's meegestuurd (de
  sitemap bevat alleen online pagina's; bij site-noindex gaat er niets); (4)
  na de volgende deploy alleen gewijzigde pagina's gemeld. Uitkomst melden
  aan de eigenaar.

- **Engelse leveranciersomgeving, fase 2c (dec).** Leveranciers kiezen
  Nederlands/English in het accountmenu (zelfde `User.locale` als klanten).
  Vertaald: menu, dashboard, Mijn websites (lijst, nieuw, bewerken,
  producten toevoegen/aan-uit), orders (live zetten), uitbetalingen,
  account (gegevens, Stripe koppelen, gegevens downloaden, account
  verwijderen) en de foutmeldingen. Landen/talen en productnamen in het
  Engels via hun code/type (`src/lib/i18n/placeNames.ts`). Bedragen en data
  in Engelse notatie. Ook: rollabel "Leverancier" (was "Supplier") en
  "geschreven door Publito" (was Nugevonden).

- **Engelse mails, fase 2b (dec).** Elke automatische mail gaat in de taal
  van de ontvanger (`User.locale`, ook via het nog te bevestigen adres;
  verzamelfactuur volgt de klant, ook naar een apart factuuradres).
  Engelse standaardteksten in `src/lib/emailTemplates.en.ts` (zelfde
  {{velden}}, bewaakt door `emailTemplates.en.test.ts`); layout en voettekst
  Engels (links naar /en/privacy en /en/terms); datums, bedragen, "nog te
  gaan" en de naam van de pdf-bijlage per taal. Admin → E-mails heeft een
  tabblad English; Engelse aanpassingen staan apart (`EmailTemplate` met
  sleutel `en:<mail>`) en laten de Nederlandse ongemoeid. Tegelijk opgelost:
  7 van de 17 mails (o.a. uitnodiging, account op slot, berichten,
  facturen) konden in de editor niet worden opgeslagen.

- **Engels klantplatform, fase 2a (nov).** Taalkeuze Nederlands/English in
  het accountmenu (desktop en mobiel), bewaard per gebruiker (`User.locale`,
  migratie `add_user_locale`) en in de cookie `publito-lang`. Inloggen,
  registreren (slaat de taal op), wachtwoord vergeten/resetten en
  e-mailbevestiging volgen `?lang=en` (knoppen op publito.nl/en zetten dat).
  Vertaald: dashboard, marktplaats/bestelflow (selecteren, invullen,
  bevestigen, afrekenen), inhoud aanleveren na betalen, Mijn orders +
  orderpagina (statussen, verlengen, berichten), facturen, projecten,
  account (gegevens, e-mail, wachtwoord, tweestapsverificatie, privacy).
  Bedragen/data in Engelse notatie, landen en talen via hun code in het
  Engels, server-meldingen via `src/lib/i18n/messages.ts`, html lang volgt
  de klant. Werkwijze: `useTx(EN)`/`makeTx` met per scherm een Engelse lijst
  op de Nederlandse tekst (`src/lib/i18n/tx.ts`). Nederlands is ongewijzigd;
  admin blijft Nederlands. Tegelijk: tabbladtitel "· Publito" (was
  Nugevonden) en afzender "Publito" in orderberichten.

- **Engelse publieke site, fase 1 (nov).** publito.nl/en met Engelse
  adressen (/en/pricing, /en/outsourcing, /en/about-us, /en/contact,
  /en/privacy, /en/terms); Nederlandse URL's ongewijzigd. Taalkeuze in de
  menubalk en het hamburgermenu (gewone links naar dezelfde pagina in de
  andere taal, geen automatische doorverwijzing op browsertaal). SEO:
  `<html lang>` per taal (proxy zet header op /en), canonical op publito.nl
  (ook bij openen via mijn.publito.nl), hreflang nl/en/x-default=nl alleen als
  beide talen online staan, Open Graph-locale, nieuwe `sitemap.xml` met
  alternates (+ blogberichten) en robots.txt die de sitemap noemt zodra
  indexeren aanstaat. Blog blijft Nederlands (canonical, geen hreflang, niet in
  het Engelse menu). Admin → Publieke site: per pagina en bij
  Site-instellingen een tabblad English met eigen concept/live en knop
  "Vertaal met AI" (vertaalt de huidige Nederlandse teksten, links mee naar
  /en; eigenaar leest na en zet live). Contactformulier tweetalig.

- **Domein overgezet naar `publito.nl` (nov).** Publieke site op publito.nl,
  platform op mijn.publito.nl (Railway, DNS bij TransIP), `NEXTAUTH_URL`
  aangepast, mail via Resend vanaf noreply@publito.nl, mails in Publito-stijl,
  WP-plugin 1.16.0 met het nieuwe adres, www stuurt door naar publito.nl.

- **Geen flits van de publieke site meer na inloggen (16 nov).** Na inloggen
  (en als een ingelogde bezoeker op /, /login of /register komt) direct naar
  de eigen omgeving via `roleHome()` (`src/lib/roleHome.ts`): admin → /admin,
  leverancier → /supplier, klant → marktplaats. Eerder ging het via "/" en
  stond de publieke homepage (zandkleurige footer) heel even in beeld.

- **Exclusieve domeinen in de marktplaats (16 nov, variant A).** Nieuw veld
  `Website.exclusive` (migratie `20261116120000_add_website_exclusive`), in
  Admin → Websites → Gegevens: "Exclusief op Publito". In het bestelscherm
  (/dashboard/marketplace): knop "Alleen exclusief" met aantal bij de
  filters, en "Exclusief: Alleen via Publito" in de details. Het label per
  site in de lijst is op verzoek weer weg (10 dec): wie exclusieve sites wil
  zien, klikt bovenaan op "Alleen exclusief". Werkt op desktop, tablet en
  telefoon.

- **E-mails in Publito-huisstijl (10 nov).** Logo bovenin (PNG op
  `https://publito.nl/mail-logo.png`, route `src/app/mail-logo.png`), Inter,
  titels antraciet, groene knop (`pub.green`, hoeken 12px), lichtgrijze
  pagina; links naar privacy/voorwaarden op publito.nl. Onderwerpen zonder
  merknaam erachter (bv. "Wachtwoord resetten"); onder elke mail staat vast "Publito.nl" met het adres
  uit Bedrijfsgegevens (de bedrijfsnaam daar blijft voor de facturen en de
  groet in mails uit de eigen mailbox). Eigen teksten in Admin → E-mails
  winnen van de standaard.

- **Platformmail via Resend vanaf `publito.nl` (10 nov).** publito.nl in
  Resend (regio EU, Resend Forge) geverifieerd met `resend._domainkey` TXT
  en CNAME's `send` en `rsend` bij TransIP; `EMAIL_FROM` in Railway is
  `"Publito.nl" <noreply@publito.nl>` en de standaard in de code ook. Getest:
  mail komt aan.

- **CMS stap 2: Blog en Media (Admin → Publieke site).** Blogberichten met een
  blok-editor (alinea, tussenkop H2/H3, afbeelding, lijst, citaat, knop; "/"
  op een lege regel opent het blokmenu; **vet**, *cursief* en [links](…)),
  paneel met status/publicatiedatum (inplannen), adres, auteur, samenvatting,
  categorieën (aanmaken/verwijderen), uitgelichte afbeelding en SEO met
  lengtemeters en Google-voorbeeld. Autosave als concept; een gepubliceerd
  bericht houdt zijn live versie tot "Bijwerken". Offline halen, verwijderen,
  voorbeeld voor admins (`?cms=preview`). **Media**bibliotheek met upload
  (PNG/JPG/WEBP/GIF, max 8 MB, automatisch verkleind naar WebP ≤1800px),
  alt-tekst, gebruikscontrole en verwijderen; opslag in de uploads-bucket of
  (zonder bucket) in de database; publiek via `/api/media/<id>`.
  Publiek: `/blog` (kop bewerkbaar als CMS-pagina, categoriefilter, kaarten)
  en `/blog/<slug>` (artikel, "Lees ook", BlogPosting JSON-LD, Open Graph);
  Blog-link in nav en footer. *Volgende stap (3):* menu/footer beheren en
  nieuwe pagina's uit blokken samenstellen.

- **CMS voor de publieke site (stap 1): Admin → Publieke site.** Menu-groep met
  **Pagina's** (overzicht met status, SEO-stip, concept-melding, offline/online)
  en **Site-instellingen** (cijfers, contactgegevens, prijskaarten; tokens als
  `{sites}` worden overal ingevuld). Editor met live voorbeeld in een iframe
  (`?cms=preview`, alleen admins, toont het concept), klikken op een blok in
  het voorbeeld opent de velden, blokken verbergen/verplaatsen, SEO-paneel met
  lengtemeters en Google-voorbeeld, automatisch opslaan als concept, **Bijwerken**
  zet live, concept weggooien, ongedaan maken, desktop/mobiel. Standaardteksten
  in code (`src/lib/cms/pages.ts`); de DB bewaart alleen afwijkingen, dus
  wijzigingen via de chat blijven werken (zie CLAUDE.md). Framing is alleen op
  de voorbeeld-URL en alleen same-origin toegestaan (`next.config.js`).
  *Volgende stappen:* blog + media (stap 2), menu/footer en nieuwe pagina's
  met blokken (stap 3).

- **Publieke site (publito.nl) gebouwd** in route-group `src/app/(public)/`:
  homepage (`/`, kop "Google vindt je. AI noemt je."), `/prijzen`,
  `/uitbesteden`, `/over-ons`, `/contact` (formulier → mail naar admins, met
  rate-limit en honeypot), plus `/privacy` en `/voorwaarden` verhuisd naar
  dezelfde shell. Eigen nav/footer, zelf-gehoste Inter, Publito-logokleuren
  (`pub.*` in Tailwind). Ingelogde bezoekers op `/` gaan nog steeds door naar
  hun eigen omgeving. Huisstijl na mockup-rondes: lichtgrijze secties, titels
  in warm antraciet (`pub.ink`), groen alleen als accent, zandkleurige footer
  met witte afsluitband (groene streep links) en duidelijke kolomkoppen.
  Mobiel: hamburgermenu, geen cookiebanner; alle schermafbeeldingen (hero
  en de drie stappen) hebben een telefoon-, tablet- en desktopversie in
  `src/app/(public)/_assets/` en de pagina toont de versie die bij het
  schermformaat past (opnieuw maken: scratchpad-scripts `shoot-market.js`
  en `shoot-steps.js` tegen een lokale server).
  **Nog te doen door eigenaar:** echte cijfers en
  contactgegevens invullen in `src/lib/publicSite.ts` (nu placeholders:
  500+ sites, 20.000+ plaatsingen, € 35 / € 67, info@publito.nl).

- **Dashboard- en orders-vormgeving aangescherpt (action-first, rustiger
  kleurgebruik).**
  - *Koop-balken ("Nieuwe links plaatsen").* Geen aparte kop meer; **Blog
    links** / **Homepage links** staan als grijze eyebrow-kop bóven hun eigen
    balk. In de balk een **zacht slate aantal-paneel** (sites) dat opvalt
    zonder met de groene actie te botsen, **"Vanaf €X"** zonder periode (die
    verschilt per site: Per jaar vs Permanent) en een korte omschrijving per
    type.
  - *Winkelmandje-herinnering op het dashboard.* Gele banner (amber, zoals
    "wacht op jouw inhoud") die verschijnt zodra er een niet-afgerekende order
    is (`orderItem`-telling op status `NEW`), met "X plaatsing(en) in je
    winkelmandje" en een knop naar `/dashboard/marketplace`. Op desktop
    compact (~helft lager), uitgelijnd met de koop-balken.
  - *Mijn orders rustiger.* De aparte **"Filters"-knop** (soort + sorteren)
    is weg — zoeken + status-tabs (+ project voor bureaus) dekken de behoefte;
    de lijst blijft nieuwste-eerst. Dode componenten `OrdersFilters.tsx` en
    `OrdersToolbar.tsx` verwijderd.
  - *Order-detail.* De "wacht op jouw inhoud"-melding somt niet langer alle
    sitenamen op (werd rommelig bij veel links); elke link heeft nu een
    subtiel grijs **indexnummer**.
  - *Kleur-hiërarchie.* De actie die op de klant wacht (**"Lever aan"** /
    **"Nu invullen"**) is nu **oranje** (`#ea580c`) i.p.v. groen — matcht de
    amber status en onderscheidt zich van de groene CTA's (Bekijk aanbod, Naar
    winkelmandje). Minder massief groen op de pagina.
- **Dashboard rustiger + Mijn orders netter met archiveren.** De twee losse
  gele balken op het dashboard zijn één nette **"Te doen"-strook** geworden
  (betaalde links wachten op inhoud, bestelling in bewerking, nieuwe reacties,
  links die verlopen) — per punt één rij met een gekleurd icoontje en een knop;
  leeg → de strook verdwijnt. De statrij (Actief / Ingepland / In mandje) staat
  nu bovenaan i.p.v. onderaan weggestopt. Bij **Mijn orders** kun je een order
  **archiveren**: hij valt uit de standaardlijst en staat onder de chip
  **Gearchiveerd** (met teller), terugzetten kan altijd. Nieuw veld
  `Order.customerArchivedAt` — losgekoppeld van de admin-archivering
  (`Order.archivedAt`), zodat de twee elkaar niet raken.
- **Afbeelding kiezen netter en consistent.** Eén gedeelde component
  (`ArticleImageField`) voor zowel het reguliere invulscherm als het
  bulk-popup: tabs **Afbeelding zoeken** (Pixabay) / **Eigen afbeelding**, een
  grote rustige preview met Vervangen/Verwijderen, en **max 2 MB** met een
  directe client-check. Zoekknop toont alleen "Zoeken" (zonder vergrootglas).
  De gekozen aanlever-kaart bij "Hoe lever je aan?" licht nu zacht-groen op
  (`--pay-soft` i.p.v. een opacity op een CSS-var, die in Tailwind v3 niet
  rendert — zie PRODUCT.md).
- **Opslag besparen: lokale kopie van de uitgelichte afbeelding opruimen ná
  publicatie.** De foto staat na plaatsing in de mediabibliotheek van de
  doelsite, dus de kopie in onze bucket is overbodig. Een geplande taak ruimt
  die een dag ná publicatie op (nooit eerder — de WordPress-plugin haalt de
  foto pas óp ná de plaatsingsbevestiging). Nieuw veld
  `OrderItem.articleImagePurged`; de sleutel blijft staan (de plugin vergelijkt
  'm bij wijzigingen), alleen de bytes gaan weg.
- **Deploys fors sneller.** Slank, zelfstandig productie-image via een
  multi-stage Dockerfile (Next `output: "standalone"` — alleen de echt
  gebruikte bestanden i.p.v. de volledige `node_modules`), TS/ESLint uit de
  productie-build (draaien we zelf vóór elke push) en een healthcheck op
  `/api/health`. Deploytijd van ~6 min naar ~1,5–2,5 min.
- **Kortingen zichtbaar gemaakt** (percentage of afgesproken vaste prijs):
  rustige melding bovenin de marktplaats, de doorgestreepte "van"-prijs bij
  Invullen en Bevestigen, een kortingsregel in de samenvatting ("Je bespaart
  €X") én op de factuur. Per-site op basis van het echte prijsverschil, dus
  automatisch goed zodra er later externe sites (zonder korting) bij komen.
  Nieuw veld `OrderItem.listPriceSnap` legt de standaardprijs vast bij het
  bestellen.
- **Reguliere klant rekent direct af via Stripe** (iDEAL, kaart, Apple Pay,
  Link, PayPal); dezelfde bulk-flow voor iedereen, alleen het afrekenen
  verschilt (bureau op rekening). Stripe-webhook weer werkend; bedragen bij
  Bevestigen altijd op 2 decimalen (centen-afronding, net als de factuur).
- **"Nu invullen" bij een betaald "later"-item**: opent meteen op "Zelf
  aanleveren / Tekst typen" met de Google Doc-optie zichtbaar — dezelfde
  keuzes als bij een reguliere of bulk-aanvraag. Order-velden (website,
  onderwerp, periode, wie-schrijft) blijven vergrendeld; alleen de inhoud
  is te bewerken.
- Bevestigen-stap herontworpen (regel-kaarten, details, "wie schrijft",
  twee kolommen met vaste samenvatting).
- Project overal koppelbaar (ook in de bewerk-popup), met uitleg-tooltip.
- Mijn orders: filter op project + per-project totaal; schaalt (chips ≤5,
  dropdown >5).
- Projectdetail-pagina met plaatsingen, status en totaal; klikbare
  Projecten-kaarten.
- `PRODUCT.md` (product- & ontwerpkompas) toegevoegd.
