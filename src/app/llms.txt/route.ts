import { prisma } from "@/lib/prisma";
import { getNoindexEnabled } from "@/lib/siteSettings";
import { buildLlmsTxt } from "@/lib/llmsTxt";

// https://publito.nl/llms.txt (llmstxt.org): een korte, kloppende wegwijzer
// voor AI-assistenten, met alleen pagina's die ook in de sitemap staan. Net
// als de sitemap pas zichtbaar als de site voor zoekmachines openstaat.
export const dynamic = "force-dynamic";

export async function GET() {
  if (await getNoindexEnabled().catch(() => true)) {
    return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const text = await buildLlmsTxt(prisma);
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
