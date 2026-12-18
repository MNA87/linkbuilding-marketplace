# Werkwijze: nieuws en bronnen volgen (Publito)

Doel: als eerste een kloppend én beter stuk hebben dan de bron, en niets op
publito.nl laten staan dat door nieuws niet meer klopt. De afspraken staan in
`CLAUDE.md` ("Nieuws en bronnen volgen"); dit document beschrijft hoe de data
binnenkomt.

## Zo komt de data binnen

Script: `python3 scripts/nieuws.py` (alleen standaardbibliotheek).

- `--uren N`: alleen berichten van de laatste N uur, voor de rondes
  (afspraak 17 dec 2026): doordeweeks 08:41 en 16:41, in het weekend 10:41
  (sinds de vorige ronde: 08:41 di–vr `--uren 16`, ma `--uren 22`; 16:41
  `--uren 8`; za 10:41 `--uren 18`; zo 10:41 `--uren 24`).
- `--dagen 2` (standaard) of `--dagen 3` om een paar dagen terug te kijken.
- `--test`: per bron of het werkt en via welk adres.

Volgorde per bron:

1. **Eigen RSS/Atom-feed** van de bron (vast adres, zie hieronder).
2. **De nieuwspagina zelf** als er geen feed is (sinds 17 dec 2026 bij ACM
   en de Reclame Code Commissie): het script pakt de nieuwste links (max. 10)
   en opent elk bericht voor titel en datum.
3. **Google Nieuws RSS** als de bron geen feed heeft of automatische bezoekers
   weigert: `https://news.google.com/rss/search?hl=nl&gl=NL&ceid=NL:nl&q=site%3A<domein>+when%3A<n>d`
   (Engelstalige bronnen in de Engelse editie: `hl=en-US&gl=US&ceid=US:en`).
4. Nooit een botcontrole omzeilen: eerlijke User-Agent
   (`PublitoNieuwscheck/1.0`), geen vermomde browser.

Open een treffer altijd zelf voordat je hem meldt; meld elke ronde welke bron
niet lukte.

## Een bericht openen (eigenaar 17 dec 2026)

De ingebouwde ophaaltool van Claude slaat sommige domeinen over, ook als de
site zelf bezoekers toelaat. Open daarom elke treffer (ook Google
Nieuws-links, na doorverwijzing) eerst met:

    python3 scripts/web/open.py <url>

Het script stelt zich eerlijk voor (`PublitoBronCheck/1.0`), volgt robots.txt
(ook de regels voor `Claude-User`) en stopt bij een botcontrole (403/429),
een toestemmingsmuur of een lege pagina. Lukt het niet: zoek op de exacte
titel en open de oorspronkelijke bron; daarna eventueel de gekoppelde browser
van de eigenaar. Vermeld in de melding als een artikel niet volledig gelezen
is. Volledige volgorde: `CLAUDE.md`, "Bronnen en nieuwslinks openen".

Test 17 dec 2026:

| Bron | Resultaat |
| --- | --- |
| ACM (`acm.nl/nl/nieuws`) | opent (staat nu ook rechtstreeks in `scripts/nieuws.py`) |
| Reclame Code Commissie (`reclamecode.nl/nieuws`) | opent (idem, plus de feed met uitspraken) |
| Emerce | lege pagina (botcontrole): via titel zoeken |
| Frankwatching, Search Engine Land | 403: via titel zoeken |
| NU.nl | robots.txt weert AI-bezoekers: alleen RSS-samenvatting |

## Bronnen en adressen (getest 9 december 2026)

