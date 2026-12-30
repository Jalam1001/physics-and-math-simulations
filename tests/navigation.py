"""Phase D navigation and mobile-usability checks.
Usage: python3 tests/navigation.py <base_url>
- Crawls every internal link reachable from the landing page: status 200, anchors exist, no orphan pages.
- Checks the 11 original public URLs (landing + 10 simulations) return 200.
- Touch targets (>= 44 px) for navigation and controls, font sizes, overflow, console errors
  at 320, 390, 768 and 1280 px in both themes.
- Tap-through journey on a phone: landing -> category -> simulation -> Connections -> concept filter -> back,
  plus breadcrumbs and footer links."""
import sys, json, urllib.request, urllib.error
from urllib.parse import urljoin, urldefrag, urlparse
from html.parser import HTMLParser
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/") + "/"
ORIGIN = urlparse(BASE)
fails, passes = [], []

def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if cond: passes.append(msg)
    else: fails.append(msg)

def fetch(url):
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace"), r.headers.get("content-type", "")
    except urllib.error.HTTPError as e:
        return e.code, "", ""
    except Exception as e:
        return 0, "", str(e)

class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.links = []; self.ids = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a: self.ids.add(a["id"])
        if tag == "a" and "name" in a: self.ids.add(a["name"])
        for k in ("href", "src"):
            if k in a and a[k] is not None: self.links.append(a[k])

sims = json.loads(fetch(BASE + "data/simulations.json")[1])
cats = json.loads(fetch(BASE + "data/categories.json")[1])

# ---------- crawl (rendered pages, so links generated from metadata are included) ----------
pages = {}      # url -> (status, ids, links)
assets = {}
from playwright.sync_api import sync_playwright as _sp
with _sp() as _p:
    _b = _p.chromium.launch()
    _pg = _b.new_page()
    queue = [BASE]
    seen = set()
    while queue:
        u = urldefrag(queue.pop(0))[0]
        if u in seen: continue
        seen.add(u)
        if u.endswith("/") or u.endswith(".html"):
            resp = _pg.goto(u, wait_until="networkidle")
            _pg.wait_for_timeout(200)
            st = resp.status if resp else 0
            ids = set(_pg.evaluate("[...document.querySelectorAll('[id]')].map(e => e.id).concat([...document.querySelectorAll('a[name]')].map(e => e.getAttribute('name')))"))
            links = _pg.evaluate("[...document.querySelectorAll('a[href]')].map(e => e.href)")
            pages[u] = (st, ids, links)
            for t in links:
                tp = urlparse(t)
                if tp.netloc != ORIGIN.netloc or not tp.path.startswith(ORIGIN.path): continue
                t2 = urldefrag(t)[0]
                if t2 not in seen: queue.append(t2)
        else:
            assets[u] = fetch(u)[0]
    _b.close()

bad = [(u, v[0]) for u, v in pages.items() if v[0] != 200] + [(u, s) for u, s in assets.items() if s != 200]
check(not bad, f"crawl: {len(pages)} internal pages and {len(assets)} internal assets reachable from the landing page, all 200 {bad}")

# anchors
anchor_bad, anchor_n = [], 0
frag_links = []
for u, (st, ids, links) in pages.items():
    for l in links:
        if l.startswith(("mailto:", "data:")): continue
        t = urljoin(u, l)
        tp = urlparse(t)
        if tp.netloc != ORIGIN.netloc or not tp.fragment: continue
        frag_links.append((u, t))
for u, t in frag_links:
    base, frag = urldefrag(t)
    if base in pages:
        anchor_n += 1
        if frag not in pages[base][1]:
            anchor_bad.append((u, t))
check(not anchor_bad, f"crawl: {anchor_n} static fragment links point to existing ids {anchor_bad}")

expected_pages = {BASE} | {BASE + c["slug"] + "/" for c in cats} | {BASE + s["path"] for s in sims}
# pages linked from a category's labModels list (C.02: the Game of Life page inside complex-systems-lab/)
expected_pages |= {BASE + m["path"].split("?")[0] for c in cats for m in (c.get("labModels") or {}).get("items", [])}
missing = sorted(expected_pages - set(pages))
extra = sorted(set(pages) - expected_pages)
check(not missing, f"crawl: every category and simulation page is reachable from the landing page (missing: {missing})")
check(not extra, f"crawl: no unexpected internal pages (extra: {extra})")

# the 11 public URLs that existed before the refactoring (landing + 10 simulations)
original = ["", "monte-carlo/", "markov-chain/", "schrodinger/", "double-pendulum/", "vibrating-string-beam/", "wave-interference/",
            "heat-diffusion/", "ising-model/", "orbits-n-body/", "projectile-drag/"]
orig = [(p or "/", fetch(BASE + p)[0]) for p in original]
check(len(original) == 11 and all(s == 200 for _, s in orig), f"original public URLs return 200: {orig}")

