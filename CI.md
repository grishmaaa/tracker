# OIKOS quality checks

Every push to `main` and every pull request targeting `main` runs:

1. **Static validation** — parses the app's inline JavaScript and service worker, validates the PWA manifest and declared icon files, checks required OIKOS app elements and local-storage compatibility, and verifies the service-worker update protocol.
2. **Browser tests** — launches OIKOS in Chromium desktop and Pixel 7 mobile/touch profiles. It checks startup, the existing starting balance, goal creation, goal-isolated payment history, work-session tracking, activity range selectors, swipe navigation, browser runtime errors, and local-data persistence across reloads.

The HTML report, screenshots, videos and traces are uploaded when a browser test fails.

## Important: make checks a true deployment gate

This repository currently publishes with GitHub Pages **Deploy from a branch**. GitHub's built-in branch deployment runs independently of a separate CI workflow, so adding CI checks alone does not block that deployment.

To make the tests gate the live site, change **Settings → Pages → Build and deployment → Source** to **GitHub Actions** and use a Pages deployment workflow whose deploy job has `needs: [static-checks, browser-tests]`. Also require the `OIKOS CI / Static validation` and `OIKOS CI / Browser tests (desktop + mobile Chromium)` checks before merging pull requests. Until that one-time Pages source change and branch rule are applied, CI reports issues but cannot prevent the current branch-based Pages job from deploying a direct push to `main`.