# Architecture — Computational Science Laboratory

The Computational Science Laboratory is plain HTML, CSS and JavaScript served by GitHub Pages from the root of `main`. There is no build step, framework or backend. Live site: https://jalam1001.github.io/physics-and-math-simulations/

## Directory structure

~~~
/
├── index.html                     Landing page: five category cards and the All simulations browser
├── physics-mathematics/           C.01 category page
├── complex-systems/               C.02 category page
├── complex-systems-lab/           Complex Systems Laboratory (12 models) and its Game of Life page
├── game-theory/                   C.03 category page (planned)
├── information-theory/            C.04 category page (planned)
├── reinforcement-learning/        C.05 category page (planned)
├── monte-carlo/ … projectile-drag/   The 10 simulations, at their original URLs
├── data/
│   ├── categories.json            The five categories, status and planned lists
│   ├── simulations.json           One entry per simulation (metadata, concepts, references, experiments)
│   └── concepts.json              Concept tags for the knowledge graph
├── assets/
│   ├── style.css                  Theme variables (dark and light), layout, cards, controls
│   ├── sim.css                    Shared simulation styles, metadata UI, category pages, touch targets
│   ├── landing.css                Landing page cards, motifs, browser and category accents
│   ├── sim.js                     window.PAMS helpers (canvas DPR, axes, loop, KaTeX init, theme colours)
│   ├── theme.js                   Light/dark mode: system preference + persisted toggle; CSLTheme
│   ├── meta.js                    Breadcrumbs, Experiment, References, Connections, category pages
│   ├── landing.js                 Landing page: category cards and the All simulations browser
│   └── motifs.js                  SVG motifs for category cards and category pages
├── tools/build_static.js          Static pre-render of landing and category pages; cache-busting version
├── tests/                         Regression harness, comparison, landing and navigation checks, baseline, results
├── docs/                          Architecture, audits (docs/audit/) and the regression report
├── LICENSE                        MIT License, copyright (c) 2026 Javed Alam
└── .nojekyll
~~~

The old hub script `assets/hub.js` was removed in Phase D; nothing referenced it.

**URLs.** All existing simulation URLs (`/<simulation>/`) are unchanged. Categories are landing pages, and category membership is stored in metadata, so a simulation never has to move when its category changes. The repository name and base URL are unchanged.

## Pages

- **Landing page** (`index.html`, `assets/landing.js`): title and subtitle, five category cards (code, title, description, primary and cross-linked counts computed from `data/simulations.json`, SVG motif, Active/Planned status), and the **All simulations** browser. The browser filters by category and concept and searches title, summary and concepts. Filters are reflected in the URL: `?category=C.02&concept=chaos&q=ising`, and `#concept=chaos` is also accepted. A `<noscript>` block lists the categories and simulations.
- **Category pages** (`<body data-category="…">`, `assets/meta.js`): motif, description, status, primary simulations, cross-linked simulations (marked), planned list, concept chips linking to the concept filter, and links to the other categories.
- **Simulation pages** (`<body data-sim="…">`): unchanged simulation code, plus metadata-driven breadcrumb and sections.

## Shared infrastructure

