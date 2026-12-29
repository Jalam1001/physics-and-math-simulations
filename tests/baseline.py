"""Regression baseline (Phase A harness, extended in Phase B with theme and category-page checks) for physics-and-math-simulations.
Usage: python3 tests/baseline.py <base_url> <out.json> [label] [theme]
  theme: dark (default), light, or both. The theme is set through prefers-color-scheme.
Loads every page at phone 390x844 and desktop 1280x800, checks console errors, failed
requests, horizontal overflow, KaTeX, animation advance, and records scientific observables.
Stochastic pages are made reproducible by installing a seeded Math.random (mulberry32)
before page scripts run; the pages themselves are not modified."""
import sys, json, time, math, datetime, os
from playwright.sync_api import sync_playwright

BASE = sys.argv[1].rstrip("/") + "/"
OUT = sys.argv[2]
LABEL = sys.argv[3] if len(sys.argv) > 3 else "local"
THEME = sys.argv[4] if len(sys.argv) > 4 else "dark"
SHOTDIR = os.environ.get("SHOTDIR", "")
CATEGORY_PAGES = ["physics-mathematics", "complex-systems", "game-theory", "information-theory", "reinforcement-learning"]

SEED_JS = """
(() => { let a = 20261229 >>> 0;
  Math.random = function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
"""

PAGES = ["monte-carlo", "markov-chain", "schrodinger", "double-pendulum", "vibrating-string-beam",
         "wave-interference", "heat-diffusion", "ising-model", "orbits-n-body", "projectile-drag"]
VIEWPORTS = {"phone": {"width": 390, "height": 844, "mobile": True},
             "desktop": {"width": 1280, "height": 800, "mobile": False}}

# progress readout used to confirm the animation advances
PROGRESS = {
  "monte-carlo": "pi-n", "markov-chain": "mk-step", "schrodinger": "sq-time", "double-pendulum": "dp-time",
  "vibrating-string-beam": "vb-time", "wave-interference": "wi-lam", "heat-diffusion": "hd-time",
  "ising-model": "is-sweeps", "orbits-n-body": "ob-time", "projectile-drag": "pj-time"}
START_BTN = {"monte-carlo": "#pi-start", "markov-chain": "#mk-run", "schrodinger": "#sq-play", "double-pendulum": "#dp-play"}

OBS = {}
HEAT_SUM = "(() => { const u=__hd.u; let s=0; for (let j=1;j<=120;j++) for (let i=1;i<=120;i++) s+=u[j*122+i]; return +s.toFixed(2); })()"

def obs_monte_carlo(pg):
    pg.fill("#pi-seed", "baseline")
    pg.click("#pi-apply-seed")
    pg.select_option("#pi-cap", "100000")
    pg.evaluate("window.__mc.pi.S.speed = 5000")
    pg.click("#pi-start")
    pg.wait_for_function("window.__mc.pi.S.n >= 100000", timeout=30000)
    r = pg.evaluate("({n: __mc.pi.S.n, hits: __mc.pi.S.hits, est: 4*__mc.pi.S.hits/__mc.pi.S.n})")
    # repeat to confirm reproducibility with the same seed
    pg.click("#pi-apply-seed"); pg.evaluate("window.__mc.pi.S.speed = 5000"); pg.click("#pi-start")
    pg.wait_for_function("window.__mc.pi.S.n >= 100000", timeout=30000)
    r2 = pg.evaluate("({hits: __mc.pi.S.hits})")
    pg.click("#tab-int")
    pg.fill("#int-seed", "baseline"); pg.click("#int-apply-seed")
    pg.evaluate("window.__mc.integ.S.speed = 5000")
    pg.click("#int-start")
    pg.wait_for_function("window.__mc.integ.S.n >= window.__mc.integ.S.cap", timeout=30000)
    ri = pg.evaluate("({n: __mc.integ.S.n, hits: __mc.integ.S.hits, exact: __mc.exact})")
    return {"seed": "baseline", "pi_N": r["n"], "pi_hits": r["hits"], "pi_estimate": round(r["est"], 6),
            "pi_repeat_hits_equal": r2["hits"] == r["hits"],
            "integral_default_fn": pg.input_value("#int-fn"), "integral_N": ri["n"], "integral_hits": ri["hits"],
            "integral_exact": ri["exact"]}

def obs_markov(pg):
    out = {}
    for preset in ["weather", "two", "web", "ruin"]:
        pg.select_option("#mk-preset", preset)
        out[preset] = pg.evaluate("({pi: __mk.S.pi.map(x=>+x.toFixed(6)), limit: __mk.S.limitDist.map(x=>+x.toFixed(6)), absorbing: __mk.S.isAbsorbing})")
    pg.select_option("#mk-preset", "weather")
    pg.select_option("#mk-walkers", "200")
    pg.evaluate("__mk.S.speed = 200")
    pg.click("#mk-run")
    pg.wait_for_function("__mk.S.step >= 3000", timeout=60000)
    pg.evaluate("__mk.S.running = false")
    emp = pg.evaluate("({step: __mk.S.step, visits: __mk.S.visits.slice(), tv: +document.getElementById('mk-tv').textContent})")
    tot = sum(emp["visits"])
    out["weather_seeded_run"] = {"steps": emp["step"], "visit_fractions": [round(v / tot, 4) for v in emp["visits"]], "tv_readout": emp["tv"]}
    return out

