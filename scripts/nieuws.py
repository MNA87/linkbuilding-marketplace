#!/usr/bin/env python3
"""Nieuwsronde voor Publito: haalt per bron de berichten van de laatste dagen op.

Werkwijze (zie docs/werkwijze-nieuws.md):
  1. de eigen RSS/Atom-feed van de bron (vaste adressen hieronder, of
     gevonden via <link type="application/rss+xml"> op de nieuwspagina);
  2. geen feed: de nieuwspagina zelf (links naar berichten; elk bericht
     openen voor titel en datum), of de sitemap;
  3. lukt dat niet: Google Nieuws RSS per site (site:<domein> when:Nd).
Nooit een botcontrole omzeilen: eerlijke User-Agent, geen vermomde browser.

Gebruik:
  python3 scripts/nieuws.py            # berichten van de laatste 2 dagen
  python3 scripts/nieuws.py --dagen 3  # een paar dagen terugkijken
  python3 scripts/nieuws.py --uren 5   # sinds de vorige ronde (3 rondes per dag)
  python3 scripts/nieuws.py --test     # per bron: werkt het, en via welk adres

Alleen de standaardbibliotheek. Een treffer altijd zelf openen voordat je
hem meldt.
"""

from __future__ import annotations

import argparse
import html
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

UA = "PublitoNieuwscheck/1.0 (+https://publito.nl)"
TIMEOUT = 20

# Trefwoorden voor algemene nieuwsfeeds (NOS, NU.nl): alleen wat Publito raakt.
ALGEMEEN = re.compile(
    r"google|zoekmachine|\bai\b|chatgpt|kunstmatige intelligentie|acm|autoriteit persoonsgegevens|"
    r"privacy|cookie|btw|reclame|influencer|advertor|nepnieuws|online marketing",
    re.I,
)

# Uitspraken van de Reclame Code Commissie: alleen wat Publito raakt (titel = categorie,
# dus op titel + samenvatting).
RCC = re.compile(
    r"influencer|gesponsor|sponsor|advertorial|herkenba|social media|sociale media|instagram|tiktok|"
    r"youtube|online|website|webshop|zoekmachine|google|affiliate|review|blog|vlog|native",
    re.I,
)

