// Bezoekstatistiek zonder cookies: de publieke site stuurt kleine
// "seintjes" (paginabezoek, handeling, einde) naar /api/m; de server stuurt
// ze door naar de gezamenlijke statistiekapp van de eigenaar
// (offertes.kvinl.nl/statistiek, sitecode "publito"). Geen IP-adres, geen
// cookie; het bezoek-id leeft alleen in sessionStorage van de browser.
//
// Dit bestand controleert en schoont een seintje op, zodat er alleen
// bekende velden in het verwachte formaat doorgaan.

export const STAT_SITE = "publito";
export const STAT_DEFAULT_URL = "https://offertes.kvinl.nl/api/stat/m";
export const STAT_MAX_BYTES = 3 * 1024;

const UTM_KEYS = ["source", "medium", "campaign", "term", "content"] as const;
export const CLICK_IDS = ["gclid", "gbraid", "wbraid", "msclkid", "fbclid"] as const;

export type StatSignal = {
  w: string;
  s: string;
  p: string;
  t: "pv" | "ev" | "eind";
  i?: number;
  prev?: string;
  r?: string;
  rf?: string;
  u?: Partial<Record<(typeof UTM_KEYS)[number], string>>;
  ck?: (typeof CLICK_IDS)[number];
  sw?: number;
  n?: string;
  d?: number;
  sc?: number;
};

/** Pad zoals de app het wil: kleine letters, alleen a-z 0-9 - /. */
export function statPath(raw: string): string {
  let p = raw.split(/[?#]/)[0] ?? "";
  try {
    p = decodeURIComponent(p);
  } catch {
    // laat het pad zoals het is
  }
  p = p
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9/-]+/g, "-")
    .replace(/\/{2,}/g, "/")
    .slice(0, 200);
  return p.startsWith("/") ? p : `/${p}`;
}

const str = (v: unknown, max: number): string | undefined =>
  typeof v === "string" && v.length > 0 ? v.slice(0, max) : undefined;

const int = (v: unknown, min: number, max: number): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : undefined;

function host(v: unknown): string | undefined {
  const h = str(v, 253)?.toLowerCase();
  return h && /^[a-z0-9.-]+(:\d+)?$/.test(h) ? h : undefined;
}

function link(v: unknown): string | undefined {
  const s = str(v, 500);
  if (!s) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString().slice(0, 500) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Controleert een seintje uit de browser. Geeft null als het niet klopt;
 * anders een schone kopie met alleen bekende velden en sitecode "publito".
 */
export function cleanSignal(input: unknown): StatSignal | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const o = input as Record<string, unknown>;
  const t = o.t;
  if (t !== "pv" && t !== "ev" && t !== "eind") return null;
  if (typeof o.s !== "string" || !/^[a-z0-9]{8,16}$/.test(o.s)) return null;
  if (typeof o.p !== "string" || !o.p.startsWith("/")) return null;

  const out: StatSignal = { w: STAT_SITE, s: o.s, p: statPath(o.p), t };

  if (t === "pv") {
    const sw = int(o.sw, 0, 10000);
    // Zonder schermbreedte is het (vrijwel zeker) geen echte browser.
    if (!sw) return null;
    out.sw = sw;
    out.i = int(o.i, 1, 10000) ?? 1;
    if (typeof o.prev === "string" && o.prev.startsWith("/")) out.prev = statPath(o.prev);
    out.r = host(o.r) ?? "";
    const rf = link(o.rf);
    if (rf) out.rf = rf;
    if (o.u && typeof o.u === "object" && !Array.isArray(o.u)) {
      const u: StatSignal["u"] = {};
      for (const k of UTM_KEYS) {
        const v = str((o.u as Record<string, unknown>)[k], 100);
        if (v) u[k] = v;
      }
      if (Object.keys(u).length) out.u = u;
    }
    if (typeof o.ck === "string" && (CLICK_IDS as readonly string[]).includes(o.ck)) out.ck = o.ck as StatSignal["ck"];
  } else if (t === "ev") {
    if (typeof o.n !== "string" || !/^[a-z0-9-]{1,40}$/.test(o.n)) return null;
    out.n = o.n;
  } else {
    out.d = int(o.d, 0, 6 * 3600) ?? 0;
    out.sc = int(o.sc, 0, 100) ?? 0;
  }
  return out;
}
