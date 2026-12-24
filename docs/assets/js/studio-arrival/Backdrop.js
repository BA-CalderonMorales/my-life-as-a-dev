/* Atmospheric paper airplanes, gentle air-wake motes, and slingshot-launched gliders. */
export function mountArrivalBackdrop(dialog) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "arrival-backdrop-canvas";
  canvas.setAttribute("aria-hidden", "true");
  dialog.prepend(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let frame = 0;
  let last = 0;
  let disposed = false;
  let palette = readPalette();
  const pointer = { x: -9999, y: -9999, vx: 0, vy: 0, active: false };
  let sling = null;

  function readPalette() {
    const styles = getComputedStyle(document.body);
    const dark = document.body.dataset.mdColorScheme === "slate";
    return {
      dark,
      paper: styles.getPropertyValue("--paper").trim() || (dark ? "#101315" : "#ffffff"),
      ink: styles.getPropertyValue("--ink").trim() || (dark ? "#cacccc" : "#101315"),
      accent: styles.getPropertyValue("--studio-accent").trim() || (dark ? "#a8adb0" : "#343d41"),
      clay: styles.getPropertyValue("--studio-clay").trim() || (dark ? "#de6145" : "#b03e24"),
    };
  }

  const compact = matchMedia("(max-width: 1100px), (pointer: coarse)").matches;
  const maxWake = compact ? 70 : 180;
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = compact ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();

  // Gentle ambient paper-dust motes drifting in a calm breeze.
  const moteCount = compact
    ? Math.min(18, Math.max(10, Math.round((width * height) / 48000)))
    : Math.min(42, Math.max(20, Math.round((width * height) / 36000)));
  const motes = Array.from({ length: moteCount }, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: 6 + Math.random() * 10,
    vy: (Math.random() - 0.5) * 4,
    r: 0.9 + Math.random() * 1.5,
    alpha: 0.12 + Math.random() * 0.2,
    phase: i * 0.73 + Math.random() * Math.PI * 2,
    warm: i % 7 === 0,
  }));

  // Wingtip wake particles shed by gliding & launched paper airplanes.
  const wake = [];
  // User slingshot-launched paper airplanes that glide and recede into the background.
  const launched = [];

  function spawnPlane(index, initial = false) {
    const depth = index === 0 ? 0.65 : index === 1 ? 0.95 : 1.18;
    const fromLeft = index !== 1;
    const speed = (38 + index * 14) * depth;
    const bandY = [0.22, 0.76, 0.36][index % 3];
    const x = initial
      ? width * (0.12 + index * 0.32)
      : fromLeft
        ? -70
        : width + 70;
    return {
      x,
      y: height * bandY + (Math.random() - 0.5) * height * 0.14,
      vx: fromLeft ? speed : -speed,
      vy: (Math.random() - 0.5) * 10,
      baseSpeed: speed,
      dir: fromLeft ? 1 : -1,
      depth,
      scale: 0.72 * depth,
      alpha: 0.22 + depth * 0.2,
      waveAmp: 14 + index * 7,
      waveFreq: 0.55 + index * 0.18,
      phase: index * 2.1 + Math.random() * Math.PI,
      emitTimer: 0,
      warmAccent: index === 2,
    };
  }

  const planes = compact
    ? [spawnPlane(0, true), spawnPlane(1, true)]
    : [spawnPlane(0, true), spawnPlane(1, true), spawnPlane(2, true)];

  function windAt(x, y, t) {
    const wx = Math.cos(y * 0.004 + t * 0.25) * 8 + 9;
    const wy = Math.sin(x * 0.0035 - t * 0.32) * 7;
    return [wx, wy];
  }

  function drawPlane(x, y, angle, scale, alpha, warmAccent) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    ctx.fillStyle = palette.paper;
    ctx.strokeStyle = warmAccent ? palette.clay : palette.accent;
    ctx.lineWidth = 1.25 / Math.max(0.65, scale);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-16, -11);
    ctx.lineTo(-10, -1);
    ctx.lineTo(-16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner fold crease.
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-10, -1);
    ctx.moveTo(-10, -1);
    ctx.lineTo(-13, 5);
    ctx.lineTo(-4, 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawSlingshot() {
    if (!sling) return;
    const dx = sling.ax - sling.x;
    const dy = sling.ay - sling.y;
    const pull = Math.hypot(dx, dy);
    if (pull < 10) return;

    const clamped = Math.min(pull, 170);
    const nx = dx / pull;
    const ny = dy / pull;
    const angle = Math.atan2(ny, nx);
    const power = clamped / 170;

    // Dotted tension line from anchor back to pulled point.
    ctx.save();
    ctx.strokeStyle = palette.clay;
    ctx.globalAlpha = 0.28 + power * 0.35;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.moveTo(sling.ax, sling.ay);
    ctx.lineTo(sling.ax - nx * clamped, sling.ay - ny * clamped);
    ctx.stroke();
    ctx.setLineDash([]);

    // Soft trajectory preview dots ahead of the plane.
    const previewSpeed = 160 + power * 360;
    let px = sling.ax;
    let py = sling.ay;
    let pvx = nx * previewSpeed;
    let pvy = ny * previewSpeed;
    for (let stepIdx = 1; stepIdx <= 5; stepIdx++) {
      const dtSim = 0.075;
      pvy += 38 * dtSim;
      pvx *= 0.96;
      pvy *= 0.96;
      px += pvx * dtSim;
      py += pvy * dtSim;
      ctx.beginPath();
      ctx.arc(px, py, 2.2 - stepIdx * 0.25, 0, Math.PI * 2);
      ctx.fillStyle = palette.clay;
      ctx.globalAlpha = (0.45 - stepIdx * 0.07) * (0.5 + 0.5 * power);
      ctx.fill();
    }
    ctx.restore();

    // Preview paper airplane held at the anchor, aimed along launch vector.
    drawPlane(sling.ax, sling.ay, angle, 1.05 + power * 0.15, 0.85, true);
  }

  function launchSlingshotPlane(ax, ay, dx, dy) {
    const pull = Math.hypot(dx, dy);
    if (pull < 12) return;
    const clamped = Math.min(pull, 170);
    const power = clamped / 170;
    const speed = 165 + power * 375;
    const nx = dx / pull;
    const ny = dy / pull;

    if (launched.length >= 12) launched.shift();
    launched.push({
      x: ax,
      y: ay,
      vx: nx * speed,
      vy: ny * speed,
      age: 0,
      life: 5.5 + power * 2.0,
      scale: 1.15,
      emitTimer: 0,
    });

    // Small burst of release-wake motes at launch point.
    for (let i = 0; i < 6 && wake.length < 180; i++) {
      const spread = (Math.random() - 0.5) * 1.1;
      const a = Math.atan2(-ny, -nx) + spread;
      const spd = 25 + Math.random() * 55;
      wake.push({
        x: ax - nx * 12,
        y: ay - ny * 12,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        age: 0,
        life: 0.9 + Math.random() * 0.6,
        r: 1.3 + Math.random() * 0.9,
        warm: i % 2 === 0,
        alpha: 0.65,
      });
    }
  }

  function step(now) {
    frame = 0;
    if (disposed || document.hidden) return;

    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const t = now * 0.001;

    ctx.clearRect(0, 0, width, height);

    pointer.vx *= Math.exp(-dt * 5.5);
    pointer.vy *= Math.exp(-dt * 5.5);

    // Update & draw ambient motes.
    for (const m of motes) {
      const [wx, wy] = windAt(m.x, m.y, t + m.phase);
      m.vx += (wx - m.vx) * dt * 1.4;
      m.vy += (wy - m.vy) * dt * 1.4;

      if (pointer.active) {
        const dx = m.x - pointer.x;
        const dy = m.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        const radius = 150;
        if (distSq > 4 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const falloff = (1 - dist / radius) ** 2;
          m.vx += (pointer.vx * 0.22 + (-dy / dist) * 18) * falloff * dt * 6;
          m.vy += (pointer.vy * 0.22 + (dx / dist) * 18) * falloff * dt * 6;
        }
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x > width + 16) m.x = -16;
      else if (m.x < -16) m.x = width + 16;
      if (m.y > height + 16) m.y = -16;
      else if (m.y < -16) m.y = height + 16;

      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = m.warm ? palette.clay : palette.accent;
      ctx.globalAlpha = m.alpha * (0.75 + 0.25 * Math.sin(t * 1.4 + m.phase));
      ctx.fill();
    }

    // Update & draw ambient background planes.
    for (let i = 0; i < planes.length; i++) {
      const p = planes[i];
      const targetVy = Math.cos(t * p.waveFreq + p.phase) * p.waveAmp;
      p.vx += (p.dir * p.baseSpeed - p.vx) * dt * 1.6;
      p.vy += (targetVy - p.vy) * dt * 1.8;

      if (pointer.active) {
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const distSq = dx * dx + dy * dy;
        const radius = 190;
        if (distSq > 16 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const falloff = (1 - dist / radius) ** 2;
          p.vy += (pointer.vy * 0.14 + (dy / dist) * 26) * falloff * dt * 3;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.emitTimer += dt;
      if (p.emitTimer >= (compact ? 0.14 : 0.085) && wake.length < maxWake) {
        p.emitTimer = 0;
        const angle = Math.atan2(p.vy, p.vx);
        wake.push({
          x: p.x - Math.cos(angle) * 14 * p.scale + (Math.random() - 0.5) * 3,
          y: p.y - Math.sin(angle) * 14 * p.scale + (Math.random() - 0.5) * 3,
          vx: -p.vx * 0.08 + (Math.random() - 0.5) * 6,
          vy: -p.vy * 0.08 + (Math.random() - 0.5) * 6,
          age: 0,
          life: 1.6 + Math.random() * 0.8,
          r: (1.05 + Math.random() * 0.8) * p.depth,
          warm: p.warmAccent && Math.random() < 0.45,
          alpha: p.alpha * 0.72,
        });
      }

      if ((p.dir > 0 && p.x > width + 90) || (p.dir < 0 && p.x < -90)) {
        planes[i] = spawnPlane(i, false);
      } else if (p.y < -60) {
        p.y = height + 40;
      } else if (p.y > height + 60) {
        p.y = -40;
      }

      drawPlane(p.x, p.y, Math.atan2(p.vy, p.vx), p.scale, p.alpha, p.warmAccent);
    }

    // Update & draw user-launched paper airplanes gliding & receding into the background.
    for (let i = launched.length - 1; i >= 0; i--) {
      const g = launched[i];
      g.age += dt;
      const progress = g.age / g.life;
      if (progress >= 1 || g.x < -140 || g.x > width + 140 || g.y < -140 || g.y > height + 140) {
        launched.splice(i, 1);
        continue;
      }

      const [wx, wy] = windAt(g.x, g.y, t);
      // Aerodynamic drag slows the initial launch burst into a calm glide, with gentle wind & gravity.
      const drag = Math.exp(-dt * 0.55);
      g.vx = g.vx * drag + wx * dt * 0.45;
      g.vy = g.vy * drag + (wy * 0.4 + 26) * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;

      // Recede smoothly into the background: shrink slightly and fade from vivid launch to soft background.
      const scale = 1.15 - 0.52 * Math.min(1, progress * 1.15);
      const alpha = progress < 0.72
        ? 0.92 - 0.56 * (progress / 0.72)
        : 0.36 * (1 - (progress - 0.72) / 0.28);
      const angle = Math.atan2(g.vy, g.vx);

      g.emitTimer += dt;
      if (g.emitTimer >= 0.045 && wake.length < 220) {
        g.emitTimer = 0;
        wake.push({
          x: g.x - Math.cos(angle) * 14 * scale + (Math.random() - 0.5) * 2,
          y: g.y - Math.sin(angle) * 14 * scale + (Math.random() - 0.5) * 2,
          vx: -g.vx * 0.05 + (Math.random() - 0.5) * 5,
          vy: -g.vy * 0.05 + (Math.random() - 0.5) * 5,
          age: 0,
          life: 1.4 + Math.random() * 0.6,
          r: (1.2 + Math.random() * 0.6) * scale,
          warm: progress < 0.45,
          alpha: alpha * 0.75,
        });
      }

      drawPlane(g.x, g.y, angle, scale, alpha, progress < 0.55);
    }

    // Update & draw wake particles.
    for (let i = wake.length - 1; i >= 0; i--) {
      const w = wake[i];
      w.age += dt;
      if (w.age >= w.life) {
        wake.splice(i, 1);
        continue;
      }
      const [wx, wy] = windAt(w.x, w.y, t);
      w.vx += (wx * 0.35 - w.vx) * dt * 2.2;
      w.vy += (wy * 0.35 - w.vy) * dt * 2.2;
      w.x += w.vx * dt;
      w.y += w.vy * dt;

      const fade = 1 - w.age / w.life;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r * (0.6 + 0.4 * fade), 0, Math.PI * 2);
      ctx.fillStyle = w.warm ? palette.clay : palette.accent;
      ctx.globalAlpha = w.alpha * fade * fade;
      ctx.fill();
    }

    drawSlingshot();

    ctx.globalAlpha = 1;
    frame = requestAnimationFrame(step);
  }

  function renderStatic() {
    ctx.clearRect(0, 0, width, height);
    for (const m of motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fillStyle = m.warm ? palette.clay : palette.accent;
      ctx.globalAlpha = m.alpha * 0.8;
      ctx.fill();
    }
    for (const p of planes) {
      drawPlane(p.x, p.y, Math.atan2(p.vy, p.vx), p.scale, p.alpha, p.warmAccent);
    }
    ctx.globalAlpha = 1;
  }

  function start() {
    if (disposed) return;
    if (reduced.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      renderStatic();
      return;
    }
    if (!frame && !document.hidden) {
      last = 0;
      frame = requestAnimationFrame(step);
    }
  }

  const abort = new AbortController();
  const opts = { signal: abort.signal };

  dialog.addEventListener(
    "pointerdown",
    (event) => {
      if (reduced.matches || event.button !== 0 || !event.isPrimary) return;
      if (event.target.closest?.(".arrival-card, .arrival-theme-toggle")) return;
      event.preventDefault();
      sling = {
        id: event.pointerId,
        ax: event.clientX,
        ay: event.clientY,
        x: event.clientX,
        y: event.clientY,
      };
    },
    opts,
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (pointer.active) {
        pointer.vx = Math.max(-420, Math.min(420, (event.clientX - pointer.x) * 14));
        pointer.vy = Math.max(-420, Math.min(420, (event.clientY - pointer.y) * 14));
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.active = true;
      if (sling && event.pointerId === sling.id) {
        sling.x = event.clientX;
        sling.y = event.clientY;
      }
    },
    { ...opts, passive: true },
  );
  window.addEventListener(
    "pointerup",
    (event) => {
      if (!sling || event.pointerId !== sling.id) return;
      launchSlingshotPlane(sling.ax, sling.ay, sling.ax - event.clientX, sling.ay - event.clientY);
      sling = null;
    },
    opts,
  );
  window.addEventListener(
    "pointercancel",
    (event) => {
      if (sling && event.pointerId === sling.id) sling = null;
    },
    opts,
  );
  window.addEventListener("pointerleave", () => { pointer.active = false; }, opts);
  window.addEventListener("resize", () => {
    resize();
    if (reduced.matches) renderStatic();
  }, opts);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (!document.hidden) {
      start();
    }
  }, opts);
  reduced.addEventListener("change", start, opts);

  const themeObserver = new MutationObserver(() => {
    palette = readPalette();
    if (reduced.matches) renderStatic();
  });
  themeObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["data-md-color-scheme"],
  });

  start();

  return () => {
    if (disposed) return;
    disposed = true;
    sling = null;
    if (frame) cancelAnimationFrame(frame);
    abort.abort();
    themeObserver.disconnect();
    canvas.remove();
  };
}
