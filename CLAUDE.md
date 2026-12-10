@AGENTS.md

# Start hier — werkwijze & bronnen

Lees dit voor je begint. Deze afspraken gelden bovenop de rest.

- **Taal:** antwoord in het Nederlands.
- **Nooit committen of pushen zonder expliciet "push"** van de gebruiker.
  Werk op de afgesproken feature-branch, valideer met `npm run build` én
  `npx tsc --noEmit` (beide groen) vóór een push, fast-forward `main` pas op
  sein, en volg daarna de Railway-deploy tot SUCCESS.
- **Bronnen van waarheid — lees deze, vertrouw niet op geheugen:**
  - `PRODUCT.md` — hoe we bouwen (werkprincipes + ontwerp-DNA).
  - `PLANNING.md` — ontwerp-/dev-backlog en toekomstitems.
  - **Admin → Livegang** (in de app) — de levende livegang-/afrondingslijst
    én Nice-to-have. Dít is de bron voor launch- en beveiligingsstatus; een
    losse DB-kopie kan verouderd zijn.
  - `docs/beveiliging.md` — beveiligingscontrole en -status.
- **Status/livegang/beveiliging gevraagd?** Check eerst de **code +
  git-historie** en bovenstaande bronnen, niet je herinnering of een kopie.
  (Lange gesprekken worden samengevat — details vervagen; de repo niet.)
- **Rond werk af door de bronnen bij te werken:** `PLANNING.md` ("Gedaan")
  en de Admin → Livegang-status, zodat niks verjaart.
- **Deze Next.js is een fork** (zie AGENTS.md): lees de gids in
  `node_modules/next/dist/docs/` vóór je Next-code schrijft.
- **Teksten van de publieke site (publito.nl) blijven via de chat aanpasbaar.**
  De standaardteksten staan in `src/lib/cms/pages.ts`; het CMS (Admin →
  Publieke site) bewaart per pagina alléén afwijkingen daarvan (tabel
  `SitePage`). Vraagt de eigenaar via de chat om een tekstwijziging, pas dan
  `pages.ts` aan. Is datzelfde veld in het CMS overschreven, dan wint het CMS:
  zeg dat erbij, zodat de eigenaar het veld in de editor kan aanpassen of
  terugzetten. Nieuwe blokken/velden altijd in `pages.ts` (met standaardtekst)
  én in de pagina-component renderen; het CMS pikt ze automatisch op.
  Blogberichten en media staan volledig in de database (`BlogPost`,
  `BlogCategory`, `MediaFile`); die bewerkt de eigenaar in Admin → Publieke
  site → Blog/Media, niet via code.
- **Engelse versie van publito.nl (/en).** Engelse standaardteksten per
  pagina staan in `src/lib/cms/pages.en.ts` (zelfde blokken/velden als
  `pages.ts`); vaste teksten (menu, footer, contactformulier) in
  `src/lib/i18n/publicDict.ts`; Engelse adressen in
  `src/lib/i18n/locale.ts` (`PUBLIC_ROUTES`). Het CMS bewaart Engelse
  afwijkingen apart (`SitePage` met slug `en:<pagina>`); voor de Engelse
  kant geldt dezelfde regel als hierboven (CMS wint, zeg het erbij). Een
  nieuw blok/veld krijgt óók een Engelse standaard (de test
  `pages.en.test.ts` bewaakt dat). SEO: elke pagina heeft een canonical op
  publito.nl en hreflang nl/en/x-default (alleen als de andere taal online
  staat); sitemap in `src/app/sitemap.ts`. Nederlandse URL's nooit wijzigen.
  IndexNow (`src/lib/indexNow.ts`) meldt wijzigingen uit de sitemap elk uur
  bij Bing e.a.; `/llms.txt` (`src/lib/llmsTxt.ts`) volgt de sitemap en het
  CMS. Beide doen niets zolang de site op noindex staat.
- **Engels klantplatform.** De taal van een klant staat in `User.locale`
  (keuze in het accountmenu). Servercomponenten: `getAppLocale()`
  (`src/lib/i18n/appLocale.ts`); clientcomponenten onder het klantmenu:
  `useTx(EN)` / `useT` / `useSay` uit `src/components/AppLocale.tsx`. Nieuwe
  klanttekst? Schrijf hem Nederlands in de code en zet de Engelse vertaling
  in de `EN`-lijst van dat scherm (sleutel = de Nederlandse tekst); een
  nieuwe foutmelding uit een server-actie in `src/lib/i18n/messages.ts`.
  Bedragen/data via `src/lib/i18n/format.ts`. Geldt ook voor de
  leveranciersomgeving (`/supplier`). Admin blijft Nederlands.
