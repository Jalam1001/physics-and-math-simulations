# Computational Science Laboratory

Interactive computational experiments by Javed Alam, published with GitHub Pages.

**Live site:** https://jalam1001.github.io/physics-and-math-simulations/

> Explore mathematics, physics, complexity, information and intelligence through interactive computational experiments.

The site is plain HTML, CSS and JavaScript. There is no build step, framework or backend. It is designed mobile-first, so it works well on a phone or tablet as well as on a computer, in light and dark mode.

The repository keeps its original name, `physics-and-math-simulations`, and every original simulation URL still works.

## Categories

The landing page shows five category cards and, below them, an **All simulations** browser with a text search and filter chips for category and concept. A concept can be linked directly, for example [`?concept=chaos#all-simulations`](https://jalam1001.github.io/physics-and-math-simulations/?concept=chaos#all-simulations).

| Code | Category | Page | Status | Description |
|---|---|---|---|---|
| C.01 | Physics and Mathematics | [physics-mathematics/](physics-mathematics/) | Active (9 simulations) | Classical and quantum mechanics, waves, heat and the mathematical methods used to model them, explored through interactive computational experiments. |
| C.02 | Complex Systems | [complex-systems/](complex-systems/) | Active (2 simulations: Ising model and the 12-model Complex Systems Laboratory) | How simple rules and interactions produce collective behaviour: emergence, chaos, criticality and stochastic dynamics. |
| C.03 | Game Theory | [game-theory/](game-theory/) | Planned | Strategic interaction, cooperation, competition and equilibrium, studied with computational models. |
| C.04 | Information Theory | [information-theory/](information-theory/) | Planned | Entropy, coding, communication and the measurement of information. |
| C.05 | Reinforcement Learning | [reinforcement-learning/](reinforcement-learning/) | Planned | Agents that learn to act by trial and error, reward and feedback. |

Counts on the site are computed from `data/simulations.json`.

## Simulations

Each simulation has one primary category and may be cross-linked from other categories. There is one implementation of each simulation.

### C.01 Physics and Mathematics

| Simulation | Page | Also listed under | Description |
|---|---|---|---|
| Monte Carlo Simulation | [monte-carlo/](monte-carlo/) | C.02 | Estimate π by dropping random points into a square with a quarter circle, and watch the estimate converge as the number of points grows. A second mode does hit-or-miss integration of a chosen function. |
| Markov Chain Simulation | [markov-chain/](markov-chain/) | C.02, C.04, C.05 | Watch a token hop between states of a Markov chain, and see how visit fractions settle to the stationary distribution. Presets, an editable transition matrix. |
| Schrödinger Equation Simulation | [schrodinger/](schrodinger/) | | Watch quantum wave packets move, spread, tunnel through barriers and slosh between states, by solving the Schrödinger equation numerically (Crank–Nicolson). |
| Double Pendulum | [double-pendulum/](double-pendulum/) | C.02 | Two linked pendulums that start almost identically, then diverge: deterministic chaos, with an energy check and a phase-space plot. |
| Vibrating String and Beam | [vibrating-string-beam/](vibrating-string-beam/) | | Standing waves and normal modes of a string and of simply supported and cantilever beams, with forced vibration, resonance curves and damping. |
| Wave Interference | [wave-interference/](wave-interference/) | | A 2D ripple tank with two draggable sources, plus double-slit and single-slit diffraction with the screen intensity compared with theory. |
| Heat Diffusion | [heat-diffusion/](heat-diffusion/) | C.02 | Solve the 2D heat equation on a plate: paint hot and cold regions, choose insulated or fixed-temperature edges, and try hot-spot, two-plate and cooling-fin presets. |
| Orbits and the N-Body Problem | [orbits-n-body/](orbits-n-body/) | C.02 | Gravitational N-body motion with velocity Verlet: Kepler ellipses with equal-area sectors, the figure-eight three-body orbit, Sun–Earth–Moon, and a gravity slingshot. |
| Projectile Motion with Drag | [projectile-drag/](projectile-drag/) | | Vacuum parabola compared with linear and quadratic air drag (RK4), with a range-versus-angle plot showing the optimum launch angle dropping below 45°. |

### C.02 Complex Systems

| Simulation | Page | Also listed under | Description |
|---|---|---|---|
| Ising Model | [ising-model/](ising-model/) | C.01 | Two-dimensional Ising model simulated with Metropolis Monte Carlo: watch the order–disorder transition near Tc ≈ 2.269, with temperature and field sliders and live magnetization and energy plots. |

| Complex Systems Laboratory | [complex-systems-lab/](complex-systems-lab/) | | Twelve models behind one model selector and a shared Canvas interface: Game of Life ([standalone page](complex-systems-lab/game-of-life.html)), elementary cellular automata, Langton's ant, sandpile, forest fire and percolation, Turing patterns, boids, Kuramoto, Schelling, SIR on networks, small-world and scale-free networks, logistic map. |

The laboratory was supplied as two files and integrated without changing its engines (see [complex-systems-lab/INTEGRATION.md](complex-systems-lab/INTEGRATION.md) and [validation.txt](complex-systems-lab/validation.txt)). Each model can be linked directly with `complex-systems-lab/?model=<slug>`, where the slug is one of `game-of-life`, `elementary-ca`, `langtons-ant`, `sandpile`, `forest-fire`, `turing-patterns`, `boids`, `kuramoto`, `schelling`, `sir-network`, `networks`, `logistic-map`. The C.02 category page lists all twelve as available, from `labModels` in `data/categories.json`. Known limits: random models other than Game of Life are not seeded, network rewiring is a simplified Watts–Strogatz-style model, there is no GPU acceleration, and the model canvases keep a dark background in both themes.

### C.03 Game Theory, C.04 Information Theory, C.05 Reinforcement Learning

Planned. These categories have their own pages, marked as planned, and will be filled after the Complex Systems collection.

## Architecture

~~~
index.html                  Landing page: category cards and the All simulations browser
physics-mathematics/        C.01 category page
complex-systems/            C.02 category page
complex-systems-lab/        Complex Systems Laboratory: 12 models (index.html) + Game of Life page
tools/build_static.js       Pre-renders category pages and landing content from data/*.json; stamps ?v= cache-busting
game-theory/                C.03 category page (planned)
information-theory/         C.04 category page (planned)
reinforcement-learning/     C.05 category page (planned)
monte-carlo/ … projectile-drag/   The 10 simulations, each <name>/index.html + <name>.js (+ optional <name>.css)
data/
  categories.json           The five categories
  simulations.json          One entry per simulation
  concepts.json             Concept tags of the knowledge graph
assets/
  style.css                 Theme variables (dark and light), layout, cards, controls, footer
  sim.css                   Shared simulation styles, metadata UI, category pages, touch-target rules
  landing.css               Landing page and category motifs
  sim.js                    window.PAMS helpers: canvas DPR, axes, number formatting, animation loop, KaTeX
  theme.js                  Light/dark mode, header toggle, CSLTheme.color and CSLTheme.series
  meta.js                   Breadcrumbs, Experiment, References, Connections, category pages
  landing.js                Landing page rendering, filters and search
  motifs.js                 SVG motifs for the category cards
tests/                      Regression harness, comparison, landing and navigation checks
docs/                       Architecture, audits and the regression report
LICENSE                     MIT
.nojekyll                   Serve files as they are
~~~

Simulations stay at their original URLs (`/<simulation>/`). Category membership lives in metadata, so a simulation never moves when its category changes.

### Shared assets

- **`PAMS` (`assets/sim.js`)**: `fitCanvas` (device pixel ratio capped at 2), `axes`, `niceStep`, `fmt`, `createLoop` (animation loop that pauses when the tab is hidden), `onResize`, `color` (theme-aware canvas colours) and KaTeX auto-rendering.
- **`CSLTheme` (`assets/theme.js`)**: `color(name, fallback)` and `series(colour)`, which map plot series colours to theme variables.
- **`meta.js`**: on a page with `<body data-sim="…">` it writes the breadcrumb *Computational Science Laboratory › Category › Simulation*, appends **Experiment**, **References** and **Connections**, and adds them to the table of contents. On a page with `<body data-category="…">` it renders the category page. If the JSON cannot load, the page still works.
- **Math**: KaTeX 0.16.11 from jsDelivr with Subresource Integrity.

### Metadata schema

`data/categories.json` — array of categories:
~~~json
{"id": "C.02", "slug": "complex-systems", "title": "Complex Systems", "description": "…", "status": "active",
 "comingNext": ["Game of Life", "…"], "comingNextNote": "Coming next: …"}
~~~
`status` is `"active"` or `"planned"`. `comingNext` and `comingNextNote` are optional; planned items are listed, never linked, and marked *Planned*.

`data/concepts.json` — array of concept tags:
~~~json
{"id": "chaos", "label": "Chaos", "description": "Deterministic dynamics with sensitive dependence on initial conditions."}
~~~

`data/simulations.json` — array of simulations:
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

### Knowledge graph and concept tags

The graph is the metadata itself: categories, simulations, concept tags and related simulations. Concept chips on simulation and category pages link to the landing-page browser filtered by that concept (`?concept=<id>#all-simulations`). Connections on each simulation lists its category, cross-listed categories, concept chips and related simulations (`related`, plus simulations that share a concept).

Current concepts: Emergence, Nonlinearity, Chaos, Feedback, Entropy, Criticality, Stochastic processes, Numerical methods, Waves, Resonance, Diffusion, Quantum, Gravitation, Phase transitions, Optimization, Conservation laws.

### Standard simulation interface

| Element | Where it is on a page |
|---|---|
| Explore | The interactive visualization in "Interactive simulation" |
| Control | Parameters, initial conditions, presets, Play/Pause/Reset, speed, optional random seed |
| Measure | Readouts and plot canvases |
| Understand | Description, Theory (KaTeX), Solutions where analytic solutions exist, What it does |
| Experiment | Guided investigations, appended from `experiments` |
| References | Open literature and educational resources, appended from `references` |
| Connections | Category, cross-listed categories, concept chips and related simulations |

Section order on a simulation page: Description, Theory, Solutions (only where analytic solutions exist), What it does, Interactive simulation, Experiment, References, Connections.

### Light and dark mode

Pages follow the device setting (`prefers-color-scheme`). The header toggle switches theme and remembers the choice in `localStorage`. Canvas drawing reads theme CSS variables, so backgrounds, grids, axes, labels and series colours stay readable in both modes.

## Conventions

- One folder per simulation, kebab-case, with `index.html`, `<name>.js` and optionally `<name>.css`.
- Same header (brand link to the landing page, theme toggle) and footer (landing page, GitHub, bio) on every page.
- Controls: `button.btn` (`primary` for Play/Pause), range sliders and selects in `.opt` boxes, `.btnrow`, `.readouts`, `.canvas-box`. Interactive controls are at least 44 px tall.
- Math: \[ … \] for display math and \( … \) for inline math.
- Write closing script tags normally. An escaped closing script tag leaves the page blank, so check for it before committing.

## Adding a new simulation

1. **Create the folder.** Make `<name>/` in kebab-case with `index.html` and `<name>.js`. Copy an existing simulation page, for example `ising-model/index.html`, to get the shared head: `theme.js`, `style.css`, `sim.css`, KaTeX with `integrity` and `crossorigin`.
2. **Mark the page.** Set `<body data-sim="<name>" data-root="../">`, and keep the shared header, breadcrumb container and footer. Load `../assets/sim.js` before `<name>.js`, and `../assets/meta.js` at the end.
3. **Write the sections** in the standard order: Description, Theory, Solutions (if relevant), What it does, Interactive simulation. Update the table of contents. Experiment, References and Connections are appended by `meta.js`.
4. **Use the shared helpers.** Use `PAMS.fitCanvas`, `PAMS.createLoop` and the other helpers, and read canvas colours with `PAMS.color("--canvas-…", fallback)` or `CSLTheme.series(…)` so both themes work. Keep controls at least 44 px and the drawing light enough for a low-cost Android phone.
5. **Add metadata.** Add one entry to `data/simulations.json` with `id`, `title`, `path`, `primary` category, `crossLinks`, `concepts`, `summary`, `related`, `experiments`, `references` and `status: "live"`. Add any new concept to `data/concepts.json`. If this is the first live simulation in a planned category, set that category's `status` to `"active"` in `data/categories.json`. The landing page, browser, category pages and counts update from the data.
6. **Pre-render and bump the version.** Bump `VERSION` in `tools/build_static.js` and run `node tools/build_static.js`. It writes the landing cards, the All simulations list and the category pages statically from the data, so they work without JavaScript, and stamps `?v=<VERSION>` on shared CSS/JS references so phones do not mix cached old files with new pages. `node tools/build_static.js --check` fails if a page is out of date.
7. **Test.** Add the simulation to `tests/baseline.py` and record its observables. Then run the checks below locally, including phone widths in both themes, and check the browser console.
8. **Check script tags.** Make sure no closing script tag is escaped:
   ~~~
   grep -rn '<\/script>' --include='*.html' --include='*.js' .
   ~~~
9. **Commit and push to `main`.** GitHub Pages redeploys automatically within a minute or two. Then rerun the checks against the live URL.

## Running locally

~~~
python3 -m http.server 18765      # from the repository root
# open http://localhost:18765/
~~~

## Tests

Requires Python Playwright with Chromium.

~~~
python3 tests/baseline.py http://localhost:18765/ tests/results/run.json run both
python3 tests/compare.py tests/baseline-pre-refactor.json tests/results/run.json
python3 tests/landing.py http://localhost:18765/
python3 tests/navigation.py http://localhost:18765/
python3 tests/complex_lab.py http://localhost:18765/
~~~

- `baseline.py` loads every page at phone 390×844 and desktop 1280×800, in dark, light or both themes, and records HTTP status, console errors, failed requests, overflow, KaTeX count, animation progress and scientific observables. `Math.random` is seeded before page scripts run.
- `compare.py` checks the observables against `tests/baseline-pre-refactor.json`, the baseline recorded before the refactoring.
- `landing.py` checks the landing page: card counts against the data, filters, search, concept links, planned lists, links, overflow at 320/390/768/1280 in both themes.
- `complex_lab.py` checks the Complex Systems Laboratory (all 12 models switch and run, sliders, references, deep links, Game of Life page, navigation) at 390×844 and 1280×900 in both themes, and loads the landing page and the five category pages with JavaScript disabled to confirm the pre-rendered content is there.
- `navigation.py` crawls all internal links from the landing page (status, anchors, orphans), checks the original public URLs, touch-target sizes, font sizes and a tap-through journey on a phone.

Use the live URL instead of localhost to check the deployed site. See [tests/README.md](tests/README.md).

## Deployment

GitHub Pages serves the `main` branch from the repository root.

## Rollback

The tag [`v1.0-pre-refactor`](https://github.com/Jalam1001/physics-and-math-simulations/releases/tag/v1.0-pre-refactor) marks the site as it was before the refactoring, and the branch `archive/pre-refactor` keeps the same history. To inspect it: `git checkout v1.0-pre-refactor`. The completed refactoring is tagged `v2.0-computational-science-lab`.

## Documentation

- Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Regression testing report: [docs/audit/regression-report.md](docs/audit/regression-report.md)
- Phase A audit: [docs/audit/phase-a-audit.md](docs/audit/phase-a-audit.md)

## License

MIT License, copyright (c) 2026 Javed Alam. See [LICENSE](LICENSE).
