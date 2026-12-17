// Browserkant van de bezoekstatistiek (zie src/lib/stat.ts). Geen cookies:
// het bezoek-id staat in sessionStorage en verdwijnt met het tabblad.
// Met ?proef=ja in de adresbalk stuurt dit tabblad niets meer.

import { statPath } from "@/lib/stat";

const KEY_ID = "pub_stat_s";
const KEY_COUNT = "pub_stat_i";
const KEY_TEST = "pub_stat_proef";

let memoryId: string | null = null;
let memoryCount = 0;
let memoryTest = false;

function store(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function randomId(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

/** Doet dit tabblad mee? Nee bij een proef, een automaat of op de server. */
export function statActive(): boolean {
  if (typeof window === "undefined") return false;
  if (navigator.webdriver) return false;
  const s = store();
  try {
    if (new URLSearchParams(window.location.search).get("proef") === "ja") {
      memoryTest = true;
      s?.setItem(KEY_TEST, "1");
    }
  } catch {
    // geen probleem
  }
  if (memoryTest) return false;
  try {
    return s?.getItem(KEY_TEST) !== "1";
  } catch {
    return true;
  }
}

export function statSessionId(): string {
  const s = store();
  try {
    const existing = s?.getItem(KEY_ID);
    if (existing && /^[a-z0-9]{8,16}$/.test(existing)) return existing;
  } catch {
    // val terug op geheugen
  }
  memoryId ??= randomId();
  try {
    s?.setItem(KEY_ID, memoryId);
  } catch {
    // alleen in geheugen
  }
  return memoryId;
}

/** Hoeveelste pagina in dit bezoek (telt op). */
export function statNextCount(): number {
  const s = store();
  let n = memoryCount;
  try {
    n = Math.max(n, Number(s?.getItem(KEY_COUNT) ?? 0) || 0);
  } catch {
    // geheugen
  }
  n += 1;
  memoryCount = n;
  try {
    s?.setItem(KEY_COUNT, String(n));
  } catch {
    // geheugen
  }
  return n;
}

/** Stuurt een seintje naar /api/m; overleeft het sluiten van de pagina. */
export function statSend(data: Record<string, unknown>): void {
  if (!statActive()) return;
  const body = JSON.stringify({ s: statSessionId(), ...data });
  try {
    // text/plain: geen preflight, en sendBeacon komt ook bij weggaan aan.
    const blob = new Blob([body], { type: "text/plain" });
    if (navigator.sendBeacon?.("/api/m", blob)) return;
  } catch {
    // val terug op fetch
  }
  try {
    void fetch("/api/m", { method: "POST", body, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(() => {});
  } catch {
    // niets aan te doen
  }
}

/** Telt een handeling, bv. statEvent("contact"). Naam: a-z 0-9 -. */
export function statEvent(name: string): void {
  if (typeof window === "undefined") return;
  statSend({ t: "ev", n: name, p: statPath(window.location.pathname) });
}
