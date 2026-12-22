import { css, type RGB } from "../palette";
import { TAU, type Ctx } from "./pen";

/**
 * Nothing here is a clean shape. Everything on screen is meant to look cut out of card with a knife and
 * printed off a block: edges that waver, ink that didn't take everywhere, gouge marks left in the
 * background, shadows where one sheet lies over another. It is all worked out here, from numbers.
 */

export function rng(seed: number): () => number {
  let s = (seed * 2654435761) | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth wandering between -1 and 1, the same every time for the same place. */
const TABLE = (() => {
  const r = rng(77);
  return Float32Array.from({ length: 1024 }, () => r() * 2 - 1);
})();
export function wander(t: number): number {
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return TABLE[i & 1023] * (1 - u) + TABLE[(i + 1) & 1023] * u;
}

/** Drawn again seven times a second, the way a pencil test is, so nothing is ever quite still. */
export const boil = (time: number): number => (Math.floor(time * 7) % 4) * 37;

export function sheet(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return [c, c.getContext("2d") as Ctx];
}

// --- edges ---------------------------------------------------------------------------------------------------

type Pt = readonly [number, number];

/** Along these points with a knife: straight enough, and never quite. Adds to the current path. */
export function cut(ctx: Ctx, pts: readonly Pt[], amp: number, seed: number, step = 26): void {
  const n = pts.length;
  let d = seed * 13.7;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % n];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const k = Math.max(1, Math.round(len / step));
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const o = wander(d + (t * len) / step) * amp;
      const x = ax + (bx - ax) * t + nx * o;
      const y = ay + (by - ay) * t + ny * o;
      if (i || j) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    d += len / step + 5.3;
  }
  ctx.closePath();
}

export const box = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Round, by hand. */
export function blob(ctx: Ctx, x: number, y: number, r: number, amp: number, seed: number, squash = 1): void {
  const n = Math.max(30, Math.min(96, Math.round(r / 2.2)));
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    // Comes back to where it began.
    const q = r + wander(seed * 9.1 + 4 + Math.cos(a) * 2.2 + 40) * amp + wander(seed * 5.3 + Math.sin(a) * 2.9 + 90) * amp;
    if (i) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * squash);
    else ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q * squash);
  }
  ctx.closePath();
}

/** One stroke of the gouge: in, along, and out again. */
export function gouge(ctx: Ctx, x: number, y: number, a: number, len: number, w: number, bend = 0): void {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [bx, by] = [x + c * len, y + s * len];
  const [mx, my] = [x + c * len * 0.55 - s * bend, y + s * len * 0.55 + c * bend];
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx - s * w, my + c * w, bx, by);
  ctx.quadraticCurveTo(mx + s * w, my - c * w, x, y);
}

// --- ink -----------------------------------------------------------------------------------------------------

function tile(size: number, paint: (px: Uint8ClampedArray, at: (x: number, y: number) => number) => void): HTMLCanvasElement {
  const [c, ctx] = sheet(size, size);
  const img = ctx.createImageData(size, size);
  paint(img.data, (x, y) => (((y + size) % size) * size + ((x + size) % size)) * 4);
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Noise that repeats every `size`, in lumps of `cell`. */
function lumps(size: number, cell: number, seed: number): (x: number, y: number) => number {
  const n = Math.round(size / cell);
  const r = rng(seed);
  const v = Float32Array.from({ length: n * n }, r);
  return (x, y) => {
    const gx = (x / size) * n;
    const gy = (y / size) * n;
    const i = Math.floor(gx);
    const j = Math.floor(gy);
    const u = gx - i;
    const w = gy - j;
    const q = (a: number, b: number) => v[((j + b) % n) * n + ((i + a) % n)];
    const s = u * u * (3 - 2 * u);
    const t = w * w * (3 - 2 * w);
    return (q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t;
  };
}

/** Where the ink took too well, and where it hardly took at all. */
function tooth(size: number, light: boolean, seed: number): HTMLCanvasElement {
  const r = rng(seed);
  const big = lumps(size, 96, seed + 1);
  const mid = lumps(size, 16, seed + 2);
  const small = lumps(size, 2.4, seed + 3);
  const long = lumps(size, 6, seed + 4);
  return tile(size, (px, at) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Specks gather where the block was low, and scuffs run the way it was wiped.
        const low = big(x, y) * 0.62 + mid(x, y) * 0.38;
        const speck = Math.max(0, small(x, y) * 0.8 + r() * 0.2 - (0.93 - low * 0.42)) * 4.2;
        const scuff = Math.max(0, long(x / 4, y * 2) - (1.08 - low * 0.42)) * 2.2;
        const a = Math.min(0.85, speck + scuff) + (low - 0.4) * 0.2 + (r() - 0.5) * 0.09;
        const i = at(x, y);
        px[i] = px[i + 1] = px[i + 2] = light ? 255 : 0;
        px[i + 3] = Math.max(0, Math.min(1, a)) * 255;
      }
    }
  });
}