# naam, nieuwspagina (voor feed-ontdekking), vaste feedadressen, Google-Nieuws-zoekopdracht, filter
BRONNEN: list[dict] = [
    # Getest 9 dec 2026. ACM: geen eigen feed (404). Sinds 17 dec de nieuwspagina
    # zelf (berichten onder /nl/publicaties/); Google Nieuws als terugval.
    {"naam": "ACM", "pagina": None, "feeds": [], "lijst": {"url": "https://www.acm.nl/nl/nieuws", "link": r"/nl/publicaties/[^\"#?]+"}, "google": "site:acm.nl"},
    {"naam": "Autoriteit Persoonsgegevens", "pagina": None, "feeds": ["https://www.autoriteitpersoonsgegevens.nl/rss.xml"], "google": "site:autoriteitpersoonsgegevens.nl"},
    {"naam": "Belastingdienst (btw)", "pagina": None, "feeds": [], "google": "site:belastingdienst.nl btw"},
    # Staatscourant: geen bruikbare feed of Google-Nieuws-treffers; nieuwe regels
    # komen via ACM/Belastingdienst/AP in beeld. Niet automatisch.
    # RCC (17 dec): nieuws via de nieuwspagina zelf; uitspraken via hun eigen
    # feed, gefilterd op wat Publito raakt (herkenbaarheid, influencers, online).
    # Google Nieuws op naam als terugval.
    {"naam": "Reclame Code Commissie (nieuws)", "pagina": None, "feeds": [], "lijst": {"url": "https://www.reclamecode.nl/nieuws-agenda/nieuws/", "link": r"/nieuws-agenda/nieuws/[^\"#?]+/"}, "google": '"Reclame Code Commissie" OR reclamecode'},
    {"naam": "Reclame Code Commissie (uitspraken)", "pagina": None, "feeds": ["https://www.reclamecode.nl/uitspraken/resultaten/feed"], "google": None, "trefwoorden": "RCC"},
    {"naam": "DDMA", "pagina": None, "feeds": ["https://ddma.nl/feed/"], "google": "site:ddma.nl"},
    {"naam": "Dutch Digital Agencies", "pagina": None, "feeds": [], "google": "site:dutchdigitalagencies.com"},
    {"naam": "Google Search Central blog", "pagina": None, "feeds": ["https://developers.google.com/static/search/blog/feed.xml"], "google": None},
    {"naam": "Google Search Status (updates)", "pagina": None, "feeds": ["https://status.search.google.com/en/feed.atom"], "google": None},
    # Search Engine Land weigert automatische bezoekers (403) → Google Nieuws (Engelse editie).
    {"naam": "Search Engine Land", "pagina": None, "feeds": [], "google": "site:searchengineland.com", "editie": "en"},
    {"naam": "Search Engine Roundtable", "pagina": None, "feeds": ["https://www.seroundtable.com/index.rdf"], "google": "site:seroundtable.com", "editie": "en"},
    {"naam": "Bing Webmaster blog", "pagina": None, "feeds": ["https://blogs.bing.com/webmaster/feed"], "google": "site:blogs.bing.com webmaster", "editie": "en"},
    # Frankwatching (403) en Emerce (botcontrole) weigeren automatische bezoekers → Google Nieuws.
    {"naam": "Frankwatching", "pagina": None, "feeds": [], "google": "site:frankwatching.com"},
    {"naam": "Emerce", "pagina": None, "feeds": [], "google": "site:emerce.nl"},
    {"naam": "Marketingfacts", "pagina": None, "feeds": ["https://www.marketingfacts.nl/feed"], "google": "site:marketingfacts.nl"},
    {"naam": "NOS (tech, gefilterd)", "pagina": None, "feeds": ["https://feeds.nos.nl/nosnieuwstech", "https://feeds.nos.nl/nosnieuwsalgemeen"], "google": None, "filter": True},
    {"naam": "NU.nl (tech, gefilterd)", "pagina": None, "feeds": ["https://www.nu.nl/rss/Tech"], "google": None, "filter": True},
    # Concurrenten (getest 16 dec 2026; lijst uit Ahrefs, Google NL): wat ze
    # posten. Eigen feed, anders de sitemap (nieuwe of gewijzigde pagina's).
    {"naam": "Backlinks.nl", "soort": "concurrent", "pagina": None, "feeds": ["https://backlinks.nl/feed/"], "google": None},
    {"naam": "Backlink.nl", "soort": "concurrent", "pagina": None, "feeds": [], "sitemap": "https://www.backlink.nl/sitemap.xml", "google": None},
    {"naam": "BacklinksWinkel", "soort": "concurrent", "pagina": None, "feeds": [], "sitemap": "https://backlinkswinkel.nl/sitemap.xml", "google": None},
    {"naam": "Popi", "soort": "concurrent", "pagina": None, "feeds": [], "sitemap": "https://popi.nl/sitemap.xml", "google": None},
    # WhitePress en Ploko verversen de datum van hun hele sitemap elke dag → Google Nieuws.
    {"naam": "WhitePress (NL)", "soort": "concurrent", "pagina": None, "feeds": [], "google": "site:whitepress.com/nl"},
    {"naam": "Prensarank (NL)", "soort": "concurrent", "pagina": None, "feeds": [], "sitemap": "https://prensarank.com/sitemap.xml", "pad": "/nl/", "google": None},
    {"naam": "Linkbuilding.amsterdam", "soort": "concurrent", "pagina": None, "feeds": ["https://linkbuilding.amsterdam/feed/"], "google": None},
    {"naam": "Rankingmasters", "soort": "concurrent", "pagina": None, "feeds": ["https://rankingmasters.nl/feed/"], "google": None},
    {"naam": "Roxtar", "soort": "concurrent", "pagina": None, "feeds": ["https://roxtar.nl/feed/"], "google": None},
    {"naam": "Growing Lemon", "soort": "concurrent", "pagina": None, "feeds": ["https://growinglemon.nl/feed"], "google": None},
    {"naam": "Ploko", "soort": "concurrent", "pagina": None, "feeds": [], "google": "site:ploko.nl"},
    {"naam": "Linkbuildingmasters", "soort": "concurrent", "pagina": None, "feeds": ["https://linkbuildingmasters.nl/feed/"], "google": None},
]


