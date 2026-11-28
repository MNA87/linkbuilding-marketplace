import type { Locale } from "./locale";

// Bedragen, getallen en data in de notatie van de taal: Nederlands
// "€ 1.242,50" en "3 dec. 2026", Engels "€1,242.50" en "3 Dec 2026".
// Tijdzone altijd Nederland, zodat een datum overal dezelfde dag is.

export const INTL_LOCALE: Record<Locale, string> = { nl: "nl-NL", en: "en-GB" };
const TZ = "Europe/Amsterdam";

export function formatEuro(amount: number, locale: Locale, opts: { decimals?: boolean } = {}): string {
  const decimals = opts.decimals ?? true;
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(amount);
}

export const formatNumber = (n: number, locale: Locale) => new Intl.NumberFormat(INTL_LOCALE[locale]).format(n);

export function formatDate(
  d: Date | string,
  locale: Locale,
  style: "short" | "long" | "numeric" = "short"
): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const opts: Intl.DateTimeFormatOptions =
    style === "numeric"
      ? { day: "2-digit", month: "2-digit", year: "numeric", timeZone: TZ }
      : { day: "numeric", month: style === "long" ? "long" : "short", year: "numeric", timeZone: TZ };
  return date.toLocaleDateString(INTL_LOCALE[locale], opts);
}

export function formatDateTime(d: Date | string, locale: Locale): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString(INTL_LOCALE[locale], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ });
}