- **Mails in twee talen.** Nederlandse standaardteksten staan in
  `EMAIL_TEMPLATES` (`src/lib/email.ts`), Engelse in
  `src/lib/emailTemplates.en.ts`; de taal volgt de ontvanger
  (`recipientLocale`). Admin → E-mails bewaart per taal alleen afwijkingen
  (`EmailTemplate`, Engels als `en:<mail>`); net als bij het CMS wint een
  aanpassing daar: zeg dat erbij als de eigenaar via de chat een mailtekst
  wil wijzigen. Een nieuwe mail: sleutel in `src/lib/emailTemplateKeys.ts`,
  tekst in beide bestanden.
- **Nieuws en bronnen volgen (vaste werkwijze, dec 2026).** Doel: als
  eerste een kloppend én beter stuk hebben dan de bron (autoriteit; daar
  linken anderen en AI-assistenten naar) en niets op publito.nl laten staan
  dat door nieuws niet meer klopt. Bronnen voor Publito:
  - overheid/toezicht: ACM (reclame, misleiding, gesponsorde content), AP
    (AVG, cookies), Belastingdienst (btw, btw verlegd), EU-VIES, Staatscourant
    bij nieuwe regels;
  - reclame/branche: Reclame Code Commissie (herkenbaarheid van reclame,
    advertorials), DDMA, Dutch Digital Agencies;
  - zoekmachines/AI: Google Search Central (blog, updates, spambeleid rond
    links), Search Engine Land/Roundtable, Bing Webmaster;
  - nieuws/vak: Frankwatching, Emerce, Marketingfacts, NOS/NU.nl bij grote
    wijzigingen.
  Zoektermen: linkbuilding, backlinks, gesponsorde links, advertorial,
  Google core/spam update, link spam, AI Overviews, btw verlegd.
  Data ophalen: `python3 scripts/nieuws.py` (eigen feed, anders Google
  Nieuws RSS; nooit een botcontrole omzeilen); adressen en testdatum in
  `docs/werkwijze-nieuws.md`.
  Werkwijze: elke ochtend nalopen wat sinds gisteren (maandag: sinds vrijdag)
  is gepubliceerd, alleen geopende bronnen met datum, geen geruchten. Per
  bericht: (a) klopt iets op de site niet meer (bedrag, datum, regel, naam)?
  Voorstel "Bijwerken: <pagina> (<wat>)" met oud/nieuw en bron, bovenaan met
  "Let op:"; (b) nieuw onderwerp waar mensen op zoeken? Voorstel voor een
  blogstuk dat beter is dan de bron (eenvoudiger, wat het betekent, vragen en
  antwoorden, bronnen onderaan); (c) komt er iets aan? Ingangsdatum noemen.
  Eén regel "Nieuws: …" in de ochtendsamenvatting (of "Nieuws: niets dat
  Publito raakt").
  Kritisch op waarde en hoeveelheid (afspraak 10 dec, alle sites): elk
  voorstel krijgt een eerlijk oordeel "Plaatsen", "Bestaande pagina
  bijwerken" of "Overslaan", met de reden ("niet doen" is ook een goed
  antwoord). Weeg zelf af wat de lezer eraan heeft (geen harde toets meer
  tegen de eerste vijf Google-resultaten, bijgesteld 10 dec): iets eigens
  (uitsplitsing, rekenvoorbeeld, stappenplan, vergelijking) is een sterk
  argument, maar een helder, kloppend stuk dat snel antwoord geeft op wat
  mensen nu zoeken kan ook plaatsen waard zijn. Nooit een herschreven
  persbericht zonder eigen waarde. Zoekt iemand er over een maand nog op? Zo niet: hooguit een
  bestaande pagina bijwerken. Publito is een ouder domein en mag vaker dan
  1–3 per week, maar met dezelfde lat: bijwerken gaat voor een nieuwe dunne
  pagina; tel wat er die week al geplaatst is. Na 4–6 weken terugmeten
  (Search Console/Ahrefs): geen vertoningen en klikken, dan minder plaatsen.
  De eigenaar beslist: niets aanpassen of live zetten zonder
  "push"/"zet live"; liever één goed voorstel dan vijf zwakke. Geplande
  taak "Publito: ochtendcheck nieuws en bronnen" draait op werkdagen om 07:12
  (Amsterdam) in een nieuwe sessie en doet alleen voorstellen.
