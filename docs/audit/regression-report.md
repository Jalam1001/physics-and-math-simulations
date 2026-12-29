# Regression testing report — Computational Science Laboratory refactor

Phase D verification of the refactoring of the Physics and Math Simulations site into the Computational Science Laboratory. Prepared December 29, 2026.

- Site: https://jalam1001.github.io/physics-and-math-simulations/
- Repository: https://github.com/Jalam1001/physics-and-math-simulations (name and base URL unchanged)
- Pre-refactor snapshot: tag `v1.0-pre-refactor` and branch `archive/pre-refactor`
- Verified commit before this report: `38a3f0c` (Phase D changes)

## Summary

Every one of the 10 existing simulations gives the same scientific results after the refactoring as in the pre-refactor baseline, in both dark and light mode, locally and on the live GitHub Pages site. The landing-page, navigation and mobile-usability checks all pass on the live site. All nine acceptance criteria of the PRD (§11) are met.

| Check | Where | Result file | Passed | Failed |
|---|---|---|---|---|
| Simulation regression vs pre-refactor baseline (`baseline.py` + `compare.py`) | live | [phase-d-live-compare.txt](../../tests/results/phase-d-live-compare.txt) | 20 of 20 simulation/theme runs match | 0 |
| Simulation regression vs pre-refactor baseline | local | [phase-d-final-local-compare.txt](../../tests/results/phase-d-final-local-compare.txt) | 20 of 20 simulation/theme runs match | 0 |
| Landing page, category cards, browser, filters, concept links | live | [phase-d-landing-live.txt](../../tests/results/phase-d-landing-live.txt) | 517 | 0 |
| Landing page, category cards, browser, filters, concept links | local | [phase-d-landing-local.txt](../../tests/results/phase-d-landing-local.txt) | 517 | 0 |
| Navigation, link crawl, original URLs, touch targets, phone journey | live | [phase-d-nav-live.txt](../../tests/results/phase-d-nav-live.txt) | 682 | 0 |
| Navigation, link crawl, original URLs, touch targets, phone journey | local | [phase-d-nav-local.txt](../../tests/results/phase-d-nav-local.txt) | 682 | 0 |

Pass and fail counts are the number of lines starting with `PASS` and `FAIL` in each file. The compare files print one `match` line per simulation and theme (10 simulations × dark and light) and end with `ALL CHECKS PASSED`.

The live navigation run recorded earlier in Phase D was cut off after 124 PASS lines when the run was interrupted. It was rerun to completion against the live site for this report: 682 passed, 0 failed, `ALL NAVIGATION CHECKS PASSED`.

## Baseline

The baseline was recorded in Phase A before any change, with `docs/audit/baseline/baseline.py` (the same harness as `tests/baseline.py`):

- [docs/audit/baseline/baseline-local.json](baseline/baseline-local.json), identical to [tests/baseline-pre-refactor.json](../../tests/baseline-pre-refactor.json), which `compare.py` compares against
- [docs/audit/baseline/baseline-live.json](baseline/baseline-live.json), the same run against the deployed site
- [docs/audit/baseline/live-urls.txt](baseline/live-urls.txt), the 11 original public URLs and shared assets, all returning 200
- [docs/audit/baseline/shots/](baseline/shots/), phone and desktop screenshots of each simulation

`Math.random` is replaced by a seeded generator (seed 20261229) before page scripts run, so stochastic simulations repeat. Each page is loaded at phone size (390×844) and desktop size (1280×800) in Chromium 159.

## What is compared

`tests/compare.py` checks, for every page and viewport:

- HTTP status 200, no console errors, no failed requests, no horizontal overflow
- the expected theme (dark, or light for `@light` runs)
- the animation advanced
- the KaTeX element count equals the baseline
- scientific observables equal the baseline exactly

Exceptions, fixed in `compare.py`: values that depend on elapsed animation time (keys ending in `t`, `max`, `min`, and `eight_live_drift_readout`) are recorded but not compared. Three timing- or RNG-dependent values are checked against ranges taken from repeated baseline runs: Schrödinger `barrier.transmitted` (0.0785–0.0805) and `barrier.reflected` (0.895–0.902), and Ising `absM_T3_5` (0.04–0.08).

## Coverage

| Suite | Widths | Themes | Pages |
|---|---|---|---|
| `baseline.py` regression | 390, 1280 | dark, light | landing page, 10 simulations, 5 category pages (64 page/viewport records per run) |
| `landing.py` | 320, 390, 768, 1280 | dark, light | landing page and category pages |
| `navigation.py` | 320, 390, 768, 1280 | dark, light | all 16 internal pages; phone tap-through journey in both themes |

