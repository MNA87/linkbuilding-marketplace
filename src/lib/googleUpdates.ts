import { prisma } from "@/lib/prisma";
import type { Locale } from "@/lib/i18n/locale";

// Google's ranking-updates voor publito.nl/google-updates.
//
// Bron: Google's Search Status Dashboard (status.search.google.com). Het
// openbare bestand incidents.json bevat alleen de laatste 12 maanden; elk uur
// halen we het op en werken we nieuwe updates en het einde van het uitrollen
// bij. Oudere updates staan hieronder (HISTORY, overgenomen van de
// geschiedenispagina van dat dashboard op 16 dec 2026: naam, startdatum en
// duur). Zo groeit onze lijst door, ook als Google oude updates eruit haalt.

export const STATUS_URL = "https://status.search.google.com";
const INCIDENTS_URL = `${STATUS_URL}/incidents.json`;
const UA = "PublitoGoogleUpdates/1.0 (+https://publito.nl)";

export const UPDATE_KINDS = [
  "core",
  "spam",
  "link-spam",
  "helpful-content",
  "reviews",
  "discover",
  "page-experience",
  "issue",
  "other",
] as const;
export type UpdateKind = (typeof UPDATE_KINDS)[number];

/** De soort update, afgeleid van Google's naam. */
export function kindOf(name: string): UpdateKind {
  const n = name.toLowerCase();
  if (/link spam/.test(n)) return "link-spam";
  if (/spam/.test(n)) return "spam";
  if (/core update/.test(n)) return "core";
  if (/helpful content/.test(n)) return "helpful-content";
  if (/review/.test(n)) return "reviews";
  if (/discover/.test(n)) return "discover";
  if (/page experience/.test(n)) return "page-experience";
  if (/issue|incident|experiencing/.test(n)) return "issue";
  return "other";
}

const MONTHS_EN = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTHS_NL = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const KIND_NL: Partial<Record<UpdateKind, string>> = {
  core: "Core-update",
  spam: "Spam-update",
  "link-spam": "Linkspam-update",
  "helpful-content": "Helpful content-update",
  reviews: "Reviews-update",
  discover: "Discover-update",
};

/**
 * De naam zoals we hem tonen. Nederlands: "December 2026 core update" →
 * "Core-update december 2026"; namen die niet in dat patroon passen blijven
 * zoals Google ze noemt. Engels: Google's eigen naam.
 */
export function displayName(name: string, locale: Locale): string {
  const clean = name.trim().replace(/\.$/, "");
  if (locale === "en") return clean;
  const m = clean.match(/^([A-Za-z]+) (\d{4}) (.+)$/);
  if (m) {
    const month = MONTHS_EN.indexOf(m[1].toLowerCase());
    const kind = kindOf(clean);
    if (month >= 0) {
      const label = /product reviews/i.test(m[3]) ? "Productreviews-update" : KIND_NL[kind];
      if (label) return `${label} ${MONTHS_NL[month]} ${m[2]}`;
    }
  }
  if (/ongoing issue|experiencing/i.test(clean)) return "Storing in de ranking";
  if (/^page experience update for desktop$/i.test(clean)) return "Page experience-update voor desktop";
  return clean;
}

/** Tekst → adresdeel: "Core-update december 2026" → "core-update-december-2026". */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Het adres van de pagina van een update, per taal: Nederlands naar de
 * Nederlandse naam ("core-update-december-2026"), Engels naar Google's naam
 * ("december-2026-core-update"). Storingen krijgen geen eigen pagina.
 */
export function updateSlug(name: string, kind: UpdateKind, locale: Locale): string | null {
  if (kind === "issue") return null;
  return slugify(displayName(name, locale)) || null;
}

/** Nog zoekwaarde: een update van de afgelopen 12 maanden, of met een eigen uitleg. */
export function isIndexable(u: { kind: UpdateKind; startedAt: Date; note: string | null }, now = new Date()): boolean {
  if (u.kind === "issue") return false;
  return Boolean(u.note?.trim()) || now.getTime() - u.startedAt.getTime() < 365 * 86_400_000;
}

/**
 * De naam midden in een zin: Nederlands met een kleine letter ("de
 * core-update december 2026"), Engels zoals Google hem noemt.
 */
export function nameInSentence(name: string, locale: Locale): string {
  return locale === "nl" && name ? name.charAt(0).toLowerCase() + name.slice(1) : name;
}