def fetch(url: str, accept: str = "application/rss+xml, application/atom+xml, text/xml, text/html;q=0.8") -> str:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            raw = r.read(3_000_000)
            charset = r.headers.get_content_charset() or "utf-8"
    except urllib.error.HTTPError as e:
        # Sommige servers (o.a. backlinks.nl) weigeren een lijst Accept-types (415).
        if e.code == 415 and accept != "*/*":
            return fetch(url, "*/*")
        raise
    return raw.decode(charset, errors="replace")


def parse_date(text: str | None) -> datetime | None:
    if not text:
        return None
    text = text.strip()
    try:
        d = parsedate_to_datetime(text)
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(text.replace("Z", "+00:00"))
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


XML_ENTITIES = {"amp", "lt", "gt", "quot", "apos"}


def parse_feed(xml_text: str) -> list[dict]:
    """RSS 2.0 of Atom → [{titel, link, datum}]."""
    # Sommige feeds gebruiken HTML-entiteiten (&nbsp;) die XML niet kent.
    xml_text = re.sub(
        r"&([a-zA-Z][a-zA-Z0-9]*);",
        lambda m: m.group(0) if m.group(1) in XML_ENTITIES else f"&#{ord(html.unescape(m.group(0))[0])};"
        if html.unescape(m.group(0)) != m.group(0)
        else "",
        xml_text,
    )
    root = ET.fromstring(xml_text.encode("utf-8", errors="replace"))
    items = []
    strip = lambda t: re.sub(r"\{.*?\}", "", t)  # noqa: E731
    for el in root.iter():
        tag = strip(el.tag)
        if tag not in ("item", "entry"):
            continue
        titel = link = datum = None
        tekst = ""
        for c in el:
            ct = strip(c.tag)
            if ct in ("description", "summary") and c.text:
                tekst = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c.text))).strip()
            if ct == "title":
                titel = (c.text or "").strip()
            elif ct == "link":
                link = (c.get("href") or c.text or "").strip() or link
            elif ct in ("pubDate", "published", "updated", "date") and not datum:
                datum = parse_date(c.text)
        if titel:
            items.append({"titel": html.unescape(titel), "link": link, "datum": datum, "tekst": tekst})
    return items


def discover(page: str) -> list[str]:
    """Feedadressen uit <link rel="alternate" type="application/rss+xml"> op een pagina."""
    try:
        body = fetch(page)
    except Exception:
        return []
    found = []
    for m in re.finditer(r"<link[^>]+>", body, re.I):
        tag = m.group(0)
        if re.search(r'type=["\']application/(rss|atom)\+xml', tag, re.I):
            href = re.search(r'href=["\']([^"\']+)', tag)
            if href:
                found.append(urllib.parse.urljoin(page, html.unescape(href.group(1))))
    return found


def sitemap_items(url: str, pad: str | None = None, diepte: int = 0) -> list[dict]:
    """Pagina's uit een sitemap (of sitemap-index) met hun lastmod als datum.

    Een sitemap noemt geen titels: de titel is het pad van de pagina. Alleen
    pagina's met een lastmod tellen; die kan "nieuw" of "gewijzigd" betekenen.
    """
    root = ET.fromstring(fetch(url).encode("utf-8", errors="replace"))
    strip = lambda t: re.sub(r"\{.*?\}", "", t)  # noqa: E731
    items: list[dict] = []
    for el in root:
        tag = strip(el.tag)
        loc = lastmod = None
        for c in el:
            if strip(c.tag) == "loc":
                loc = (c.text or "").strip()
            elif strip(c.tag) == "lastmod":
                lastmod = (c.text or "").strip()
        if not loc:
            continue
        if tag == "sitemap" and diepte < 2:
            try:
                items += sitemap_items(loc, pad, diepte + 1)
            except Exception:
                pass
        elif tag == "url" and lastmod and (not pad or pad in loc):
            datum = parse_date(lastmod if "T" in lastmod else lastmod + "T23:59:59+00:00")
            pad_tekst = urllib.parse.urlparse(loc).path.strip("/") or "(home)"
            items.append({"titel": pad_tekst, "link": loc, "datum": datum})
    return items