def obs_schrodinger(pg):
    out = {}
    # barrier default
    pg.click("#sq-play")
    pg.wait_for_function("__sq.S.t > 0", timeout=5000)
    pg.wait_for_function("!__sq.S.running", timeout=60000)
    out["barrier"] = pg.evaluate("(() => { const p = __sq.splitProbs(); return {t: +__sq.S.t.toFixed(3), norm: +__sq.norm().toFixed(6), transmitted: +p.right.toFixed(5), reflected: +p.left.toFixed(5), V0: __sq.S.V0, bw: __sq.S.bw, k0: __sq.S.k0, theoryT_at_E: +__sq.barrierT(__sq.S.k0*__sq.S.k0/2).toFixed(5)}; })()")
    pg.select_option("#sq-mode", "well")
    pg.select_option("#sq-init", "eigen")
    pg.click("#sq-reset")
    x0 = pg.evaluate("__sq.meanX()")
    pg.click("#sq-play"); pg.wait_for_timeout(2500)
    out["well_eigenstate"] = pg.evaluate("({t: +__sq.S.t.toFixed(3), norm: +__sq.norm().toFixed(6), meanX: +__sq.meanX().toFixed(5), E: +__sq.meanE().toFixed(5), E1_exact: +__sq.eigenEnergy(1).toFixed(5)})")
    out["well_eigenstate"]["meanX_start"] = round(x0, 5)
    pg.select_option("#sq-mode", "free")
    pg.click("#sq-reset"); pg.click("#sq-play"); pg.wait_for_timeout(2500)
    out["free_packet"] = pg.evaluate("({t: +__sq.S.t.toFixed(3), norm: +__sq.norm().toFixed(6)})")
    return out

def obs_double_pendulum(pg):
    if not pg.evaluate("__dp.t > 0"):
        pg.click("#dp-play")
    pg.wait_for_function("__dp.t >= 10", timeout=60000)
    pg.click("#dp-play")
    return pg.evaluate("(() => { const s = __sanity(); return {t: s.t, energyDrift: s.energyDrift, separation_deg: s.sepDeg, pendulums: __dp.pend.length, E_readout: document.getElementById('dp-drift').textContent}; })()")

def obs_vibrating(pg):
    out = {}
    for sysname in ["string", "ss", "cant"]:
        pg.select_option("#vb-system", sysname)
        out[sysname] = pg.evaluate("(() => { const s = __sanity(); return {freqs_relative: s.freqs, ampAtF1: +s.ampAtF1.toFixed(6), ampMid: +s.ampMid.toFixed(6), ampAtF2: +s.ampAtF2.toFixed(6)}; })()")
    return out

def obs_wave(pg):
    out = {}
    for mode in ["double", "single"]:
        pg.evaluate(f"__wi.setMode('{mode}')")
        pg.wait_for_timeout(300)
        out[mode] = pg.evaluate("""(() => {
          const ys = [], a = [], b = [];
          for (let i = 0; i <= 200; i++) { const y = -3 + 6 * i / 200; ys.push(y); a.push(screenIntensity(y)); b.push(theoryIntensity(y)); }
          const m = (v) => v.reduce((s, x) => s + x, 0) / v.length;
          const ma = m(a), mb = m(b); let num = 0, da = 0, db = 0;
          for (let i = 0; i < a.length; i++) { num += (a[i]-ma)*(b[i]-mb); da += (a[i]-ma)**2; db += (b[i]-mb)**2; }
          return {correlation: +(num / Math.sqrt(da * db)).toFixed(6), lambda: S.lambda};
        })()""".replace("screenIntensity", "__wi.screenIntensity").replace("theoryIntensity", "__wi.theoryIntensity").replace("S.lambda", "__wi.S.lambda"))
    return out

def obs_heat(pg):
    out = {}
    pg.wait_for_function("__hd.t > 5", timeout=30000)
    out["spot_insulated"] = pg.evaluate("__sanity()")
    out["spot_insulated"]["heat_sum"] = pg.evaluate(HEAT_SUM)
    pg.select_option("#hd-preset", "plates"); pg.wait_for_timeout(1500)
    out["plates"] = pg.evaluate("__sanity()")
    pg.select_option("#hd-preset", "spot"); pg.select_option("#hd-bc", "fixed"); pg.wait_for_timeout(1500)
    out["spot_fixed_edges"] = pg.evaluate("__sanity()")
    out["spot_fixed_edges"]["heat_sum"] = pg.evaluate(HEAT_SUM)
    out["spot_fixed_edges"]["bc"] = pg.evaluate("__hd.bc")
    return out

def obs_ising(pg):
    return pg.evaluate("__sanity()")