/** Duur van het uitrollen in hele dagen (minstens 1), of null als hij nog bezig is. */
export function durationDays(startedAt: Date, endedAt: Date | null): number | null {
  if (!endedAt) return null;
  return Math.max(1, Math.round((endedAt.getTime() - startedAt.getTime()) / 86_400_000));
}

// [incident-id, Google's naam, start, einde] — start om 12:00 UTC waar alleen
// de dag bekend is; einde = start + de duur die het dashboard noemde.
const HISTORY: [string, string, string, string | null][] = [
  ["zDCQR5mxLU3ZrQeQvwqN", "Page experience update for desktop", "2022-02-22T12:00Z", "2022-03-03T12:00Z"],
  ["iYWoNu4QXRsQUrzxrbLv", "March 2022 product reviews update", "2022-03-23T12:00Z", "2022-04-06T12:00Z"],
  ["GHwLLtDS64a7nDng8xhD", "May 2022 core update", "2022-05-25T12:00Z", "2022-06-09T12:00Z"],
  ["Xiid524od7fpCak86sNS", "July 2022 product reviews update", "2022-07-27T12:00Z", "2022-08-02T12:00Z"],
  ["sbKc4YSptrSxcUZFDKwU", "August 2022 helpful content update", "2022-08-25T12:00Z", "2022-09-09T12:00Z"],
  ["Y2Cg5k2xLJvfNqR58kEt", "September 2022 core update", "2022-09-12T12:00Z", "2022-09-26T12:00Z"],
  ["ZYwuBXDhkwaoop2V5epM", "September 2022 product reviews update", "2022-09-20T12:00Z", "2022-09-26T12:00Z"],
  ["SAeYuxVSo39HHotQNXHr", "October 2022 spam update", "2022-10-19T12:00Z", "2022-10-21T12:00Z"],
  ["XMdX5PmbMvKW4fv3CRvn", "December 2022 helpful content update", "2022-12-05T12:00Z", "2023-01-12T12:00Z"],
  ["CxXUEK28vCKqkNocPhKR", "December 2022 link spam update", "2022-12-14T12:00Z", "2023-01-12T12:00Z"],
  ["NDjZ11MEUJb5i62hy5aN", "February 2023 product reviews update", "2023-02-21T12:00Z", "2023-03-07T12:00Z"],
  ["Cou8Tr74r7EXNthuEsaG", "March 2023 core update", "2023-03-15T12:00Z", "2023-03-28T19:00Z"],
  ["5XRfC46rorevFt8yN8iR", "April 2023 reviews update", "2023-04-12T12:00Z", "2023-04-25T14:00Z"],
  ["nBtYtBeex4GYBbdDS2LX", "August 2023 core update", "2023-08-22T12:00Z", "2023-09-07T15:00Z"],
  ["53diuQvcEsgzqXTPBb8p", "September 2023 helpful content update", "2023-09-14T12:00Z", "2023-09-27T23:00Z"],
  ["NzcEhGMDhbQEdXCS35xL", "October 2023 spam update", "2023-10-04T12:00Z", "2023-10-20T00:00Z"],
  ["fCUAy6TvbDMkkLAGcwkj", "Ranking is experiencing an ongoing issue", "2023-10-05T12:00Z", "2023-10-31T12:00Z"],
  ["VKyoS53ULWzSp8BoDxqk", "October 2023 core update", "2023-10-05T12:00Z", "2023-10-19T11:00Z"],
  ["WtY1CQgfqrr2cjxKbyUk", "November 2023 core update", "2023-11-02T12:00Z", "2023-11-28T09:00Z"],
  ["VqRTcmyQCwfpuYeaVNfn", "November 2023 reviews update", "2023-11-08T12:00Z", "2023-12-07T12:00Z"],
  ["1jW2F89qC2NxJBWGiKxE", "March 2024 core update", "2024-03-05T12:00Z", "2024-04-19T12:00Z"],
  ["iXz2PJfodvyjaVUeqxZE", "March 2024 spam update", "2024-03-05T12:00Z", "2024-03-20T09:00Z"],
  ["QdUeCQx3LRVbzQ3E7FiD", "June 2024 spam update", "2024-06-20T12:00Z", "2024-06-27T13:00Z"],
  ["gVx6b2o78zke7GrMidGy", "August 2024 core update", "2024-08-15T12:00Z", "2024-09-03T16:00Z"],
  ["42XCLGtpuCZkzqe4dc6S", "Ranking is experiencing an ongoing issue", "2024-08-15T12:00Z", "2024-08-19T23:00Z"],
  ["G7rp11wqTaTGn6JjiPF3", "November 2024 core update", "2024-11-11T12:00Z", "2024-12-05T01:00Z"],
  ["V9nDKuo6nWKh2ThBALgA", "December 2024 core update", "2024-12-12T12:00Z", "2024-12-18T16:00Z"],
  ["UUq2WSouY7PhSm8zvtD1", "December 2024 spam update", "2024-12-19T12:00Z", "2024-12-26T14:00Z"],
  ["zpmwuSwifjDjfrVdaZUx", "March 2025 core update", "2025-03-13T12:00Z", "2025-03-27T09:00Z"],
  ["riq1AuqETW46NfBCe5NT", "June 2025 core update", "2025-06-30T12:00Z", "2025-07-17T06:00Z"],
  ["a7Aainy6E9rZsmfq82xt", "August 2025 spam update", "2025-08-26T12:00Z", "2025-09-22T03:00Z"],
  ["DsirqJ1gpPRgVQeccPRv", "December 2025 core update", "2025-12-11T12:00Z", "2025-12-29T14:00Z"],
  ["mYbNTqV1ytDc2fA8hUz4", "February 2026 Discover update", "2026-02-05T12:00Z", "2026-02-27T05:00Z"],
  ["VbnSXAH4SmEcxPtx4YSD", "March 2026 spam update", "2026-03-24T12:00Z", "2026-03-25T07:30Z"],
  ["7eTbAa2jWdToLkraZj5y", "March 2026 core update", "2026-03-27T12:00Z", "2026-04-08T16:00Z"],
  ["wdAXJk6LRRihEjpzEeWE", "May 2026 core update", "2026-05-21T12:00Z", "2026-06-02T09:00Z"],
  ["YUX1peHev5a4fkxLDiUQ", "June 2026 spam update", "2026-06-24T12:00Z", "2026-06-26T13:00Z"],
  ["LEubPCm2octf2uMqCFKE", "August 2026 spam update", "2026-08-18T12:00Z", "2026-08-21T04:00Z"],
  ["XhUDXP7A67iHCD2kmbVu", "September 2026 spam update", "2026-09-24T12:00Z", "2026-10-08T04:00Z"],
  ["WLxcJyC6jMWMfryxsKMc", "November 2026 core update", "2026-11-10T12:00Z", "2026-11-24T08:00Z"],
  ["AXrqxXXdtSjj3672ux7X", "December 2026 core update", "2026-11-24T12:00Z", null],
  ["heo3hA3QQ3rnMjqxFW5z", "December 2026 spam update", "2026-12-08T12:00Z", "2026-12-09T16:00Z"],
];

