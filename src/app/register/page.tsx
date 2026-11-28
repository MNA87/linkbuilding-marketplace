import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { roleHome } from "@/lib/roleHome";
import AuthCard from "@/components/AuthCard";
import RegisterForm from "./RegisterForm";
import { getGuestLocale } from "@/lib/i18n/appLocale";
import { AppLocaleProvider } from "@/components/AppLocale";

type Props = { searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const locale = await getGuestLocale((await searchParams).lang);
  return { title: locale === "en" ? "Create an account" : "Account aanmaken" };
}

export default async function RegisterPage({ searchParams }: Props) {
  const session = await getServerSession(authOptions);
  if (session) redirect(roleHome(session.user.role));
  const locale = await getGuestLocale((await searchParams).lang);

  // Just the form, on a light background: quick to fill in.
  return (
    <AuthCard wide>
      <AppLocaleProvider locale={locale}>
        <RegisterForm locale={locale} />
      </AppLocaleProvider>
    </AuthCard>
  );
}
