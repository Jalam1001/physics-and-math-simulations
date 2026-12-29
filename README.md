# Physics and Math Simulations

Interactive physics and mathematics simulations by Javed Alam, published with GitHub Pages.

**Live site:** https://jalam1001.github.io/physics-and-math-simulations/

The site is plain HTML, CSS and JavaScript. There is no build step. It is designed mobile-first, so it works well on a phone as well as on a computer.

## Simulators

The hub page groups the cards by topic.

| Simulator | Page | Topic | Description |
|---|---|---|---|
| Monte Carlo Simulation | [monte-carlo/](monte-carlo/) | Probability & Statistics | Estimate π by dropping random points into a unit square with an inscribed quarter circle. Includes a second mode for hit-or-miss Monte Carlo integration of a chosen function. |
| Markov Chain Simulation | [markov-chain/](markov-chain/) | Probability & Statistics | Animated state diagram with a token hopping between states, presets (weather, two-state chain, gambler's ruin, PageRank-style web), an editable transition matrix, and charts comparing simulated visit fractions (or absorption probabilities) with the exact stationary distribution. |
| Schrödinger Equation Simulation | [schrodinger/](schrodinger/) | Quantum | One-dimensional time-dependent Schrödinger equation solved with Crank–Nicolson: wave packets in six potentials (free particle, infinite well, harmonic oscillator, barrier/tunneling, step, double well), eigenstates and superpositions, phase-coloured probability density. |
| Double Pendulum | [double-pendulum/](double-pendulum/) | Mechanics | Two linked pendulums that start almost identically, then diverge: deterministic chaos, with an energy check and a phase-space plot. |
| Vibrating String and Beam | [vibrating-string-beam/](vibrating-string-beam/) | Waves | Standing waves and normal modes of a string and of simply supported and cantilever beams, with forced vibration, resonance curves and damping. |
| Wave Interference | [wave-interference/](wave-interference/) | Waves | A 2D ripple tank with two draggable sources, plus double-slit and single-slit diffraction with the screen intensity compared with theory. |
| Heat Diffusion | [heat-diffusion/](heat-diffusion/) | Thermal | Solve the 2D heat equation on a plate: paint hot and cold regions, choose insulated or fixed-temperature edges, and try hot-spot, two-plate and cooling-fin presets. |
| Ising Model | [ising-model/](ising-model/) | Statistical | Two-dimensional Ising model simulated with Metropolis Monte Carlo: watch the order–disorder transition near Tc ≈ 2.269, with temperature and field sliders and live magnetization and energy plots. |
| Orbits and the N-Body Problem | [orbits-n-body/](orbits-n-body/) | Astronomy | Gravitational N-body motion with velocity Verlet: Kepler ellipses with equal-area sectors, the figure-eight three-body orbit, Sun–Earth–Moon, and a gravity slingshot. |
| Projectile Motion with Drag | [projectile-drag/](projectile-drag/) | Mechanics | Vacuum parabola compared with linear and quadratic air drag (RK4), with a range-versus-angle plot showing the optimum launch angle dropping below 45°. |

## Conventions (keep the repo consistent)

- **Folders**: one folder per simulator, named in kebab-case, with the page at <name>/index.html, its script at <name>/<name>.js, and optionally <name>/<name>.css for page-specific styles.
- **Shared assets** in assets/:
  - style.css: the shared dark theme, layout, cards, buttons, sliders, readouts and footer.
  - sim.css: shared simulator styles (toggle chips, multi-column layouts, the [hidden] fix, hub topic headings).
  - sim.js: shared helpers in window.PAMS: fitCanvas (devicePixelRatio handling, capped at 2), axes, niceStep, fmt, createLoop (animation loop that pauses when the tab is hidden), onResize, and KaTeX auto-rendering on DOMContentLoaded.
  - hub.js: the list of simulators and the hub card thumbnails.
- **Header and footer**: every simulator page uses the same header (header.site with the brand link to ../) and the same footer with links to the hub (../), https://github.com/Jalam1001 and https://jalam1001.github.io/bio.
- **Section order**: 1) Description, 2) Theory (KaTeX), 3) Solutions (only where analytic solutions exist), then What it does, and finally Interactive simulation. Sections are section.block with a numbered span.num.
- **Controls**: button.btn (add primary for Play/Pause), range sliders and selects inside .opt boxes, .btnrow grids, .readouts for live values, .canvas-box around each canvas.
- **Hub cards**: title, one-line blurb, and a topic. Topics: Mechanics, Waves, Thermal, Probability & Statistics, Statistical, Quantum, Astronomy.
- **Math**: KaTeX from the jsDelivr CDN, with \[ ... \] for display math and \( ... \) for inline math.
- **Script tags**: write closing script tags normally. Some tools escape them, which leaves the page blank, so check for escaped closing script tags before committing.