type Incident = {
  id: string;
  external_desc?: string;
  begin?: string;
  end?: string | null;
  service_name?: string;
  updates?: { when?: string; text?: string }[];
};

const PREANNOUNCED = /^\s*pre-?announced\b/i;
const RELEASED = /^\s*(released|began|started|we (have )?(released|started|began))\b|\brollout (has|is) (started|begun|underway)\b/i;

export type RankingIncident = { id: string; name: string; startedAt: Date; endedAt: Date | null; announcedOnly: boolean };

/**
 * Updates uit incidents.json: alleen de dienst "Ranking" en met een naam en
 * start. Google kondigt een update soms vooraf aan ("Preannounced the …
 * update … scheduled to be released in …"): dan is "begin" de aankondiging,
 * niet de start. Zo'n update is announcedOnly tot er een bericht "Released …"
 * bij komt; de starttijd is dan dat bericht.
 */
export function rankingIncidents(data: unknown): RankingIncident[] {
  if (!Array.isArray(data)) return [];
  return (data as Incident[])
    .filter((i) => i && i.service_name === "Ranking" && i.id && i.external_desc && i.begin)
    .map((i) => {
      const notes = (Array.isArray(i.updates) ? i.updates : [])
        .filter((u) => u && typeof u.text === "string" && u.when)
        .sort((a, b) => String(a.when).localeCompare(String(b.when)));
      const preannounced = notes.some((u) => PREANNOUNCED.test(u.text!));
      const released = notes.find((u) => RELEASED.test(u.text!));
      const begin = new Date(i.begin!);
      const releasedAt = released ? new Date(released.when!) : null;
      return {
        id: i.id,
        name: i.external_desc!.trim().replace(/\.$/, ""),
        startedAt: preannounced && releasedAt && !Number.isNaN(releasedAt.getTime()) ? releasedAt : begin,
        endedAt: i.end ? new Date(i.end) : null,
        announcedOnly: preannounced && !releasedAt && !i.end,
      };
    })
    .filter((i) => !Number.isNaN(i.startedAt.getTime()));
}

