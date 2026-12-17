import { prisma } from "@/lib/prisma";
import { customerTerms, priceForCustomer } from "@/lib/customerPricing";
import { linkStatus } from "@/lib/customerOrders";
import { isAwaitingContent } from "@/lib/awaitingContent";
import { itemPrice } from "@/lib/writingService";
import { SITE_URL } from "@/lib/i18n/locale";
import type { McpCaller } from "./apiKeys";

// Tools van de AI-koppeling (MCP). Alleen lezen: de marktplaats doorzoeken
// zoals de klant hem in zijn dashboard ziet (zelfde filter, zijn eigen
// prijzen) en zijn eigen bestellingen volgen. Bestellen gaat via de link
// naar het bestelscherm, zodat betalen altijd in het platform blijft.

type Json = Record<string, unknown>;
export type ToolResult = { data: Json } | { error: string };

export type ToolDef = {
  name: string;
  title: string;
  description: string;
  inputSchema: Json;
  run: (args: Json, caller: McpCaller) => Promise<ToolResult>;
};

export const appUrl = () => (process.env.NEXTAUTH_URL || SITE_URL).replace(/\/+$/, "");

const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const lower = (s: string) => s.toLocaleLowerCase("nl-NL");

type LinkType = "BLOG_POST" | "HOMEPAGE_LINK";
const linkType = (v: unknown): LinkType => (v === "homepage" ? "HOMEPAGE_LINK" : "BLOG_POST");

/** Alle beschikbare aanbiedingen van één soort, met de prijzen van deze klant. */
async function offers(type: LinkType, caller: McpCaller) {
  const [terms, sites] = await Promise.all([
    customerTerms(caller.companyId),
    prisma.website.findMany({
      where: { status: "ACTIVE" },
      include: {
        category: true,
        niches: { orderBy: { name: "asc" } },
        country: true,
        language: true,
        metrics: { orderBy: { fetchedAt: "desc" }, take: 1 },
        websiteProducts: { where: { isAvailable: true, product: { type } } },
      },
    }),
  ]);
  return sites.flatMap((site) =>
    site.websiteProducts.map((wp) => {
      const m = site.metrics[0];
      const price = priceForCustomer(wp.supplierPrice, wp.id, terms).price.toNumber();
      const config = wp.config as { maxLinks?: unknown };
      return {
        domain: site.domain,
        niches: [site.category, ...site.niches.filter((n) => n.id !== site.categoryId)].map((n) => n.name),
        country: site.country.code,
        countryName: site.country.name,
        language: site.language.name,
        dr: m?.domainRating ?? null,
        da: m?.domainAuthority ?? null,
        tf: m?.trustFlow ?? null,
        cf: m?.citationFlow ?? null,
        traffic: m?.organicTraffic ?? null,
        referringDomains: m?.referringDomains ?? null,
        metricsUpdated: m?.fetchedAt ? m.fetchedAt.toISOString().slice(0, 10) : null,
        price,
        periodic: wp.periodic,
        sponsored: site.sponsored,
        maxLinks: site.maxLinks ?? (typeof config.maxLinks === "number" ? config.maxLinks : null),
        exclusive: site.exclusive,
        description: site.description,
        exampleUrl: site.exampleUrl,
        orderUrl: `${appUrl()}/marketplace/${wp.id}`,
      };
    })
  );
}

type Offer = Awaited<ReturnType<typeof offers>>[number];

const publicOffer = (o: Offer, full = false) => ({
  domain: o.domain,
  niches: o.niches,
  country: o.country,
  language: o.language,
  dr: o.dr,
  da: o.da,
  trust_flow: o.tf,
  citation_flow: o.cf,
  organic_traffic_per_month: o.traffic,
  referring_domains: o.referringDomains,
  price_eur_excl_vat: o.price,
  duration: o.periodic ? "per year" : "permanent",
  sponsored_label: o.sponsored,
  ...(full
    ? {
        max_links: o.maxLinks,
        exclusive_to_publito: o.exclusive,
        description: o.description,
        example_article: o.exampleUrl,
        metrics_updated: o.metricsUpdated,
      }
    : {}),
  order_url: o.orderUrl,
});