320 and 390 px stand for phones, 768 px for tablets, and 1280 px for desktop.

In the final live regression run ([phase-d-live.json](../../tests/results/phase-d-live.json)), all 64 page/viewport records returned 200 with no console errors, no failed requests and no horizontal overflow.

## Baseline vs final, per simulation

Values are taken from `tests/baseline-pre-refactor.json` (baseline), `tests/results/phase-d-live.json` (final live, dark and light) and `tests/results/phase-d-final-local.json` (final local, dark).

### Monte Carlo (`monte-carlo/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `seed` | baseline | baseline | baseline | baseline | match |
| `pi_N` | 100000 | 100000 | 100000 | 100000 | match |
| `pi_hits` | 78670 | 78670 | 78670 | 78670 | match |
| `pi_estimate` | 3.1468 | 3.1468 | 3.1468 | 3.1468 | match |
| `pi_repeat_hits_equal` | True | True | True | True | match |
| `integral_default_fn` | sin | sin | sin | sin | match |
| `integral_N` | 100000 | 100000 | 100000 | 100000 | match |
| `integral_hits` | 60687 | 60687 | 60687 | 60687 | match |
| `integral_exact` | 2 | 2 | 2 | 2 | match |

### Markov chain (`markov-chain/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `weather.pi` | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] | match |
| `weather.limit` | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] | match |
| `weather.absorbing` | False | False | False | False | match |
| `two.pi` | [0.714286, 0.285714] | [0.714286, 0.285714] | [0.714286, 0.285714] | [0.714286, 0.285714] | match |
| `two.limit` | [0.714286, 0.285714] | [0.714286, 0.285714] | [0.714286, 0.285714] | [0.714286, 0.285714] | match |
| `two.absorbing` | False | False | False | False | match |
| `web.pi` | [0.372527, 0.195824, 0.394149, 0.0375] | [0.372527, 0.195824, 0.394149, 0.0375] | [0.372527, 0.195824, 0.394149, 0.0375] | [0.372527, 0.195824, 0.394149, 0.0375] | match |
| `web.limit` | [0.372527, 0.195824, 0.394149, 0.0375] | [0.372527, 0.195824, 0.394149, 0.0375] | [0.372527, 0.195824, 0.394149, 0.0375] | [0.372527, 0.195824, 0.394149, 0.0375] | match |
| `web.absorbing` | False | False | False | False | match |
| `ruin.pi` | [0.5, 0, 0, 0, 0.5] | [0.5, 0, 0, 0, 0.5] | [0.5, 0, 0, 0, 0.5] | [0.5, 0, 0, 0, 0.5] | match |
| `ruin.limit` | [0.5, 0, 0, 0, 0.5] | [0.5, 0, 0, 0, 0.5] | [0.5, 0, 0, 0, 0.5] | [0.5, 0, 0, 0, 0.5] | match |
| `ruin.absorbing` | True | True | True | True | match |
| `weather_seeded_run.steps` | 3000 | 3000 | 3000 | 3000 | match |
| `weather_seeded_run.visit_fractions` | [0.4565, 0.2826, 0.261] | [0.4565, 0.2826, 0.261] | [0.4565, 0.2826, 0.261] | [0.4565, 0.2826, 0.261] | match |
| `weather_seeded_run.tv_readout` | 0.0001 | 0.0001 | 0.0001 | 0.0001 | match |

### Schrödinger equation (`schrodinger/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `barrier.t` | 7.75 | 7.7 | 7.65 | 7.7 | not compared (depends on elapsed animation time) |
| `barrier.norm` | 1 | 1 | 1 | 1 | match |
| `barrier.transmitted` | 0.07996 | 0.07962 | 0.07924 | 0.07962 | within accepted range 0.0785–0.0805 |
| `barrier.reflected` | 0.89959 | 0.89836 | 0.89706 | 0.89836 | within accepted range 0.895–0.902 |
| `barrier.V0` | 5 | 5 | 5 | 5 | match |
| `barrier.bw` | 1.0050000000000001 | 1.0050000000000001 | 1.0050000000000001 | 1.0050000000000001 | match |
| `barrier.k0` | 2.5 | 2.5 | 2.5 | 2.5 | match |
| `barrier.theoryT_at_E` | 0.07382 | 0.07382 | 0.07382 | 0.07382 | match |
| `well_eigenstate.t` | 7.5 | 7.5 | 7.5 | 7.5 | not compared (depends on elapsed animation time) |
| `well_eigenstate.norm` | 1 | 1 | 1 | 1 | match |
| `well_eigenstate.meanX` | 5 | 5 | 5 | 5 | match |
| `well_eigenstate.E` | 0.04918 | 0.04918 | 0.04918 | 0.04918 | match |
| `well_eigenstate.E1_exact` | 0.04935 | 0.04935 | 0.04935 | 0.04935 | match |
| `well_eigenstate.meanX_start` | 5.0 | 5.0 | 5.0 | 5.0 | match |
| `free_packet.t` | 7.5 | 7.5 | 7.5 | 7.5 | not compared (depends on elapsed animation time) |
| `free_packet.norm` | 1 | 1 | 1 | 1 | match |

