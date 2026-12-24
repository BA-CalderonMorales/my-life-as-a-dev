/* Unified 3D Moleskine opening: cover, flyleaf, right page, and brass rings share one spine hinge. */
export function openNotebook({ dialog, world, complete }) {
  if (typeof Element.prototype.animate !== "function") { complete(); return () => {}; }
  const html = document.documentElement;
  const card = dialog.querySelector(".arrival-card");
  const cardRect = card.getBoundingClientRect();
  const source = dialog.querySelector(".arrival-plane");
  const origin = source.getBoundingClientRect();
  const bounds = source.getBBox();

  const stage = document.createElement("div");
  stage.className = "arrival-opening-pages";
  stage.setAttribute("aria-hidden", "true");

  const backdrop = document.createElement("div");
  backdrop.className = "arrival-stage-backdrop";

  const perspective = document.createElement("div");
  perspective.className = "arrival-book-perspective";

  const spread = document.createElement("div");
  spread.className = "arrival-book-spread";
  Object.assign(spread.style, {
    left: `${cardRect.left}px`,
    top: `${cardRect.top}px`,
    width: `${cardRect.width}px`,
    height: `${cardRect.height}px`,
  });

  // Layer -1 (z = -1px): back hardcover board framing the right paper block identically to the front cover.
  const backBoard = document.createElement("div");
  backBoard.className = "arrival-cover-board";

  // Layer 0 (z = 0): static ivory right page + terracotta bookmark ribbon, inset 5px inside the hardcover rim.
  const rightPage = document.createElement("div");
  rightPage.className = "arrival-page arrival-page-right";

  // Layer 1 (z = 1px -> 2px): cream flyleaf hinged on the exact same left spine, inset 5px inside the hardcover rim.
  const leftPage = document.createElement("div");
  leftPage.className = "arrival-page arrival-page-left";

  // Layer 2 (z = 3px -> 0px): two-sided Moleskine front hardcover inside the SAME 3D space so it can never clip through the paper.
  const coverLeaf = document.createElement("div");
  coverLeaf.className = "arrival-cover-leaf";
  const coverFront = document.createElement("div");
  coverFront.className = "arrival-cover-front";
  const cardClone = card.cloneNode(true);
  cardClone.className = "arrival-cover-inner";
  cardClone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  cardClone.querySelectorAll("button").forEach((el) => {
    el.tabIndex = -1;
    if (el.classList.contains("arrival-enter")) el.classList.replace("arrival-enter", "arrival-cover-enter");
    if (el.classList.contains("arrival-skip")) el.classList.replace("arrival-skip", "arrival-cover-skip");
  });
  coverFront.append(cardClone);
  const coverBack = document.createElement("div");
  coverBack.className = "arrival-cover-back";
  coverLeaf.append(coverFront, coverBack);

  // Layer 3 (z = 6px): 3 delicate brass wire rings straddling the shared center spine.
  const rings = document.createElement("div");
  rings.className = "arrival-spine-rings";
  for (let i = 0; i < 3; i++) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "arrival-ring");
    svg.setAttribute("viewBox", "0 0 44 18");
    svg.innerHTML =
      '<circle cx="6" cy="11" r="2.6" fill="#29343b" opacity=".55"/>' +
      '<circle cx="38" cy="11" r="2.6" fill="#29343b" opacity=".55"/>' +
      '<path d="M6 11C10 2.5 34 2.5 38 11" fill="none" stroke="rgba(16,19,21,0.22)" stroke-width="3.6" stroke-linecap="round" transform="translate(0 1.4)"/>' +
      '<path d="M6 11C10 2.5 34 2.5 38 11" fill="none" stroke="#a5956c" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M9 8.5C15 3.6 29 3.6 35 8.5" fill="none" stroke="#e4d6b0" stroke-width="1" stroke-linecap="round" opacity=".8"/>';
    rings.append(svg);
  }

  spread.append(backBoard, rightPage, coverLeaf, leftPage, rings);
  perspective.append(spread);
  stage.append(backdrop, perspective);

  const flight = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  flight.classList.add("arrival-entry-plane");
  flight.setAttribute("aria-hidden", "true");
  flight.setAttribute("viewBox", `${bounds.x - 3} ${bounds.y - 3} ${bounds.width + 6} ${bounds.height + 6}`);
  for (const path of source.children) flight.append(path.cloneNode(true));
  const padding = origin.width * 3 / bounds.width;
  Object.assign(flight.style, {
    left: `${origin.left - padding}px`, top: `${origin.top - padding}px`,
    width: `${origin.width + padding * 2}px`, height: `${origin.height + padding * 2}px`,
  });

  const animations = [];
  let disposed = false, completed = false, preOpenedImmersive = false, timer = 0;
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    for (const animation of animations) animation.cancel();
    stage.remove();
    flight.remove();
    dialog.classList.remove("arrival-opening");
    if (preOpenedImmersive && !completed) {
      window.dispatchEvent(new CustomEvent("studio:exit-immersive"));
    }
  };
  const finish = () => {
    if (disposed) return;
    completed = true;
    cleanup();
    complete();
  };
  const play = (element, keyframes, options) => {
    const animation = element.animate(keyframes, { fill: "both", ...options });
    animations.push(animation);
    return animation;
  };

  try {
    dialog.prepend(stage);
    dialog.append(flight);
    dialog.classList.add("arrival-opening");
    html.classList.add("studio-arrival-entering");
    html.classList.remove("studio-arrival-pending");

    // Trigger elastic closure band slip on the next frame so it visibly slides off before the cover opens.
    requestAnimationFrame(() => coverFront.classList.add("band-off"));

    // Pre-open and frame the full-screen 3D notebook behind the closed cover so there is zero WebGL resize snap.
    if (!location.hash && world.dataset.worldState === "ready") {
      preOpenedImmersive = true;
      window.dispatchEvent(new CustomEvent("studio:enter-immersive", { detail: { focus: false } }));
    }

    const coverCurve = "cubic-bezier(.4, .06, .2, 1)";
    const shiftX = innerWidth * 0.5 - cardRect.left;
    const fitWidth = (innerWidth - 28) / Math.max(1, cardRect.width * 2);
    const fitHeight = (innerHeight - 64) / Math.max(1, cardRect.height);
    const openScale = Math.min(1, fitWidth, fitHeight);
    const midScale = openScale < 0.95 ? Math.min(1.04, openScale * 1.14) : 1.18;
    const endScale = openScale < 0.95 ? Math.min(1.08, openScale * 1.18) : 1.22;

    // 1. Two-sided hardcover swings open cleanly from z = +3px on the shared left spine to -179.5deg (can never clip through the paper).
    play(coverLeaf, [
      { transform: "translateZ(3px) rotateY(0deg)", offset: 0 },
      { transform: "translateZ(3px) rotateY(-92deg)", offset: 0.48 },
      { transform: "translateZ(0px) rotateY(-179.5deg)", offset: 1 },
    ], { delay: 260, duration: 980, easing: coverCurve });

    // 2. Cream flyleaf sits at z = +1px and trails behind the cover to -178.5deg at z = +2px (sits flush inside the open hardcover rim).
    play(leftPage, [
      { transform: "translateZ(1px) rotateY(0deg)", offset: 0 },
      { transform: "translateZ(1px) rotateY(-92deg)", offset: 0.48 },
      { transform: "translateZ(2px) rotateY(-178.5deg)", offset: 1 },
    ], { delay: 420, duration: 860, easing: coverCurve });

    // 3. Three delicate brass wire rings reveal cleanly inside the open spine once the cover swings past 90deg.
    play(rings, [
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: 0.42, easing: "ease-out" },
      { opacity: 1, offset: 0.64 },
      { opacity: 1, offset: 1 },
    ], { delay: 260, duration: 1120, easing: "linear" });

    // 4. Unified open book centers its spine, scales to fit small viewports, holds upright briefly, then tilts & turns right (+34deg) onto the desk.
    //    Keep opacity = 1 on spread so preserve-3d is never flattened.
    play(spread, [
      { transform: "translate3d(0px, 0px, 0px) rotateX(0deg) rotateZ(0deg) scale(1)", offset: 0, easing: coverCurve },
      { transform: `translate3d(${shiftX}px, 0px, 0px) rotateX(0deg) rotateZ(0deg) scale(${openScale})`, offset: 0.46, easing: "linear" },
      { transform: `translate3d(${shiftX}px, 0px, 0px) rotateX(0deg) rotateZ(0deg) scale(${openScale})`, offset: 0.58, easing: "cubic-bezier(.38, .02, .22, 1)" },
      { transform: `translate3d(${shiftX}px, 24px, -22px) rotateX(48deg) rotateZ(33deg) scale(${midScale})`, offset: 0.90, easing: "ease-out" },
      { transform: `translate3d(${shiftX}px, 28px, -30px) rotateX(50deg) rotateZ(34deg) scale(${endScale})`, offset: 1 },
    ], { delay: 260, duration: 2100, easing: "linear" });

    // 5. Backdrop clears while the open book tilts toward the desk; stage cross-dissolves at the end onto the live 3D notebook.
    play(backdrop, [
      { opacity: 1, offset: 0 },
      { opacity: 1, offset: 0.58, easing: "cubic-bezier(.4, 0, .2, 1)" },
      { opacity: 0, offset: 0.85 },
      { opacity: 0, offset: 1 },
    ], { delay: 260, duration: 2100, easing: "linear" });

    play(stage, [
      { opacity: 1, offset: 0 },
      { opacity: 1, offset: 0.85, easing: "ease-out" },
      { opacity: 0, offset: 1 },
    ], { delay: 260, duration: 2100, easing: "linear" });

    // 6. Paper airplane lifts off the cover and glides smoothly toward Home Base on the live 3D notebook.
    const endX = innerWidth * 0.5;
    const endY = innerHeight * 0.54;
    const dx = endX - origin.left - origin.width / 2;
    const dy = endY - origin.top - origin.height / 2;
    const lift = Math.min(90, innerWidth * 0.16);
    const flightFrames = Array.from({ length: 41 }, (_, index) => {
      const t = index / 40, u = 1 - t;
      const x = 3 * u * u * t * lift + 3 * u * t * t * (dx + lift) + t * t * t * dx;
      const y = -3 * u * u * t * 80 + 3 * u * t * t * (dy - 100) + t * t * t * dy;
      const vx = 3 * u * u * lift + 6 * u * t * dx - 3 * t * t * lift;
      const vy = -240 * u * u + 6 * u * t * (dy - 20) + 300 * t * t;
      const bank = (Math.atan2(vy, vx) * 180 / Math.PI + 32) * Math.min(1, t / 0.16);
      const scale = 1 + 0.08 * Math.sin(t * Math.PI) - 0.64 * t * t;
      return {
        offset: t,
        transform: `translate3d(${x}px, ${y}px, 0) rotate(${bank}deg) scale(${scale})`,
        opacity: Math.min(1, (1 - t) / 0.16),
      };
    });
    play(flight, flightFrames, { delay: 240, duration: 2060, easing: "cubic-bezier(.25, .08, .25, 1)" });

    timer = setTimeout(finish, 2800);
    Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
    return cleanup;
  } catch {
    cleanup();
    throw new Error("Notebook entrance could not start");
  }
}