const searchSites: ToolDef = {
  name: "search_sites",
  title: "Search the marketplace",
  description:
    "Search Publito's marketplace of vetted Dutch and Belgian websites for a blog link (an article with your link, usually permanent) or a homepage link (per year). Returns metrics (Ahrefs DR and organic traffic, Moz DA, Majestic TF/CF) and the price for this customer in euros excl. VAT. Ordering happens on order_url in the Publito platform. Use list_filters for valid niches and countries.",
  inputSchema: {
    type: "object",
    properties: {
      link_type: { type: "string", enum: ["blog", "homepage"], description: "Default: blog" },
      niche: { type: "string", description: "Niche name, e.g. Wonen, Lifestyle, Financieel (see list_filters)" },
      country: { type: "string", description: "Country code, e.g. NL or BE" },
      query: { type: "string", description: "Part of the domain name" },
      min_dr: { type: "number" },
      min_traffic: { type: "number", description: "Minimum organic traffic per month" },
      max_price: { type: "number", description: "Maximum price in euros excl. VAT" },
      duration: { type: "string", enum: ["permanent", "per year"] },
      sort: { type: "string", enum: ["dr", "traffic", "price_asc", "price_desc"], description: "Default: dr" },
      limit: { type: "number", description: "1–25, default 10" },
    },
    additionalProperties: false,
  },
  async run(args, caller) {
    const niche = str(args.niche);
    const country = str(args.country);
    const query = str(args.query);
    const minDr = num(args.min_dr);
    const minTraffic = num(args.min_traffic);
    const maxPrice = num(args.max_price);
    const duration = str(args.duration);
    const limit = Math.min(25, Math.max(1, Math.round(num(args.limit) ?? 10)));
    const all = await offers(linkType(args.link_type), caller);
    const hits = all.filter(
      (o) =>
        (!niche || o.niches.some((n) => lower(n) === lower(niche))) &&
        (!country || lower(o.country) === lower(country) || lower(o.countryName) === lower(country)) &&
        (!query || lower(o.domain).includes(lower(query))) &&
        (minDr === undefined || (o.dr ?? -1) >= minDr) &&
        (minTraffic === undefined || (o.traffic ?? -1) >= minTraffic) &&
        (maxPrice === undefined || o.price <= maxPrice) &&
        (!duration || (duration === "permanent" ? !o.periodic : o.periodic))
    );
    const sort = str(args.sort) ?? "dr";
    hits.sort((a, b) =>
      sort === "traffic"
        ? (b.traffic ?? -1) - (a.traffic ?? -1)
        : sort === "price_asc"
          ? a.price - b.price
          : sort === "price_desc"
            ? b.price - a.price
            : (b.dr ?? -1) - (a.dr ?? -1)
    );
    return { data: { total: hits.length, shown: Math.min(limit, hits.length), results: hits.slice(0, limit).map((o) => publicOffer(o)) } };
  },
};

const getSite: ToolDef = {
  name: "get_site",
  title: "Site details",
  description:
    "All details of one website in the Publito marketplace: metrics, the blog link and homepage link offers with this customer's price (euros excl. VAT), an example article and the order URL.",
  inputSchema: {
    type: "object",
    properties: { domain: { type: "string", description: "Domain name, e.g. example.nl" } },
    required: ["domain"],
    additionalProperties: false,
  },
  async run(args, caller) {
    const domain = str(args.domain)?.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
    if (!domain) return { error: "Geef een domeinnaam op." };
    const [blog, homepage] = await Promise.all([offers("BLOG_POST", caller), offers("HOMEPAGE_LINK", caller)]);
    const match = (o: Offer) => o.domain.toLowerCase().replace(/^www\./, "") === domain;
    const b = blog.filter(match);
    const h = homepage.filter(match);
    if (b.length + h.length === 0) return { error: `${domain} staat niet (of niet meer) in de marktplaats.` };
    return {
      data: {
        domain,
        blog_link: b.map((o) => publicOffer(o, true)),
        homepage_link: h.map((o) => publicOffer(o, true)),
      },
    };
  },
};

