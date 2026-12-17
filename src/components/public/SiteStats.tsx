"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { CLICK_IDS, statPath } from "@/lib/stat";
import { statActive, statEvent, statNextCount, statSend } from "@/lib/statClient";

// Bezoekstatistiek voor de publieke site, zonder cookies (zie src/lib/stat.ts).
// Per pagina: een "pv"-seintje bij openen en een "eind"-seintje bij weggaan
// (tijd op de pagina en hoe ver gescrold). Klikken naar aanmelden/inloggen,
// mail en telefoon tellen als handeling; formulieren melden zelf "contact"
// en "nieuwsbrief" via statEvent.

type Page = { path: string; start: number; maxScroll: number; ended: boolean };

function scrollPercent(): number {
  const doc = document.documentElement;
  const total = doc.scrollHeight - window.innerHeight;
  if (total <= 0) return 100;
  return Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100)));
}

function utm(params: URLSearchParams) {
  const u: Record<string, string> = {};
  for (const k of ["source", "medium", "campaign", "term", "content"]) {
    const v = params.get(`utm_${k}`);
    if (v) u[k] = v.slice(0, 100);
  }
  return Object.keys(u).length ? u : undefined;
}

function referrer(first: boolean): { r: string; rf?: string } {
  if (!first || !document.referrer) return { r: "" };
  try {
    const ref = new URL(document.referrer);
    if (ref.host === window.location.host) return { r: "" };
    return { r: ref.host, rf: document.referrer.slice(0, 500) };
  } catch {
    return { r: "" };
  }
}

function clickEvent(a: HTMLAnchorElement): string | null {
  const own = a.dataset.stat;
  if (own && /^[a-z0-9-]{1,40}$/.test(own)) return own;
  const href = a.getAttribute("href") ?? "";
  if (href.startsWith("mailto:")) return "mail";
  if (href.startsWith("tel:")) return "bellen";
  try {
    const url = new URL(href, window.location.href);
    if (url.host !== window.location.host) return null;
    if (url.pathname === "/register") return "aanmelden";
    if (url.pathname === "/login") return "inloggen";
  } catch {
    // geen geldige link
  }
  return null;
}

export default function SiteStats() {
  const pathname = usePathname();
  const page = useRef<Page | null>(null);
  const firstLoad = useRef(true);

  // Einde van een pagina: één keer per paginabezoek.
  const end = useRef(() => {
    const p = page.current;
    if (!p || p.ended) return;
    p.ended = true;
    p.maxScroll = Math.max(p.maxScroll, scrollPercent());
    statSend({ t: "eind", p: p.path, d: Math.round((Date.now() - p.start) / 1000), sc: p.maxScroll });
  });

  useEffect(() => {
    if (!statActive()) return;
    const prev = page.current;
    if (prev) end.current();
    const path = statPath(pathname || "/");
    const params = new URLSearchParams(window.location.search);
    const first = firstLoad.current;
    firstLoad.current = false;
    const ck = CLICK_IDS.find((id) => params.has(id));
    statSend({
      t: "pv",
      p: path,
      i: statNextCount(),
      prev: prev?.path ?? "",
      ...referrer(first),
      u: utm(params),
      ck,
      sw: window.screen?.width || window.innerWidth,
    });
    page.current = { path, start: Date.now(), maxScroll: scrollPercent(), ended: false };
  }, [pathname]);

  useEffect(() => {
    if (!statActive()) return;
    const finish = end.current;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        if (page.current) page.current.maxScroll = Math.max(page.current.maxScroll, scrollPercent());
      });
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") finish();
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a) return;
      const name = clickEvent(a as HTMLAnchorElement);
      if (name) statEvent(name);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pagehide", finish);
    document.addEventListener("visibilitychange", onHide);
    document.addEventListener("click", onClick, true);
    return () => {
      // De publieke site verlaten binnen de app (bv. naar /login) telt ook als einde.
      finish();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pagehide", finish);
      document.removeEventListener("visibilitychange", onHide);
      document.removeEventListener("click", onClick, true);
    };
  }, []);

  return null;
}