def obs_orbits(pg):
    r = pg.evaluate("__sanity()")
    pg.select_option("#ob-preset", "eight"); pg.wait_for_timeout(2000)
    r["eight_live_drift_readout"] = pg.inner_text("#ob-drift")
    return r

def obs_projectile(pg):
    return pg.evaluate("__sanity()")

OBS = {"monte-carlo": obs_monte_carlo, "markov-chain": obs_markov, "schrodinger": obs_schrodinger,
       "double-pendulum": obs_double_pendulum, "vibrating-string-beam": obs_vibrating,
       "wave-interference": obs_wave, "heat-diffusion": obs_heat, "ising-model": obs_ising,
       "orbits-n-body": obs_orbits, "projectile-drag": obs_projectile}

def check_page(browser, name, vpname, shots=False, theme="dark"):
    vp = VIEWPORTS[vpname]
    ctx = browser.new_context(viewport={"width": vp["width"], "height": vp["height"]}, device_scale_factor=2 if vp["mobile"] else 1,
                              is_mobile=vp["mobile"], has_touch=vp["mobile"], color_scheme=theme)
    ctx.add_init_script(SEED_JS)
    pg = ctx.new_page()
    errors, failed = [], []
    pg.on("console", lambda m: errors.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    pg.on("response", lambda r: failed.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    pg.on("requestfailed", lambda r: failed.append("failed " + r.url))
    url = BASE + (name + "/" if name else "")
    resp = pg.goto(url, wait_until="networkidle", timeout=60000)
    res = {"url": url, "http_status": resp.status if resp else None, "theme": pg.evaluate("document.documentElement.getAttribute('data-theme')")}
    pg.wait_for_timeout(500)
    if name in CATEGORY_PAGES:
        res["cards"] = pg.locator(".card h3").all_inner_texts()
        res["status"] = pg.inner_text("#cat-status")
    elif name:
        res["katex_elements"] = pg.locator(".katex").count()
        res["sections"] = pg.locator("section.block h2").all_inner_texts()
        pid = PROGRESS[name]
        snap = "() => Array.from(document.querySelectorAll('canvas')).map(c => c.toDataURL()).join('')"
        before = pg.inner_text("#" + pid)
        canvas_before = pg.evaluate(snap)
        started_by = "auto"
        if name in START_BTN:
            pg.click(START_BTN[name]); started_by = START_BTN[name]
        pg.wait_for_timeout(2500)
        after = pg.inner_text("#" + pid)
        canvas_after = pg.evaluate(snap)
        res["animation"] = {"readout": pid, "before": before, "after_2.5s": after, "readout_changed": before != after,
                            "canvas_changed": canvas_before != canvas_after,
                            "advanced": (before != after) or (canvas_before != canvas_after), "started_by": started_by}
    else:
        res["cards"] = pg.locator(".card h3").all_inner_texts()
        res["topic_groups"] = pg.locator(".topic h2").all_inner_texts()
    res["horizontal_overflow"] = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth")
    res["scroll_width"] = pg.evaluate("document.documentElement.scrollWidth")
    if name and name not in CATEGORY_PAGES and vpname == "phone":
        try:
            res["observables"] = OBS[name](pg)
        except Exception as e:
            res["observables_error"] = str(e)[:300]
        if name in ("monte-carlo",):
            pass
    if shots and name and SHOTDIR:
        sim = pg.locator("#simulation")
        if sim.count():
            pg.evaluate("document.getElementById('simulation').scrollIntoView({block:'start'})")
        pg.screenshot(path=f"{SHOTDIR}/{name}-{vpname}-{theme}.png")
    res["console_errors"] = errors
    res["failed_requests"] = failed
    ctx.close()
    return res

def main():
    result = {"label": LABEL, "base_url": BASE, "generated": datetime.datetime.now().isoformat(timespec="seconds"),
              "math_random": "seeded mulberry32 (seed 20261229) installed before page scripts", "pages": {}}
    themes = ["dark", "light"] if THEME == "both" else [THEME]
    result["themes"] = themes
    with sync_playwright() as p:
        browser = p.chromium.launch()
        result["browser"] = browser.version
        for theme in themes:
          for name in [""] + PAGES + CATEGORY_PAGES:
            key = (name or "hub") + ("" if theme == "dark" else "@" + theme)
            result["pages"][key] = {}
            for vpname in VIEWPORTS:
                result["pages"][key][vpname] = check_page(browser, name, vpname, shots=(LABEL == "local"), theme=theme)
            print(key, json.dumps({v: {k: result["pages"][key][v].get(k) for k in ("http_status", "katex_elements", "horizontal_overflow", "console_errors", "failed_requests")} | {"anim": (result["pages"][key][v].get("animation") or {}).get("advanced")} for v in VIEWPORTS}), flush=True)
            if "phone" in result["pages"][key]:
                print("   obs:", json.dumps(result["pages"][key]["phone"].get("observables") or result["pages"][key]["phone"].get("observables_error")), flush=True)
        browser.close()
    with open(OUT, "w") as f:
        json.dump(result, f, indent=2, ensure_ascii=False)

main()