MAANDEN = "januari februari maart april mei juni juli augustus september oktober november december".split()


def pagina_datum(h: str) -> datetime | None:
    """Publicatiedatum van een berichtpagina (ISO in metadata, of NL-notatie)."""
    for pat in (r'"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2}[^"]*)"', r'article:published_time"[^>]+content="([^"]+)"',
                r'<time[^>]+datetime="(\d{4}-\d{2}-\d{2}[^"]*)"'):
        m = re.search(pat, h)
        if m and (d := parse_date(m.group(1) if "T" in m.group(1) else m.group(1)[:10] + "T12:00:00+01:00")):
            return d
    nl = timezone(timedelta(hours=1))
    # ACM: "datePublished": "di, 08/12/2026 - 13:55"
    m = re.search(r'"datePublished"\s*:\s*"[^"]*?(\d{2})/(\d{2})/(\d{4})(?: - (\d{2}):(\d{2}))?', h)
    if m:
        return datetime(int(m[3]), int(m[2]), int(m[1]), int(m[4] or 12), int(m[5] or 0), tzinfo=nl)
    # Eerste datum in de tekst: 27-09-2026 of 27 september 2026 (dan 12:00, want geen tijd bekend).
    body = re.sub(r"<(script|style|head)[^>]*>.*?</\1>", " ", h, flags=re.S)
    m = re.search(r"\b(\d{1,2})-(\d{1,2})-(20\d{2})\b", body)
    if m:
        return datetime(int(m[3]), int(m[2]), int(m[1]), 12, tzinfo=nl)
    m = re.search(r"\b(\d{1,2}) (" + "|".join(MAANDEN) + r") (20\d{2})\b", body)
    if m:
        return datetime(int(m[3]), MAANDEN.index(m[2]) + 1, int(m[1]), 12, tzinfo=nl)
    return None


def lijst_items(lijst: dict, maximaal: int = 10) -> list[dict]:
    """Berichten van een nieuwspagina zonder feed: de nieuwste links openen voor titel en datum."""
    url = lijst["url"]
    links: list[str] = []
    for m in re.finditer(r'href="(' + lijst["link"] + r')"', fetch(url, "text/html")):
        link = urllib.parse.urljoin(url, html.unescape(m.group(1)))
        if link not in links and link.rstrip("/") != url.rstrip("/"):
            links.append(link)
    items = []
    for link in links[:maximaal]:
        try:
            h = fetch(link, "text/html")
        except Exception:
            continue
        t = (re.search(r'<meta[^>]+property="og:title"[^>]+content="([^"]*)"', h)
             or re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S) or re.search(r"<title>(.*?)</title>", h, re.S))
        titel = html.unescape(re.sub(r"<[^>]+>|\s+\|.*$", "", t.group(1) if t else link)).strip()
        items.append({"titel": re.sub(r"\s+", " ", titel), "link": link, "datum": pagina_datum(h), "tekst": ""})
    return items


def google_news(query: str, dagen: int, editie: str = "nl") -> str:
    q = urllib.parse.quote_plus(f"{query} when:{max(1, dagen)}d")
    land = "hl=en-US&gl=US&ceid=US:en" if editie == "en" else "hl=nl&gl=NL&ceid=NL:nl"
    return f"https://news.google.com/rss/search?{land}&q={q}"


