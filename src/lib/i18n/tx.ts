import type { Locale } from "./locale";

// Vertalen op de Nederlandse tekst zelf, voor grote schermen met veel losse
// teksten: `tx("Bekijk aanbod")` geeft in het Engels EN["Bekijk aanbod"].
// Variabelen tussen accolades: `tx("{n} sites", { n: 3 })`. Staat een tekst
// (nog) niet in de Engelse lijst, dan blijft hij Nederlands.

export type EnDict = Record<string, string>;
export type Tx = (nl: string, vars?: Record<string, string | number>) => string;

export function makeTx(locale: Locale, en: EnDict): Tx {
  return (nl, vars) => {
    let s = locale === "en" ? (en[nl] ?? nl) : nl;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
    return s;
  };
}
