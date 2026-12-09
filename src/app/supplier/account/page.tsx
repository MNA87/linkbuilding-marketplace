import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import ConnectButton from "./ConnectButton";
import DeleteAccountSection from "@/components/DeleteAccountSection";
import EditProfileSection from "@/components/EditProfileSection";
import DataExportButton from "@/components/DataExportButton";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { makeTx } from "@/lib/i18n/tx";

export const metadata: Metadata = { title: "Account" };

const EN: Record<string, string> = {
  Gegevens: "Details",
  "Naam:": "Name:",
  "E-mail:": "Email:",
  "Uitbetalingen (Stripe)": "Payouts (Stripe)",
  "Je Stripe-account is verbonden en klaar om uitbetalingen te ontvangen.": "Your Stripe account is connected and ready to receive payouts.",
  "Verbind je Stripe-account om automatisch uitbetaald te worden zodra een order betaald is. Het platform houdt de marge in en betaalt de rest rechtstreeks aan jou uit.":
    "Connect your Stripe account to be paid out automatically as soon as an order is paid. The platform keeps its margin and pays the rest directly to you.",
  "Jouw gegevens": "Your data",
  "Download een kopie van alle gegevens die we over jou en je bedrijf hebben.": "Download a copy of all the data we hold about you and your company.",
};

export default async function SupplierAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ stripe?: string }>;
}) {
  const { stripe: stripeReturn } = await searchParams;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "supplier" || !session.user.companyId) redirect("/login");

  const company = await prisma.company.findUniqueOrThrow({ where: { id: session.user.companyId } });

  // Re-sync onboarding status when Stripe redirects the user back — don't
  // wait solely on the account.updated webhook to reflect it in the UI.
  if (stripeReturn === "return" && company.stripeAccountId) {
    try {
      const stripe = getStripe();
      const account = await stripe.accounts.retrieve(company.stripeAccountId);
      const onboarded = Boolean(account.charges_enabled && account.payouts_enabled);
      if (onboarded !== company.stripeAccountOnboarded) {
        await prisma.company.update({ where: { id: company.id }, data: { stripeAccountOnboarded: onboarded } });
        company.stripeAccountOnboarded = onboarded;
      }
    } catch (err) {
      console.error("Kon Stripe account status niet verversen", err);
    }
  }

  const locale = await getAppLocale();
  const tx = makeTx(locale, EN);

  return (
    <div className="max-w-lg">
      <h1 className="font-serif text-2xl text-ink mb-1">Account</h1>
      <p className="text-sm text-inkSoft mb-6">{company.name}</p>

      <div className="bg-surface border border-line rounded-lg p-6 mb-6">
        <h2 className="font-medium text-ink mb-2">{tx("Gegevens")}</h2>
        <p className="text-sm text-inkSoft">{tx("Naam:")} {session.user.name}</p>
        <p className="text-sm text-inkSoft">{tx("E-mail:")} {session.user.email}</p>
        <div className="mt-3">
          <EditProfileSection initialName={session.user.name ?? ""} initialCompanyName={company.name} />
        </div>
      </div>

      <div className="bg-surface border border-line rounded-lg p-6">
        <h2 className="font-medium text-ink mb-2">{tx("Uitbetalingen (Stripe)")}</h2>
        {company.stripeAccountOnboarded ? (
          <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-md px-3 py-2">
            {tx("Je Stripe-account is verbonden en klaar om uitbetalingen te ontvangen.")}
          </div>
        ) : (
          <>
            <p className="text-sm text-inkSoft mb-4">
              {tx("Verbind je Stripe-account om automatisch uitbetaald te worden zodra een order betaald is. Het platform houdt de marge in en betaalt de rest rechtstreeks aan jou uit.")}
            </p>
            <ConnectButton />
          </>
        )}
      </div>

      <div className="bg-surface border border-line rounded-lg p-6 mt-6">
        <h2 className="font-medium text-ink mb-2">{tx("Jouw gegevens")}</h2>
        <p className="text-sm text-inkSoft mb-3">
          {tx("Download een kopie van alle gegevens die we over jou en je bedrijf hebben.")}
        </p>
        <DataExportButton locale={locale} />
      </div>

      <DeleteAccountSection userEmail={session.user.email ?? ""} />
    </div>
  );
}
