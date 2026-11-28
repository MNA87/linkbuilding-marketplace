import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { roleHome } from "@/lib/roleHome";
import { getGuestLocale } from "@/lib/i18n/appLocale";
import AuthCard, { AuthNotice, authIntro, authLink, authTitle } from "@/components/AuthCard";
import LoginForm from "./LoginForm";
import { AppLocaleProvider } from "@/components/AppLocale";

type Props = { searchParams: Promise<{ reset?: string; lang?: string }> };

const T = {
  nl: {
    title: "Inloggen",
    intro: "Log in op je Publito-account.",
    resetDone: "Je nieuwe wachtwoord is opgeslagen. Log er nu mee in.",
    noAccount: "Nog geen account?",
    create: "Account aanmaken",
  },
  en: {
    title: "Log in",
    intro: "Log in to your Publito account.",
    resetDone: "Your new password has been saved. You can log in with it now.",
    noAccount: "No account yet?",
    create: "Create an account",
  },
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = await getGuestLocale((await searchParams).lang);
  return { title: T[locale].title };
}

export default async function LoginPage({ searchParams }: Props) {
  const { reset, lang } = await searchParams;
  const session = await getServerSession(authOptions);
  if (session) redirect(roleHome(session.user.role));
  const locale = await getGuestLocale(lang);
  const t = T[locale];

  return (
    <AuthCard>
      <h1 className={authTitle}>{t.title}</h1>
      <p className={authIntro}>{t.intro}</p>
      {/* Back from Nieuw wachtwoord (src/app/reset-password). */}
      {reset === "success" && (
        <div className="mt-6">
          <AuthNotice>{t.resetDone}</AuthNotice>
        </div>
      )}
      <AppLocaleProvider locale={locale}>
        <LoginForm locale={locale} />
      </AppLocaleProvider>
      <p className="mt-6 text-center text-sm text-inkSoft">
        {t.noAccount}{" "}
        <a href={locale === "en" ? "/register?lang=en" : "/register"} className={authLink}>
          {t.create}
        </a>
      </p>
    </AuthCard>
  );
}