hub = fetch(BASE + "assets/hub.js")[0]
print(f"INFO assets/hub.js status {hub}")

# ---------- browser checks ----------
WIDTHS = [320, 390, 768, 1280]
all_paths = [""] + [c["slug"] + "/" for c in cats] + [s["path"] for s in sims]

CTRL_JS = r"""
(() => {
  const sel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button]';
  const small = [], tiny = [];
  for (const e of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(e);
    if (cs.display==='none' || cs.visibility==='hidden' || e.closest('[hidden]')) continue;
    const r = e.getBoundingClientRect();
    if (r.width===0 && r.height===0) continue;
    let w=r.width, h=r.height;
    if (e.tagName==='INPUT' && (e.type==='checkbox'||e.type==='radio')) {
      const lab = e.closest('label') || (e.id && document.querySelector('label[for="'+e.id+'"]'));
      if (lab) { const lr=lab.getBoundingClientRect(); w=Math.max(w,lr.width); h=Math.max(h,lr.height); }
    }
    if (e.tagName==='A' && cs.display==='inline') continue;   // inline links in running text (WCAG 2.5.8 inline exception)
    if (h < 43.5 || w < 43.5) small.push((e.textContent||e.value||'').trim().slice(0,30) + ' ' + Math.round(w) + 'x' + Math.round(h));
  }
  for (const e of document.querySelectorAll('body *')) {
    const hasText=[...e.childNodes].some(n=>n.nodeType===3 && n.textContent.trim().length>1);
    if (!hasText || e.closest('.katex') || e.closest('svg')) continue;
    const cs=getComputedStyle(e); if (cs.display==='none'||cs.visibility==='hidden') continue;
    if (parseFloat(cs.fontSize) < 12) tiny.push(e.tagName + '.' + e.className + ' ' + cs.fontSize);
  }
  return {small, tiny, overflow: document.documentElement.scrollWidth > innerWidth,
          body: parseFloat(getComputedStyle(document.body).fontSize), theme: document.documentElement.dataset.theme};
})()
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    for theme in ["dark", "light"]:
        for w in WIDTHS:
            ctx = b.new_context(viewport={"width": w, "height": 900}, color_scheme=theme,
                                has_touch=w < 1000, is_mobile=w < 768)
            pg = ctx.new_page()
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            for path in all_paths:
                errs.clear()
                resp = pg.goto(BASE + path, wait_until="networkidle")
                pg.wait_for_timeout(300)
                r = pg.evaluate(CTRL_JS)
                tag = f"{theme} {w}px {path or 'index'}"
                check(resp.status == 200 and not errs, f"{tag}: loads 200, console clean {errs}")
                check(not r["overflow"], f"{tag}: no horizontal overflow")
                check(r["theme"] == theme, f"{tag}: theme {r['theme']}")
                check(not r["small"], f"{tag}: navigation and controls >= 44 px {r['small']}")
                check(not r["tiny"] and r["body"] >= 16, f"{tag}: readable font sizes (body {r['body']} px, text under 12 px: {r['tiny'][:3]})")
            ctx.close()

    # ---------- tap-through journey, phone 390, touch ----------
    for theme in ["dark", "light"]:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, color_scheme=theme, has_touch=True, is_mobile=True)
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        T = f"journey {theme}"
        pg.goto(BASE, wait_until="networkidle")
        pg.tap('.cat-card[data-category="C.01"]')
        pg.wait_for_url("**/physics-mathematics/")
        pg.wait_for_load_state("networkidle")
        check(pg.url.endswith("/physics-mathematics/"), f"{T}: landing category card opens C.01 ({pg.url})")
        pg.locator('#cat-primary a.card[href*="double-pendulum"]').first.tap()
        pg.wait_for_url("**/double-pendulum/")
        pg.wait_for_load_state("networkidle")
        check(pg.url.endswith("/double-pendulum/"), f"{T}: category card opens Double Pendulum ({pg.url})")
        crumbs = pg.eval_on_selector_all(".crumbs a", "els => els.map(e => [e.textContent.trim(), e.getAttribute('href')])")
        check(len(crumbs) == 2 and crumbs[1][1].endswith("physics-mathematics/"), f"{T}: simulation breadcrumb {crumbs}")
        pg.locator("#connections").scroll_into_view_if_needed()
        check(pg.locator("#connections").count() == 1, f"{T}: Connections section present")
        chip = pg.locator('#connections a.chip-link', has_text="Chaos").first
        href = chip.get_attribute("href")
        chip.tap()
        pg.wait_for_load_state("networkidle")
        pg.wait_for_timeout(400)
        pressed = pg.eval_on_selector_all('.chip-btn[aria-pressed="true"]', "els => els.map(e => e.textContent.trim())")
        results = pg.eval_on_selector_all(".sim-result h3", "els => els.map(e => e.textContent.trim())")
        check("concept=chaos" in pg.url and "Chaos" in pressed and results == [s["title"] for s in sims if "chaos" in (s.get("concepts") or [])],
              f"{T}: concept chip opens the filtered browser ({pg.url}, pressed {pressed}, results {results})")
        pg.go_back()
        pg.wait_for_load_state("networkidle")
        check(pg.url.endswith("/double-pendulum/"), f"{T}: back returns to the simulation ({pg.url})")
        pg.tap('.crumbs a[href$="physics-mathematics/"]')
        pg.wait_for_url("**/physics-mathematics/")
        check(pg.url.endswith("/physics-mathematics/"), f"{T}: breadcrumb returns to the category")
        pg.tap('footer.site a[href="../"]')
        pg.wait_for_load_state("networkidle")
        check(pg.url.rstrip("/") == BASE.rstrip("/"), f"{T}: footer link returns to the landing page ({pg.url})")
        with pg.expect_navigation():
            pg.tap("header.site a.brand")
        pg.wait_for_load_state("networkidle")
        check(pg.url.rstrip("/") == BASE.rstrip("/"), f"{T}: header brand links to the landing page")
        # cross-category: Ising model (C.02) connections link to C.01
        pg.goto(BASE + "ising-model/", wait_until="networkidle")
        cross = pg.locator('#connections .conn-cats a[href$="physics-mathematics/"]')
        check(cross.count() >= 1, f"{T}: Ising model Connections links to cross-listed C.01")
        if cross.count():
            cross.first.tap(); pg.wait_for_url("**/physics-mathematics/"); pg.wait_for_load_state("networkidle")
            check(pg.url.endswith("/physics-mathematics/"), f"{T}: cross-link opens C.01 ({pg.url})")
        # related simulation card
        pg.goto(BASE + "double-pendulum/", wait_until="networkidle")
        rel = pg.locator("#connections a.conn-card")
        n = rel.count()
        if n:
            target = rel.first.get_attribute("href")
            with pg.expect_navigation():
                rel.first.tap()
            pg.wait_for_load_state("networkidle")
            check(pg.url.endswith(target.replace("../", "/")) or target.split("/")[-2] in pg.url, f"{T}: related-simulation card opens {pg.url}")
        check(n > 0, f"{T}: {n} related simulation cards in Connections")
        # TOC anchor
        pg.goto(BASE + "double-pendulum/", wait_until="networkidle")
        pg.tap('.toc a[href="#connections"]')
        pg.wait_for_timeout(300)
        check(pg.url.endswith("#connections"), f"{T}: table-of-contents link jumps to Connections ({pg.url})")
        # category page: other categories nav and concept chips
        pg.goto(BASE + "complex-systems/", wait_until="networkidle")
        pg.locator("#cat-concepts a.chip-link").first.tap()
        pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(300)
        check("concept=" in pg.url, f"{T}: category concept chip opens the concept filter ({pg.url})")
        pg.goto(BASE + "complex-systems/", wait_until="networkidle")
        pg.locator("#cat-others a").first.tap()
        pg.wait_for_load_state("networkidle")
        check(any(pg.url.endswith("/" + c["slug"] + "/") for c in cats), f"{T}: Other categories link opens a category ({pg.url})")
        check(not errs, f"{T}: no console errors {errs}")
        ctx.close()

    # dynamic anchors: every concept id used by chips, and TOC targets on simulation pages
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    pg = ctx.new_page()
    broken = []
    for s in sims:
        pg.goto(BASE + s["path"], wait_until="networkidle")
        bad_ = pg.evaluate("""[...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href').slice(1)).filter(id => id && !document.getElementById(id))""")
        if bad_: broken.append((s["path"], bad_))
    check(not broken, f"anchors: table-of-contents and in-page links on all simulation pages resolve {broken}")
    concept_ids = {c["id"] for c in json.loads(fetch(BASE + "data/concepts.json")[1])}
    used = set()
    for path in [s["path"] for s in sims] + [c["slug"] + "/" for c in cats]:
        pg.goto(BASE + path, wait_until="networkidle")
        for h in pg.eval_on_selector_all('a[href*="concept="]', "els => els.map(e => e.getAttribute('href'))"):
            used.add(h.split("concept=")[1].split("&")[0].split("#")[0])
    unknown = sorted(used - concept_ids)
    check(not unknown and len(used) > 0, f"concept links: {len(used)} concept ids linked from simulation and category pages, all defined {unknown}")
    empty = []
    for cid in sorted(used):
        pg.goto(BASE + "?concept=" + cid + "#all-simulations", wait_until="networkidle")
        pg.wait_for_timeout(250)
        n = pg.locator(".sim-result").count()
        if n == 0: empty.append(cid)
    check(not empty, f"concept links: every linked concept shows at least one simulation {empty}")
    ctx.close()
    b.close()

print(f"\n{len(passes)} passed, {len(fails)} failed")
print("ALL NAVIGATION CHECKS PASSED" if not fails else "NAVIGATION CHECKS FAILED")
sys.exit(1 if fails else 0)