/** Lines cut across the block, close together, each one a little drunk. */
function lines(size: number, gap: number, light: boolean, seed: number): HTMLCanvasElement {
  const [c, ctx] = sheet(size, size);
  const r = rng(seed);
  ctx.fillStyle = light ? "#fff" : "#000";
  ctx.beginPath();
  for (let k = -size; k < size * 2; k += gap) {
    for (let t = -r() * 40; t < size; ) {
      const len = 26 + r() * 60;
      const w = 0.9 + r() * 1.3;
      for (const dx of [0, size, -size]) gouge(ctx, k + t + dx + (r() - 0.5) * 1.6, size - t, -Math.PI / 4, len, w, (r() - 0.5) * 3);
      t += len * 0.72 + 5 + r() * 12;
    }
  }
  ctx.fill();
  return c;
}

/** Dragged sideways with a dry brush. */
function drag(size: number, light: boolean, seed: number): HTMLCanvasElement {
  const r = rng(seed);
  const rows = Float32Array.from({ length: size }, r);
  const long = lumps(size, 64, seed + 1);
  return tile(size, (px, at) => {
    for (let y = 0; y < size; y++) {
      const row = (rows[y] + rows[(y + 1) % size] + rows[(y + 2) % size]) / 3;
      for (let x = 0; x < size; x++) {
        const a = Math.max(0, row * 0.75 + long(x, (y * 6) % size) * 0.5 - 0.66) * 1.7;
        const i = at(x, y);
        px[i] = px[i + 1] = px[i + 2] = light ? 255 : 0;
        px[i + 3] = Math.min(1, a) * 255;
      }
    }
  });
}

type Kind = "worn" | "bare" | "shade" | "shine" | "drag" | "gleam";
const made = new Map<Kind, CanvasPattern>();
const RECIPE: Record<Kind, () => HTMLCanvasElement> = {
  /** Dark specks. */
  worn: () => tooth(512, false, 3),
  /** Pale ones. */
  bare: () => tooth(512, true, 8),
  /** Hatching. */
  shade: () => lines(256, 11, false, 5),
  shine: () => lines(256, 13, true, 6),
  drag: () => drag(256, false, 12),
  gleam: () => drag(256, true, 14),
};

/** Something to fill a shape with, over the top of its colour. */
export function print(ctx: Ctx, kind: Kind): CanvasPattern {
  let p = made.get(kind);
  if (!p) {
    p = ctx.createPattern(RECIPE[kind](), "repeat")!;
    made.set(kind, p);
  }
  return p;
}

/** Fill the current path with a colour, and then with how unevenly it went on. */
export function ink(ctx: Ctx, color: RGB, wear = 0.3, kind: Kind = "worn"): void {
  ctx.fillStyle = css(color);
  ctx.fill();
  if (wear <= 0) return;
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * wear;
  ctx.fillStyle = print(ctx, kind);
  ctx.fill();
  ctx.globalAlpha = a;
}

/** Over whatever has just been filled, without the colour. */
export function over(ctx: Ctx, kind: Kind, alpha: number): void {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * alpha;
  ctx.fillStyle = print(ctx, kind);
  ctx.fill();
  ctx.globalAlpha = a;
}

// --- light ---------------------------------------------------------------------------------------------------

const halos = new Map<string, HTMLCanvasElement>();

/** Light coming off something. Soft, but with a grain to it, like chalk rubbed in with a thumb. */
export function halo(ctx: Ctx, x: number, y: number, r: number, color: RGB, alpha: number): void {
  if (alpha <= 0.004) return;
  const key = color.map((v) => v >> 3).join();
  let c = halos.get(key);
  if (!c) {
    const [made, q] = sheet(128, 128);
    const g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, css(color, (1 - i / 8) ** 2.1 * 0.96));
    q.fillStyle = g;
    q.fillRect(0, 0, 128, 128);
    const img = q.getImageData(0, 0, 128, 128);
    const n = rng(21);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] *= 0.72 + n() * 0.42;
    q.putImageData(img, 0, 0);
    if (halos.size > 40) halos.clear();
    halos.set(key, (c = made));
  }
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * Math.min(1, alpha);
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a;
}
