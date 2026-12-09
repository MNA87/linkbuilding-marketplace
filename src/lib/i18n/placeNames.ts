import type { Locale } from "./locale";

// Landen en talen staan in het Nederlands in de database, met een code
// (NL, nl). In het Engels tonen we de naam bij die code: "Netherlands",
// "Dutch". Onbekende code: de Nederlandse naam.
export function localizePlaces<T extends { name: string; code: string }>(
  rows: T[],
  type: "region" | "language",
  locale: Locale
): T[] {
  if (locale !== "en") return rows;
  const names = new Intl.DisplayNames(["en-GB"], { type });
  return rows
    .map((r) => {
      try {
        return { ...r, name: names.of(r.code) ?? r.name };
      } catch {
        return r;
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}
