import { INDEXNOW_KEY } from "@/lib/indexNow";

// Het IndexNow-sleutelbestand (https://publito.nl/<sleutel>.txt): bewijst
// dat de meldingen van src/lib/indexNow.ts van deze site komen. Openbaar
// van opzet; de mapnaam moet gelijk blijven aan INDEXNOW_KEY.
export function GET() {
  return new Response(INDEXNOW_KEY, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" },
  });
}
