import Image from "next/image";
import Link from "next/link";
import logo from "@/app/(public)/_assets/publito-logo.webp";
import { PUBLIC_ROUTES, type Locale } from "@/lib/i18n/locale";
import { publicDict } from "@/lib/i18n/publicDict";
import { ButtonLink } from "./ui";
import MobileMenu from "./MobileMenu";
import LanguageSwitcher from "./LanguageSwitcher";

export default function PublicNav({ locale = "nl" }: { locale?: Locale }) {
  const t = publicDict(locale);
  return (
    <header className="sticky top-0 z-30 border-b border-pub-line bg-white">
      <div className="mx-auto flex h-[74px] max-w-[1160px] items-center gap-6 px-5 sm:px-7">
        <Link href={PUBLIC_ROUTES.home[locale]} className="-ml-2 block shrink-0" aria-label={t.homeAria}>
          {/* Het logobestand heeft veel witruimte; iets groter zetten houdt het wordmark leesbaar. */}
          <Image src={logo} alt="Publito" priority unoptimized className="h-[56px] w-auto mix-blend-multiply" />
        </Link>
        <nav className="hidden items-center gap-5 text-[14.5px] font-medium text-[#374151] lg:flex" aria-label={t.mainMenu}>
          {t.nav.map((l) => (
            <Link key={l.href + l.label} href={l.href} className="hover:text-pub-ink">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          <div className="hidden lg:block">
            <LanguageSwitcher locale={locale} label={t.language} />
          </div>
          <ButtonLink href={t.loginHref} variant="outline" className="hidden !px-4 !py-2.5 text-sm lg:inline-flex">
            {t.login}
          </ButtonLink>
          <ButtonLink href={t.registerHref} className="hidden !px-4 !py-2.5 text-sm lg:inline-flex">
            {t.toPlatform}
          </ButtonLink>
          {/* Op mobiel staat de registreerknop direct naast het menu, niet alleen erin. */}
          <ButtonLink href={t.registerHref} className="!px-3.5 !py-2 text-sm lg:hidden">
            {t.toPlatform}
          </ButtonLink>
          <MobileMenu
            locale={locale}
            links={t.nav}
            loginHref={t.loginHref}
            registerHref={t.registerHref}
            labels={{ login: t.login, toPlatform: t.toPlatform, open: t.menuOpen, close: t.menuClose, menu: t.menu, language: t.language }}
          />
        </div>
      </div>
    </header>
  );
}
