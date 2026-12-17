import { prisma } from "@/lib/prisma";

/**
 * Drie echte sites uit de marktplaats voor de homepage, zonder domeinnaam
 * (die blijft achter de inlog: publiek tonen welke sites links verkopen is
 * een risico voor die sites). Zelfde filter als de marktplaats: actieve site
 * met een beschikbare, permanente bloglink. Alleen sites met echte bezoekers
 * (minstens MIN_TRAFFIC per maand), meeste bezoekers eerst, liefst
 * verschillende niches. Leeg bij een databasefout of als er niets te koop is.
 */
export type SampleSite = {
  niche: string;
  countryCode: string;
  tld: string;
  dr: number | null;
  traffic: number | null;
  price: number;
};

export async function getMarketplaceSample(limit = 3): Promise<SampleSite[]> {
  try {
    const sites = await prisma.website.findMany({
      where: {
        status: "ACTIVE",
        websiteProducts: { some: { isAvailable: true, periodic: false, product: { type: "BLOG_POST" } } },
      },
      select: {
        domain: true,
        category: { select: { name: true } },
        country: { select: { code: true } },
        metrics: { orderBy: { fetchedAt: "desc" }, take: 1, select: { domainRating: true, organicTraffic: true } },
        websiteProducts: {
          where: { isAvailable: true, periodic: false, product: { type: "BLOG_POST" } },
          orderBy: { supplierPrice: "asc" },
          take: 1,
          select: { supplierPrice: true },
        },
      },
    });
    const rows: SampleSite[] = sites
      .filter((s) => s.websiteProducts.length > 0)
      .map((s) => ({
        niche: s.category.name,
        countryCode: s.country.code,
        tld: s.domain.includes(".") ? s.domain.slice(s.domain.lastIndexOf(".") + 1) : "",
        dr: s.metrics[0]?.domainRating ?? null,
        traffic: s.metrics[0]?.organicTraffic ?? null,
        price: Number(s.websiteProducts[0].supplierPrice),
      }));
    return pickSample(rows, limit);
  } catch (err) {
    console.error("Homepage: voorbeeldsites lezen mislukt", err);
    return [];
  }
}

/** Ondergrens voor de voorbeeldsites: een hoge DR met nauwelijks bezoekers oogt als een linknetwerk. */
export const MIN_TRAFFIC = 500;

/** Meeste bezoekers eerst (bij gelijkspel hoogste DR), eerst één per niche, daarna aanvullen. */
export function pickSample(rows: SampleSite[], limit = 3, minTraffic = MIN_TRAFFIC): SampleSite[] {
  const sorted = rows
    .filter((r) => (r.traffic ?? 0) >= minTraffic)
    .sort((a, b) => (b.traffic ?? 0) - (a.traffic ?? 0) || (b.dr ?? -1) - (a.dr ?? -1));
  const picked: SampleSite[] = [];
  const seen = new Set<string>();
  for (const r of sorted) {
    if (picked.length < limit && !seen.has(r.niche)) {
      picked.push(r);
      seen.add(r.niche);
    }
  }
  for (const r of sorted) {
    if (picked.length < limit && !picked.includes(r)) picked.push(r);
  }
  return picked;
}
