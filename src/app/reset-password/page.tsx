import type { Metadata } from "next";
import AuthCard, { authIntro, authLink, authTitle } from "@/components/AuthCard";
import { prisma } from "@/lib/prisma";
import { asLocale, getGuestLocale } from "@/lib/i18n/appLocale";
import { AppLocaleProvider } from "@/components/AppLocale";
import ResetPasswordForm from "./ResetPasswordForm";

type Props = { searchParams: Promise<{ token?: string; email?: string; lang?: string }> };

const T = {
  nl: { title: "Nieuw wachtwoord", broken: "Deze link werkt niet", askNew: "Vraag een nieuwe aan via", forgot: "wachtwoord vergeten", intro: "Kies een nieuw wachtwoord voor je account." },
  en: { title: "New password", broken: "This link does not work", askNew: "Request a new one via", forgot: "forgot password", intro: "Choose a new password for your account." },
};

// De taal: ?lang= of anders die van het account bij dit e-mailadres.
async function localeFor(lang: string | undefined, email: string | undefined) {
  if (lang === "en" || lang === "nl") return lang;
  if (email) {
    const user = await prisma.user.findUnique({ where: { email }, select: { locale: true } }).catch(() => null);
    if (user) return asLocale(user.locale);
  }
  return getGuestLocale(undefined);
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { lang, email } = await searchParams;
  return { title: T[await localeFor(lang, email)].title };
}

export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token, email, lang } = await searchParams;
  const locale = await localeFor(lang, email);
  const t = T[locale];

  if (!token || !email) {
    return (
      <AuthCard>
        <h1 className={authTitle}>{t.broken}</h1>
        <p className={authIntro}>
          {t.askNew}{" "}
          <a href={locale === "en" ? "/forgot-password?lang=en" : "/forgot-password"} className={authLink}>
            {t.forgot}
          </a>
          .
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h1 className={authTitle}>{t.title}</h1>
      <p className={authIntro}>{t.intro}</p>
      <AppLocaleProvider locale={locale}>
        <ResetPasswordForm token={token} email={email} />
      </AppLocaleProvider>
    </AuthCard>
  );
}
