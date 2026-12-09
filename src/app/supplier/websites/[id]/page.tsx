import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect, notFound } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AddProductForm from "./AddProductForm";
import ToggleAvailabilityButton from "./ToggleAvailabilityButton";
import EditWebsiteSection from "./EditWebsiteSection";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { localizePlaces } from "@/lib/i18n/placeNames";
import { makeTx } from "@/lib/i18n/tx";

const STATUS_LABELS: Record<string, string> = {
  SUBMITTED: "In beoordeling",
  APPROVED: "Goedgekeurd",
  ACTIVE: "Actief",
  PAUSED: "Gepauzeerd",
  REJECTED: "Afgewezen",
};

const EN: Record<string, string> = {
  "In beoordeling": "Under review",
  Goedgekeurd: "Approved",
  Actief: "Active",
  Gepauzeerd: "Paused",
  Afgewezen: "Rejected",
  "Deze website is afgewezen door het platform.": "This website has been rejected by the platform.",
  "Nog in beoordeling — zodra goedgekeurd verschijnt de website in de marketplace.":
    "Still under review — as soon as it is approved, the website appears in the marketplace.",
  Verkeer: "Traffic",
  "Geen metrics bekend.": "No metrics known.",
  "Producten & prijzen": "Products & prices",
  "Nog geen producten.": "No products yet.",
  "Product toevoegen": "Add product",
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const website = await prisma.website.findUnique({ where: { id }, select: { domain: true } });
  return { title: website?.domain ?? "Website" };
}

export default async function SupplierWebsiteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "supplier" || !session.user.companyId) redirect("/login");

  const website = await prisma.website.findUnique({
    where: { id },
    include: {
      category: true,
      country: true,
      language: true,
      metrics: { orderBy: { fetchedAt: "desc" }, take: 1 },
      websiteProducts: { include: { product: true } },
    },
  });

  if (!website || website.companyId !== session.user.companyId) notFound();
  const locale = await getAppLocale();
  const tx = makeTx(locale, EN);
  const money = (n: number) =>
    locale === "en" ? n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toFixed(2);

  const existingProductTypes = website.websiteProducts.map((wp) => wp.product.type);

  const [categories, countryRows, languageRows] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.country.findMany({ orderBy: { name: "asc" } }),
    prisma.language.findMany({ orderBy: { name: "asc" } }),
  ]);
  // In het Engels de Engelse namen van landen en talen.
  const countries = localizePlaces(countryRows, "region", locale);
  const languages = localizePlaces(languageRows, "language", locale);

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-1">
        <h1 className="font-serif text-2xl text-ink">{website.domain}</h1>
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brandSoft text-brand">
          {tx(STATUS_LABELS[website.status])}
        </span>
      </div>
      <p className="text-sm text-inkSoft mb-6">
        {website.category.name} &middot; {localizePlaces([website.country], "region", locale)[0].name} /{" "}
        {localizePlaces([website.language], "language", locale)[0].name}
      </p>

      {website.status === "REJECTED" && (
        <div className="mb-6 text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
          {tx("Deze website is afgewezen door het platform.")}
        </div>
      )}
      {website.status === "SUBMITTED" && (
        <div className="mb-6 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
          {tx("Nog in beoordeling — zodra goedgekeurd verschijnt de website in de marketplace.")}
        </div>
      )}

      <div className="bg-surface border border-line rounded-lg p-4 mb-6">
        <h2 className="font-medium text-ink mb-2">Metrics</h2>
        {website.metrics[0] ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-inkSoft text-xs">DR</div>
              <div className="text-ink font-medium">{website.metrics[0].domainRating}</div>
            </div>
            <div>
              <div className="text-inkSoft text-xs">DA</div>
              <div className="text-ink font-medium">{website.metrics[0].domainAuthority}</div>
            </div>
            <div>
              <div className="text-inkSoft text-xs">{tx("Verkeer")}</div>
              <div className="text-ink font-medium">{website.metrics[0].organicTraffic}</div>
            </div>
            <div>
              <div className="text-inkSoft text-xs">Ref. domains</div>
              <div className="text-ink font-medium">{website.metrics[0].referringDomains}</div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-inkSoft">{tx("Geen metrics bekend.")}</p>
        )}
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 mb-6">
        <h2 className="font-medium text-ink mb-3">{tx("Producten & prijzen")}</h2>
        <div className="space-y-2">
          {website.websiteProducts.map((wp) => (
            <div key={wp.id} className="flex items-center justify-between border border-line rounded-md px-3 py-2">
              <div>
                <div className="text-sm text-ink font-medium">
                  {locale === "en" ? (wp.product.type === "HOMEPAGE_LINK" ? "Homepage link" : "Blog article") : wp.product.name}
                </div>
                <div className="text-xs text-inkSoft">&euro;{money(wp.supplierPrice.toNumber())}</div>
              </div>
              <ToggleAvailabilityButton websiteProductId={wp.id} isAvailable={wp.isAvailable} />
            </div>
          ))}
          {website.websiteProducts.length === 0 && (
            <p className="text-sm text-inkSoft">{tx("Nog geen producten.")}</p>
          )}
        </div>
      </div>

      {(["BLOG_POST", "HOMEPAGE_LINK"] as const).some((t) => !existingProductTypes.includes(t)) && (
        <div className="bg-surface border border-line rounded-lg p-4 mb-6">
          <h2 className="font-medium text-ink mb-3">{tx("Product toevoegen")}</h2>
          <AddProductForm websiteId={website.id} existingProductTypes={existingProductTypes} />
        </div>
      )}

      <EditWebsiteSection
        website={{
          id: website.id,
          domain: website.domain,
          description: website.description ?? "",
          categoryId: website.categoryId,
          countryId: website.countryId,
          languageId: website.languageId,
        }}
        categories={categories}
        countries={countries}
        languages={languages}
      />
    </div>
  );
}
