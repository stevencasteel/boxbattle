import { useEffect, useRef } from "react";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";

/**
 * Title-screen key art, fully procedural (canvas 2D): Prime Aphelion — the red crowned monolith — rises
 * inside an eclipse dial sunk into the arena horizon, while the green square (the only perfect square)
 * stands small on the same horizon just outside the dial's arc, squared up to the sovereign: rim-lit by the
 * dial on the side facing it, casting its shadow back along the floor line, mirrored in the floor.
 *
 * Two layers, so a static menu costs almost nothing to composite:
 *  - the PLATE (opaque, painted once per layout): backdrop, colonnade, floor grid, horizon, reflection, shadows;
 *  - the LIVE layer: a small canvas over the dial + monolith only (dial rotation, light sweep, eye, embers, the
 *    square's rim light), redrawn at 30fps. Everything outside it never repaints.
 * No per-frame allocations: colour strings are constants and alpha rides on globalAlpha.
 */

/** The cabinet is CSS-scaled; backing stores match the on-screen pixel density (1:1 blits, no resampling). */
const RES_MIN = 1;
const RES_MAX = 2.5;
/** Live-layer cadence: every other 60Hz frame. Embers and the dial move < 1px per step, so 30fps reads as smooth. */
const LIVE_FRAME_MS = 30;
const VOID_BG = "#07080b";
const GRID_LINE = "rgba(255, 255, 255, 0.015)";
const GRID = 24;
const EMBER_COUNT = 34;
const TICKS = 72;

const OUTLINE = Software3DRenderer.BOSS_OUTLINE;
const CORE = Software3DRenderer.BOSS_CORE;
/** Crown tips (indices into the boss outline) that catch a glint. */
const CROWN_TIPS = [0, 2, 11];

const C_RING = "hsl(352, 95%, 64%)";
const C_RING_GLOW = "hsl(352, 90%, 52%)";
const C_RING_INNER = "hsl(352, 60%, 46%)";
const C_TICK = "hsl(220, 14%, 74%)";
const C_TICK_MAJOR = "hsl(352, 85%, 70%)";
const C_EMBER_A = "hsl(10, 100%, 62%)";
const C_EMBER_B = "hsl(352, 100%, 72%)";
const C_SPARK = "hsl(0, 0%, 100%)";
const C_EYE = "hsl(40, 100%, 92%)";
const C_PUPIL = "hsl(350, 85%, 16%)";
const C_SQUARE = "hsl(142, 72%, 52%)";
const C_SQUARE_HI = "hsl(142, 100%, 84%)";
const C_SQUARE_LO = "hsl(148, 62%, 22%)";
/** Warm-white rim where the dial's light catches the square's boss-facing edge (light, not a boss colour). */
const C_SQUARE_RIM = "hsl(24, 100%, 88%)";

interface Scene {
  res: number;
  w: number;
  h: number;
  /** Live-layer rectangle in plate CSS px. */
  lx: number;
  ly: number;
  lw: number;
  lh: number;
  horizon: number;
  bx: number;
  s: number;
  coreX: number;
  coreY: number;
  ringR: number;
  sqX: number;
  sq: number;
  body: HTMLCanvasElement;
  bodyX: number;
  bodyY: number;
  bodyPath: Path2D;
  skyClip: Path2D;
  sweep: CanvasGradient;
  eyeGlow: CanvasGradient;
  footGlow: CanvasGradient;
  sqGlow: CanvasGradient;
}

interface Embers {
  x: Float32Array;
  y: Float32Array;
  vy: Float32Array;
  phase: Float32Array;
  life: Float32Array;
  max: Float32Array;
}

function makeLayer(w: number, h: number, res: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * res));
  c.height = Math.max(1, Math.ceil(h * res));
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.scale(res, res);
  return { c, ctx };
}

/** On-screen device pixels per CSS px of the element (cabinet scale x devicePixelRatio), clamped. */
function measureRes(el: HTMLElement): number {
  const cw = el.clientWidth;
  const rw = el.getBoundingClientRect().width;
  const dpr = typeof window.devicePixelRatio === "number" ? window.devicePixelRatio : 1;
  const r = cw > 0 && rw > 0 ? (rw / cw) * dpr : dpr;
  return Math.max(RES_MIN, Math.min(RES_MAX, Math.round(r * 20) / 20));
}

