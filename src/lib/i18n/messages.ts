import type { Locale } from "./locale";

// Meldingen uit validatie (zod) en server-acties zijn Nederlands geschreven.
// Voor Engelstalige klanten vertalen de formulieren ze bij het tonen met deze
// lijst. Een melding die hier (nog) niet staat, blijft Nederlands; voeg hem
// dan hier toe.

const EXACT: Record<string, string> = {
  // algemeen
  "Ongeldige invoer": "Invalid input",
  "Niet toegestaan.": "Not allowed.",
  "Er ging iets mis.": "Something went wrong.",
  "Er ging iets mis. Probeer het opnieuw.": "Something went wrong. Please try again.",
  "Er ging iets mis, probeer het opnieuw.": "Something went wrong, please try again.",
  "Je sessie is verlopen. Log opnieuw in om verder te gaan.": "Your session has expired. Please log in again to continue.",
  "Te veel pogingen. Probeer het over een minuut opnieuw.": "Too many attempts. Please try again in a minute.",
  "Te veel pogingen. Probeer het over een kwartier opnieuw.": "Too many attempts. Please try again in 15 minutes.",
  "Te vaak aangevraagd. Probeer het over een kwartier opnieuw.": "Requested too often. Please try again in 15 minutes.",
  "Te vaak opnieuw gestuurd. Probeer het over een kwartier opnieuw.": "Resent too often. Please try again in 15 minutes.",
  "Je hebt veel berichten kort na elkaar gestuurd. Probeer het over een paar minuten opnieuw.":
    "You have sent many messages in a short time. Please try again in a few minutes.",

  // AI-koppeling (MCP)
  "Geef de sleutel een naam van minimaal 2 tekens.": "Give the key a name of at least 2 characters.",
  "De AI-koppeling staat op dit moment uit.": "The AI connection is currently switched off.",
  "Je hebt al 5 sleutels. Trek er eerst een in.": "You already have 5 keys. Revoke one first.",

  // account en registratie
  "Vul een geldig e-mailadres in": "Please enter a valid email address",
  "Ongeldig e-mailadres": "Invalid email address",
  "Wachtwoord is verplicht": "Password is required",
  "Wachtwoord moet minimaal 10 tekens zijn": "Password must be at least 10 characters",
  "Wachtwoord moet een kleine letter bevatten": "Password must contain a lowercase letter",
  "Wachtwoord moet een hoofdletter bevatten": "Password must contain an uppercase letter",
  "Wachtwoord moet een cijfer bevatten": "Password must contain a number",
  "De wachtwoorden zijn niet gelijk": "The passwords do not match",
  "Wachtwoorden komen niet overeen": "The passwords do not match",
  "Kies een ander wachtwoord dan je huidige": "Choose a password different from your current one",
  "Vul je huidige wachtwoord in": "Please enter your current password",
  "Je huidige wachtwoord klopt niet.": "Your current password is not correct.",
  "Kies een accounttype": "Choose an account type",
  "Onbekend accounttype.": "Unknown account type.",
  "Vul je voornaam in": "Please enter your first name",
  "Vul je achternaam in": "Please enter your last name",
  "Vul de bedrijfsnaam in": "Please enter the company name",
  "Vul je telefoonnummer in": "Please enter your phone number",
  "Kies je land": "Choose your country",
  "Kies een land": "Choose a country",
  "Kies waar je ons van kent": "Tell us where you heard about us",
  "Je moet akkoord gaan met de voorwaarden": "You must accept the terms and conditions",
  "Er bestaat al een account met dit e-mailadres.": "An account with this email address already exists.",
  "Dit e-mailadres is al in gebruik bij een ander account.": "This email address is already used by another account.",
  "Dit is al je e-mailadres.": "This is already your email address.",
  "Er is geen wijziging om te bevestigen.": "There is no change to confirm.",
  "De link is opnieuw gestuurd.": "The link has been sent again.",
  "Deze resetlink is ongeldig of verlopen. Vraag een nieuwe aan.": "This reset link is invalid or has expired. Please request a new one.",
  "Naam moet minimaal 2 tekens zijn": "Name must be at least 2 characters",
  "Naam moet minimaal 2 tekens zijn.": "Name must be at least 2 characters.",
  "Naam is te lang.": "Name is too long.",
  "Vul je adres in": "Please enter your address",
  "Vul het adres in": "Please enter the address",
  "Vul je plaats in": "Please enter your city",
  "Vul de plaats in": "Please enter the city",
  "Ongeldige postcode": "Invalid postcode",
  "Ongeldige postcode (bijv. 1234 AB)": "Invalid postcode (e.g. 1234 AB)",
  "Ongeldig btw-nummer": "Invalid VAT number",
  "Ongeldig BTW-nummer (bijv. NL123456789B01)": "Invalid VAT number (e.g. NL123456789B01)",
  "Vul het BTW-nummer in": "Please enter the VAT number",
  "KvK-nummer is 8 cijfers": "Chamber of Commerce number is 8 digits",
  "Ongeldig IBAN": "Invalid IBAN",

  // bestellen en winkelmandje
  "Je winkelmandje is leeg.": "Your cart is empty.",
  "Winkelmandje is leeg.": "Your cart is empty.",
  "Je winkelmandje is gewijzigd. Ververs de pagina en probeer opnieuw.": "Your cart has changed. Please refresh the page and try again.",
  "Deze regel staat niet meer in je winkelmandje. Ververs de pagina en probeer opnieuw.":
    "This line is no longer in your cart. Please refresh the page and try again.",
  "Kies minstens één item om af te rekenen.": "Choose at least one item to check out.",
  "Vul eerst je gegevens voor de factuur in (onder je items).": "Please fill in your invoice details first (below your items).",
  "Kon geen betaalpagina aanmaken. Probeer het later opnieuw.": "Could not create a payment page. Please try again later.",
  "Bulk bestellen staat niet aan voor dit account.": "Bulk ordering is not enabled for this account.",
  "Deze bestelling is al geplaatst en kan niet meer worden aangepast.": "This order has already been placed and can no longer be changed.",
  "De keuze voor het artikel is al betaald en kan niet meer veranderen.": "The article choice has already been paid for and can no longer change.",
  "Deze site is niet (meer) beschikbaar.": "This site is not (or no longer) available.",
  "Dit product is niet (meer) beschikbaar.": "This product is not (or no longer) available.",
  "Deze site plaatst dit onderwerp niet.": "This site does not publish this topic.",
  "Dit onderwerp bestaat niet (meer).": "This topic does not (or no longer) exist.",
  "Dit onderwerp wordt niet (meer) aangeboden op deze site.": "This topic is not (or no longer) offered on this site.",
  "Eén of meer projecten zijn niet van jou.": "One or more projects are not yours.",
  "Eén of meer Google Doc-links zijn ongeldig.": "One or more Google Doc links are invalid.",
  "Vul bij 'Laat ons schrijven' minstens één ankertekst en doel-URL in.":
    "For 'Let us write', enter at least one anchor text and target URL.",
  "Vul bij 'Zelf aanleveren' een tekst of Google Doc-link in, of kies 'Later aanleveren'.":
    "For 'Supply yourself', enter a text or Google Doc link, or choose 'Supply later'.",
  "Vul een geldige Google Docs-link in": "Please enter a valid Google Docs link",
  "Vul een geldige Google Docs-link in (docs.google.com/document/…).": "Please enter a valid Google Docs link (docs.google.com/document/…).",
  "Bevestig dat het document met 'iedereen met de link' gedeeld is": "Confirm that the document is shared with 'anyone with the link'",
  "Dit document lijkt leeg. Controleer de inhoud en of het gedeeld is met 'iedereen met de link'.":
    "This document seems empty. Check its content and whether it is shared with 'anyone with the link'.",
  "Ankertekst is verplicht": "Anchor text is required",
  "Inhoud is verplicht": "Content is required",
  "Tekst is verplicht": "Text is required",
  "Titel is verplicht": "Title is required",
  "Onderwerp is verplicht": "Subject is required",
  "Vul een geldig domein in": "Please enter a valid domain",
  "Vul een geldig domein in (bv. voorbeeld.nl)": "Please enter a valid domain (e.g. example.com)",
  "Deze plaatsing kan niet (meer) verlengd worden.": "This placement cannot (or can no longer) be renewed.",
  "Een blogartikel blijft voor altijd online; verlengen is niet nodig.": "A blog article stays online forever; renewing is not needed.",
  "Kies een looptijd van 1 tot 3 jaar.": "Choose a term of 1 to 3 years.",
  "Versturen mislukt. Probeer het zo nog eens.": "Sending failed. Please try again shortly.",
  "Max links: een getal van 1 tot 20.": "Max links: a number from 1 to 20.",
  // leveranciers
  "Bedrijfsnaam moet minimaal 2 tekens zijn": "Company name must be at least 2 characters",
  "Deze order is nog niet betaald.": "This order has not been paid yet.",
  "Dit domein staat al geregistreerd.": "This domain is already registered.",
  "Dit producttype bestaat al voor deze website.": "This product type already exists for this website.",
  "Kies een categorie": "Choose a category",
  "Kies een taal": "Choose a language",
  "Onbekend producttype.": "Unknown product type.",
  "Stripe is nog niet (correct) geconfigureerd. Neem contact op met de beheerder.":
    "Stripe has not been set up (correctly) yet. Please contact the administrator.",
  "Vul een geldige URL in": "Please enter a valid URL",
  "Vul een geldige prijs in": "Please enter a valid price",
};