const listFilters: ToolDef = {
  name: "list_filters",
  title: "Filter values",
  description: "The niches, countries and languages that currently have sites in the Publito marketplace, with the number of sites per niche.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  async run(_args, caller) {
    const [blog, homepage] = await Promise.all([offers("BLOG_POST", caller), offers("HOMEPAGE_LINK", caller)]);
    const all = [...blog, ...homepage];
    // Per waarde het aantal verschillende sites.
    const tally = (pick: (o: Offer) => string[]) => {
      const m = new Map<string, Set<string>>();
      for (const o of all) for (const v of pick(o)) m.set(v, (m.get(v) ?? new Set<string>()).add(o.domain));
      return m;
    };
    const niches = tally((o) => o.niches);
    const countries = tally((o) => [o.country]);
    const languages = tally((o) => [o.language]);
    const list = (m: Map<string, Set<string>>) =>
      Array.from(m.entries())
        .map(([name, s]) => ({ name, sites: s.size }))
        .sort((a, b) => b.sites - a.sites || a.name.localeCompare(b.name));
    return { data: { niches: list(niches), countries: list(countries), languages: list(languages) } };
  },
};

type OrderState = "wacht" | "behandeling" | "ingepland" | "live" | "verloopt" | "verlopen" | "geannuleerd";

const listOrders: ToolDef = {
  name: "list_orders",
  title: "My orders",
  description:
    "The customer's own ordered links with their status (waiting for content, in progress, scheduled, live, expiring, expired, cancelled), the live URL once published, target URL, anchor text and price. Newest first.",
  inputSchema: {
    type: "object",
    properties: {
      status: {
        type: "string",
        enum: ["waiting", "in_progress", "scheduled", "live", "expiring", "expired", "cancelled"],
        description: "Only links in this status",
      },
      domain: { type: "string", description: "Only links on this site" },
      limit: { type: "number", description: "1–50, default 20" },
    },
    additionalProperties: false,
  },
  async run(args, caller) {
    const limit = Math.min(50, Math.max(1, Math.round(num(args.limit) ?? 20)));
    const domain = str(args.domain)?.toLowerCase();
    const wanted = str(args.status);
    const stageFor: Record<string, OrderState> = {
      waiting: "wacht",
      in_progress: "behandeling",
      scheduled: "ingepland",
      live: "live",
      expiring: "verloopt",
      expired: "verlopen",
      cancelled: "geannuleerd",
    };
    const items = await prisma.orderItem.findMany({
      where: {
        renewsOrderItemId: null,
        order: { customerId: caller.userId, status: { not: "NEW" } },
        ...(domain ? { websiteProduct: { website: { domain: { contains: domain } } } } : {}),
      },
      include: { order: true, placement: true, project: true, websiteProduct: { include: { website: true, product: true } } },
      orderBy: { order: { createdAt: "desc" } },
      take: 500,
    });
    const now = new Date();
    const rows = items
      .map((item) => {
        const status = linkStatus(
          {
            ...item,
            orderStatus: item.order.status,
            periodic: item.periodic,
            needsContent: isAwaitingContent(item, item.order.status, item.websiteProduct.product.type),
          },
          now,
          caller.locale
        );
        return { item, status };
      })
      .filter((r) => !wanted || r.status.stage === stageFor[wanted]);
    return {
      data: {
        total: rows.length,
        shown: Math.min(limit, rows.length),
        links: rows.slice(0, limit).map(({ item, status }) => ({
          order_number: item.order.orderNumber,
          ordered_at: (item.order.paidAt ?? item.order.createdAt).toISOString().slice(0, 10),
          site: item.websiteProduct.website.domain,
          link_type: item.websiteProduct.product.type === "HOMEPAGE_LINK" ? "homepage" : "blog",
          status: Object.keys(stageFor).find((k) => stageFor[k] === status.stage) ?? status.stage,
          status_label: status.label,
          status_detail: status.detail,
          target_url: item.targetUrl,
          anchor_text: item.anchorText,
          live_url: item.placement?.liveUrl ?? null,
          live_since: item.placement?.publishedAt ? item.placement.publishedAt.toISOString().slice(0, 10) : null,
          expires: item.placement?.expiresAt ? item.placement.expiresAt.toISOString().slice(0, 10) : null,
          project: item.project?.name ?? null,
          price_eur_excl_vat: itemPrice(item).toNumber(),
          order_page: `${appUrl()}/dashboard/orders/${item.orderId}`,
        })),
      },
    };
  },
};

export const MCP_TOOLS: ToolDef[] = [searchSites, getSite, listFilters, listOrders];
