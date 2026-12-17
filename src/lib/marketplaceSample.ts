import { prisma } from "@/lib/prisma";

/**
 * Drie echte sites uit de marktplaats voor de homepage, zonder domeinnaam
 * (die blijft achter de inlog: publiek tonen welke sites links verkopen is
 * een risico voor die sites). Zelfde filter als de marktplaats: actieve site
 * met een beschikbare, permanente bloglink. Liefst verschillende niches,
 * sterkste DR eerst. Leeg bij een databasefout of als er niets te koop is.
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
      }))
      .sort((a, b) => (b.dr ?? -1) - (a.dr ?? -1) || (b.traffic ?? -1) - (a.traffic ?? -1));
    // Eerst één per niche, daarna aanvullen.
    const picked: SampleSite[] = [];
    const seen = new Set<string>();
    for (const r of rows) {
      if (picked.length < limit && !seen.has(r.niche)) {
        picked.push(r);
        seen.add(r.niche);
      }
    }
    for (const r of rows) {
      if (picked.length < limit && !picked.includes(r)) picked.push(r);
    }
    return picked;
  } catch (err) {
    console.error("Homepage: voorbeeldsites lezen mislukt", err);
    return [];
  }
}
