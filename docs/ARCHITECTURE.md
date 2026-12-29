# Architecture — Computational Science Laboratory

This document describes the structure introduced in Phase B (structural refactoring) of the Computational Science Laboratory project. The site is plain HTML, CSS and JavaScript served by GitHub Pages from the root of \`main\`. There is no build step, framework or backend.

## Directory structure

~~~
/
├── index.html                     Current hub page (redesigned as the Laboratory entrance in Phase C)
├── physics-mathematics/           C.01 category landing page
├── complex-systems/               C.02 category landing page
├── game-theory/                   C.03 category landing page (planned)
├── information-theory/            C.04 category landing page (planned)
├── reinforcement-learning/        C.05 category landing page (planned)
├── monte-carlo/ … projectile-drag/   The 10 simulations, at their original URLs
├── data/
│   ├── categories.json            The five categories
│   ├── simulations.json           One entry per simulation (metadata, concepts, references, experiments)
│   └── concepts.json              Concept tags for the knowledge graph
├── assets/
│   ├── style.css                  Theme variables (dark and light), layout, cards, controls
│   ├── sim.css                    Shared simulator styles, metadata UI, category pages
│   ├── sim.js                     window.PAMS helpers (canvas DPR, axes, loop, KaTeX init, theme colours)
│   ├── theme.js                   Light/dark mode: system preference + persisted toggle
│   ├── meta.js                    Breadcrumbs, Experiment, References, Connections, category pages
│   ├── landing.js                 Landing page: category cards and the All simulations browser
│   ├── motifs.js                  SVG motifs for category cards
│   └── hub.js                     Old hub card list, no longer loaded
├── tests/                         Regression harness, comparison script, baseline and results
├── docs/                          Phase A audit and this document
├── LICENSE                        MIT License, copyright (c) 2026 Javed Alam
└── .nojekyll
~~~

**URLs.** All existing simulation URLs (\`/<simulation>/\`) are unchanged. Categories are landing pages, and category membership is stored in metadata, so a simulation never has to move when its category changes.

## Shared infrastructure

| File | Purpose |
|---|---|
| \`assets/theme.js\` | Loaded in \`<head>\` before the stylesheets. Sets \`data-theme="light"\` or \`"dark"\` on \`<html>\` from \`localStorage["csl-theme"]\`, or from \`prefers-color-scheme\` if the user has not chosen. Adds a toggle button to the header, stores the choice, follows system changes while no choice is stored, and fires a \`resize\` event so paused canvases redraw in the new colours. Exposes \`window.CSLTheme.color(name, fallback)\`. |
| \`assets/style.css\` | Defines the colour variables for both themes, including canvas colours (\`--canvas-bg\`, \`--canvas-grid\`, \`--canvas-axis\`, \`--canvas-text\`, \`--canvas-line\`, \`--canvas-ink\`, …). The dark values are the original colours, so dark mode looks as before. |
| \`assets/sim.js\` | \`PAMS.color(name, fallback)\` reads a canvas colour variable. \`PAMS.clear\` and \`PAMS.axes\` use it. Each simulation's drawing code reads its background, grid, axis and label colours through \`PAMS.color\` or the small \`TC\` helper on the three older pages. Data colour maps (heat map, Ising spins, wave field) keep their own colours. |
| \`assets/meta.js\` | Reads the three JSON files. On a simulation page (\`<body data-sim="…">\`) it writes the breadcrumb *Computational Science Laboratory › Category › Simulation* and appends the **Experiment**, **References** and **Connections** sections, and adds them to the table of contents. On a category page (\`<body data-category="…">\`) it lists primary and cross-linked simulations, the status, counts and concepts. If the JSON cannot be loaded, the page still works without these additions. |
| KaTeX 0.16.11 (jsDelivr) | Math rendering, now with Subresource Integrity (\`integrity\` sha384) and \`crossorigin="anonymous"\`. |

## Metadata schema

\`data/categories.json\` — array of:
~~~json
{"id": "C.01", "slug": "physics-mathematics", "title": "Physics and Mathematics", "description": "…", "status": "active"}
~~~
\`status\` is \`"active"\` or \`"planned"\`.

\`data/concepts.json\` — array of:
~~~json
{"id": "chaos", "label": "Chaos", "description": "…"}
~~~

\`data/simulations.json\` — array of:
~~~json
{
  "id": "ising-model",
  "title": "Ising Model",
  "path": "ising-model/",
  "primary": "C.02",
  "crossLinks": ["C.01"],
  "concepts": ["emergence", "criticality", "phase-transitions", "stochastic-processes"],
  "summary": "One-line description used on category cards.",
  "related": ["monte-carlo", "markov-chain", "heat-diffusion"],
  "experiments": ["Guided investigation…"],
  "references": [{"title": "Ising model", "url": "https://en.wikipedia.org/wiki/Ising_model", "source": "Wikipedia"}],
  "thumb": "ising-model",
  "status": "live"
}
~~~
Connections are computed from \`related\` plus other simulations that share at least one concept. Category counts are computed from the data.

## Standard simulation interface

| Element | Where it is on a page |
|---|---|
| Understand | Description, Theory (KaTeX), Solutions where analytic solutions exist, What it does |
| Explore | The interactive visualization in "Interactive simulation" |
| Control | Parameters, initial conditions, presets, Play/Pause/Reset, speed, optional random seed |
| Measure | Readouts and plot canvases |
| Experiment | Guided investigations, appended from \`experiments\` in metadata |
| References | Open literature and educational resources, appended from \`references\` |
| Connections | Category, cross-listed categories, concept chips and related simulations, from metadata |

## Light and dark mode

The page follows the device setting. The header toggle switches theme and remembers the choice in \`localStorage\`. Canvas drawing reads the theme's CSS variables, so plot backgrounds, grids, axes and labels stay readable in both modes.

## Reproducibility

- Monte Carlo has an optional seed (already present before Phase B).
- Markov chain and Ising model now have an optional seed field with an "Apply seed" button. With a seed, Reset restarts the same random sequence. With the field blank, behaviour is unchanged: Markov chain uses \`Math.random\`, and Ising uses its default generator sequence.

## Tests

~~~
python3 -m http.server 18765          # from the repository root
python3 tests/baseline.py http://localhost:18765/ tests/results/run.json run both
python3 tests/compare.py tests/baseline-pre-refactor.json tests/results/run.json
~~~
\`baseline.py\` loads the hub, the 10 simulations and the 5 category pages at phone 390×844 and desktop 1280×800, in dark, light or both themes. It records HTTP status, console errors, failed requests, horizontal overflow, KaTeX count, animation progress and scientific observables. \`Math.random\` is replaced by a seeded generator before page scripts run, so stochastic pages give repeatable results. \`compare.py\` checks the observables against the pre-refactor baseline: deterministic values must match exactly, and values that depend on elapsed animation time are skipped or checked against ranges.

## Adding a simulation

1. Create \`<name>/index.html\` and \`<name>.js\` in a kebab-case folder, copying an existing simulation page for the shared head (theme.js, styles, KaTeX with SRI), \`<body data-sim="<name>">\`, header, footer and \`meta.js\`.
2. Keep the sections Description, Theory, Solutions (if relevant), What it does, Interactive simulation. Experiment, References and Connections are appended by \`meta.js\`.
3. Use \`PAMS\` helpers, and read canvas colours with \`PAMS.color("--canvas-…", fallback)\`.
4. Add one entry to \`data/simulations.json\` (primary category, cross-links, concepts, related, experiments, references). Add new concepts to \`data/concepts.json\` if needed.
5. Add the simulation to the regression harness and record its observables.
6. Test at phone width in both themes, check the console, check that no closing script tag is escaped, then commit and push.
