import { useEffect, useRef } from "react";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";

/**
 * Title-screen key art, fully procedural (canvas 2D): Prime Aphelion — the red crowned monolith — rises
 * inside an eclipse dial sunk into the arena horizon, while the green square (the only perfect square)
 * stands small on the same horizon just outside the dial's arc, squared up to the sovereign: rim-lit by the
 * dial on the side facing it, casting its shadow back along the floor line, mirrored in the floor. Static layers are baked once into offscreen canvases; each frame only
 * blits them and draws a handful of small animated strokes (dial rotation, light sweep, eye, embers).
 * No per-frame allocations: colour strings are constants and alpha rides on globalAlpha.
 */

/** Backing-store scale: the cabinet is CSS-scaled ~1.35x on desktop, so 2x keeps every edge crisp. */
const RES = 2;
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
  w: number;
  h: number;
  horizon: number;
  bx: number;
  s: number;
  coreX: number;
  coreY: number;
  ringR: number;
  sqX: number;
  sq: number;
  bg: HTMLCanvasElement;
  body: HTMLCanvasElement;
  reflection: HTMLCanvasElement;
  bodyX: number;
  bodyY: number;
  reflY: number;
  bodyPath: Path2D;
  skyClip: Path2D;
  sweep: CanvasGradient;
  eyeGlow: CanvasGradient;
  footGlow: CanvasGradient;
  sqGlow: CanvasGradient;
  sqReflect: CanvasGradient;
  sqShadow: CanvasGradient;
}

interface Embers {
  x: Float32Array;
  y: Float32Array;
  vy: Float32Array;
  phase: Float32Array;
  life: Float32Array;
  max: Float32Array;
}

function makeLayer(w: number, h: number): { c: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * RES));
  c.height = Math.max(1, Math.ceil(h * RES));
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  ctx.scale(RES, RES);
  return { c, ctx };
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

function buildScene(target: CanvasRenderingContext2D, w: number, h: number): Scene | null {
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

  // ---- body + reflection layers ----
  const pad = 6;
  const bw = 1.24 * s + pad * 2;
  const bh = 1.34 * s + pad * 2;
  const originX = pad + 0.62 * s;
  const originY = pad + 0.84 * s;
  const body = makeLayer(bw, bh);
  const refl = makeLayer(bw, bh);
  const bg = makeLayer(w, h);
  if (!body || !refl || !bg) return null;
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

  // ---- static backdrop: aura, horizon band, floor grid, horizon line, foot glow ----
  const g = bg.ctx;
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

  // ---- paths and gradients reused every frame ----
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

  const sweep = target.createLinearGradient(-28, 0, 28, 0);
  sweep.addColorStop(0, "hsla(0, 0%, 100%, 0)");
  sweep.addColorStop(0.5, "hsla(10, 100%, 92%, 0.42)");
  sweep.addColorStop(1, "hsla(0, 0%, 100%, 0)");

  const eyeGlow = target.createRadialGradient(0, 0, 0, 0, 0, 40);
  eyeGlow.addColorStop(0, "hsla(36, 100%, 70%, 1)");
  eyeGlow.addColorStop(0.3, "hsla(16, 100%, 56%, 0.42)");
  eyeGlow.addColorStop(1, "hsla(352, 100%, 50%, 0)");

  const footGlow = target.createRadialGradient(0, 0, 0, 0, 0, s * 0.9);
  footGlow.addColorStop(0, "hsla(352, 100%, 58%, 0.5)");
  footGlow.addColorStop(1, "hsla(352, 100%, 50%, 0)");

  const sqGlow = target.createRadialGradient(0, 0, 0, 0, 0, 46);
  sqGlow.addColorStop(0, "hsla(142, 90%, 55%, 0.55)");
  sqGlow.addColorStop(1, "hsla(142, 90%, 50%, 0)");

  const sqReflect = target.createLinearGradient(0, horizon, 0, horizon + sq);
  sqReflect.addColorStop(0, "hsla(142, 72%, 52%, 0.34)");
  sqReflect.addColorStop(1, "hsla(142, 72%, 52%, 0)");

  // Cast shadow: the dial is the light, so the square's shadow runs away from it along the floor line.
  const sqShadow = target.createLinearGradient(sqX, 0, sqX - 58, 0);
  sqShadow.addColorStop(0, "hsla(230, 30%, 3%, 0.92)");
  sqShadow.addColorStop(1, "hsla(230, 30%, 3%, 0)");

  return {
    w,
    h,
    horizon,
    bx,
    s,
    coreX,
    coreY,
    ringR,
    sqX,
    sq,
    bg: bg.c,
    body: body.c,
    reflection: refl.c,
    bodyX: bx - originX,
    bodyY: feetY - 0.5 * s - originY,
    reflY: feetY - pad,
    bodyPath,
    skyClip,
    sweep,
    eyeGlow,
    footGlow,
    sqGlow,
    sqReflect,
    sqShadow,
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
  const { w, h, horizon, bx, s, coreX, coreY, ringR } = sc;
  ctx.setTransform(RES, 0, 0, RES, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(sc.bg, 0, 0, w, h);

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

  // ---- reflection + monolith ----
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 0.75 + breathe * 0.15;
  ctx.drawImage(sc.reflection, sc.bodyX, sc.reflY, sc.reflection.width / RES, sc.reflection.height / RES);
  ctx.globalAlpha = 1;

  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = 0.35 + breathe * 0.25;
  ctx.save();
  ctx.translate(bx, horizon);
  ctx.scale(1, 0.14);
  ctx.fillStyle = sc.footGlow;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.drawImage(sc.body, sc.bodyX, sc.bodyY, sc.body.width / RES, sc.body.height / RES);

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
  ctx.fillStyle = sc.sqShadow;
  ctx.fillRect(sqX - 58, horizon - 1, 58 + 2, 3);
  ctx.fillStyle = sc.sqReflect;
  ctx.fillRect(sqX, horizon + 1, sq, sq);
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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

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
    let last = t0;
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (scene) drawFrame(ctx, scene, embers, (now - t0) / 1000 + 1.2, dt, rand);
      if (!reduced) frame = requestAnimationFrame(tick);
    };

    const rebuild = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w < 2 || h < 2) return;
      canvas.width = Math.ceil(w * RES);
      canvas.height = Math.ceil(h * RES);
      scene = buildScene(ctx, w, h);
      if (!scene) return;
      rand = makeRand(90210);
      for (let i = 0; i < EMBER_COUNT; i++) spawnEmber(embers, i, scene, rand, true);
      if (reduced) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(tick);
      }
    };
    rebuild();
    if (!reduced) frame = requestAnimationFrame(tick);

    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => rebuild()) : null;
    ro?.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="title-hero-canvas" aria-hidden />;
}
