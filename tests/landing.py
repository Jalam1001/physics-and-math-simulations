"""Landing-page checks for Phase C.
Usage: python3 tests/landing.py <base_url>
Checks category card counts against data/simulations.json, filters and search,
concept links from simulation and category pages, planned lists, link status,
console errors and horizontal overflow at 320, 390, 768 and 1280 px, in both themes."""
import sys, json, urllib.request
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/") + "/"
fails = []

def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)

def get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.status, r.read()

st, body = get(BASE + "data/simulations.json")
sims = json.loads(body)
cats = json.loads(get(BASE + "data/categories.json")[1])
concepts = json.loads(get(BASE + "data/concepts.json")[1])

def expected(cid):
    primary = [s for s in sims if s["primary"] == cid and s.get("status") != "planned"]
    cross = [s for s in sims if s["primary"] != cid and cid in (s.get("crossLinks") or []) and s.get("status") != "planned"]
    return len(primary), len(cross)

WIDTHS = [320, 390, 768, 1280]

with sync_playwright() as p:
    b = p.chromium.launch()
    for theme in ["dark", "light"]:
        for w in WIDTHS:
            ctx = b.new_context(viewport={"width": w, "height": 900}, color_scheme=theme)
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("requestfailed", lambda r: errs.append("failed " + r.url))
            tag = f"{theme} {w}px"
            pg.goto(BASE, wait_until="networkidle")
            pg.wait_for_timeout(300)
            info = pg.evaluate("""(() => ({
              h1: document.querySelector('h1').textContent.trim(),
              sub: document.querySelector('.lab-hero p').textContent.trim(),
              theme: document.documentElement.dataset.theme,
              overflow: document.documentElement.scrollWidth > innerWidth,
              oldTopics: /Mechanics|Probability & Statistics/.test(document.querySelector('main').innerText) && !!document.querySelector('#sim-grid'),
              cards: [...document.querySelectorAll('.cat-card')].map(c => ({
                id: c.dataset.category, href: c.getAttribute('href'),
                primary: +(c.querySelector('[data-primary-count]')||{dataset:{}}).dataset.primaryCount,
                cross: c.querySelector('[data-cross-count]') ? +c.querySelector('[data-cross-count]').dataset.crossCount : 0,
                status: c.querySelector('.status-pill').textContent.trim(),
                motif: !!c.querySelector('svg.motif'),
                h: c.getBoundingClientRect().height
              })),
              results: document.querySelectorAll('.sim-result').length,
              small: [...document.querySelectorAll('a, button, input')].filter(e => e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 44 && !e.closest('header') === false).length
            }))()""")
            check(info["h1"] == "Computational Science Laboratory", f"{tag}: title")
            check(info["sub"] == "Explore mathematics, physics, complexity, information and intelligence through interactive computational experiments.", f"{tag}: subtitle")
            check(info["theme"] == theme, f"{tag}: theme applied ({info['theme']})")
            check(not info["overflow"], f"{tag}: landing no horizontal overflow")
            check(not info["oldTopics"], f"{tag}: old topic grouping removed")
            check(len(info["cards"]) == 5, f"{tag}: five category cards")
            for c in info["cards"]:
                ep, ec = expected(c["id"])
                cat = next(x for x in cats if x["id"] == c["id"])
                want_status = "Planned" if cat["status"] == "planned" else "Active"
                check(c["primary"] == ep and c["cross"] == ec, f"{tag}: {c['id']} counts primary {c['primary']}/{ep}, cross {c['cross']}/{ec}")
                check(c["status"] == want_status, f"{tag}: {c['id']} status {c['status']}")
                check(c["motif"], f"{tag}: {c['id']} motif")
            check(info["results"] == len(sims), f"{tag}: browser lists {info['results']} of {len(sims)} simulations")
            check(not errs, f"{tag}: landing console clean {errs}")

            if w in (390, 1280):
                # concept filter
                pg.goto(BASE + "?concept=chaos", wait_until="networkidle")
                pg.wait_for_timeout(200)
                names = pg.evaluate("[...document.querySelectorAll('.sim-result h3')].map(h => h.textContent.trim())")
                want = sorted(s["title"] for s in sims if "chaos" in s["concepts"])
                check(sorted(names) == want, f"{tag}: concept=chaos -> {names}")
                pressed = pg.evaluate("document.querySelector('[data-filter-concept=chaos]').getAttribute('aria-pressed')")
                check(pressed == "true", f"{tag}: chaos chip pressed")
                # category filter includes cross-links
                pg.click("[data-filter-category='C.02']")
                pg.wait_for_timeout(150)
                names = pg.evaluate("[...document.querySelectorAll('.sim-result h3')].map(h => h.textContent.trim())")
                want = sorted(s["title"] for s in sims if (s["primary"] == "C.02" or "C.02" in s.get("crossLinks", [])) and "chaos" in s["concepts"])
                check(sorted(names) == want, f"{tag}: C.02 + chaos -> {names}")
                check("category=C.02" in pg.url and "concept=chaos" in pg.url, f"{tag}: URL reflects filters ({pg.url})")
                pg.click("#clear-filters")
                pg.wait_for_timeout(150)
                check(pg.evaluate("document.querySelectorAll('.sim-result').length") == len(sims), f"{tag}: clear filters restores all")
                pg.fill("#sim-search", "ising")
                pg.wait_for_timeout(150)
                names = pg.evaluate("[...document.querySelectorAll('.sim-result h3')].map(h => h.textContent.trim())")
                check(names == ["Ising Model"], f"{tag}: search ising -> {names}")
                pg.fill("#sim-search", "zzzz")
                pg.wait_for_timeout(150)
                check(pg.locator(".no-results").count() == 1, f"{tag}: empty search shows no-results message")
                pg.goto(BASE + "#concept=entropy", wait_until="networkidle")
                pg.wait_for_timeout(200)
                names = sorted(pg.evaluate("[...document.querySelectorAll('.sim-result h3')].map(h => h.textContent.trim())"))
                want = sorted(s["title"] for s in sims if "entropy" in s["concepts"])
                check(names == want, f"{tag}: hash #concept=entropy -> {names}")

            # category pages
            for c in cats:
                errs.clear()
                pg.goto(BASE + c["slug"] + "/", wait_until="networkidle")
                pg.wait_for_timeout(300)
                ov = pg.evaluate("document.documentElement.scrollWidth > innerWidth")
                check(not ov, f"{tag}: {c['slug']} no horizontal overflow")
                check(not errs, f"{tag}: {c['slug']} console clean {errs}")
                if c["id"] == "C.02":
                    # after the lab integration the 12 C.02 models are available (linked), not planned
                    planned = pg.locator("#cat-planned li").count()
                    models = pg.evaluate("[...document.querySelectorAll('#cat-models li a')].map(a => [a.textContent, a.getAttribute('href')])")
                    want = [[m["title"], "../" + m["path"]] for m in c["labModels"]["items"]]
                    check(planned == 0 and models == want and len(models) == 12, f"{tag}: C.02 lists {len(models)} available lab models, {planned} planned")
                chips = pg.evaluate("[...document.querySelectorAll('#cat-concepts a.chip')].map(a => a.getAttribute('href'))")
                if chips:
                    check(all("concept=" in h for h in chips), f"{tag}: {c['slug']} concept chips link to filter")
            # simulation page overflow and concept links
            for s in sims:
                errs.clear()
                pg.goto(BASE + s["path"], wait_until="networkidle")
                pg.wait_for_timeout(250)
                ov = pg.evaluate("document.documentElement.scrollWidth > innerWidth")
                check(not ov, f"{tag}: {s['id']} no horizontal overflow")
                check(not errs, f"{tag}: {s['id']} console clean {errs}")
                if w == 390:
                    hrefs = pg.evaluate("[...document.querySelectorAll('#connections .chip')].map(a => a.tagName + ':' + (a.getAttribute('href')||''))")
                    check(len(hrefs) == len(s["concepts"]) and all(h.startswith("A:") and "concept=" in h for h in hrefs), f"{tag}: {s['id']} concept chips are filter links {hrefs}")
            ctx.close()
    b.close()

# every internal link resolves
links = set()
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pages = [""] + [s["path"] for s in sims] + [c["slug"] + "/" for c in cats]
    for path in pages:
        pg.goto(BASE + path, wait_until="networkidle")
        pg.wait_for_timeout(300)
        for h in pg.evaluate("[...document.querySelectorAll('a[href]')].map(a => a.href)"):
            if h.startswith(BASE):
                links.add(h.split("#")[0])
    b.close()
bad = []
for u in sorted(links):
    try:
        code = get(u)[0]
    except Exception as e:
        code = str(e)
    if code != 200:
        bad.append((code, u))
check(not bad, f"internal links resolve 200 ({len(links)} checked) {bad}")

print("ALL LANDING CHECKS PASSED" if not fails else f"{len(fails)} FAILURES")
sys.exit(1 if fails else 0)
