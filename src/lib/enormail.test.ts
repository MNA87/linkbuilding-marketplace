import { beforeEach, describe, expect, it, vi } from "vitest";

type Sub = { id: string; email: string; confirmedAt: Date | null; unsubscribedAt: Date | null; enormailAt: Date | null };
const db = vi.hoisted(() => ({ subs: [] as Sub[], settings: { enormailListId: "L1", enormailError: "", enormailSyncedAt: null as Date | null } }));

vi.mock("@/lib/apiCredentials", () => ({ getApiKey: vi.fn(async () => "sleutel") }));
vi.mock("@/lib/prisma", () => {
  const match = (s: Sub, where: Record<string, unknown>): boolean =>
    Object.entries(where).every(([k, v]) => {
      if (k === "OR") return (v as Record<string, unknown>[]).some((w) => match(s, w));
      const val = (s as Record<string, unknown>)[k];
      if (v === null) return val === null;
      if (v && typeof v === "object" && "not" in v) return val !== null;
      if (v && typeof v === "object" && "in" in v) return (v as { in: unknown[] }).in.includes(val);
      return val === v;
    });
  return {
    prisma: {
      siteSettings: {
        findUnique: async () => db.settings,
        update: async ({ data }: { data: object }) => Object.assign(db.settings, data),
        upsert: async ({ update }: { update: object }) => Object.assign(db.settings, update),
      },
      updateSubscriber: {
        findMany: async ({ where }: { where: Record<string, unknown> }) => db.subs.filter((s) => match(s, where)),
        findUnique: async ({ where }: { where: { id: string } }) => db.subs.find((s) => s.id === where.id) ?? null,
        update: async ({ where, data }: { where: { id: string }; data: object }) => Object.assign(db.subs.find((s) => s.id === where.id)!, data),
        updateMany: async ({ where, data }: { where: Record<string, unknown>; data: object }) => {
          const hit = db.subs.filter((s) => match(s, where));
          hit.forEach((s) => Object.assign(s, data));
          return { count: hit.length };
        },
      },
    },
  };
});

import { parseEmails, parseLists, syncEnormail } from "./enormail";

const calls: string[] = [];
function fakeEnormail(unsubscribed: string[], failAdd: string[] = []) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const u = new URL(url);
      const body = typeof init.body === "string" ? new URLSearchParams(init.body) : null;
      calls.push(`${init.method} ${u.pathname}${body ? ` ${body.get("email")}` : ""}`);
      if (u.pathname.endsWith("/unsubscribed.json"))
        return new Response(JSON.stringify(u.searchParams.get("page") === "1" ? unsubscribed.map((email) => ({ email })) : []));
      if (u.pathname.endsWith("/bounced.json")) return new Response("[]");
      if (init.method === "POST" && failAdd.includes(body?.get("email") ?? "")) return new Response('{"message":"Contact bestaat al"}', { status: 400 });
      return new Response("{}");
    })
  );
}

beforeEach(() => {
  calls.length = 0;
  db.settings.enormailError = "";
  vi.useFakeTimers({ toFake: ["setTimeout"] });
});

async function run() {
  const p = syncEnormail();
  await vi.runAllTimersAsync();
  return p;
}

describe("Enormail-antwoorden lezen", () => {
  it("vindt lijsten en adressen, ook als ze verpakt zijn", () => {
    expect(parseLists([{ listid: "a1", title: "Google-updates" }])).toEqual([{ id: "a1", title: "Google-updates" }]);
    expect(parseLists({ lists: [{ listid: "b2", title: "Nieuws" }] })).toEqual([{ id: "b2", title: "Nieuws" }]);
    expect(parseEmails({ contacts: [{ email: " Jan@Voorbeeld.nl ", fields: { stad: "Almere" } }] })).toEqual(["jan@voorbeeld.nl"]);
    expect(parseEmails([])).toEqual([]);
  });
});

describe("syncEnormail", () => {
  it("geeft bevestigd en afgemeld door, en stopt wie zich in Enormail afmeldde", async () => {
    const t = new Date("2026-12-01");
    db.subs = [
      { id: "1", email: "nieuw@x.nl", confirmedAt: t, unsubscribedAt: null, enormailAt: null },
      { id: "2", email: "weg@x.nl", confirmedAt: t, unsubscribedAt: t, enormailAt: t },
      { id: "3", email: "afgemeld-in-enormail@x.nl", confirmedAt: t, unsubscribedAt: null, enormailAt: t },
      { id: "4", email: "wacht@x.nl", confirmedAt: null, unsubscribedAt: null, enormailAt: null },
    ];
    fakeEnormail(["afgemeld-in-enormail@x.nl"]);
    const r = await run();
    expect(r).toEqual({ added: 1, removed: 1, stopped: 1 });
    expect(calls).toContain("POST /api/1.0/contacts/L1.json nieuw@x.nl");
    expect(calls).toContain("POST /api/1.0/contacts/L1/unsubscribe.json weg@x.nl");
    expect(calls.some((c) => c.includes("wacht@x.nl"))).toBe(false);
    expect(db.subs[0].enormailAt).not.toBeNull();
    expect(db.subs[1].enormailAt).toBeNull();
    expect(db.subs[2].unsubscribedAt).not.toBeNull();
    expect(db.settings.enormailError).toBe("");
  });

  it("slaat één geweigerd adres over zonder de rest te stoppen", async () => {
    const t = new Date("2026-12-01");
    db.subs = [
      { id: "1", email: "fout@x.nl", confirmedAt: t, unsubscribedAt: null, enormailAt: null },
      { id: "2", email: "goed@x.nl", confirmedAt: t, unsubscribedAt: null, enormailAt: null },
    ];
    fakeEnormail(["fout@x.nl"], ["fout@x.nl"]);
    const r = await run();
    expect(r?.added).toBe(1);
    // Niet door Publito op de lijst gezet: niet afmelden op grond van Enormail.
    expect(db.subs[0].unsubscribedAt).toBeNull();
    expect(db.settings.enormailError).toMatch(/fout@x\.nl/);
  });
});

describe("createList", () => {
  it("maakt een lijst aan en vindt hem op naam als het ID niet in het antwoord staat", async () => {
    const { createList } = await import("./enormail");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        if (init.method === "POST") return new Response('{"status":"ok"}');
        return new Response(JSON.stringify([{ listid: "old", title: "Oud" }, { listid: "n1", title: "Google-updates Publito" }]));
      })
    );
    const p = createList("sleutel", "Google-updates Publito");
    await vi.runAllTimersAsync();
    expect(await p).toEqual({ id: "n1", title: "Google-updates Publito" });
  });
});