| File | Purpose |
|---|---|
| `assets/theme.js` | Loaded in `<head>` before the stylesheets. Sets `data-theme="light"` or `"dark"` on `<html>` from `localStorage["csl-theme"]`, or from `prefers-color-scheme` if the user has not chosen. Adds a toggle button to the header, stores the choice, follows system changes while no choice is stored, and fires a `resize` event so paused canvases redraw in the new colours. Exposes `window.CSLTheme.color(name, fallback)` and `CSLTheme.series(colour)`. |
| `assets/style.css` | Defines the colour variables for both themes, including canvas colours (`--canvas-bg`, `--canvas-grid`, `--canvas-axis`, `--canvas-text`, `--canvas-line`, `--canvas-ink`, …). The dark values are the original colours. |
| `assets/sim.js` | `window.PAMS`: `fitCanvas`, `axes`, `niceStep`, `fmt`, `createLoop`, `onResize`, `color`, `clear`. Each simulation reads its background, grid, axis and label colours through `PAMS.color` or the small `TC` helper on the three older pages. Data colour maps (heat map, Ising spins, wave field) keep their own colours. |
| `assets/sim.css` | Shared simulation layout and controls, metadata UI, category pages, and the Phase D rules that give navigation links, chips, table-of-contents links and range sliders a height of at least 44 px. |
| `assets/meta.js` | Reads the three JSON files. On a simulation page it writes the breadcrumb *Computational Science Laboratory › Category › Simulation* and appends **Experiment**, **References** and **Connections**, and adds them to the table of contents. On a category page it lists primary and cross-linked simulations, the status, counts, planned items and concepts. Concept chips link to `?concept=<id>#all-simulations` on the landing page. If the JSON cannot be loaded, the page still works without these additions. |
| `assets/landing.js`, `assets/motifs.js`, `assets/landing.css` | Landing page rendering and filtering, SVG motifs, and their styles. |
| KaTeX 0.16.11 (jsDelivr) | Math rendering, with Subresource Integrity (`integrity` sha384) and `crossorigin="anonymous"`. |

## Complex Systems Laboratory

`complex-systems-lab/index.html` holds twelve models behind a model selector and one Canvas interface. Model 01, Game of Life, is the separate page `complex-systems-lab/game-of-life.html`, shown inside the lab in an iframe that is sized to its content. Inside the iframe the Life page hides its own header, breadcrumb and footer, and opens links in the top window. The engines are kept as supplied. The integration added the site header, theme toggle, breadcrumb and footer, scoped the lab's CSS to `.cslab` and mapped it to the theme variables, and added deep links: `?model=<slug>` or `#model=<slug>` preselects a model, and the URL follows the selector. The lab is one entry in `data/simulations.json` (`complex-systems-lab`), so it is counted once. The twelve models are listed on the C.02 page from `labModels` in `data/categories.json`. The model canvases keep their dark background in both themes.

## Static pre-render and cache busting

Category pages and the landing page's cards and All simulations list are written into the HTML by `node tools/build_static.js` from `data/*.json`, between `<!-- static:… -->` markers, so these pages are complete without JavaScript or if a script or fetch fails. `meta.js` and `landing.js` then replace that content with the same markup and add the interactive parts (filters, search). Both scripts are ES5, wrapped in `try/catch`, and leave the static content alone if `fetch` fails. The landing page hides the filter controls until `landing.js` has loaded the data. The script also stamps `?v=<VERSION>` on every shared CSS/JS reference and on the data fetches, so a phone never combines a cached old script with a new page. Bump `VERSION` and rerun it whenever `assets/` or `data/` change. `node tools/build_static.js --check` (run by `tests/complex_lab.py`) fails if any page is out of date.

## Metadata schema

`data/categories.json` — array of:
~~~json
{"id": "C.02", "slug": "complex-systems", "title": "Complex Systems", "description": "…", "status": "active",
 "comingNext": ["Game of Life", "Elementary cellular automata", "…"],
 "comingNextNote": "Coming next: twelve Complex Systems simulations, planned for the next project."}
~~~
`status` is `"active"` or `"planned"`. `comingNext` and `comingNextNote` are optional. `labModels` (`{title, note, path, items: [{title, slug, path}]}`, used by C.02) lists models that are available inside a laboratory page; they are shown as linked, *Available* items. Items in `comingNext` are shown as planned and are not links.

`data/concepts.json` — array of:
~~~json
{"id": "chaos", "label": "Chaos", "description": "…"}
~~~

