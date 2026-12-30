# Regression tests

Requires Python Playwright with Chromium.

    python3 -m http.server 18765          # from the repository root
    python3 tests/baseline.py http://localhost:18765/ tests/results/run.json run both
    python3 tests/compare.py tests/baseline-pre-refactor.json tests/results/run.json

The last argument of baseline.py is the theme: dark, light or both. Use the live URL instead of localhost to check the deployed site.
`baseline-pre-refactor.json` is the Phase A baseline recorded before the refactoring.

Landing page checks (Phase C): category counts against `data/simulations.json`, filters, search, concept links, planned lists, internal links, overflow at 320/390/768/1280 in both themes.

    python3 tests/landing.py http://localhost:18765/

Navigation and mobile-usability checks (Phase D): crawl of rendered internal links from the landing page (status, anchors, reachability, orphans), the 11 original public URLs, touch targets of at least 44 px, font sizes, overflow and console errors at 320/390/768/1280 in both themes, and a tap-through journey on a phone.

    python3 tests/navigation.py http://localhost:18765/

Complex Systems Laboratory and no-JavaScript checks: all 12 lab models switch and run with no console errors, sliders, references, deep links, the Game of Life page, navigation, overflow at 390×844 and 1280×900 in both themes; the landing page and five category pages with JavaScript disabled; and `node tools/build_static.js --check`. An optional second argument saves screenshots.

    python3 tests/complex_lab.py http://localhost:18765/ [screenshot_dir]
