import type { Metadata } from "next";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import AuthCard, { authButton, authIntro, authTitle } from "@/components/AuthCard";
import { asLocale, getGuestLocale } from "@/lib/i18n/appLocale";
import type { Locale } from "@/lib/i18n/locale";

const T = {
  nl: {
    already: "Je e-mailadres is al bevestigd. Je kunt inloggen.",
    invalid: "Deze link is ongeldig of verlopen. Registreer opnieuw om een nieuwe te krijgen.",
    done: "Je e-mailadres is bevestigd. Je kunt nu inloggen.",
    bad: "Ongeldige link — controleer of je de volledige link uit de e-mail hebt gebruikt.",
    confirmed: "E-mailadres bevestigd",
    broken: "Deze link werkt niet",
    toLogin: "Naar inloggen",
  },
  en: {
    already: "Your email address has already been confirmed. You can log in.",
    invalid: "This link is invalid or has expired. Register again to get a new one.",
    done: "Your email address has been confirmed. You can log in now.",
    bad: "Invalid link — check that you used the full link from the email.",
    confirmed: "Email address confirmed",
    broken: "This link does not work",
    toLogin: "Go to log in",
  },
};

export const metadata: Metadata = { title: "E-mailadres bevestigen" };

async function verify(token: string, email: string): Promise<{ ok: boolean; message: keyof (typeof T)["nl"]; locale: Locale }> {
  const user = await prisma.user.findUnique({ where: { email } });
  const locale = user ? asLocale(user.locale) : await getGuestLocale(undefined);
  const tokenHash = createHash("sha256").update(token).digest("hex");

  if (user?.emailVerifiedAt) {
    return { ok: true, message: "already", locale };
  }

  if (
    !user ||
    !user.emailVerificationTokenHash ||
    !user.emailVerificationTokenExpires ||
    user.emailVerificationTokenHash !== tokenHash ||
    user.emailVerificationTokenExpires < new Date()
  ) {
    return { ok: false, message: "invalid", locale };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date(), emailVerificationTokenHash: null, emailVerificationTokenExpires: null },
  });

  return { ok: true, message: "done", locale };
}

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  const { token, email } = await searchParams;

  const result =
    token && email
      ? await verify(token, email)
      : { ok: false, message: "bad" as const, locale: await getGuestLocale(undefined) };
  const t = T[result.locale];

  return (
    <AuthCard>
      <h1 className={authTitle}>{result.ok ? t.confirmed : t.broken}</h1>
      <p className={authIntro}>{t[result.message]}</p>
      {result.ok && (
        <a href={result.locale === "en" ? "/login?lang=en" : "/login"} className={`mt-6 ${authButton}`}>
          {t.toLogin}
        </a>
      )}
    </AuthCard>
  );
}