### Double pendulum (`double-pendulum/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `t` | 10.05 | 10.05 | 10.05 | 10.05 | not compared (depends on elapsed animation time) |
| `energyDrift` | 4.79e-10 | 4.79e-10 | 4.79e-10 | 4.79e-10 | match |
| `separation_deg` | 59.86942655956772 | 59.86942655956772 | 59.86942655956772 | 59.86942655956772 | match |
| `pendulums` | 3 | 3 | 3 | 3 | match |
| `E_readout` | 4.8e-10 | 4.8e-10 | 4.8e-10 | 4.8e-10 | match |

### Vibrating string and beam (`vibrating-string-beam/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `string.freqs_relative` | [1, 2, 3, 4, 5] | [1, 2, 3, 4, 5] | [1, 2, 3, 4, 5] | [1, 2, 3, 4, 5] | match |
| `string.ampAtF1` | 0.166618 | 0.166618 | 0.166618 | 0.166618 | match |
| `string.ampMid` | 0.004217 | 0.004217 | 0.004217 | 0.004217 | match |
| `string.ampAtF2` | 0.057891 | 0.057891 | 0.057891 | 0.057891 | match |
| `ss.freqs_relative` | [1, 4, 9, 16, 25] | [1, 4, 9, 16, 25] | [1, 4, 9, 16, 25] | [1, 4, 9, 16, 25] | match |
| `ss.ampAtF1` | 0.165838 | 0.165838 | 0.165838 | 0.165838 | match |
| `ss.ampMid` | 0.000816 | 0.000816 | 0.000816 | 0.000816 | match |
| `ss.ampAtF2` | 0.014387 | 0.014387 | 0.014387 | 0.014387 | match |
| `cant.freqs_relative` | [1, 6.267, 17.547, 34.386, 56.843] | [1, 6.267, 17.547, 34.386, 56.843] | [1, 6.267, 17.547, 34.386, 56.843] | [1, 6.267, 17.547, 34.386, 56.843] | match |
| `cant.ampAtF1` | 0.004728 | 0.004728 | 0.004728 | 0.004728 | match |
| `cant.ampMid` | 0.000283 | 0.000283 | 0.000283 | 0.000283 | match |
| `cant.ampAtF2` | 0.001788 | 0.001788 | 0.001788 | 0.001788 | match |

### Wave interference (`wave-interference/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `double.correlation` | 0.999927 | 0.999927 | 0.999927 | 0.999927 | match |
| `double.lambda` | 1.04 | 1.04 | 1.04 | 1.04 | match |
| `single.correlation` | 1 | 1 | 1 | 1 | match |
| `single.lambda` | 1.04 | 1.04 | 1.04 | 1.04 | match |

