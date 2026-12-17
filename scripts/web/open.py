#!/usr/bin/env python3
"""Een webpagina openen als bron (eigenaar 17 dec 2026: "we moeten alles kunnen openen").

Waarom: de ingebouwde zoek-/fetchtool van Claude heeft een eigen lijst met geweerde domeinen,
ook als de site zelf bezoekers zoals wij toelaat. Dit script opent de pagina rechtstreeks, eerlijk als
"PublitoBronCheck" (geen nep-browser), en houdt zich aan robots.txt van de site. Verbiedt de site het
(zoals NU.nl voor alle AI-bezoekers), of staat er een botcontrole of toestemmingsmuur, dan stopt het en
zegt het dat. Nooit omzeilen.

Gebruik: python3 scripts/web/open.py <url> [--html]
Uitvoer: titel, publicatiedatum (als de pagina die noemt) en de leesbare tekst.
"""
import html, http.client, re, sys, urllib.parse, urllib.request, urllib.robotparser

UA = "PublitoBronCheck/1.0 (+https://publito.nl; bronnen controleren)"


def mag(url):
    p = urllib.parse.urlsplit(url)
    rp = urllib.robotparser.RobotFileParser()
    try:
        req = urllib.request.Request(f"{p.scheme}://{p.netloc}/robots.txt", headers={"User-Agent": UA})
        rp.parse(urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "replace").splitlines())
    except Exception:
        return True  # geen robots.txt: toegestaan
    # Ook de regels voor AI-assistenten volgen: weert de site Claude-User (zoals NU.nl), dan openen we hem ook niet.
    return rp.can_fetch(UA, url) and rp.can_fetch("Claude-User", url)


def haal(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "nl-NL,nl;q=0.9"})
    with urllib.request.urlopen(req, timeout=30) as r:
        try:
            data = r.read()
        except http.client.IncompleteRead as e:  # sommige servers (rijksoverheid.nl) sluiten te vroeg af
            data = e.partial
        return r.geturl(), data.decode("utf-8", "replace")


def lees(url):
    """Geeft dict met url, titel, datum, tekst; of {'fout': ...}."""
    if not mag(url):
        return {"url": url, "fout": "robots.txt van deze site verbiedt automatische bezoekers; niet geopend (niet omzeilen)"}
    try:
        echt, h = haal(url)
    except Exception as e:
        return {"url": url, "fout": f"{e} (bij 403/429: waarschijnlijk botcontrole; niet omzeilen, zoek de oorspronkelijke bron)"}
    if re.search(r"myprivacy\.dpgmedia|/privacy-gate|consent\.", echt):
        return {"url": url, "fout": "toestemmingsmuur (cookie/privacy-gate); niet omzeild. Zoek de oorspronkelijke bron van het bericht."}
    titel = (re.search(r'<meta[^>]+property="og:title"[^>]+content="([^"]*)"', h)
             or re.search(r"<h1[^>]*>(.*?)</h1>", h, re.S) or re.search(r"<title>(.*?)</title>", h, re.S))
    datum = (re.search(r'"datePublished"\s*:\s*"([^"]+)"', h)
             or re.search(r'article:published_time"[^>]+content="([^"]+)"', h)
             or re.search(r'<time[^>]+datetime="([^"]+)"', h))
    body = re.search(r"<article.*?</article>|<main.*?</main>", h, re.S)
    t = re.sub(r"<(script|style|nav|footer|header)[^>]*>.*?</\1>", " ", body.group(0) if body else h, flags=re.S)
    t = re.sub(r"</(p|h\d|li|tr|div)>", "\n", t)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    t = "\n".join(re.sub(r"[ \t]+", " ", r).strip() for r in t.splitlines())
    t = re.sub(r"\n{2,}", "\n\n", t).strip()
    return {"url": echt, "titel": html.unescape(re.sub(r"<[^>]+>", "", titel.group(1))).strip() if titel else "",
            "datum": datum.group(1)[:10] if datum else "", "tekst": t, "html": h}


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    r = lees(sys.argv[1])
    if "fout" in r:
        sys.exit(f"Niet geopend: {r['url']}\n{r['fout']}")
    if "--html" in sys.argv:
        print(r["html"]); sys.exit()
    print(f"{r['titel']}\n{r['url']}\nGepubliceerd: {r['datum'] or 'onbekend'}\n\n{r['tekst']}")