/** Faceted crystal monolith: one triangle per outline edge fanned from the core, lit from the upper left. */
function paintBody(ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number) {
  const n = OUTLINE.length;
  const cx = ox + CORE.x * s;
  const cy = oy + CORE.y * s;
  const lx = -0.55;
  const ly = -0.84;
  for (let i = 0; i < n; i++) {
    const a = OUTLINE[i];
    const b = OUTLINE[(i + 1) % n];
    const mx = (a.x + b.x) / 2 - CORE.x;
    const my = (a.y + b.y) / 2 - CORE.y;
    const len = Math.hypot(mx, my) || 1;
    const lum = Math.max(0, Math.min(1, ((mx / len) * lx + (my / len) * ly) * 0.5 + 0.5 + (((i * 37) % 7) / 7 - 0.5) * 0.12));
    const fill = `hsl(${Math.round(353 - lum * 5)}, ${Math.round(68 + lum * 16)}%, ${Math.round(15 + lum * 40)}%)`;
    ctx.fillStyle = fill;
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ox + a.x * s, oy + a.y * s);
    ctx.lineTo(ox + b.x * s, oy + b.y * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = "hsla(350, 100%, 90%, 0.18)";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (const p of OUTLINE) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(ox + p.x * s, oy + p.y * s);
  }
  ctx.stroke();
  ctx.strokeStyle = "hsla(356, 100%, 78%, 0.8)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  OUTLINE.forEach((p, i) => (i === 0 ? ctx.moveTo(ox + p.x * s, oy + p.y * s) : ctx.lineTo(ox + p.x * s, oy + p.y * s)));
  ctx.closePath();
  ctx.stroke();
}

/**
 * Paints the static plate (opaque) into `plate` and returns everything the live layer needs. The plate's
 * backing store must already be sized to w x h at `res`.
 */
