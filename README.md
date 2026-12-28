# Physics and Math Simulations

Interactive physics and mathematics simulations by Javed Alam, published with GitHub Pages.

**Live site:** https://jalam1001.github.io/physics-and-math-simulations/

The site is plain HTML, CSS and JavaScript. There is no build step. It is designed mobile-first, so it works well on a phone as well as on a computer.

## Simulators

| Simulator | Page | Description |
|---|---|---|
| Monte Carlo Simulation | [`monte-carlo/`](monte-carlo/) | Estimate π by dropping random points into a unit square with an inscribed quarter circle. Includes a second mode for hit-or-miss Monte Carlo integration of a chosen function. |
| Markov Chain Simulation | [`markov-chain/`](markov-chain/) | Animated state diagram with a token hopping between states, presets (weather, two-state chain, gambler's ruin, PageRank-style web), an editable transition matrix, and charts comparing simulated visit fractions (or absorption probabilities) with the exact stationary distribution. |
| Schrödinger Equation Simulation | [schrodinger/](schrodinger/) | One-dimensional time-dependent Schrödinger equation solved with Crank-Nicolson: wave packets in six potentials (free particle, infinite well, harmonic oscillator, barrier/tunneling, step, double well), eigenstates and superpositions, phase-coloured probability density. |

Each simulator page is organized in the same order:

1. **Description**: what the idea is and where it comes from.
2. **Theory**: the mathematics, rendered with [KaTeX](https://katex.org/) from a CDN.
3. **What it does**: what the simulation shows and what you can control.
4. **Interactive animated simulation**: canvases, controls and live readouts.

### Monte Carlo page features

- Animated canvas of random points in the unit square: green if inside the quarter circle, red if outside.
- Controls: Start/Pause, Step +1, Step +100, Reset, a speed slider (points per animation frame), a maximum N (1,000 to 1,000,000), and an optional random seed that makes a run repeatable.
- Live readouts: N, hits, π estimate, absolute error, standard error, and an approximate 95% confidence interval.
- A convergence plot of the estimate against N on a logarithmic axis, with the true value of π and the ±2σ band.
- Integration mode: sin(x), x², e^(−x²), √x, 4/(1+x²), cos²(x), with an adjustable interval [a, b], a hit-or-miss animation, and the estimate compared with the exact value.
- Efficient drawing: points are painted once onto an offscreen layer, the device pixel ratio is capped at 2, and the animation loop stops when paused.

### Markov chain page features

- Animated state diagram: states as circles, arrows whose thickness and labels show the transition probabilities, self-loops, and a token that hops from state to state. The current state and the transition just taken are highlighted. Tapping a state makes it the start state.
- Presets: Weather (Sunny/Cloudy/Rainy), a two-state chain, the gambler's ruin (random walk with absorbing ends), and a PageRank-style web of four pages.
- Editable transition matrix with touch-friendly inputs. Rows that do not sum to 1 are flagged, and a "Normalize rows" button fixes them. "Restore preset" brings back the original matrix.
- Choice of start state, and 1 to 1,000 parallel walkers.
- Controls: Start/Pause, Step +1, Step +100, Reset, and a speed slider (about 0.3 to 200 steps per second).
- Bar chart of the empirical visit fractions against the exact stationary distribution. For chains with absorbing states it shows the fraction of walkers absorbed in each absorbing state against the exact absorption probabilities.
- Line chart of the exact distribution over time, μₙ = μ₀Pⁿ, with the stationary values as dashed lines.
- Readouts: step count, current state (or walker counts per state), total-variation distance between visit fractions and π, and total-variation distance between μₙ and π.
- The stationary distribution is computed by iteration, and absorption probabilities by solving the linear system (I − Q)B = R.

Each simulator page is organized as Description, Theory, then Solutions and/or What it does, and finally the interactive simulation.

### Schrödinger equation page features

- Sections: 1) Description, 2) Theory, 3) Solutions (infinite well, harmonic oscillator, free Gaussian wave packet, step and barrier tunneling), 4) What it does, 5) Interactive simulation.
- Solves the 1D time-dependent Schrödinger equation in natural units (ħ = m = 1) with the Crank-Nicolson method and a complex tridiagonal (Thomas) solver, on grids of 600 to 800 points.
- Potentials: free particle, infinite square well, harmonic oscillator, rectangular barrier (adjustable height and width), potential step (adjustable height), and double well.
- Initial state: Gaussian wave packet with sliders for position x0, width sigma and momentum k0. For the well and the oscillator, also an energy eigenstate n or a superposition of two eigenstates.
- Display: potential V(x) shaded, |psi|^2 filled and coloured by the phase of psi, with toggles for Re psi and Im psi.
- Controls: Play/Pause, Reset, speed slider. The simulation pauses automatically when the wave reaches the edge of the box (except in the infinite well).
- Readouts: time, norm (total probability), <x>, <E>, and transmitted and reflected probabilities for the barrier and step.
- Energy-level diagram for the well and oscillator, with <E> marked.

## File layout

```
index.html              Hub page with the grid of simulator cards
assets/style.css        Shared styles (dark theme, mobile-first)
assets/hub.js           List of simulators shown on the hub page
monte-carlo/index.html  Monte Carlo page (description, theory, what it does, simulation)
monte-carlo/monte-carlo.js  Monte Carlo simulation logic
markov-chain/index.html     Markov chain page
markov-chain/markov-chain.js  Markov chain simulation logic
markov-chain/markov-chain.css  Styles specific to the Markov chain page
schrodinger/index.html      Schrödinger equation page
schrodinger/schrodinger.js  Schrödinger solver and animation
schrodinger/schrodinger.css  Styles specific to the Schrödinger page
.nojekyll               Tells GitHub Pages to serve the files as they are
```

## How to add a simulator

1. Copy the `monte-carlo/` folder to a new folder named after the simulator, for example `pendulum/`.
2. Edit `pendulum/index.html`: change the title and the four sections, and replace `monte-carlo.js` with your own script (for example `pendulum.js`). Keep the links back to `../` and the shared stylesheet `../assets/style.css`.
3. Add one entry to the `SIMULATORS` list in `assets/hub.js`:

   ```js
   { title: "Pendulum", href: "pendulum/", tag: "Mechanics",
     description: "Simple pendulum motion and its period.", thumb: "pendulum" },
   ```

   Optionally add a thumbnail drawing for the new `thumb` name in the `thumbSVG` function in the same file. Without one, a placeholder is shown.
4. Commit and push to `main`. GitHub Pages redeploys automatically within a minute or two.

## Running locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000/
```

## Deployment

GitHub Pages serves the `main` branch from the repository root.
