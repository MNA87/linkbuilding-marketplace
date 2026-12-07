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
- **Engels klantplatform.** De taal van een klant staat in `User.locale`
  (keuze in het accountmenu). Servercomponenten: `getAppLocale()`
  (`src/lib/i18n/appLocale.ts`); clientcomponenten onder het klantmenu:
  `useTx(EN)` / `useT` / `useSay` uit `src/components/AppLocale.tsx`. Nieuwe
  klanttekst? Schrijf hem Nederlands in de code en zet de Engelse vertaling
  in de `EN`-lijst van dat scherm (sleutel = de Nederlandse tekst); een
  nieuwe foutmelding uit een server-actie in `src/lib/i18n/messages.ts`.
  Bedragen/data via `src/lib/i18n/format.ts`. Admin blijft Nederlands.
- **Mails in twee talen.** Nederlandse standaardteksten staan in
  `EMAIL_TEMPLATES` (`src/lib/email.ts`), Engelse in
  `src/lib/emailTemplates.en.ts`; de taal volgt de ontvanger
  (`recipientLocale`). Admin → E-mails bewaart per taal alleen afwijkingen
  (`EmailTemplate`, Engels als `en:<mail>`); net als bij het CMS wint een
  aanpassing daar: zeg dat erbij als de eigenaar via de chat een mailtekst
  wil wijzigen. Een nieuwe mail: sleutel in `src/lib/emailTemplateKeys.ts`,
  tekst in beide bestanden.