function buildScene(plate: CanvasRenderingContext2D, live: CanvasRenderingContext2D, w: number, h: number, res: number): Scene | null {
  const horizon = Math.round(h * 0.715);
  const s = Math.min(134, h * 0.4, w * 0.2);
  const bx = Math.round(w / 2);
  const feetY = horizon;
  const coreX = bx + CORE.x * s;
  const coreY = feetY - 0.5 * s + CORE.y * s;
  const ringR = s * 0.76;
  // The challenger stands just outside the dial's lower-left arc (clear of its outer tick ring), between the inner
  // pillar and the sovereign: inside the hero's own light, well clear of the logotype's leading edge.
  const sq = 18;
  const tickR = ringR + 17;
  const topDy = horizon - sq - coreY;
  const sqX = Math.round(coreX - Math.sqrt(Math.max(0, tickR * tickR - topDy * topDy)) - sq - 2);

  // ---- live rectangle: dial + ticks, ember column, the square and its glow (whole CSS px) ----
  const emberSpread = ringR * 1.35;
  const lx = Math.max(0, Math.floor(Math.min(bx - emberSpread - 8, coreX - ringR - 22, sqX - 36)));
  const rx = Math.min(w, Math.ceil(Math.max(bx + emberSpread + 8, coreX + ringR + 22)));
  const ly = Math.max(0, Math.floor(coreY - ringR - 22));
  const by = Math.min(h, Math.ceil(horizon + sq + 10));

  // ---- body + reflection layers ----
  const pad = 6;
  const bw = 1.24 * s + pad * 2;
  const bh = 1.34 * s + pad * 2;
  const originX = pad + 0.62 * s;
  const originY = pad + 0.84 * s;
  const body = makeLayer(bw, bh, res);
  const refl = makeLayer(bw, bh, res);
  if (!body || !refl) return null;
  paintBody(body.ctx, originX, originY, s);

  const rc = refl.ctx;
  rc.save();
  rc.setTransform(1, 0, 0, 1, 0, 0);
  rc.translate(0, refl.c.height);
  rc.scale(1, -1);
  rc.filter = "blur(1.5px)";
  rc.drawImage(body.c, 0, 0);
  rc.restore();
  rc.globalCompositeOperation = "destination-in";
  const fade = rc.createLinearGradient(0, pad, 0, bh * 0.62);
  fade.addColorStop(0, "rgba(0, 0, 0, 0.5)");
  fade.addColorStop(1, "rgba(0, 0, 0, 0)");
  rc.fillStyle = fade;
  rc.fillRect(0, 0, bw, bh);
  rc.globalCompositeOperation = "source-over";

  // ---- the plate: opaque, so nothing beneath it is ever composited ----
  const g = plate;
  g.setTransform(res, 0, 0, res, 0, 0);
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
  g.fillStyle = VOID_BG;
  g.fillRect(0, 0, w, h);
  // The menu's faint cabinet grid continues under the art (same 24px pitch as the container background).
  g.fillStyle = GRID_LINE;
  for (let x = 0; x < w; x += GRID) g.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += GRID) g.fillRect(0, y, w, 1);

  const aura = g.createRadialGradient(coreX, coreY, 0, coreX, coreY, ringR * 1.9);
  aura.addColorStop(0, "hsla(352, 85%, 45%, 0.3)");
  aura.addColorStop(0.45, "hsla(352, 80%, 32%, 0.1)");
  aura.addColorStop(1, "hsla(352, 80%, 20%, 0)");
  g.fillStyle = aura;
  g.fillRect(0, 0, w, horizon);

  // Horizon haze: red only behind the sovereign, fading to the arena's neutral dark at the sides.
  const haze = g.createRadialGradient(0, 0, 0, 0, 0, ringR * 2.3);
  haze.addColorStop(0, "hsla(352, 70%, 36%, 0.26)");
  haze.addColorStop(1, "hsla(352, 70%, 30%, 0)");
  g.save();
  g.beginPath();
  g.rect(0, 0, w, horizon);
  g.clip();
  g.translate(bx, horizon);
  g.scale(1, 0.32);
  g.fillStyle = haze;
  g.fillRect(-ringR * 2.3, -ringR * 2.3, ringR * 4.6, ringR * 4.6);
  g.restore();

  // The Crucible's colonnade: faint desaturated pillars receding either side of the dial.
  const pillarFade = g.createLinearGradient(0, horizon - s * 1.45, 0, horizon);
  pillarFade.addColorStop(0, "hsla(222, 14%, 22%, 0)");
  pillarFade.addColorStop(0.25, "hsla(222, 14%, 22%, 0.5)");
  pillarFade.addColorStop(1, "hsla(222, 16%, 16%, 0.75)");
  g.fillStyle = pillarFade;
  const pillars: ReadonlyArray<{ dx: number; pw: number; ph: number }> = [
    { dx: ringR + 34, pw: 16, ph: 1.15 },
    { dx: ringR + 128, pw: 22, ph: 1.38 },
  ];
  for (const p of pillars) {
    for (const side of [-1, 1]) {
      const x = bx + side * p.dx - p.pw / 2;
      const top = horizon - s * p.ph;
      g.fillRect(x, top, p.pw, horizon - top);
      g.fillRect(x - 4, top, p.pw + 8, 5);
      g.fillRect(x - 2, top + 7, p.pw + 4, 2);
    }
  }

  const floorFade = g.createLinearGradient(0, horizon, 0, h);
  floorFade.addColorStop(0, "hsla(220, 16%, 70%, 0.13)");
  floorFade.addColorStop(1, "hsla(220, 16%, 70%, 0)");
  g.strokeStyle = floorFade;
  g.lineWidth = 0.8;
  g.beginPath();
  for (let k = -12; k <= 12; k++) {
    g.moveTo(bx + k * 9, horizon);
    g.lineTo(bx + k * 74, h + 40);
  }
  for (let j = 1; j <= 6; j++) {
    const y = horizon + (h - horizon) * Math.pow(j / 6, 1.8);
    g.moveTo(0, y);
    g.lineTo(w, y);
  }
  g.stroke();

  const line = g.createLinearGradient(0, 0, w, 0);
  line.addColorStop(0, "hsla(220, 14%, 70%, 0)");
  line.addColorStop(0.2, "hsla(220, 14%, 70%, 0.32)");
  line.addColorStop(0.42, "hsla(352, 90%, 62%, 0.85)");
  line.addColorStop(0.58, "hsla(352, 90%, 62%, 0.85)");
  line.addColorStop(0.8, "hsla(220, 14%, 70%, 0.32)");
  line.addColorStop(1, "hsla(220, 14%, 70%, 0)");
  g.fillStyle = line;
  g.fillRect(0, horizon, w, 1);
  g.globalAlpha = 0.25;
  g.fillRect(0, horizon - 1.5, w, 4);
  g.globalAlpha = 1;

  const ground = g.createRadialGradient(0, 0, 0, 0, 0, s * 1.1);
  ground.addColorStop(0, "hsla(352, 90%, 50%, 0.35)");
  ground.addColorStop(1, "hsla(352, 90%, 40%, 0)");
  g.save();
  g.translate(bx, horizon);
  g.scale(1, 0.16);
  g.fillStyle = ground;
  g.beginPath();
  g.arc(0, 0, s * 1.1, 0, Math.PI * 2);
  g.fill();
  g.restore();

  // The monolith's floor reflection and the hot pool at its feet (held at their mid-breath strength).
  g.globalAlpha = 0.82;
  g.drawImage(refl.c, bx - originX, feetY - pad, refl.c.width / res, refl.c.height / res);
  const footGlow = g.createRadialGradient(0, 0, 0, 0, 0, s * 0.9);
  footGlow.addColorStop(0, "hsla(352, 100%, 58%, 0.5)");
  footGlow.addColorStop(1, "hsla(352, 100%, 50%, 0)");
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = 0.35;
  g.save();
  g.translate(bx, horizon);
  g.scale(1, 0.14);
  g.fillStyle = footGlow;
  g.fillRect(-s, -s, s * 2, s * 2);
  g.restore();
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;

  // Cast shadow: the dial is the light, so the square's shadow runs away from it along the floor line.
  const sqShadow = g.createLinearGradient(sqX, 0, sqX - 58, 0);
  sqShadow.addColorStop(0, "hsla(230, 30%, 3%, 0.92)");
  sqShadow.addColorStop(1, "hsla(230, 30%, 3%, 0)");
  g.fillStyle = sqShadow;
  g.fillRect(sqX - 58, horizon - 1, 58 + 2, 3);
  // ... and its reflection in the floor.
  const sqReflect = g.createLinearGradient(0, horizon, 0, horizon + sq);
  sqReflect.addColorStop(0, "hsla(142, 72%, 52%, 0.34)");
  sqReflect.addColorStop(1, "hsla(142, 72%, 52%, 0)");
  g.fillStyle = sqReflect;
  g.fillRect(sqX, horizon + 1, sq, sq);

  // ---- paths and gradients reused every live frame ----
  const bodyPath = new Path2D();
  OUTLINE.forEach((p, i) => {
    const x = bx + p.x * s;
    const y = feetY - 0.5 * s + p.y * s;
    if (i === 0) bodyPath.moveTo(x, y);
    else bodyPath.lineTo(x, y);
  });
  bodyPath.closePath();
  const skyClip = new Path2D();
  skyClip.rect(0, 0, w, horizon);

  const sweep = live.createLinearGradient(-28, 0, 28, 0);
  sweep.addColorStop(0, "hsla(0, 0%, 100%, 0)");
  sweep.addColorStop(0.5, "hsla(10, 100%, 92%, 0.42)");
  sweep.addColorStop(1, "hsla(0, 0%, 100%, 0)");

  const eyeGlow = live.createRadialGradient(0, 0, 0, 0, 0, 40);
  eyeGlow.addColorStop(0, "hsla(36, 100%, 70%, 1)");
  eyeGlow.addColorStop(0.3, "hsla(16, 100%, 56%, 0.42)");
  eyeGlow.addColorStop(1, "hsla(352, 100%, 50%, 0)");

  const liveFoot = live.createRadialGradient(0, 0, 0, 0, 0, s * 0.9);
  liveFoot.addColorStop(0, "hsla(352, 100%, 58%, 0.5)");
  liveFoot.addColorStop(1, "hsla(352, 100%, 50%, 0)");

  const sqGlow = live.createRadialGradient(0, 0, 0, 0, 0, 46);
  sqGlow.addColorStop(0, "hsla(142, 90%, 55%, 0.55)");
  sqGlow.addColorStop(1, "hsla(142, 90%, 50%, 0)");

  return {
    res,
    w,
    h,
    lx,
    ly,
    lw: Math.max(1, rx - lx),
    lh: Math.max(1, by - ly),
    horizon,
    bx,
    s,
    coreX,
    coreY,
    ringR,
    sqX,
    sq,
    body: body.c,
    bodyX: bx - originX,
    bodyY: feetY - 0.5 * s - originY,
    bodyPath,
    skyClip,
    sweep,
    eyeGlow,
    footGlow: liveFoot,
    sqGlow,
  };
}

