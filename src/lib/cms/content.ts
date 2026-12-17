import { getServerSession } from "next-auth";
import { Prisma } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CMS_PAGES, settingsPage, type CmsSlug } from "./pages";
import { settingsPageEn } from "./pages.en";
import { EDITOR_DEFS, pageDef, storedSlug } from "./defs";
import { diffPage, fillTokens, isEmptyDoc, resolvePage } from "./resolve";
import type { BlockDef, PageDef, PageDoc, PageStatus, Resolved } from "./types";
import type { Locale } from "@/lib/i18n/locale";

type Row = { status: string; content: unknown; draft: unknown; updatedAt: Date; updatedBy: string | null; publishedAt: Date | null };

// Een databasefout mag de publieke site nooit platleggen: dan gewoon de
// standaardteksten uit code.
async function readRow(slug: string): Promise<Row | null> {
  try {
    return await prisma.sitePage.findUnique({ where: { slug } });
  } catch (err) {
    console.error(`CMS: pagina "${slug}" lezen mislukt, standaardtekst gebruikt`, err);
    return null;
  }
}

const asDoc = (v: unknown): PageDoc | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as PageDoc) : null);

export type SiteSettings = Resolved<(typeof settingsPage)["blocks"]>["blocks"];

/**
 * Cijfers die altijd moeten kloppen, live uit de database: het aantal sites
 * dat nu in de marktplaats te bestellen is, het aantal geplaatste links, wat
 * het schrijven van een artikel kost en de laagste standaardprijs van een
 * bloglink (permanent) en een homepagelink (per jaar). Null als de database
 * niet bereikbaar is (dan blijven de tokens leeg in plaats van een verzonnen
 * getal); een lege prijs valt terug op Site-instellingen → Cijfers.
 */
