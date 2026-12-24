---
title: Interactive Scenes
description: Progressive-enhancement architecture for the Moleskine welcome, 3D Paper World, 3D Workbench, and SVG Family Walk.
---

# Interactive Scenes

Every interactive layer on the landing page is designed as a progressive enhancement on top of readable HTML. If WebGL is unavailable, slow, or disabled, visitors still get crisp static previews and full project exhibits.

## Scene Architecture

<svg class="arch-diagram" viewBox="0 0 760 220" role="img" aria-label="Progressive enhancement layers on top of semantic HTML: Moleskine arrival dialog, Studio interactive exhibits, Three.js Paper World, Three.js Workbench, and SVG Family Walk">
  <defs>
    <marker id="arch-arrow-2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9 z" fill="currentColor"></path>
    </marker>
  </defs>
  <rect class="arch-box arch-box--accent" x="230" y="14" width="300" height="50" rx="6"></rect>
  <text class="arch-label" x="380" y="32">Semantic HTML (docs/index.md)</text>
  <text class="arch-sub" x="380" y="49">Works without JavaScript or WebGL</text>
  <rect class="arch-box" x="14" y="114" width="136" height="86" rx="6"></rect>
  <text class="arch-label" x="82" y="140">Arrival</text>
  <text class="arch-sub" x="82" y="160">Native dialog</text>
  <text class="arch-sub" x="82" y="176">3D Moleskine open</text>
  <rect class="arch-box" x="164" y="114" width="136" height="86" rx="6"></rect>
  <text class="arch-label" x="232" y="140">Studio DOM</text>
  <text class="arch-sub" x="232" y="160">Exhibits, sort, loop</text>
  <text class="arch-sub" x="232" y="176">SVG sketchpad</text>
  <rect class="arch-box" x="314" y="114" width="136" height="86" rx="6"></rect>
  <text class="arch-label" x="382" y="140">Paper World</text>
  <text class="arch-sub" x="382" y="160">Three.js notebook</text>
  <text class="arch-sub" x="382" y="176">On-demand render</text>
  <rect class="arch-box" x="464" y="114" width="136" height="86" rx="6"></rect>
  <text class="arch-label" x="532" y="140">Workbench</text>
  <text class="arch-sub" x="532" y="160">Mirrors DOM state</text>
  <text class="arch-sub" x="532" y="176">Direct ink draw</text>
  <rect class="arch-box" x="614" y="114" width="132" height="86" rx="6"></rect>
  <text class="arch-label" x="680" y="140">Family Walk</text>
  <text class="arch-sub" x="680" y="160">Lazy SVG rig</text>
  <text class="arch-sub" x="680" y="176">Zero-jump chapters</text>
  <path class="arch-line" d="M 380 64 L 380 88"></path>
  <path class="arch-line" d="M 82 88 L 680 88"></path>
  <path class="arch-line" d="M 82 88 L 82 112" marker-end="url(#arch-arrow-2)"></path>
  <path class="arch-line" d="M 232 88 L 232 112" marker-end="url(#arch-arrow-2)"></path>
  <path class="arch-line" d="M 382 88 L 382 112" marker-end="url(#arch-arrow-2)"></path>
  <path class="arch-line" d="M 532 88 L 532 112" marker-end="url(#arch-arrow-2)"></path>
  <path class="arch-line" d="M 680 88 L 680 112" marker-end="url(#arch-arrow-2)"></path>
</svg>

## Four Independent Layers

### 1. Moleskine Arrival (`studio-arrival.js`)

- Uses a native HTML `<dialog>` element (`showModal()`) so keyboard focus trapping and Escape dismissal come from the browser platform.
- Tracks readiness across fonts (`document.fonts.ready`), the 3D Paper World, and the 3D Workbench, while always exposing a skip control and a 15-second fallback timer so nobody is ever trapped.
- Plays a single unified 3D CSS opening spread (`Entry.js`) scaled proportionally to fit both desktop and mobile viewports before handing off to the live notebook.

### 2. Paper World (`studio-world/`)

- Built with a local vendored copy of Three.js (`three.module.min.js`) using procedural geometry and canvas textures -- no external model CDN.
- Renders strictly **on demand**: the `requestAnimationFrame` loop runs only while the plane is flying, camera framing is easing, gears are turning, or bars are sorting, and stops completely when idle or scrolled out of view.
- Shares geometries and caches `MeshStandardMaterial` instances while using compact textures on mobile devices to keep GPU memory and draw calls low.

### 3. Project Workbench (`studio-workbench/`)

- Mirrors the real DOM state of the four HTML exhibits (`MutationObserver` on the active project, tool picker, agent loop step, sorting bars, and SVG sketchpad) rather than duplicating state in a second store.
- Supports direct pointer drawing onto the 3D open notebook page with per-stroke ink color persistence (`Pine`, `Clay`, `Blue`).

### 4. Family Walk (`studio-life/`)

- Lazily fetches `life-walk.svg` once the section approaches the viewport and hydrates an articulated SVG character rig (`ArmRig.js`, `Illustration.js`, `Journey.js`).
- Keeps all nine chapters overlaid in one CSS grid cell (`grid-area: 1 / 1`) so switching years never shifts page height or scroll position.

!!! info "Instant navigation lifecycle"
    Because Zensical's `navigation.instant` swaps page content without a full reload, every scene module subscribes to `document$` and tears down its `AbortController`, observers, animation frames, and WebGL resources cleanly when navigating away from the landing page.