/** Small deterministic PRNG so the attract loop (and its screenshots) is stable run to run. */
function makeRand(seed: number) {
  let st = seed;
  return () => {
    st = (st * 16807) % 2147483647;
    return st / 2147483647;
  };
}

function spawnEmber(e: Embers, i: number, sc: Scene, rand: () => number, scatter: boolean) {
  const spread = sc.ringR * 1.35;
  e.x[i] = sc.bx + (rand() * 2 - 1) * spread;
  e.max[i] = 2.6 + rand() * 3.2;
  e.vy[i] = 9 + rand() * 20;
  e.phase[i] = rand() * Math.PI * 2;
  e.life[i] = scatter ? rand() * e.max[i] : 0;
  e.y[i] = sc.horizon - 2 - rand() * 6 - (scatter ? e.life[i] * e.vy[i] : 0);
}

function drawFrame(ctx: CanvasRenderingContext2D, sc: Scene, e: Embers, t: number, dt: number, rand: () => number) {
  const { res, horizon, bx, s, coreX, coreY, ringR, lx, ly, lw, lh } = sc;
  // Plate coordinates throughout; the live canvas is just a window onto them.
  ctx.setTransform(res, 0, 0, res, -lx * res, -ly * res);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(lx, ly, lw, lh);

  const breathe = 0.5 + 0.5 * Math.sin(t * 1.3);

  // ---- eclipse dial (clipped to the sky: it sinks into the horizon) ----
  ctx.save();
  ctx.clip(sc.skyClip);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = C_RING_GLOW;
  ctx.globalAlpha = 0.07 + breathe * 0.05;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(coreX, coreY, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = C_RING;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(coreX, coreY, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = C_RING_INNER;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(coreX, coreY, ringR - 9, 0, Math.PI * 2);
  ctx.stroke();

  // Dial ticks: a slow sovereign clock. Every 6th tick is a red major mark.
  const rot = t * 0.045;
  ctx.globalAlpha = 0.34;
  ctx.strokeStyle = C_TICK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 0; k < TICKS; k++) {
    if (k % 6 === 0) continue;
    const a = rot + (k / TICKS) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    ctx.moveTo(coreX + c * (ringR + 6), coreY + sn * (ringR + 6));
    ctx.lineTo(coreX + c * (ringR + 10), coreY + sn * (ringR + 10));
  }
  ctx.stroke();
  ctx.globalAlpha = 0.8;
  ctx.strokeStyle = C_TICK_MAJOR;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let k = 0; k < TICKS; k += 6) {
    const a = rot + (k / TICKS) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    ctx.moveTo(coreX + c * (ringR + 5), coreY + sn * (ringR + 5));
    ctx.lineTo(coreX + c * (ringR + 16), coreY + sn * (ringR + 16));
  }
  ctx.stroke();

  // Orbiting spark with a fading trail, riding the ring counter to the dial.
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = C_SPARK;
  const orbit = -t * 0.42;
  for (let k = 0; k < 9; k++) {
    const a = orbit + k * 0.045;
    const r = k === 0 ? 2.2 : 1.6 - k * 0.12;
    ctx.globalAlpha = k === 0 ? 0.95 : 0.5 * (1 - k / 9);
    ctx.fillRect(coreX + Math.cos(a) * ringR - r / 2, coreY + Math.sin(a) * ringR - r / 2, r, r);
  }
  ctx.restore();

  // ---- the monolith (the plate holds its reflection; the feet pool breathes on top of the plate's base glow) ----
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = breathe * 0.25;
  ctx.save();
  ctx.translate(bx, horizon);
  ctx.scale(1, 0.14);
  ctx.fillStyle = sc.footGlow;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(sc.body, sc.bodyX, sc.bodyY, sc.body.width / res, sc.body.height / res);

  // Light sweep across the facets every few seconds.
  const period = 5.2;
  const p = (t % period) / period;
  if (p < 0.34) {
    const k = p / 0.34;
    ctx.save();
    ctx.clip(sc.bodyPath);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.sin(k * Math.PI);
    ctx.translate(bx - s * 0.85 + k * s * 1.7, coreY);
    ctx.rotate(0.38);
    ctx.fillStyle = sc.sweep;
    ctx.fillRect(-28, -s * 1.3, 56, s * 2.6);
    ctx.restore();
  }

  // Crown glints, out of phase.
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = C_SPARK;
  ctx.lineWidth = 1;
  for (let i = 0; i < CROWN_TIPS.length; i++) {
    const tip = OUTLINE[CROWN_TIPS[i]];
    const gl = Math.max(0, Math.sin(t * 1.7 + i * 2.1));
    if (gl < 0.05) continue;
    const x = bx + tip.x * s;
    const y = horizon - 0.5 * s + tip.y * s;
    const r = 2 + gl * 5;
    ctx.globalAlpha = gl * 0.85;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r * 1.4);
    ctx.lineTo(x, y + r * 1.4);
    ctx.stroke();
  }

  // Eye: white-hot lens looking toward the square; blinks now and then.
  const ex = coreX - s * 0.02;
  const ey = coreY - s * 0.02;
  const blinkT = t % 6.4;
  const open = blinkT < 0.16 ? Math.abs(blinkT / 0.08 - 1) : 1;
  ctx.globalAlpha = 0.75 + breathe * 0.25;
  ctx.save();
  ctx.translate(ex, ey);
  ctx.scale(1.6, 0.7);
  ctx.fillStyle = sc.eyeGlow;
  ctx.fillRect(-40, -40, 80, 80);
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  const eh = 3.8 * Math.max(0.12, open);
  ctx.fillStyle = C_EYE;
  ctx.beginPath();
  ctx.moveTo(ex - 15, ey);
  ctx.quadraticCurveTo(ex, ey - eh * 1.6, ex + 15, ey);
  ctx.quadraticCurveTo(ex, ey + eh * 1.6, ex - 15, ey);
  ctx.closePath();
  ctx.fill();
  if (open > 0.5) {
    ctx.fillStyle = C_PUPIL;
    ctx.fillRect(ex - 6, ey - eh * 0.85, 2.2, eh * 1.7);
  }

  // ---- embers rising off the horizon ----
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < EMBER_COUNT; i++) {
    e.life[i] += dt;
    if (e.life[i] >= e.max[i]) spawnEmber(e, i, sc, rand, false);
    e.y[i] -= e.vy[i] * dt;
    const k = e.life[i] / e.max[i];
    const x = e.x[i] + Math.sin(t * 1.4 + e.phase[i]) * 4 * k;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
    ctx.fillStyle = i % 3 === 0 ? C_EMBER_B : C_EMBER_A;
    ctx.fillRect(x, e.y[i], 1.2, 3.2);
  }

  // ---- the challenger: the only perfect square, standing before the sovereign ----
  const { sqX, sq } = sc;
  const sy = horizon - sq;
  const scx = sqX + sq / 2;
  // Contact light pooled flat on the floor, plus a tight aura: grounded, not a floating badge.
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.5 + breathe * 0.25;
  ctx.save();
  ctx.translate(scx, horizon);
  ctx.scale(0.7, 0.14);
  ctx.fillStyle = sc.sqGlow;
  ctx.fillRect(-46, -46, 92, 92);
  ctx.restore();
  ctx.globalAlpha = 0.16 + breathe * 0.1;
  ctx.save();
  ctx.translate(scx, horizon - sq / 2);
  ctx.scale(0.55, 0.55);
  ctx.fillStyle = sc.sqGlow;
  ctx.fillRect(-46, -46, 92, 92);
  ctx.restore();

  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = C_SQUARE;
  ctx.fillRect(sqX, sy, sq, sq);
  ctx.fillStyle = C_SQUARE_HI;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(sqX, sy, sq, 2);
  ctx.fillStyle = C_SQUARE_LO;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(sqX, sy + sq - 2, sq, 2);
  ctx.fillRect(sqX, sy, 2, sq);
  // Boss-facing edge catches the dial's light (and flares with the eye's breathing).
  ctx.fillStyle = C_SQUARE_RIM;
  ctx.globalAlpha = 0.5 + breathe * 0.35;
  ctx.fillRect(sqX + sq - 2, sy, 2, sq);
  ctx.globalAlpha = 1;
}