| Bron | Via | Adres / zoekopdracht |
| --- | --- | --- |
| ACM | nieuwspagina (17 dec) | https://www.acm.nl/nl/nieuws (berichten onder `/nl/publicaties/`; eigen feed: 404; terugval `site:acm.nl`) |
| Autoriteit Persoonsgegevens | eigen feed | https://www.autoriteitpersoonsgegevens.nl/rss.xml |
| Belastingdienst | Google Nieuws | `site:belastingdienst.nl btw` |
| Reclame Code Commissie (nieuws) | nieuwspagina (17 dec) | https://www.reclamecode.nl/nieuws-agenda/nieuws/ (terugval Google Nieuws `"Reclame Code Commissie" OR reclamecode`) |
| Reclame Code Commissie (uitspraken) | eigen feed (17 dec) | https://www.reclamecode.nl/uitspraken/resultaten/feed, gefilterd op influencers, gesponsord, herkenbaarheid, online e.d. (`RCC` in het script); de titel is de categorie, de samenvatting staat eronder |
| DDMA | eigen feed / Google Nieuws | https://ddma.nl/feed/ · `site:ddma.nl` |
| Dutch Digital Agencies | Google Nieuws | `site:dutchdigitalagencies.com` (eigen feed: 404) |
| Google Search Central blog | eigen feed | https://developers.google.com/static/search/blog/feed.xml |
| Google Search Status (updates) | eigen feed | https://status.search.google.com/en/feed.atom |
| Search Engine Land | Google Nieuws (en) | `site:searchengineland.com` (eigen feed: 403) |
| Search Engine Roundtable | eigen feed | https://www.seroundtable.com/index.rdf |
| Bing Webmaster blog | eigen feed | https://blogs.bing.com/webmaster/feed |
| Frankwatching | Google Nieuws | `site:frankwatching.com` (eigen feed: 403) |
| Emerce | Google Nieuws | `site:emerce.nl` (botcontrole op de site) |
| Marketingfacts | eigen feed | https://www.marketingfacts.nl/feed |
| NOS (gefilterd) | eigen feed | https://feeds.nos.nl/nosnieuwstech |
| NU.nl (gefilterd) | eigen feed | https://www.nu.nl/rss/Tech |

Niet automatisch: **Staatscourant/officiële bekendmakingen** (geen bruikbare
feed of treffers; nieuwe regels komen via ACM, Belastingdienst en AP in beeld)
en **EU-VIES** (geen nieuwsfeed).

NOS en NU.nl worden gefilterd op trefwoorden (Google, AI, ACM, privacy, btw,
reclame, influencer, …); zie `ALGEMEEN` in het script.

## Concurrenten volgen (sinds 16 december 2026)

Het script toont onder `# Concurrenten` wat concurrenten sinds de vorige
ronde publiceerden. Lijst uit Ahrefs (sites die in Google NL op dezelfde
zoekwoorden scoren als backlinks.nl, 15 dec 2026) plus bekende marktplaatsen.

| Concurrent | Soort | Via |
| --- | --- | --- |
| Backlinks.nl | marktplaats | eigen feed |
| Backlink.nl | marktplaats | sitemap |
| BacklinksWinkel | marktplaats | sitemap (kennisbank, blog, "website roast") |
| Popi | marktplaats | sitemap |
| WhitePress (NL) | marktplaats | Google Nieuws (`site:whitepress.com/nl`) |
| Prensarank (NL) | marktplaats | sitemap, alleen `/nl/` |
| Linkbuilding.amsterdam | bureau | eigen feed |
| Rankingmasters | bureau | eigen feed |
| Roxtar | bureau | eigen feed |
| Growing Lemon | bureau | eigen feed |
| Ploko | bureau | Google Nieuws (`site:ploko.nl`) |
| Linkbuildingmasters | bureau | eigen feed |

- Een sitemap noemt geen titel en geen verschil tussen nieuw en gewijzigd:
  open de pagina zelf voordat je iets meldt. Een sitemapdatum is soms alleen
  een dag, dus dezelfde pagina kan in meer rondes van die dag opduiken: meld
  hem één keer.
- WhitePress en Ploko geven hun hele sitemap elke dag een nieuwe datum;
  daarom Google Nieuws. Gebeurt dat bij een andere sitemap (meer dan 30
  pagina's en 80% van alles), dan meldt het script dat onder "Niet gelukt".
- **Backlink.nl is de vaste maatstaf (afspraak eigenaar, 17 dec 2026).**
  Behalve nieuwe stukken ook letten op wijzigingen aan hun homepage,
  USP's, prijzen, klantervaringen/reviews, cases en resultaten, en nieuwe
  soorten pagina's of tools. Meld zo'n wijziging met wat Publito daarvan
  kan leren (eerlijk, met eigen data; nooit hun tekst of claims overnemen).
- Per opvallend stuk: wat doen ze (onderwerp, vorm: kennisbank, tool,
  programmatische pagina's per branche), en kan Publito iets béters maken?
  Dat gaat als voorstel mee met het oordeel "Plaatsen", "Bestaande pagina
  bijwerken" of "Overslaan". Nooit hun tekst overnemen.
