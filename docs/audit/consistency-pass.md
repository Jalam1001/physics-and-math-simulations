# Consistency pass

This pass follows Phase B. It fixes inconsistencies across the hub, the 10 simulation pages and the 5 category pages. It is not the Phase C landing-page redesign: the hub body and card layout are unchanged. Simulation logic and scientific results are unchanged.

Checked at 390×844 and 1280×800, in light and dark mode.

## Findings and fixes

| Area | Inconsistency found | Fix |
|---|---|---|
| Header toggle | At 390 px the theme button ("☀ Light" / "☾ Dark") wrapped onto its own line under the brand on all 16 pages. | The toggle is now a compact icon button (☾ / ☀) of 44×44 px, kept on the same row at the right of the header. The header no longer wraps. The brand text may wrap onto two lines beside the button. The accessible name stays "Switch to dark mode" / "Switch to light mode". Verified inline at 390 px and at 320 px. |
| Hub title | The hub `<title>` was "Physics and Math Simulations" while every other page uses "· Computational Science Laboratory". | Hub title is now "Computational Science Laboratory". The hub heading in the page body is unchanged, pending Phase C. |
| Footer | Three different first links: hub "Home", simulation pages "← All simulators", category pages "← Computational Science Laboratory". | Every page now uses "← Computational Science Laboratory", followed by the same GitHub and About links. |
| Breadcrumbs | Simulation pages started as "← All simulators" and were rewritten by JavaScript. Category breadcrumbs had no `aria-label`. | Simulation breadcrumbs are written in the HTML as Computational Science Laboratory › Category › Simulation, and every breadcrumb has `aria-label="Breadcrumb"`. |
| Section headings | Monte Carlo and Markov chain used "Interactive animated simulation". | Both now use "Interactive simulation". |
| Table of contents | Monte Carlo, Markov chain and Schrödinger linked to the simulation as "Simulation". | Those links now say "Interactive simulation", matching the heading. |
| Solutions | Double pendulum and wave interference had no Solutions section, although they already contained analytic results. | Existing text was moved, not rewritten. Double pendulum: Energy, and Sensitivity and chaos. Wave interference: Double slit, and Single slit. Later sections and contents links were renumbered. Order is now Description, Theory, Solutions, What it does, Interactive simulation, Experiment, References, Connections. |
| Buttons | The double pendulum's third button, "Flip angle difference", wrapped and made the button row 70 px tall, while other buttons are 50 px. Seed buttons had an inline minimum height of 46 px. | Play and Reset stay on one row; "Flip angle difference" is a full-width button below them. The inline seed-button heights were removed so those buttons use the shared 50 px style. |
| Older pages' markup | Schrödinger used page-specific classes `sq-toggles`, `sq-btnrow` and `sq-readouts` that duplicated the shared `toggles`, `btnrow two` and `readouts r6`. Several pages used an inline margin on the options grid. | Schrödinger now uses the shared classes. The inline margin is now the class `opts spaced`. |
| Favicon | Markov chain and Schrödinger used different favicons from the other pages. | All pages use the same π favicon. |
| Light-mode plot colours | Series colours chosen for the dark background were faint on the light plot background: gold lines and labels, the pale Moon in Sun–Earth–Moon, and the Schrödinger barrier label. Legend swatches used the same fixed colours. | `assets/theme.js` maps series colours to CSS variables. Dark mode keeps the original colours. Light mode uses darker shades of the same hues. Legend swatches use the same variables, so they follow the theme. Data colour maps (wave field, heat map, Ising lattice) are unchanged, and so are their legends. Markers drawn on the dark wave field keep their original colours. The filled "current state" node in the Markov diagram keeps its original teal, because its label is dark. |
| Terminology | Monte Carlo said "centered" while other pages use British spelling ("centred", "colour", "behaviour"). | Changed to "centred". "N-body" in page titles and "Schrödinger" were already consistent. Reference titles keep the source's own capitalization. |

## Not changed

- Hub body, heading and cards: Phase C.
- The hub groups simulations by topic (Mechanics, Waves, …), which differs from the five laboratory categories. Left for Phase C.
- The Markov transition matrix is wider than a phone screen and scrolls sideways inside its own box. The page itself does not overflow.
- Wave-field, heat-map and Ising-lattice colour encodings stay dark in both themes, as scientific colour scales.

## Regression

Local run of `tests/baseline.py` in both themes, phone and desktop: all scientific observables matched `tests/baseline-pre-refactor.json`, with no console errors and no horizontal overflow on 64 page views.
