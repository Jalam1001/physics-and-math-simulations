
"""Compare a regression run with the pre-refactor baseline.
Usage: python3 tests/compare.py tests/baseline-pre-refactor.json tests/results/phase-b-local.json
Deterministic observables must match exactly; timing/RNG-dependent ones are checked against ranges."""
import json, sys
base = json.load(open(sys.argv[1]))
new = json.load(open(sys.argv[2]))
RANGE = {  # timing- or RNG-state-dependent values: acceptable ranges from repeated baseline runs
    ("schrodinger", "barrier", "transmitted"): (0.0785, 0.0805),
    ("schrodinger", "barrier", "reflected"): (0.895, 0.902),
    ("ising-model", "absM_T3_5"): (0.04, 0.08),
}
def flat(d, pre=()):
    out = {}
    if isinstance(d, dict):
        for k, v in d.items(): out.update(flat(v, pre + (k,)))
    else: out[pre] = d
    return out
problems, rows = [], []
for key, v in new["pages"].items():
    name = key.split("@")[0]
    for vp, r in v.items():
        if r["http_status"] != 200: problems.append(f"{key} {vp}: HTTP {r['http_status']}")
        if r["console_errors"]: problems.append(f"{key} {vp}: console {r['console_errors']}")
        if r["failed_requests"]: problems.append(f"{key} {vp}: failed {r['failed_requests']}")
        if r["horizontal_overflow"]: problems.append(f"{key} {vp}: horizontal overflow")
        exp_theme = "light" if key.endswith("@light") else "dark"
        if r.get("theme") != exp_theme: problems.append(f"{key} {vp}: theme {r.get('theme')}")
        a = r.get("animation")
        if a and not a["advanced"]: problems.append(f"{key} {vp}: animation did not advance")
        b = base["pages"].get(name, {}).get(vp)
        if b and b.get("katex_elements") is not None and r.get("katex_elements") != b.get("katex_elements"):
            problems.append(f"{key} {vp}: KaTeX count {r.get('katex_elements')} vs baseline {b.get('katex_elements')}")
    if "phone" in v and v["phone"].get("observables_error"): problems.append(f"{key}: observables error {v['phone']['observables_error']}")
    obs = v.get("phone", {}).get("observables")
    bobs = base["pages"].get(name, {}).get("phone", {}).get("observables")
    if obs is not None and bobs is not None:
        fo, fb = flat(obs), flat(bobs)
        diffs = []
        for k in set(fo) | set(fb):
            if k and k[-1] in ("t", "max", "min", "eight_live_drift_readout"): continue  # depend on elapsed animation time (frame timing)
            val, bv = fo.get(k), fb.get(k)
            rng = RANGE.get((name,) + k)
            if rng:
                if not (isinstance(val, (int, float)) and rng[0] <= val <= rng[1]): diffs.append(f"{'.'.join(k)}={val} outside {rng}")
            elif val != bv:
                diffs.append(f"{'.'.join(k)}: {bv} -> {val}")
        status = "match" if not diffs else "DIFF"
        if diffs and not key.endswith("@light"): problems += [f"{name}: " + d for d in diffs]
        if diffs and key.endswith("@light"): problems += [f"{name} light: " + d for d in diffs]
        rows.append((key, status, diffs))
for r in rows: print(r[0], r[1], r[2] if r[2] else "")
print("PROBLEMS:" if problems else "ALL CHECKS PASSED", *problems, sep="\n  ")
sys.exit(1 if problems else 0)
