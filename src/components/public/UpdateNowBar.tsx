import Link from "next/link";
import { getPublicPage } from "@/lib/cms/content";
import { fillTokens } from "@/lib/cms/resolve";
import { listGoogleUpdates, nameInSentence } from "@/lib/googleUpdates";
import { PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";
import { nowBarState } from "@/lib/updateNowBar";
import { asStr } from "./cms";

// Smalle balk bovenaan de homepage en de blog zodra Google een update
// uitrolt of heeft aangekondigd, met een link naar de pagina van die update.
// Teksten: CMS-pagina Google-updates, blok "Melding" (bar…-velden).
export default async function UpdateNowBar({ locale }: { locale: Locale }) {
  const [updates, page] = await Promise.all([
    listGoogleUpdates(locale).catch(() => []),
    getPublicPage("google-updates", false, locale).catch(() => null),
  ]);
  const state = nowBarState(updates);
  if (!state || !page) return null;
  const st = page.blocks.status;
  const template = asStr(
    state.tone === "active" ? st.barActive : st.barAnnounced,
  ).trim();
  if (!template) return null;

  const u = state.update;
  const fmt = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "nl-NL", {
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
  });
  const text = fillTokens(template, {
    Update: u.name,
    update: nameInSentence(u.name, locale),
    datum: fmt.format(u.startedAt),
    dagen: String(state.days),
  });
  const base =
    PUBLIC_ROUTES.googleUpdates[locale] ?? PUBLIC_ROUTES.googleUpdates.nl;
  const href = u.slug ? `${base}/${u.slug}` : base;
  const active = state.tone === "active";
  const label = asStr(active ? st.activeLabel : st.announcedLabel);

  const linkText = `${asStr(st.barLink)} →`;

  // De hele balk is één link. Telefoon: label boven, de tekst eronder met de
  // linktekst er direct achter. Breder: alles op één regel, link rechts.
  return (
    <div
      role="status"
      className={`border-b ${active ? "border-[#f5c99b] bg-[#fff7ed]" : "border-[#fcd34d] bg-[#fffbeb]"}`}
    >
      <Link
        href={href}
        className="group mx-auto flex max-w-[1160px] flex-col gap-1.5 px-5 py-3 sm:flex-row sm:items-center sm:gap-3 sm:py-2.5 sm:px-7"
      >
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-[.04em] sm:self-auto ${
            active ? "bg-[#c2410c] text-white" : "bg-[#fef3c7] text-[#92400e]"
          }`}
        >
          <span
            aria-hidden
            className={`h-1.5 w-1.5 rounded-full ${active ? "animate-pulse bg-white" : "bg-[#d97706]"}`}
          />
          {label}
        </span>
        <p className="min-w-0 text-[14px] leading-snug text-pub-ink sm:flex-1">
          {text}{" "}
          <span className="whitespace-nowrap font-semibold text-pub-greenDark underline decoration-1 underline-offset-2 sm:hidden">
            {linkText}
          </span>
        </p>
        <span className="hidden shrink-0 text-[14px] font-semibold text-pub-greenDark group-hover:underline sm:inline">
          {linkText}
        </span>
      </Link>
    </div>
  );
}
