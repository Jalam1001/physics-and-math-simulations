# Regression tests

Requires Python Playwright with Chromium.

    python3 -m http.server 18765          # from the repository root
    python3 tests/baseline.py http://localhost:18765/ tests/results/run.json run both
    python3 tests/compare.py tests/baseline-pre-refactor.json tests/results/run.json

The last argument of baseline.py is the theme: dark, light or both. Use the live URL instead of localhost to check the deployed site.
`baseline-pre-refactor.json` is the Phase A baseline recorded before the refactoring.