### Heat diffusion (`heat-diffusion/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `spot_insulated.t` | 316.8 | 316.8 | 315.36 | 318.24 | not compared (depends on elapsed animation time) |
| `spot_insulated.preset` | spot | spot | spot | spot | match |
| `spot_insulated.min` | 0.1 | 0.1 | 0.1 | 0.1 | not compared (depends on elapsed animation time) |
| `spot_insulated.max` | 5.37 | 5.37 | 5.4 | 5.35 | not compared (depends on elapsed animation time) |
| `spot_insulated.avg` | 1.57 | 1.57 | 1.57 | 1.57 | match |
| `spot_insulated.nonFinite` | 0 | 0 | 0 | 0 | match |
| `spot_insulated.r` | 0.24 | 0.24 | 0.24 | 0.24 | match |
| `spot_insulated.heat_sum` | 22619.47 | 22619.47 | 22619.47 | 22619.47 | match |
| `plates.t` | 131.04 | 131.04 | 131.04 | 129.6 | not compared (depends on elapsed animation time) |
| `plates.preset` | plates | plates | plates | plates | match |
| `plates.min` | -100 | -100 | -100 | -100 | not compared (depends on elapsed animation time) |
| `plates.max` | 100 | 100 | 100 | 100 | not compared (depends on elapsed animation time) |
| `plates.avg` | 0 | 0 | 0 | 0 | match |
| `plates.nonFinite` | 0 | 0 | 0 | 0 | match |
| `plates.r` | 0.24 | 0.24 | 0.24 | 0.24 | match |
| `spot_fixed_edges.t` | 131.04 | 131.04 | 131.04 | 131.04 | not compared (depends on elapsed animation time) |
| `spot_fixed_edges.preset` | spot | spot | spot | spot | match |
| `spot_fixed_edges.min` | 0 | 0 | 0 | 0 | not compared (depends on elapsed animation time) |
| `spot_fixed_edges.max` | 12.06 | 12.06 | 12.06 | 12.06 | not compared (depends on elapsed animation time) |
| `spot_fixed_edges.avg` | 1.57 | 1.57 | 1.57 | 1.57 | match |
| `spot_fixed_edges.nonFinite` | 0 | 0 | 0 | 0 | match |
| `spot_fixed_edges.r` | 0.24 | 0.24 | 0.24 | 0.24 | match |
| `spot_fixed_edges.heat_sum` | 22578.17 | 22578.17 | 22578.17 | 22578.17 | match |
| `spot_fixed_edges.bc` | fixed | fixed | fixed | fixed | match |

### Ising model (`ising-model/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `Tc` | 2.2692 | 2.2692 | 2.2692 | 2.2692 | match |
| `absM_T1_5` | 0.987 | 0.987 | 0.987 | 0.987 | match |
| `absM_T3_5` | 0.058 | 0.054 | 0.069 | 0.054 | within accepted range 0.04–0.08 |
| `exactM_T1_5` | 0.986 | 0.986 | 0.986 | 0.986 | match |

### Orbits and N-body (`orbits-n-body/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `eightEnergyDrift` | 5.89e-7 | 5.89e-7 | 5.89e-7 | 5.89e-7 | match |
| `eightReturnDistance` | 0 | 0 | 0 | 0 | match |
| `ellipseEnergyDrift` | 2.95e-5 | 2.95e-5 | 2.95e-5 | 2.95e-5 | match |
| `eight_live_drift_readout` | 2.9e-7 | 2.5e-7 | 2.6e-7 | 2.6e-7 | not compared (depends on elapsed animation time) |

### Projectile with drag (`projectile-drag/`)

| Observable | Pre-refactor baseline | Final live, dark | Final live, light | Final local | Result |
|---|---|---|---|---|---|
| `vacuumRange` | 91.743 | 91.743 | 91.743 | 91.743 | match |
| `vacuumExact` | 91.743 | 91.743 | 91.743 | 91.743 | match |
| `optVacuum` | 45 | 45 | 45 | 45 | match |
| `optLinear` | 40 | 40 | 40 | 40 | match |
| `optQuadratic` | 39 | 39 | 39 | 39 | match |
| `rangeLinear` | 63.1 | 63.1 | 63.1 | 63.1 | match |
| `rangeQuadratic` | 41.55 | 41.55 | 41.55 | 41.55 | match |
| `t` | 4.36 | 4.35 | 4.35 | 4.36 | not compared (depends on elapsed animation time) |

## Key results

| Simulation | Observable | Baseline | Final live |
|---|---|---|---|
| Monte Carlo | π estimate, N = 100000 | 3.1468 | 3.1468 |
| Markov chain | weather stationary distribution | [0.456522, 0.282609, 0.26087] | [0.456522, 0.282609, 0.26087] |
| Schrödinger | barrier norm | 1 | 1 |
| Double pendulum | relative energy drift | 4.792e-10 | 4.792e-10 |
| Vibrating string and beam | cantilever relative frequencies | [1, 6.267, 17.547, 34.386, 56.843] | [1, 6.267, 17.547, 34.386, 56.843] |
| Wave interference | double-slit correlation with theory | 0.999927 | 0.999927 |
| Heat diffusion | heat sum, spot with fixed edges | 22578.17 | 22578.17 |
| Ising model | \|M\| at T = 1.5 (exact 0.986) | 0.987 | 0.987 |
| Orbits and N-body | figure-eight return distance | 0 | 0 |
| Projectile with drag | vacuum range (m) | 91.743 | 91.743 |
| Projectile with drag | optimum angle, quadratic drag (°) | 39 | 39 |

