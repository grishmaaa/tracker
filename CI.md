# OIKOS quality checks

Every push to `main` and every pull request targeting `main` runs:

1. **Static validation** — parses the app's inline JavaScript and service worker, validates the PWA manifest and declared icon files, checks required OIKOS app elements and local-storage compatibility, and verifies the service-worker update protocol.
2. **Browser tests** — launches OIKOS in Chromium desktop and Pixel 7 mobile/touch profiles. It checks startup, the existing starting balance, goal creation, goal-isolated payment history, work-session tracking, activity range selectors, swipe navigation, browser runtime errors, and local-data persistence across reloads.

The HTML report, screenshots, videos and traces are uploaded when a browser test fails.

## Deployment gate

GitHub Pages is configured to use **GitHub Actions** as its source. The `OIKOS CI` workflow contains a `Deploy to GitHub Pages` job that:

- runs only for the `main` branch (not pull requests);
- requires both `static-checks` and `browser-tests` to succeed;
- publishes the static app and its PWA assets through the official Pages artifact/deployment actions.

A failed validation or browser test therefore prevents that workflow from deploying the site.

For a stricter pull-request merge gate, configure a repository ruleset or branch protection rule for `main` and require these status checks:

- `OIKOS CI / Static validation`
- `OIKOS CI / Browser tests (desktop + mobile Chromium)`

The deployment dependency already protects the live site from a failing push; required status checks additionally prevent a failing pull request from being merged.