export function TitleHero() {
  const plateRef = useRef<HTMLCanvasElement | null>(null);
  const liveRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const plate = plateRef.current;
    const liveCanvas = liveRef.current;
    const plateCtx = plate?.getContext("2d", { alpha: false });
    const ctx = liveCanvas?.getContext("2d");
    if (!plate || !liveCanvas || !plateCtx || !ctx) return;

    const embers: Embers = {
      x: new Float32Array(EMBER_COUNT),
      y: new Float32Array(EMBER_COUNT),
      vy: new Float32Array(EMBER_COUNT),
      phase: new Float32Array(EMBER_COUNT),
      life: new Float32Array(EMBER_COUNT),
      max: new Float32Array(EMBER_COUNT),
    };
    let scene: Scene | null = null;
    let rand = makeRand(90210);
    // Reduced motion: one still frame (redrawn only if the layout changes).
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let lastDraw = 0;
    let frame = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    let layoutKey = "";

    const paint = (now: number) => {
      if (!scene) return;
      const dt = lastDraw === 0 ? 0 : Math.min(0.1, (now - lastDraw) / 1000);
      lastDraw = now;
      drawFrame(ctx, scene, embers, (now - t0) / 1000 + 1.2, dt, rand);
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // 30fps: on the frames in between nothing on the title changes, so the compositor has nothing to redraw.
      if (now - lastDraw < LIVE_FRAME_MS) return;
      paint(now);
    };

    const rebuild = () => {
      const w = plate.clientWidth;
      const h = plate.clientHeight;
      if (w < 2 || h < 2) return;
      const res = measureRes(plate);
      const key = `${w}x${h}@${res}`;
      if (key === layoutKey && scene) return;
      layoutKey = key;
      plate.width = Math.ceil(w * res);
      plate.height = Math.ceil(h * res);
      scene = buildScene(plateCtx, ctx, w, h, res);
      if (!scene) return;
      liveCanvas.width = Math.ceil(scene.lw * res);
      liveCanvas.height = Math.ceil(scene.lh * res);
      const st = liveCanvas.style;
      st.left = `${scene.lx}px`;
      st.top = `${scene.ly}px`;
      st.width = `${scene.lw}px`;
      st.height = `${scene.lh}px`;
      rand = makeRand(90210);
      for (let i = 0; i < EMBER_COUNT; i++) spawnEmber(embers, i, scene, rand, true);
      lastDraw = 0;
      paint(performance.now());
    };
    rebuild();
    if (!reduced) frame = requestAnimationFrame(tick);

    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => rebuild()) : null;
    ro?.observe(plate);
    // The cabinet's CSS scale changes with the window (not the element's own box): re-measure once it settles.
    const onResize = () => {
      if (resizeTimer !== null) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(rebuild, 260);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      if (resizeTimer !== null) clearTimeout(resizeTimer);
    };
  }, []);

  return (
    <>
      <canvas ref={plateRef} className="title-hero-canvas" aria-hidden />
      <canvas ref={liveRef} className="title-hero-live" aria-hidden />
    </>
  );
}