async function liveNumbers(
  locale: Locale
): Promise<{ sites: string; plaatsingen: string; prijsSchrijven: string; prijsBlog: string; prijsHomepage: string } | null> {
  try {
    // Zelfde filter als de marktplaats: actieve site, beschikbaar product.
    const lowest = (type: "BLOG_POST" | "HOMEPAGE_LINK", periodic: boolean) =>
      prisma.websiteProduct.aggregate({
        _min: { supplierPrice: true },
        where: { isAvailable: true, periodic, product: { type }, website: { status: "ACTIVE" } },
      });
    const [sites, placements, settings, blog, homepage] = await Promise.all([
      prisma.website.count({
        where: { status: "ACTIVE", websiteProducts: { some: { isAvailable: true, product: { type: { in: ["BLOG_POST", "HOMEPAGE_LINK"] } } } } },
      }),
      prisma.placement.count({ where: { publishedAt: { not: null } } }),
      prisma.siteSettings.findUnique({ where: { id: 1 }, select: { writingPrice: true } }),
      lowest("BLOG_POST", false),
      lowest("HOMEPAGE_LINK", true),
    ]);
    const tag = locale === "en" ? "en-GB" : "nl-NL";
    const money = (n: number) => n.toLocaleString(tag, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
    const price = (v: Prisma.Decimal | null) => (v == null ? "" : money(Number(v)));
    return {
      sites: sites.toLocaleString(tag),
      plaatsingen: placements.toLocaleString(tag),
      prijsSchrijven: money(Number(settings?.writingPrice ?? 25)),
      prijsBlog: price(blog._min.supplierPrice),
      prijsHomepage: price(homepage._min.supplierPrice),
    };
  } catch (err) {
    console.error("CMS: live cijfers lezen mislukt", err);
    return null;
  }
}

/**
 * Site-instellingen (cijfers, contact, prijskaarten) zoals ze live staan.
 * In het Engels komen bereikbaarheid, werkgebied en prijskaarten uit de
 * Engelse instellingen; cijfers en e-mailadres altijd uit de Nederlandse.
 */
export async function getSiteSettings(locale: Locale = "nl"): Promise<{ settings: SiteSettings; tokens: Record<string, string> }> {
  const row = await readRow(settingsPage.slug);
  let settings = resolvePage(settingsPage, asDoc(row?.content)).blocks;
  if (locale === "en") {
    const enRow = await readRow(settingsPageEn.slug);
    const en = resolvePage(settingsPageEn as unknown as PageDef<(typeof settingsPageEn)["blocks"]>, asDoc(enRow?.content)).blocks;
    settings = {
      cijfers: settings.cijfers,
      contact: { contactEmail: settings.contact.contactEmail, hours: en.contact.hours, countries: en.contact.countries },
      prijskaarten: en.prijskaarten,
    };
  }
  const live = await liveNumbers(locale);
  const tokens = {
    sites: live?.sites ?? "",
    plaatsingen: live?.plaatsingen ?? "",
    prijsSchrijven: live?.prijsSchrijven ?? "",
    prijsBlog: live?.prijsBlog || settings.cijfers.priceBlogFrom,
    prijsHomepage: live?.prijsHomepage || settings.cijfers.priceHomepageFrom,
    email: settings.contact.contactEmail,
    landen: settings.contact.countries,
    uren: settings.contact.hours,
  };
  return { settings: fillTokens(settings, tokens), tokens };
}

/** Is dit verzoek een voorbeeld vanuit de editor, door een admin? */
export async function isAdminPreview(searchParams: Record<string, string | string[] | undefined> | undefined) {
  if (searchParams?.cms !== "preview") return false;
  const session = await getServerSession(authOptions).catch(() => null);
  return session?.user.role === "admin";
}

/** Inhoud van een publieke pagina, met tokens ingevuld. Concept = null (niet tonen). */
export async function getPublicPage<S extends CmsSlug>(slug: S, preview = false, locale: Locale = "nl") {
  const def = pageDef(slug, locale);
  const [row, { tokens }] = await Promise.all([readRow(storedSlug(slug, locale)), getSiteSettings(locale)]);
  if (!preview && row?.status === "draft") return null;
  const doc = preview ? asDoc(row?.draft) ?? asDoc(row?.content) : asDoc(row?.content);
  const resolved = resolvePage(def, doc);
  return fillTokens(resolved, tokens);
}

/** Alleen de SEO-gegevens, voor generateMetadata. */
export async function getPageSeo(slug: CmsSlug, locale: Locale = "nl") {
  const row = await readRow(storedSlug(slug, locale));
  const { tokens } = await getSiteSettings(locale);
  return fillTokens(resolvePage(pageDef(slug, locale) as PageDef, asDoc(row?.content)).seo, tokens);
}

/** Staat de pagina in deze taal online (niet als concept offline gehaald)? Voor hreflang en sitemap. */
export async function isPagePublished(slug: CmsSlug, locale: Locale): Promise<boolean> {
  const row = await readRow(storedSlug(slug, locale));
  return row?.status !== "draft";
}

// ---------------------------------------------------------------- editor

export type EditorState = {
  slug: string;
  status: PageStatus;
  full: Resolved<Record<string, BlockDef>>;
  hasDraft: boolean;
  updatedAt: string | null;
  publishedAt: string | null;
};

export async function getEditorState(slug: string): Promise<EditorState | null> {
  const def = EDITOR_DEFS[slug];
  if (!def) return null;
  const row = await prisma.sitePage.findUnique({ where: { slug } });
  const doc = asDoc(row?.draft) ?? asDoc(row?.content);
  return {
    slug,
    status: row?.status === "draft" ? "draft" : "published",
    full: resolvePage(def, doc),
    hasDraft: Boolean(row?.draft),
    updatedAt: row?.updatedAt.toISOString() ?? null,
    publishedAt: row?.publishedAt?.toISOString() ?? null,
  };
}

export type PageListItem = {
  slug: string;
  title: string;
  path: string;
  status: PageStatus;
  hasDraft: boolean;
  customized: boolean;
  seo: Resolved<Record<string, BlockDef>>["seo"];
  updatedAt: string | null;
  updatedBy: string | null;
};

export async function listPages(): Promise<PageListItem[]> {
  const rows = await prisma.sitePage.findMany();
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  return Object.values(CMS_PAGES).map((def) => {
    const row = bySlug.get(def.slug);
    const live = asDoc(row?.content);
    return {
      slug: def.slug,
      title: def.title,
      path: def.path,
      status: row?.status === "draft" ? "draft" : "published",
      hasDraft: Boolean(row?.draft),
      customized: !isEmptyDoc(live),
      seo: resolvePage(def as PageDef, live).seo,
      updatedAt: row?.updatedAt.toISOString() ?? null,
      updatedBy: row?.updatedBy ?? null,
    };
  });
}

const json = (doc: PageDoc): Prisma.InputJsonValue => doc as Prisma.InputJsonValue;

/** Concept opslaan: de live pagina verandert niet. */
export async function saveDraft(slug: string, full: Resolved<Record<string, BlockDef>>, by: string) {
  const def = EDITOR_DEFS[slug];
  const draft = diffPage(def, resolvePage(def, diffPage(def, full)));
  await prisma.sitePage.upsert({
    where: { slug },
    create: { slug, draft: json(draft), updatedBy: by },
    update: { draft: json(draft), updatedBy: by },
  });
}

/** Publiceren: het concept wordt de live inhoud. */
export async function publish(slug: string, full: Resolved<Record<string, BlockDef>>, by: string) {
  const def = EDITOR_DEFS[slug];
  const content = diffPage(def, resolvePage(def, diffPage(def, full)));
  const data = { content: json(content), draft: Prisma.DbNull, updatedBy: by, publishedAt: new Date() };
  await prisma.sitePage.upsert({ where: { slug }, create: { slug, ...data }, update: data });
}

/** Concept weggooien: terug naar wat live staat. */
export async function discardDraft(slug: string) {
  await prisma.sitePage.updateMany({ where: { slug }, data: { draft: Prisma.DbNull } });
}

export async function setStatus(slug: string, status: PageStatus, by: string) {
  await prisma.sitePage.upsert({
    where: { slug },
    create: { slug, status, updatedBy: by },
    update: { status, updatedBy: by },
  });
}