/**
 * Geschiedenis aanvullen en het dashboard bijwerken. Geeft de nieuw gevonden
 * updates terug (later: melding per mail). Eigen uitleg en "verbergen" uit
 * Admin blijven staan.
 */
export async function syncGoogleUpdates(fetchImpl: typeof fetch = fetch): Promise<{ added: string[]; updated: number }> {
  await prisma.googleUpdate.createMany({
    data: HISTORY.map(([id, name, start, end]) => ({
      id,
      name,
      kind: kindOf(name),
      startedAt: new Date(start),
      endedAt: end ? new Date(end) : null,
    })),
    skipDuplicates: true,
  });

  const res = await fetchImpl(INCIDENTS_URL, { headers: { "User-Agent": UA, Accept: "application/json" }, cache: "no-store" });
  if (!res.ok) throw new Error(`Google Search Status: HTTP ${res.status}`);
  const incidents = rankingIncidents(await res.json());

  const existing = new Map(
    (await prisma.googleUpdate.findMany({ where: { id: { in: incidents.map((i) => i.id) } } })).map((u) => [u.id, u])
  );
  const added: string[] = [];
  let updated = 0;
  for (const i of incidents) {
    const old = existing.get(i.id);
    if (!old) {
      await prisma.googleUpdate.create({ data: { ...i, kind: kindOf(i.name) } });
      added.push(i.name);
    } else if (
      old.name !== i.name ||
      old.startedAt.getTime() !== i.startedAt.getTime() ||
      (old.endedAt?.getTime() ?? null) !== (i.endedAt?.getTime() ?? null) ||
      old.announcedOnly !== i.announcedOnly
    ) {
      // Van aangekondigd naar gestart: dan pas gaat de mail naar de abonnees.
      const started = old.announcedOnly && !i.announcedOnly;
      await prisma.googleUpdate.update({
        where: { id: i.id },
        data: {
          name: i.name,
          kind: kindOf(i.name),
          startedAt: i.startedAt,
          endedAt: i.endedAt,
          announcedOnly: i.announcedOnly,
          ...(started ? { notifiedAt: null } : {}),
        },
      });
      updated++;
    }
  }
  return { added, updated };
}

export type PublicGoogleUpdate = {
  id: string;
  name: string;
  /** Google's eigen (Engelse) naam. */
  googleName: string;
  kind: UpdateKind;
  /** Bij een aangekondigde update: de datum van de aankondiging. */
  startedAt: Date;
  endedAt: Date | null;
  /** Alleen aangekondigd, nog niet begonnen. */
  announced: boolean;
  updatedAt: Date;
  note: string | null;
  url: string;
  /** Adres van de eigen pagina in deze taal (null = geen pagina, zoals bij storingen). */
  slug: string | null;
  /** Adres van de eigen pagina in de andere taal. */
  otherSlug: string | null;
};

/** Alle zichtbare updates, nieuwste eerst. Leeg (geen fout) als de tabel er nog niet is. */
export async function listGoogleUpdates(locale: Locale): Promise<PublicGoogleUpdate[]> {
  const rows = await prisma.googleUpdate
    .findMany({ where: { hidden: false }, orderBy: { startedAt: "desc" } })
    .catch(() => []);
  return rows.map((r) => {
    const kind = (UPDATE_KINDS as readonly string[]).includes(r.kind) ? (r.kind as UpdateKind) : "other";
    return {
      id: r.id,
      name: displayName(r.name, locale),
      googleName: r.name,
      kind,
      startedAt: r.startedAt,
      endedAt: r.endedAt,
      announced: r.announcedOnly,
      updatedAt: r.updatedAt,
      note: (locale === "en" ? r.noteEn : r.noteNl) || null,
      url: `${STATUS_URL}/incidents/${r.id}`,
      slug: updateSlug(r.name, kind, locale),
      otherSlug: updateSlug(r.name, kind, locale === "en" ? "nl" : "en"),
    };
  });
}
