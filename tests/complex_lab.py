"""Complex Systems Laboratory checks (C.02 lab integration) and no-JavaScript checks.
Usage: python3 tests/complex_lab.py <base_url> [screenshot_dir]
At 390x844 and 1280x900, in dark and light themes: the lab loads with the site header, theme toggle,
breadcrumb and footer; all 12 selector entries switch and run (tick or generation advances) with no
console errors; every slider updates its label; references are present; no horizontal overflow;
deep links (?model=<slug>) preselect the model; the Game of Life page runs standalone and inside the lab;
navigation links (home, category, Life, lab) resolve. With JavaScript disabled, the landing page and all
five category pages still show their cards, lists and links (pre-rendered by tools/build_static.js),
and the static content matches data/*.json (node tools/build_static.js --check)."""
import sys, os, json, re, subprocess, urllib.request
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/") + "/"
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None
LAB = BASE + "complex-systems-lab/"
fails = []
results = {}

def check(cond, msg):
    print(("PASS " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)
    return cond

def status(url):
    try:
        with urllib.request.urlopen(url, timeout=30) as r:
            return r.status
    except Exception as e:
        return getattr(e, "code", 0)

def shot(pg, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        pg.screenshot(path=os.path.join(SHOTS, name + ".png"), full_page=False)

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r = subprocess.run(["node", os.path.join(ROOT_DIR, "tools", "build_static.js"), "--check"], capture_output=True, text=True)
check(r.returncode == 0, "static pre-render in sync with data: " + (r.stdout.strip() or r.stderr.strip()))

cats = json.loads(urllib.request.urlopen(BASE + "data/categories.json", timeout=30).read())
sims = json.loads(urllib.request.urlopen(BASE + "data/simulations.json", timeout=30).read())
c2 = [c for c in cats if c["id"] == "C.02"][0]
models = c2["labModels"]["items"]
check(len(models) == 12, "categories.json C.02 lists 12 lab models")
for m in models:
    check(status(BASE + m["path"].split("?")[0]) == 200, "model link resolves: " + m["path"])
for u in ["", "complex-systems/", "complex-systems-lab/", "complex-systems-lab/game-of-life.html"]:
    check(status(BASE + u) == 200, "HTTP 200 " + (u or "/"))

def collect(pg):
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror " + str(e)))
    pg.on("console", lambda m: errs.append("console " + m.text) if m.type == "error" else None)
    pg.on("requestfailed", lambda q: errs.append("failed " + q.url) if BASE in q.url else None)
    return errs

def ctx_for(b, theme, w, h, js=True):
    ctx = b.new_context(viewport={"width": w, "height": h}, color_scheme=theme, java_script_enabled=js,
                        has_touch=(w < 800), is_mobile=(w < 800))
    ctx.add_init_script("try{localStorage.setItem('csl-theme','%s')}catch(e){}" % theme)
    return ctx

with sync_playwright() as p:
    b = p.chromium.launch()
    for theme in ["dark", "light"]:
        for (w, h) in [(390, 844), (1280, 900)]:
            tag = "%s %dpx" % (theme, w)
            ctx = ctx_for(b, theme, w, h)
            pg = ctx.new_page()
            errs = collect(pg)
            pg.goto(LAB, wait_until="networkidle")
            pg.wait_for_timeout(300)
            info = pg.evaluate("""(() => ({
              theme: document.documentElement.dataset.theme,
              brand: (document.querySelector('header.site .brand')||{}).textContent,
              brandHref: (document.querySelector('header.site .brand')||{getAttribute:()=>null}).getAttribute('href'),
              toggle: !!document.getElementById('theme-toggle'),
              crumbs: [...document.querySelectorAll('.crumbs a')].map(a => [a.textContent, a.getAttribute('href')]),
              crumbCur: (document.querySelector('.crumbs [aria-current]')||{}).textContent,
              footer: !!document.querySelector('footer.site a[href="../"]'),
              options: [...document.querySelectorAll('#pick option')].map(o => o.textContent),
              refsSec: !!document.getElementById('references'), connSec: !!document.getElementById('connections'),
              secBg: getComputedStyle(document.querySelector('section.lab-sec')).backgroundColor
            }))()""")
            check(info["theme"] == theme, tag + ": theme applied")
            check("Computational Science Laboratory" in (info["brand"] or "") and info["brandHref"] == "../", tag + ": header brand links home")
            check(info["toggle"], tag + ": theme toggle present")
            check(info["crumbs"][:2] == [["Computational Science Laboratory", "../"], ["C.02 Complex Systems", "../complex-systems/"]] and info["crumbCur"] == "Complex Systems Laboratory",
                  tag + ": breadcrumb Lab > C.02 Complex Systems > Complex Systems Laboratory")
            check(info["footer"], tag + ": standard footer")
            check(len(info["options"]) == 12, tag + ": 12 selector entries (%d)" % len(info["options"]))
            check(info["refsSec"] and info["connSec"], tag + ": metadata References and Connections sections appended")
            light_bg = sum(int(v) for v in re.findall(r"\d+", info["secBg"])[:3]) > 600
            check(light_bg if theme == "light" else not light_bg, tag + ": lab panels follow theme (" + info["secBg"] + ")")
            if w == 390:
                shot(pg, "lab-phone-" + theme)
            for i, name in enumerate(info["options"]):
                key = name
                errs_before = len(errs)
                pg.select_option("#pick", str(i))
                pg.wait_for_timeout(150)
                if i == 0:
                    pg.wait_for_function("document.getElementById('life').contentDocument && document.getElementById('life').contentDocument.getElementById('gen')", timeout=10000)
                    fr = pg.frame_locator("#life")
                    pg.wait_for_timeout(400)
                    framed = pg.evaluate("(() => { const d = document.getElementById('life').contentDocument; return { framed: d.documentElement.classList.contains('framed'), headerShown: getComputedStyle(d.querySelector('header.site')).display !== 'none', h: document.getElementById('life').getBoundingClientRect().height, link: !document.getElementById('lifelink').hidden, lab: document.getElementById('lab').hidden } })()")
                    fr.locator("#run").click()
                    pg.wait_for_timeout(900)
                    gen = int(fr.locator("#gen").inner_text())
                    fr.locator("#run").click()
                    # one slider in Life: speed
                    fr.locator("#speed").evaluate("e => { e.value = 30; e.dispatchEvent(new Event('input')) }")
                    ctl_ok = fr.locator("#speedOut").inner_text() == "30"
                    ran = gen > 0
                    switched = framed["framed"] and not framed["headerShown"] and framed["link"] and framed["lab"] and framed["h"] > 600
                    refs = fr.locator("a[href^='http']").count()
                    detail = "gen %d, iframe %dpx, framed chrome hidden %s" % (gen, framed["h"], not framed["headerShown"])
                else:
                    st = pg.evaluate("({title: document.getElementById('title').textContent, lab: !document.getElementById('lab').hidden, life: document.getElementById('life').hidden, url: location.search})")
                    switched = st["lab"] and st["life"] and st["title"] in name and st["url"].startswith("?model=")
                    pg.click("#run")
                    pg.wait_for_timeout(900)
                    met = pg.inner_text("#metrics")
                    pg.click("#run")
                    m = re.search(r"Tick (\d+)", met)
                    tick = int(m.group(1)) if m else 0
                    ran = tick > 0
                    sliders = pg.evaluate("""(() => [...document.querySelectorAll('#controls input[type=range]')].map(a => {
                        const span = a.previousElementSibling; const target = String(a.min);
                        a.value = a.min; a.dispatchEvent(new Event('input')); const ok1 = span.textContent.endsWith(': ' + a.value);
                        a.value = a.max; a.dispatchEvent(new Event('input')); const ok2 = span.textContent.endsWith(': ' + a.value);
                        return ok1 && ok2; }))()""")
                    ctl_ok = len(sliders) > 0 and all(sliders)
                    pg.click("#step")
                    pg.click("#reset")
                    ctl_ok = ctl_ok and pg.inner_text("#metrics").startswith("Ready")
                    refs = pg.locator("#refs a").count()
                    detail = "tick %d, %d sliders" % (tick, len(sliders))
                over = pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
                clean = len(errs) == errs_before
                ok = switched and ran and ctl_ok and refs > 0 and not over and clean
                check(ok, "%s: %02d %s switches=%s runs=%s controls=%s refs=%d overflow=%s console-clean=%s (%s)%s" % (tag, i + 1, name, switched, ran, ctl_ok, refs, over, clean, detail, "" if clean else " " + "; ".join(errs[errs_before:])[:300]))
                results.setdefault(name, []).append(ok)
                if SHOTS and w == 390 and theme == "dark" and i in (5, 7, 10):
                    pg.select_option("#pick", str(i)); pg.wait_for_timeout(100)
                    pg.click("#run"); pg.wait_for_timeout(2500); pg.click("#run")
                    pg.locator("#view").scroll_into_view_if_needed(); shot(pg, "model-%02d-phone" % (i + 1))
            check(not errs, tag + ": no console errors on lab page" + ("" if not errs else ": " + "; ".join(errs)[:400]))
            # deep link
            pg.goto(LAB + "?model=kuramoto", wait_until="networkidle")
            check(pg.evaluate("document.getElementById('pick').value") == "7" and "Kuramoto" in pg.inner_text("#title"), tag + ": deep link ?model=kuramoto preselects model 08")
            pg.goto(LAB + "#model=logistic-map", wait_until="networkidle")
            check(pg.evaluate("document.getElementById('pick').value") == "11", tag + ": deep link #model=logistic-map preselects model 12")
            # standalone Life page
            pg.goto(LAB + "game-of-life.html", wait_until="networkidle")
            lf = pg.evaluate("""(() => ({ header: getComputedStyle(document.querySelector('header.site')).display !== 'none',
                toggle: !!document.getElementById('theme-toggle'), theme: document.documentElement.dataset.theme,
                crumbs: [...document.querySelectorAll('.crumbs a')].map(a => a.getAttribute('href')),
                back: (document.querySelector('.lab-back a')||{getAttribute:()=>null}).getAttribute('href'),
                bg: getComputedStyle(document.body).backgroundColor,
                over: document.documentElement.scrollWidth > innerWidth + 1 }))()""")
            check(lf["header"] and lf["toggle"] and lf["theme"] == theme, tag + ": Life page has header and theme toggle")
            check(lf["crumbs"] == ["../", "../complex-systems/", "./"] and lf["back"] == "./", tag + ": Life page breadcrumb and back link to lab")
            check(("rgb(238" in lf["bg"]) if theme == "light" else ("rgb(16" in lf["bg"]), tag + ": Life page background follows theme (" + lf["bg"] + ")")
            check(not lf["over"], tag + ": Life page no horizontal overflow")
            pg.click("#run"); pg.wait_for_timeout(800); pg.click("#run")
            check(int(pg.inner_text("#gen")) > 0, tag + ": Life page runs standalone")
            if SHOTS and w == 390 and theme == "dark":
                pg.evaluate("window.scrollTo(0,0)"); shot(pg, "life-phone")
            # navigation clicks
            pg.click(".lab-back a"); pg.wait_for_load_state("networkidle")
            check(pg.url.rstrip("/").endswith("complex-systems-lab"), tag + ": Life back link opens the lab")
            pg.click(".crumbs a[href='../complex-systems/']"); pg.wait_for_load_state("networkidle")
            n_models = pg.locator("#cat-models li a").count()
            check(n_models == 12 and pg.locator("#cat-planned li").count() == 0, tag + ": category page lists 12 available models, no planned items")
            check(pg.locator("#cat-primary a.card[href='../complex-systems-lab/']").count() == 1 and pg.locator("#cat-primary a.card[href='../ising-model/']").count() == 1, tag + ": category page cards for Ising and the lab")
            check(not pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1"), tag + ": category page no overflow")
            if SHOTS and w == 390 and theme == "dark":
                pg.locator("#cat-models-section").scroll_into_view_if_needed(); shot(pg, "category-c02-phone")
            pg.click("#cat-models li[data-model='sandpile'] a"); pg.wait_for_load_state("networkidle")
            check("Sandpile" in pg.inner_text("#title"), tag + ": category model link opens lab with Sandpile selected")
            pg.click("header.site .brand"); pg.wait_for_load_state("networkidle")
            card = pg.evaluate("(() => { const c = document.querySelector('.cat-card[data-category=\"C.02\"]'); return c ? +c.querySelector('[data-primary-count]').dataset.primaryCount : -1 })()")
            want = len([s for s in sims if s["primary"] == "C.02" and s.get("status") != "planned"])
            check(card == want, tag + ": landing C.02 card count %d matches metadata %d" % (card, want))
            if SHOTS and w == 390 and theme == "dark":
                pg.locator(".cat-card[data-category='C.02']").scroll_into_view_if_needed(); shot(pg, "landing-c02-card-phone")
            ctx.close()

    # ---------- no JavaScript ----------
    for (w, h) in [(390, 844), (1280, 900)]:
        ctx = ctx_for(b, "dark", w, h, js=False)
        pg = ctx.new_page()
        pg.goto(BASE, wait_until="load")
        n_cards = pg.locator(".cat-card").count()
        n_res = pg.locator("#sim-results li.sim-result").count()
        counts = pg.evaluate("[...document.querySelectorAll('.cat-card')].map(c => c.querySelector('[data-primary-count]').textContent)")
        check(n_cards == 5 and n_res == len(sims), "no-JS %dpx: landing shows 5 category cards and %d/%d simulations (%s)" % (w, n_res, len(sims), ", ".join(counts)))
        check(pg.locator(".cat-card svg.motif").count() == 5, "no-JS %dpx: landing cards include motifs" % w)
        check(pg.evaluate("getComputedStyle(document.querySelector('.browser-search')).display") == "none", "no-JS %dpx: inert filter controls hidden" % w)
        if SHOTS and w == 390:
            shot(pg, "nojs-landing-phone")
        for c in cats:
            pg.goto(BASE + c["slug"] + "/", wait_until="load")
            prim = pg.locator("#cat-primary a.card").count()
            note = pg.locator("#cat-primary .planned-note").count()
            others = pg.locator("#cat-others a").count()
            txt = pg.inner_text("main")
            want_p = len([s for s in sims if s["primary"] == c["id"]])
            ok = (prim == want_p) and (prim > 0 or note == 1) and others == 4 and len(txt) > 300 and pg.text_content("#cat-status").strip() in ("Active", "Planned")
            extra = ""
            if c["id"] == "C.02":
                ml = pg.locator("#cat-models li a").count()
                ok = ok and ml == 12 and pg.locator("#cat-cross a.card").count() >= 1
                extra = ", %d lab models, %d cross-linked" % (ml, pg.locator("#cat-cross a.card").count())
                if SHOTS and w == 390:
                    shot(pg, "nojs-category-c02-phone")
            check(ok, "no-JS %dpx: %s page shows %d simulation cards%s, %d other-category links, %d chars of text" % (w, c["slug"], prim, extra, others, len(txt)))
        ctx.close()
    b.close()

print("\nPer-model summary:")
for k, v in results.items():
    print("  %-40s %s (%d/%d runs)" % (k, "PASS" if all(v) else "FAIL", sum(v), len(v)))
total = sum(1 for _ in [0])
print("\n%d failure(s)" % len(fails))
sys.exit(1 if fails else 0)