## Earlier runs

One intermediate Phase D local run, [phase-d-local-compare.txt](../../tests/results/phase-d-local-compare.txt), reported a single difference: heat diffusion `spot_fixed_edges.heat_sum` 22578.17 → 22575.48 in dark mode. The immediate rerun ([phase-d-local-rerun-compare.txt](../../tests/results/phase-d-local-rerun-compare.txt)), the final local run and the final live run all matched the baseline for this value, so it was a one-off timing variation in that run, not a change in the simulation.

Phase B and Phase C results are kept in `tests/results/` for history (`phase-b-*`, `phase-c-*`, `consistency-*`).

## Changes to simulation code during the refactoring

Compared with `v1.0-pre-refactor`, the simulation scripts differ only where the refactoring required it: canvas colours now come from theme variables so plots stay readable in light mode (falling back to the original dark colours), and Markov chain and Ising model gained optional seed boxes that leave the default unseeded behaviour unchanged. The matching observables above confirm that the calculations themselves are unchanged.

## Navigation and mobile usability (live)

From [phase-d-nav-live.txt](../../tests/results/phase-d-nav-live.txt):

- Crawl: 16 internal pages and 15 internal assets reachable from the landing page, all 200; 78 static fragment links point to existing ids; every category and simulation page is reachable; no unexpected pages.
- The 11 original public URLs (landing page and 10 simulations) all return 200.
- `assets/hub.js` returns 404. This is expected: the unused script was removed in Phase D and no page references it.
- 128 checks that navigation and controls are at least 44 px passed, across 320, 390, 768 and 1280 px in both themes.
- The phone tap-through journey passed in both themes: landing → category card → simulation → breadcrumb → Connections → concept chip → filtered browser → back → footer and brand links to the landing page, plus cross-category links from the Ising model.

## PRD acceptance criteria (§11)

| Criterion | Result | Evidence |
|---|---|---|
| Every previously working simulation remains functional | Pass | All 10 simulations load with status 200, no console errors, animations advance, in both themes ([phase-d-live-compare.txt](../../tests/results/phase-d-live-compare.txt), [phase-d-live.json](../../tests/results/phase-d-live.json)) |
| All existing simulations are scientifically categorized | Pass | `data/simulations.json`: 9 simulations primary in C.01, Ising model primary in C.02, with cross-links; landing counts C.01 primary 9, C.02 primary 1 ([phase-d-landing-live.txt](../../tests/results/phase-d-landing-live.txt)) |
| All five top-level categories are established | Pass | `data/categories.json` and the five category pages return 200; "five category cards" passes; C.03, C.04 and C.05 show "Planned" |
| Existing public links remain accessible | Pass | "original public URLs return 200" lists the landing page and all 10 simulations at their original paths ([phase-d-nav-live.txt](../../tests/results/phase-d-nav-live.txt)); repository name unchanged |
| Navigation works on phones, tablets and desktops | Pass | 682 of 682 navigation checks pass live at 320, 390, 768 and 1280 px in both themes, including the phone tap-through journey |
| Simulation metadata supports future expansion | Pass | `data/categories.json`, `data/simulations.json`, `data/concepts.json` drive cards, counts, category pages, Connections and concept filters; schema documented in [docs/ARCHITECTURE.md](../ARCHITECTURE.md) and the README |
| Shared infrastructure is documented | Pass | [docs/ARCHITECTURE.md](../ARCHITECTURE.md) (shared infrastructure, metadata schema, knowledge graph, standard interface, tests) and the README (architecture, shared assets, adding a simulation) |
| Scientific results remain consistent with the pre-refactoring baseline | Pass | 20 of 20 simulation/theme runs match live and locally; every compared observable matches or is within its accepted range (tables above) |
| The deployed GitHub Pages website passes functional verification | Pass | Live regression, landing (517 of 517) and navigation (682 of 682) checks all pass; landing page and category pages return 200 |

Scope restrictions (§13): no new simulations were added, the repository was not renamed, and the base URL is unchanged.

## Reproducing

See [tests/README.md](../../tests/README.md). Against the live site:

~~~
python3 tests/baseline.py https://jalam1001.github.io/physics-and-math-simulations/ run.json run both
python3 tests/compare.py tests/baseline-pre-refactor.json run.json
python3 tests/landing.py https://jalam1001.github.io/physics-and-math-simulations/
python3 tests/navigation.py https://jalam1001.github.io/physics-and-math-simulations/
~~~