def bron_items(bron: dict, dagen: int) -> tuple[str | None, list[dict], str]:
    """(gebruikt adres, items, foutmelding) — probeert vaste feeds, ontdekte feeds, Google Nieuws."""
    pogingen = list(bron.get("feeds") or [])
    if bron.get("pagina"):
        pogingen += [u for u in discover(bron["pagina"]) if u not in pogingen]
    fouten = []
    for url in pogingen:
        try:
            items = parse_feed(fetch(url))
            if items:
                return url, items, ""
            fouten.append(f"{url}: leeg")
        except Exception as e:  # netwerk, 403, geen XML
            fouten.append(f"{url}: {type(e).__name__} {str(e)[:60]}")
    if bron.get("lijst"):
        try:
            items = lijst_items(bron["lijst"])
            if any(i["datum"] for i in items):
                return bron["lijst"]["url"], items, ""
            fouten.append(f"{bron['lijst']['url']}: geen berichten met datum")
        except Exception as e:
            fouten.append(f"{bron['lijst']['url']}: {type(e).__name__} {str(e)[:60]}")
    if bron.get("sitemap"):
        try:
            items = sitemap_items(bron["sitemap"], bron.get("pad"))
            if items:
                return bron["sitemap"], items, ""
            fouten.append(f"{bron['sitemap']}: geen pagina's met datum")
        except Exception as e:
            fouten.append(f"{bron['sitemap']}: {type(e).__name__} {str(e)[:60]}")
    if bron.get("google"):
        url = google_news(bron["google"], dagen, bron.get("editie", "nl"))
        try:
            return url, parse_feed(fetch(url)), ""
        except Exception as e:
            fouten.append(f"Google Nieuws: {type(e).__name__} {str(e)[:60]}")
    return None, [], "; ".join(fouten) or "geen adres"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dagen", type=int, default=2)
    ap.add_argument("--uren", type=int, help="alleen berichten van de laatste N uur")
    ap.add_argument("--test", action="store_true")
    args = ap.parse_args()
    if args.uren:
        sinds = datetime.now(timezone.utc) - timedelta(hours=args.uren)
        args.dagen = max(1, -(-args.uren // 24))
    else:
        sinds = datetime.now(timezone.utc) - timedelta(days=args.dagen)
    mislukt = []
    kop = None
    for bron in BRONNEN:
        url, items, fout = bron_items(bron, args.dagen)
        if bron.get("filter"):
            items = [i for i in items if ALGEMEEN.search(i["titel"])]
        if bron.get("trefwoorden") == "RCC":
            items = [i for i in items if RCC.search(i["titel"] + " " + i.get("tekst", ""))]
        recent = [i for i in items if i["datum"] and i["datum"] >= sinds]
        if args.test:
            nieuwste = max((i["datum"] for i in items if i["datum"]), default=None)
            status = "OK " if url else "MIS"
            via = "Google Nieuws" if url and "news.google.com" in url else (url or fout)
            print(f"{status} {bron['naam']}: {len(items)} items, nieuwste {nieuwste:%Y-%m-%d}" if nieuwste else f"{status} {bron['naam']}: {len(items)} items", f"| via {via}")
            continue
        if not url:
            mislukt.append(f"{bron['naam']} ({fout})")
            continue
        if recent:
            blok = "Concurrenten" if bron.get("soort") == "concurrent" else "Nieuws"
            if blok != kop:
                print(f"\n# {blok}")
                kop = blok
            uit_sitemap = url == bron.get("sitemap")
            if uit_sitemap and len(recent) > 30 and len(recent) > 0.8 * len(items):
                # De hele sitemap kreeg een nieuwe datum: geen bruikbaar signaal.
                mislukt.append(f"{bron['naam']} (sitemap ververst alles: {len(recent)} pagina's)")
                continue
            print(f"\n## {bron['naam']}" + (" (sitemap: nieuw of gewijzigd)" if uit_sitemap else ""))
            for i in sorted(recent, key=lambda i: i["datum"], reverse=True):
                wanneer = f"{i['datum']:%Y-%m-%d}" if uit_sitemap else f"{i['datum']:%Y-%m-%d %H:%M}"
                print(f"- {wanneer} {i['titel']}\n  {i['link']}")
                if bron.get("trefwoorden") and i.get("tekst"):
                    print(f"  {i['tekst'][:200]}")
    if mislukt and not args.test:
        print("\nNiet gelukt: " + "; ".join(mislukt))
    return 0


if __name__ == "__main__":
    sys.exit(main())
