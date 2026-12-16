import { prisma } from "@/lib/prisma";
import { getApiKey } from "@/lib/apiCredentials";

// Enormail (nieuwsbrief, api.enormail.eu) houdt de lijst van de
// Google-update-mail gelijk aan die van Publito, in beide richtingen:
//
// - bevestigd bij Publito          → contact op de Enormail-lijst
// - afgemeld via Publito           → ook afgemeld in Enormail
// - afgemeld of bounce in Enormail → Publito stopt de mails ook
//
// Enormail kent geen webhooks, dus die laatste richting gaat met een ronde
// per uur (syncEnormail, src/lib/scheduledJobs.ts). De dubbele bevestiging
// blijft bij Publito: Enormail krijgt alleen bevestigde adressen.
//
// API: https://developer.enormail.eu, Basic-auth met de sleutel als
// gebruikersnaam; formulier-velden; hooguit 5 verzoeken per seconde.

const BASE = "https://api.enormail.eu/api/1.0";
const PAUSE = 250;
const PUSH_PER_RUN = 40;
const MAX_PAGES = 40;

export type EnormailList = { id: string; title: string };

export class EnormailError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "EnormailError";
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function form(data: Record<string, string>): string {
  return new URLSearchParams(data).toString();
}

async function call(key: string, method: "GET" | "POST", path: string, data: Record<string, string> = {}): Promise<unknown> {
  const query = method === "GET" && Object.keys(data).length ? `?${form(data)}` : "";
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}${path}${query}`, {
      method,
      headers: {
        Authorization: `Basic ${Buffer.from(`${key}:x`).toString("base64")}`,
        Accept: "application/json",
        ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      },
      body: method === "POST" ? form(data) : undefined,
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 429 && attempt < 3) {
      await sleep(1500);
      continue;
    }
    const text = await res.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!res.ok) throw new EnormailError(errorText(res.status, body), res.status);
    return body;
  }
}

function errorText(status: number, body: unknown): string {
  if (status === 401 || status === 403) return "Enormail weigert de API-sleutel.";
  const msg =
    body && typeof body === "object"
      ? String((body as Record<string, unknown>).message ?? (body as Record<string, unknown>).error ?? "")
      : typeof body === "string"
        ? body.slice(0, 160)
        : "";
  return `Enormail gaf een fout (${status})${msg ? `: ${msg}` : ""}.`;
}

/** Alle objecten in een antwoord (Enormail verpakt lijsten niet altijd hetzelfde). */
function objects(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap((v) => (v && typeof v === "object" && !Array.isArray(v) ? [v as Record<string, unknown>] : objects(v)));
  if (value && typeof value === "object") {
    const rec = value as Record<string, unknown>;
    const nested = Object.values(rec).filter((v) => Array.isArray(v) || (v && typeof v === "object"));
    const fromNested = nested.flatMap(objects);
    return fromNested.length ? fromNested : [rec];
  }
  return [];
}

export function parseLists(body: unknown): EnormailList[] {
  return objects(body)
    .map((o) => ({ id: String(o.listid ?? o.list_id ?? o.id ?? ""), title: String(o.title ?? o.name ?? "") }))
    .filter((l) => l.id);
}

export function parseEmails(body: unknown): string[] {
  return objects(body)
    .map((o) => (typeof o.email === "string" ? o.email.trim().toLowerCase() : ""))
    .filter(Boolean);
}

export async function enormailKey(): Promise<string | null> {
  return getApiKey("enormail");
}

export async function fetchLists(key: string): Promise<EnormailList[]> {
  const all: EnormailList[] = [];
  for (let page = 1; page <= 10; page++) {
    const lists = parseLists(await call(key, "GET", "/lists.json", { page: String(page) }));
    const fresh = lists.filter((l) => !all.some((a) => a.id === l.id));
    all.push(...fresh);
    if (!fresh.length || lists.length < 20) break;
    await sleep(PAUSE);
  }
  return all;
}

/**
 * Een nieuwe lijst aanmaken (zonder Enormail's eigen meldingsmail per
 * aanmelding). Geeft de nieuwe lijst terug; staat het ID niet in het
 * antwoord, dan zoeken we hem op naam op.
 */
export async function createList(key: string, title: string): Promise<EnormailList> {
  const body = await call(key, "POST", "/lists.json", { title, notify_on_subscribe: "0" });
  const made = parseLists(body).find((l) => l.id);
  if (made) return { id: made.id, title: made.title || title };
  await sleep(PAUSE);
  const found = (await fetchLists(key)).filter((l) => l.title === title).pop();
  if (!found) throw new EnormailError("Enormail heeft de lijst niet aangemaakt.", 500);
  return found;
}

async function setError(message: string) {
  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, enormailError: message }, update: { enormailError: message } });
}

async function settings() {
  return prisma.siteSettings.findUnique({ where: { id: 1 }, select: { enormailListId: true } });
}

/** Zet één abonnee op de lijst (bevestigd) of meldt hem af (afgemeld). */
async function pushOne(key: string, listId: string, sub: { id: string; email: string; confirmedAt: Date | null; unsubscribedAt: Date | null; enormailAt: Date | null }) {
  if (sub.unsubscribedAt) {
    if (!sub.enormailAt) return;
    await call(key, "POST", `/contacts/${encodeURIComponent(listId)}/unsubscribe.json`, { email: sub.email });
    await prisma.updateSubscriber.update({ where: { id: sub.id }, data: { enormailAt: null } });
    return;
  }
  if (!sub.confirmedAt || sub.enormailAt) return;
  await call(key, "POST", `/contacts/${encodeURIComponent(listId)}.json`, { name: "", email: sub.email });
  await prisma.updateSubscriber.update({ where: { id: sub.id }, data: { enormailAt: new Date() } });
}

/**
 * Direct na bevestigen of afmelden: dezelfde wijziging meteen in Enormail.
 * Lukt het niet, dan probeert de ronde van het hele uur het opnieuw.
 */
export async function pushSubscriber(id: string): Promise<void> {
  try {
    const [key, s] = await Promise.all([enormailKey(), settings()]);
    if (!key || !s?.enormailListId) return;
    const sub = await prisma.updateSubscriber.findUnique({ where: { id } });
    if (sub) await pushOne(key, s.enormailListId, sub);
  } catch (e) {
    console.error("Enormail:", e instanceof Error ? e.message : e);
  }
}

export type SyncResult = { added: number; removed: number; stopped: number } | null;

/**
 * De ronde van het hele uur. Eerst wat Publito nog moet doorgeven (nieuwe
 * bevestigingen en afmeldingen, ook als een eerdere poging mislukte), dan de
 * afmeldingen en bounces uit Enormail ophalen en die bij Publito stoppen.
 * Doet niets zonder sleutel of gekozen lijst.
 */
export async function syncEnormail(): Promise<SyncResult> {
  const [key, s] = await Promise.all([enormailKey(), settings()]);
  if (!key || !s?.enormailListId) return null;
  const listId = s.enormailListId;
  try {
    const todo = await prisma.updateSubscriber.findMany({
      where: {
        OR: [
          { confirmedAt: { not: null }, unsubscribedAt: null, enormailAt: null },
          { unsubscribedAt: { not: null }, enormailAt: { not: null } },
        ],
      },
      orderBy: { confirmedAt: "asc" },
      take: PUSH_PER_RUN,
    });
    let added = 0;
    let removed = 0;
    const failed: string[] = [];
    for (const sub of todo) {
      try {
        await pushOne(key, listId, sub);
        if (sub.unsubscribedAt) removed++;
        else added++;
      } catch (e) {
        // Sleutel of lijst fout: hele ronde stoppen. Anders (bv. een adres
        // dat zich in Enormail ooit afmeldde) alleen dit adres overslaan;
        // het volgende uur volgt een nieuwe poging.
        if (!(e instanceof EnormailError) || e.status === 401 || e.status === 403 || e.status === 404) throw e;
        failed.push(`${sub.email}: ${e.message}`);
      }
      await sleep(PAUSE);
    }

    // Afgemeld of gebounced in Enormail: bij Publito ook stoppen. Alleen voor
    // wie Publito zelf op de lijst zette (enormailAt), zodat iemand die zich
    // later opnieuw bij Publito aanmeldt niet meteen weer wordt afgemeld.
    const gone = new Set<string>();
    for (const state of ["unsubscribed", "bounced"] as const) {
      for (let page = 1; page <= MAX_PAGES; page++) {
        const emails = parseEmails(await call(key, "GET", `/contacts/${encodeURIComponent(listId)}/${state}.json`, { page: String(page), pagesize: "250" }));
        const before = gone.size;
        emails.forEach((e) => gone.add(e));
        await sleep(PAUSE);
        // Klaar bij een lege pagina of een pagina zonder nieuwe adressen.
        if (gone.size === before) break;
      }
    }
    let stopped = 0;
    if (gone.size) {
      const now = new Date();
      const res = await prisma.updateSubscriber.updateMany({
        where: { email: { in: Array.from(gone) }, unsubscribedAt: null, enormailAt: { not: null } },
        data: { unsubscribedAt: now, enormailAt: null },
      });
      stopped = res.count;
    }
    const error = failed.length ? `${failed.length} adres(sen) niet doorgegeven. ${failed.slice(0, 3).join(" · ")}` : "";
    await prisma.siteSettings.update({ where: { id: 1 }, data: { enormailSyncedAt: new Date(), enormailError: error } });
    return { added, removed, stopped };
  } catch (e) {
    await setError(e instanceof Error ? e.message : "Onbekende fout bij Enormail.");
    throw e;
  }
}

export async function enormailStatus() {
  const [key, s, synced, waiting] = await Promise.all([
    enormailKey(),
    prisma.siteSettings.findUnique({
      where: { id: 1 },
      select: { enormailListId: true, enormailListName: true, enormailSyncedAt: true, enormailError: true },
    }),
    prisma.updateSubscriber.count({ where: { enormailAt: { not: null }, unsubscribedAt: null } }),
    prisma.updateSubscriber.count({ where: { confirmedAt: { not: null }, unsubscribedAt: null, enormailAt: null } }),
  ]);
  return {
    hasKey: Boolean(key),
    listId: s?.enormailListId ?? "",
    listName: s?.enormailListName ?? "",
    syncedAt: s?.enormailSyncedAt ?? null,
    error: s?.enormailError ?? "",
    synced,
    waiting,
  };
}
