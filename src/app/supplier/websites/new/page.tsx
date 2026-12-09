import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import NewWebsiteForm from "./NewWebsiteForm";
import { getAppLocale } from "@/lib/i18n/appLocale";
import { localizePlaces } from "@/lib/i18n/placeNames";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getAppLocale()) === "en" ? "New website" : "Nieuwe website" };
}

export default async function NewWebsitePage() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "supplier") redirect("/login");

  const en = (await getAppLocale()) === "en";
  const [categories, countryRows, languageRows] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.country.findMany({ orderBy: { name: "asc" } }),
    prisma.language.findMany({ orderBy: { name: "asc" } }),
  ]);
  // In het Engels de Engelse namen van landen en talen.
  const locale = await getAppLocale();
  const countries = localizePlaces(countryRows, "region", locale);
  const languages = localizePlaces(languageRows, "language", locale);

  return (
    <div className="max-w-2xl">
      <h1 className="font-serif text-2xl text-ink mb-1">{en ? "Add a new website" : "Nieuwe website toevoegen"}</h1>
      <p className="text-sm text-inkSoft mb-6">
        {en
          ? "After you submit it, the platform reviews your website before it becomes visible in the marketplace."
          : "Na het indienen beoordeelt het platform je website voordat 'm zichtbaar wordt in de marketplace."}
      </p>
      <NewWebsiteForm categories={categories} countries={countries} languages={languages} />
    </div>
  );
}
