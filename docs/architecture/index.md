---
title: Architecture Overview
description: How My Life as a Dev combines Zensical static documentation with progressive-enhancement 3D and SVG storytelling.
---

# How This Site Is Built

My Life as a Dev runs as a single static site powered by [Zensical](https://zensical.org/). The front page is an interactive paper notebook and project workbench; the pages you are reading right now use Zensical's native documentation layout with sidebar navigation, table of contents, admonitions, content tabs, and diagrams.

!!! note "Two layouts, one static build"
    No server-side framework, database, or client-side analytics script sits behind this site. Every route compiles to plain HTML, CSS, JavaScript modules, and local assets served directly from GitHub Pages.

## System Flow

<svg class="arch-diagram" viewBox="0 0 760 170" role="img" aria-label="System build flow from modular TOML configuration, Markdown docs, and overrides through Zensical build, Playwright verification, and GitHub Pages deployment">
  <defs>
    <marker id="arch-arrow-1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9 z" fill="currentColor"></path>
    </marker>
  </defs>
  <rect class="arch-box" x="14" y="18" width="166" height="54" rx="6"></rect>
  <text class="arch-label" x="97" y="37">config/zensical/*.toml</text>
  <text class="arch-sub" x="97" y="55">7 modular domain files</text>
  <rect class="arch-box" x="14" y="98" width="166" height="54" rx="6"></rect>
  <text class="arch-label" x="97" y="117">docs/ + overrides/</text>
  <text class="arch-sub" x="97" y="135">HTML, Markdown, scenes</text>
  <rect class="arch-box" x="216" y="18" width="144" height="54" rx="6"></rect>
  <text class="arch-label" x="288" y="37">zensical.toml</text>
  <text class="arch-sub" x="288" y="55">Merged via Python</text>
  <rect class="arch-box arch-box--accent" x="396" y="58" width="144" height="58" rx="6"></rect>
  <text class="arch-label" x="468" y="78">Zensical Build</text>
  <text class="arch-sub" x="468" y="97">Strict static output</text>
  <rect class="arch-box" x="576" y="18" width="170" height="54" rx="6"></rect>
  <text class="arch-label" x="661" y="37">Playwright Matrix</text>
  <text class="arch-sub" x="661" y="55">Layout, a11y, 3D, console</text>
  <rect class="arch-box arch-box--accent" x="576" y="98" width="170" height="54" rx="6"></rect>
  <text class="arch-label" x="661" y="117">GitHub Pages</text>
  <text class="arch-sub" x="661" y="135">Versioned gh-pages deploy</text>
  <path class="arch-line" d="M 180 45 L 214 45" marker-end="url(#arch-arrow-1)"></path>
  <path class="arch-line" d="M 360 45 L 378 45 L 378 78 L 394 78" marker-end="url(#arch-arrow-1)"></path>
  <path class="arch-line" d="M 180 125 L 378 125 L 378 96 L 394 96" marker-end="url(#arch-arrow-1)"></path>
  <path class="arch-line" d="M 540 87 L 558 87 L 558 45 L 574 45" marker-end="url(#arch-arrow-1)"></path>
  <path class="arch-line" d="M 661 72 L 661 96" marker-end="url(#arch-arrow-1)"></path>
</svg>

## Core Design Principles

| Principle | How It Shows Up Here |
|---|---|
| **HTML first** | Every project description, interactive demo fallback, and life chapter is authored as real semantic HTML that works with JavaScript disabled. |
| **Local and self-contained** | Fonts (`Playpen Sans`, `JetBrains Mono`), Three.js, preview artwork, and SVG illustrations are vendored in-repo with zero third-party runtime requests. |
| **Motion with an off switch** | Every CSS transition, WebGL loop, and SVG walk respects `prefers-reduced-motion` and pauses when off-screen or hidden. |
| **Modular configuration** | Site identity, assets, navigation, theme, markdown extensions, plugins, and watch paths live in separate numbered TOML files merged before build. |
| **Automated verification** | Layout integrity, responsive 3D framing, welcome motion, accessibility (axe), and console cleanliness run against the built `site/` output. |

## Where to Go Next

- **[Zensical Pipeline](zensical-pipeline.md)** -- How modular TOML config, theme overrides, and Zensical extensions assemble the site.
- **[Interactive Scenes](interactive-scenes.md)** -- How the Moleskine welcome, 3D Paper World, 3D Workbench, and Family Walk layer onto plain HTML.
- **[Quality & Delivery](quality-and-delivery.md)** -- How browser checks and versioned GitHub Pages deployments keep releases dependable.

[Return to the notebook](../index.md){ .md-button }