`data/simulations.json` — array of:
~~~json
{
  "id": "ising-model",
  "title": "Ising Model",
  "path": "ising-model/",
  "primary": "C.02",
  "crossLinks": ["C.01"],
  "concepts": ["emergence", "criticality", "phase-transitions", "stochastic-processes"],
  "summary": "One-line description used on cards and in the browser.",
  "related": ["monte-carlo", "markov-chain", "heat-diffusion"],
  "experiments": ["Guided investigation…"],
  "references": [{"title": "Ising model", "url": "https://en.wikipedia.org/wiki/Ising_model", "source": "Wikipedia"}],
  "thumb": "ising-model",
  "status": "live"
}
~~~
Connections are computed from `related` plus other simulations that share at least one concept. Category counts are computed from the data. `thumb` is kept for compatibility and is not used by the current pages.

## Knowledge graph

The knowledge graph is metadata only: category → simulation (primary and cross-links), simulation → concepts, simulation → related simulations. Discovery works by category (category pages and category chips), by concept (concept chips and the browser filter) and by related simulations (Connections). No database or backend is used.

## Standard simulation interface

| Element | Where it is on a page |
|---|---|
| Explore | The interactive visualization in "Interactive simulation" |
| Control | Parameters, initial conditions, presets, Play/Pause/Reset, speed, optional random seed |
| Measure | Readouts and plot canvases |
| Understand | Description, Theory (KaTeX), Solutions where analytic solutions exist, What it does |
| Experiment | Guided investigations, appended from `experiments` in metadata |
| References | Open literature and educational resources, appended from `references` |
| Connections | Category, cross-listed categories, concept chips and related simulations, from metadata |

## Light and dark mode

The page follows the device setting. The header toggle switches theme and remembers the choice in `localStorage`. Canvas drawing reads the theme's CSS variables, so plot backgrounds, grids, axes, labels and series colours stay readable in both modes.

## Reproducibility

- Monte Carlo has an optional seed (already present before the refactoring).
- Markov chain and Ising model have an optional seed field with an "Apply seed" button. With a seed, Reset restarts the same random sequence. With the field blank, behaviour is unchanged: Markov chain uses `Math.random`, and Ising uses its default generator sequence.

## Tests

~~~
python3 -m http.server 18765          # from the repository root
python3 tests/baseline.py http://localhost:18765/ tests/results/run.json run both
python3 tests/compare.py tests/baseline-pre-refactor.json tests/results/run.json
python3 tests/landing.py http://localhost:18765/
python3 tests/navigation.py http://localhost:18765/
~~~
`baseline.py` loads the landing page, the 10 simulations and the 5 category pages at phone 390×844 and desktop 1280×800, in dark, light or both themes. It records HTTP status, console errors, failed requests, horizontal overflow, KaTeX count, animation progress and scientific observables. `Math.random` is replaced by a seeded generator before page scripts run, so stochastic pages give repeatable results. `compare.py` checks the observables against the pre-refactor baseline: deterministic values must match exactly, and values that depend on elapsed animation time are skipped or checked against ranges.

`landing.py` checks the landing page and category pages. `navigation.py` crawls rendered internal links from the landing page (status, anchors, reachability), checks the 11 original public URLs, touch targets of at least 44 px, font sizes and overflow at 320, 390, 768 and 1280 px in both themes, and a tap-through journey on a phone.

## Adding a simulation

1. Create `<name>/index.html` and `<name>.js` in a kebab-case folder, copying an existing simulation page for the shared head (theme.js, styles, KaTeX with SRI), `<body data-sim="<name>" data-root="../">`, header, footer and `meta.js`.
2. Keep the sections Description, Theory, Solutions (if relevant), What it does, Interactive simulation. Experiment, References and Connections are appended by `meta.js`.
3. Use `PAMS` helpers, and read canvas colours with `PAMS.color("--canvas-…", fallback)`.
4. Add one entry to `data/simulations.json` (primary category, cross-links, concepts, related, experiments, references). Add new concepts to `data/concepts.json` if needed. Set a planned category to `"active"` when it gets its first live simulation.
5. Add the page to the `<noscript>` list in `index.html`, and add the simulation to the regression harness and record its observables.
6. Test at phone width in both themes, check the console, check that no closing script tag is escaped, then commit and push.

The step-by-step guide is also in the [README](../README.md#adding-a-new-simulation).