## Adding a simulator: checklist

1. Create <name>/index.html (copy an existing simulator page such as schrodinger/index.html as a starting point) and <name>/<name>.js.
2. Keep the shared head: ../assets/style.css, ../assets/sim.css, the KaTeX CSS, then the page CSS if any.
3. Keep the shared header and footer markup unchanged.
4. Write the sections in the standard order: Description, Theory, Solutions (if relevant), What it does, Interactive simulation. Update the table of contents links.
5. Load ../assets/sim.js before <name>.js, and use PAMS.fitCanvas, PAMS.createLoop and the other helpers where convenient.
6. Use large touch-friendly controls, and keep canvas work light enough for a low-cost Android phone (cap the devicePixelRatio at 2, avoid per-frame allocations).
7. Add one entry to the SIMULATORS list in assets/hub.js:

       { title: "Double Pendulum", href: "double-pendulum/", topic: "Mechanics",
         description: "One-line blurb.", thumb: "double-pendulum" },

   Optionally add a thumbnail drawing for the new thumb name in the THUMBS table (or in thumbSVG) in the same file. Without one, a placeholder is shown. Add the page to the noscript list in index.html.
8. Add the simulator to the table above.
9. Test locally at a phone width (about 390 px) and check the browser console for errors.
10. Check that no closing script tag is escaped (the page would be blank).
11. Commit and push to main. GitHub Pages redeploys automatically within a minute or two.

## Monte Carlo page features

- Animated canvas of random points in the unit square: green if inside the quarter circle, red if outside.
- Controls: Start/Pause, Step +1, Step +100, Reset, a speed slider (points per animation frame), a maximum N (1,000 to 1,000,000), and an optional random seed that makes a run repeatable.
- Live readouts: N, hits, π estimate, absolute error, standard error, and an approximate 95% confidence interval.
- A convergence plot of the estimate against N on a logarithmic axis, with the true value of π and the ±2σ band.
- Integration mode with an adjustable interval [a, b], a hit-or-miss animation, and the estimate compared with the exact value.

## Markov chain page features

- Animated state diagram with a token that hops from state to state; the current state and the transition just taken are highlighted.
- Presets: Weather, a two-state chain, the gambler's ruin, and a PageRank-style web of four pages.
- Editable transition matrix; rows that do not sum to 1 are flagged, and a "Normalize rows" button fixes them.
- Bar chart of visit fractions against the stationary distribution (absorption probabilities for absorbing chains), and a line chart of the distribution over time.

## Schrödinger equation page features

- Crank–Nicolson solver in natural units (ħ = m = 1) on grids of 600 to 800 points.
- Potentials: free particle, infinite square well, harmonic oscillator, rectangular barrier, potential step, and double well.
- Gaussian wave packets, eigenstates and superpositions; readouts of time, norm, ⟨x⟩, ⟨E⟩, and transmitted and reflected probabilities.

## File layout

    index.html              Hub page with simulator cards grouped by topic
    assets/style.css        Shared styles (dark theme, mobile-first)
    assets/sim.css          Shared simulator-page styles
    assets/sim.js           Shared simulator helpers (canvas DPR, axes, loop, KaTeX init)
    assets/hub.js           List of simulators and card thumbnails
    monte-carlo/            Monte Carlo page
    markov-chain/           Markov chain page
    schrodinger/            Schrödinger equation page
    double-pendulum/        Double Pendulum page
    vibrating-string-beam/  Vibrating String and Beam page
    wave-interference/      Wave Interference page
    heat-diffusion/         Heat Diffusion page
    ising-model/            Ising Model page
    orbits-n-body/          Orbits and the N-Body Problem page
    projectile-drag/        Projectile Motion with Drag page
    .nojekyll               Tells GitHub Pages to serve the files as they are

## Running locally

    python3 -m http.server 8000
    # then open http://localhost:8000/

## Deployment

GitHub Pages serves the main branch from the repository root.

## Computational Science Laboratory (Phase B structure)

The site is being reorganized as the Computational Science Laboratory. The header now shows that name. The existing hub page and all simulation URLs are unchanged.

- Five category pages: [Physics and Mathematics](physics-mathematics/), [Complex Systems](complex-systems/), [Game Theory](game-theory/), [Information Theory](information-theory/), [Reinforcement Learning](reinforcement-learning/). The last three are planned.
- Metadata in `data/` (`categories.json`, `simulations.json`, `concepts.json`) drives breadcrumbs, the Experiment, References and Connections sections, and the category pages (`assets/meta.js`).
- Light and dark mode follow the device setting, with a header toggle that is remembered (`assets/theme.js`).
- Markov chain and Ising model have optional random seed controls.
- License: MIT (see `LICENSE`).
- Architecture and instructions for adding simulations: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Regression tests: [tests/](tests/).
