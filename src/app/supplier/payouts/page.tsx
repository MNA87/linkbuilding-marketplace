import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { makeTx } from "@/lib/i18n/tx";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAppLocale()) === "en" ? "Payouts" : "Uitbetalingen" };
}

const EN: Record<string, string> = {
  Uitbetalingen: "Payouts",
  "Uitbetalingen lopen automatisch via Stripe Connect zodra een order betaald wordt.":
    "Payouts run automatically via Stripe Connect as soon as an order is paid.",
  "Totaal ontvangen": "Total received",
  Datum: "Date",
  "Jouw deel": "Your share",
  "Nog geen uitbetalingen.": "No payouts yet.",
};

export default async function SupplierPayoutsPage() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "supplier" || !session.user.companyId) redirect("/login");

  const locale = await getAppLocale();
  const tx = makeTx(locale, EN);
  const money = (n: number) =>
    locale === "en" ? n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toFixed(2);
  const items = await prisma.orderItem.findMany({
    where: {
      websiteProduct: { website: { companyId: session.user.companyId } },
      order: { status: { not: "NEW" } },
    },
    include: { order: true, websiteProduct: { include: { website: true } } },
    orderBy: { order: { paidAt: "desc" } },
  });

  const total = items.reduce((sum, i) => sum + i.supplierPriceSnap.toNumber(), 0);

  return (
    <div>
      <h1 className="font-serif text-2xl text-ink mb-1">{tx("Uitbetalingen")}</h1>
      <p className="text-sm text-inkSoft mb-6">
        {tx("Uitbetalingen lopen automatisch via Stripe Connect zodra een order betaald wordt.")}
      </p>

      <div className="bg-surface border border-line rounded-lg p-4 mb-6 inline-block">
        <div className="text-xs text-inkSoft mb-1">{tx("Totaal ontvangen")}</div>
        <div className="font-serif text-2xl text-ink">&euro;{money(total)}</div>
      </div>

      <div className="bg-surface border border-line rounded-lg overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-brandSoft/50 text-inkSoft text-left">
            <tr>
              <th className="px-4 py-2 font-medium">{tx("Datum")}</th>
              <th className="px-4 py-2 font-medium">Website</th>
              <th className="px-4 py-2 font-medium">{tx("Jouw deel")}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-t border-line">
                <td className="px-4 py-3 text-inkSoft">
                  {item.order.paidAt?.toLocaleDateString(locale === "en" ? "en-GB" : "nl-NL", { timeZone: "Europe/Amsterdam" }) ?? "-"}
                </td>
                <td className="px-4 py-3 text-ink">{item.websiteProduct.website.domain}</td>
                <td className="px-4 py-3 text-ink font-medium">&euro;{money(item.supplierPriceSnap.toNumber())}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-inkSoft">
                  {tx("Nog geen uitbetalingen.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
