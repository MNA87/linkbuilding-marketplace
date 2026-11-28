import type { Metadata } from "next";
import AuthCard, { authIntro, authLink, authTitle } from "@/components/AuthCard";
import { getGuestLocale } from "@/lib/i18n/appLocale";
import { AppLocaleProvider } from "@/components/AppLocale";
import ForgotPasswordForm from "./ForgotPasswordForm";

type Props = { searchParams: Promise<{ lang?: string }> };

const T = {
  nl: { title: "Wachtwoord vergeten", intro: "Vul je e-mailadres in. We sturen je een link om een nieuw wachtwoord te kiezen.", back: "Terug naar inloggen" },
  en: { title: "Forgot your password", intro: "Enter your email address. We'll send you a link to choose a new password.", back: "Back to log in" },
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: T[await getGuestLocale((await searchParams).lang)].title };
}

export default async function ForgotPasswordPage({ searchParams }: Props) {
  const locale = await getGuestLocale((await searchParams).lang);
  const t = T[locale];
  return (
    <AuthCard>
      <h1 className={authTitle}>{t.title}</h1>
      <p className={authIntro}>{t.intro}</p>
      <AppLocaleProvider locale={locale}>
        <ForgotPasswordForm />
      </AppLocaleProvider>
      <p className="mt-6 text-center text-sm text-inkSoft">
        <a href={locale === "en" ? "/login?lang=en" : "/login"} className={authLink}>
          {t.back}
        </a>
      </p>
    </AuthCard>
  );
}