const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Te veel inlogpogingen/, () => "Too many login attempts. Please try again in a minute."],
  [
    /^Dit account staat tijdelijk op slot na (\d+) foute pogingen\. Probeer het over (\d+) minuten/,
    (m) => `This account is temporarily locked after ${m[1]} failed attempts. Try again in ${m[2]} minutes, or choose a new password.`,
  ],
  [/^Bevestig eerst je e-mailadres/, () => "Please confirm your email address first, using the link we sent you."],
  [/^Deze code klopt niet/, () => "That code is not correct. Try the latest code from your app."],
  [
    /^De plaatsing op (\S+) is al verlopen/,
    (m) => `The placement on ${m[1]} has already expired and can no longer be renewed. Remove the renewal from your cart.`,
  ],
  [/^Een btw-nummer uit .+ begint met (\S+)/, (m) => `A VAT number from this country starts with ${m[1]}`],
  [/^Publisher van (\S+) heeft de uitbetaling nog niet ingesteld/, (m) => `The publisher of ${m[1]} has not set up payouts yet. Please try again later.`],
];

/** Een melding in de taal van de gebruiker (Nederlands blijft Nederlands). */
export function translateMessage(message: string, locale: Locale): string {
  if (locale === "nl" || !message) return message;
  const exact = EXACT[message.trim()];
  if (exact) return exact;
  for (const [re, fn] of PATTERNS) {
    const m = message.match(re);
    if (m) return fn(m);
  }
  return message;
}
