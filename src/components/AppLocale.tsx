"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/locale";
import { translateMessage } from "@/lib/i18n/messages";
import { makeTx, type EnDict, type Tx } from "@/lib/i18n/tx";

// De taal van de ingelogde gebruiker voor clientcomponenten in het platform.
// Zonder provider (bv. in de admin) is het altijd Nederlands.
const Ctx = createContext<Locale>("nl");

export function AppLocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  // De paginataal (html lang) volgt de klant: voorlezers en de browser weten
  // dan dat het Engels is. Buiten het platform zet de root-layout hem.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return <Ctx.Provider value={locale}>{children}</Ctx.Provider>;
}

export const useAppLocale = () => useContext(Ctx);

/** De teksten van een component in de taal van de gebruiker: `const t = useT(T)`. */
export function useT<T>(dict: Record<Locale, T>): T {
  return dict[useContext(Ctx)];
}

/** Meldingen (validatie, server-acties) in de taal van de gebruiker. */
export function useSay(): (message: string) => string {
  const locale = useContext(Ctx);
  return (message: string) => translateMessage(message, locale);
}

/** Vertalen op de Nederlandse tekst: `const tx = useTx(EN)`, dan `tx("Opslaan")`. */
export function useTx(en: EnDict): Tx {
  return makeTx(useContext(Ctx), en);
}
