import type { Metadata } from "next";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { Download } from "lucide-react";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import MyDetailsForm from "./MyDetailsForm";
import { detailsOf } from "./details";
import EmailForm from "./EmailForm";
import PasswordForm from "./PasswordForm";
import DeleteAccount from "./DeleteAccount";
import { Card } from "./ui";
import TwoFactorCard from "@/components/TwoFactorCard";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { makeTx } from "@/lib/i18n/tx";

export const metadata: Metadata = { title: "Account" };

const TABS = [
  { key: "gegevens", label: "Mijn gegevens" },
  { key: "inloggen", label: "Inloggen" },
  { key: "privacy", label: "Privacy" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const EN: Record<string, string> = {
  "Mijn gegevens": "My details",
  Inloggen: "Login",
  Privacy: "Privacy",
  Tweestapsverificatie: "Two-step verification",
  "Extra beveiliging met een code uit een app op je telefoon.": "Extra security with a code from an app on your phone.",
  "Je gegevens downloaden of je account verwijderen.": "Download your data or delete your account.",
  "Download je gegevens": "Download your data",
  "Een kopie van alles wat we over jou en je bedrijf hebben.": "A copy of everything we have about you and your company.",
  Downloaden: "Download",
};

export default async function CustomerAccountPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "customer" || !session.user.companyId) redirect("/login");

  const { tab: tabParam } = await searchParams;
  const locale = await getAppLocale();
  const tx = makeTx(locale, EN);
  const tab: Tab = TABS.some((t) => t.key === tabParam) ? (tabParam as Tab) : "gegevens";

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    include: { company: true },
  });
  const company = user.company!;

  return (
    <div className="max-w-[640px]">
      <h1 className="mb-5 font-serif text-2xl text-ink">Account</h1>

      <nav className="-mx-4 mb-5 flex overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0" aria-label="Account">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "gegevens" ? "/dashboard/account" : `/dashboard/account?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm transition-colors ${
              t.key === tab
                ? "border-[var(--btn-pay-bg)] font-semibold text-[var(--btn-pay-bg)]"
                : "border-transparent text-inkSoft hover:text-ink"
            }`}
          >
            {tx(t.label)}
          </Link>
        ))}
      </nav>

      {tab === "gegevens" && (
        <MyDetailsForm
          initial={detailsOf(user, company)}
          note="Deze gegevens komen op je facturen. Een wijziging geldt voor nieuwe facturen; eerdere facturen blijven zoals ze zijn."
        />
      )}

      {tab === "inloggen" && (
        <div className="space-y-5">
          <EmailForm email={user.email} pendingEmail={user.pendingEmail} />
          <PasswordForm />
          <Card title={tx("Tweestapsverificatie")} description={tx("Extra beveiliging met een code uit een app op je telefoon.")}>
            <TwoFactorCard
              enabledAt={
                user.totpEnabledAt
                  ? user.totpEnabledAt.toLocaleDateString(locale === "en" ? "en-GB" : "nl-NL", { day: "numeric", month: "long", year: "numeric" })
                  : null
              }
              backupLeft={user.totpBackupCodes.length}
            />
          </Card>
        </div>
      )}

      {tab === "privacy" && (
        <Card title="Privacy" description={tx("Je gegevens downloaden of je account verwijderen.")}>
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">{tx("Download je gegevens")}</p>
                <p className="text-sm text-inkSoft">{tx("Een kopie van alles wat we over jou en je bedrijf hebben.")}</p>
              </div>
              <a
                href="/api/account/export"
                className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-gray-50 sm:self-auto"
              >
                <Download size={15} /> {tx("Downloaden")}
              </a>
            </div>
            <DeleteAccount email={user.email} />
          </div>
        </Card>
      )}
    </div>
  );
}
