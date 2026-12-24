---
title: Quality & Delivery
description: Automated Playwright quality gates, accessibility checks, and versioned GitHub Pages publishing.
---

# Quality & Delivery

Reliability comes from treating the built `site/` directory as the system under test. Rather than mocking browser behavior, the verification suite serves the real compiled static output over a local HTTP server and drives headless Chromium with Playwright.

## Verification Layers

| Layer | Location | What It Guards |
|---|---|---|
| **Unit contracts** | `tests/` | Dependency versions and deterministic helper invariants |
| **Structure checks** | `e2e/test_structure.py` | Required test directories and Markdown page source mappings |
| **Page & layout integrity** | `e2e/pages/`, `e2e/quality/test_layout_integrity.py` | Header, content, footer visibility and zero horizontal overflow across 8 viewports (`320px` to `1920px`) |
| **Console cleanliness** | `e2e/quality/test_console.py` | Zero application errors, warnings, debug logs, or uncaught stack traces |
| **Accessibility** | `e2e/test_accessibility.py`, `e2e/quality/test_notebook_experience.py`, `e2e/quality/test_family_walk.py` | Automated `axe-core` WCAG checks across light/dark schemes and interactive states |
| **Arrival & motion** | `e2e/quality/test_studio_arrival.py`, `e2e/quality/test_studio_entry_motion.py`, `e2e/quality/test_loading_experience.py` | Cold-load CLS budget, zero third-party network requests, safe fallback on module failures, and reduced-motion compliance |
| **Responsive 3D & touch** | `e2e/quality/test_responsive_scenes.py`, `e2e/quality/test_paper_world.py`, `e2e/quality/test_workbench.py` | Minimum touch targets (`>= 44px`), non-overlapping controls, aspect-ratio integrity, and scroll-safe swipes |

## Running Checks Locally

```bash
# Build the static site
make build

# Run unit tests
make test

# Run layout, accessibility, or full Playwright suite
make viewport-check
make accessibility-check
make e2e
```

## Delivery Pipeline

<svg class="arch-diagram" viewBox="0 0 760 156" role="img" aria-label="CI delivery pipeline from pull request through security scans and strict Zensical build into sharded Playwright matrix and versioned GitHub Pages deploy">
  <defs>
    <marker id="arch-arrow-3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9 z" fill="currentColor"></path>
    </marker>
  </defs>
  <rect class="arch-box" x="14" y="50" width="132" height="56" rx="6"></rect>
  <text class="arch-label" x="80" y="70">Push / PR</text>
  <text class="arch-sub" x="80" y="88">develop / main</text>
  <rect class="arch-box" x="184" y="14" width="166" height="54" rx="6"></rect>
  <text class="arch-label" x="267" y="33">Security Scans</text>
  <text class="arch-sub" x="267" y="51">Gitleaks + Trivy</text>
  <rect class="arch-box" x="184" y="88" width="166" height="54" rx="6"></rect>
  <text class="arch-label" x="267" y="107">Strict Build</text>
  <text class="arch-sub" x="267" y="125">zensical --strict</text>
  <rect class="arch-box arch-box--accent" x="392" y="50" width="160" height="56" rx="6"></rect>
  <text class="arch-label" x="472" y="70">Playwright Matrix</text>
  <text class="arch-sub" x="472" y="88">Sharded browser gates</text>
  <rect class="arch-box arch-box--accent" x="590" y="50" width="156" height="56" rx="6"></rect>
  <text class="arch-label" x="668" y="70">Versioned Deploy</text>
  <text class="arch-sub" x="668" y="88">gh-pages + latest</text>
  <path class="arch-line" d="M 146 78 L 164 78 L 164 41 L 182 41" marker-end="url(#arch-arrow-3)"></path>
  <path class="arch-line" d="M 164 78 L 164 115 L 182 115" marker-end="url(#arch-arrow-3)"></path>
  <path class="arch-line" d="M 350 41 L 370 41 L 370 70 L 390 70" marker-end="url(#arch-arrow-3)"></path>
  <path class="arch-line" d="M 350 115 L 370 115 L 370 86 L 390 86" marker-end="url(#arch-arrow-3)"></path>
  <path class="arch-line" d="M 552 78 L 588 78" marker-end="url(#arch-arrow-3)"></path>
</svg>

1. **Strict builds**: CI builds with `zensical build --clean --strict` so missing navigation entries or broken internal references fail fast.
2. **Security gates**: Secret scanning and dependency/filesystem checks gate browser jobs before deployment.
3. **Versioned static publishing**: `scripts/python/versioned_deploy.py` publishes versioned snapshots alongside a `latest` alias on the `gh-pages` branch (re-deploying the same version replaces its contents) and prunes older snapshots automatically to keep the deployment branch lean.
