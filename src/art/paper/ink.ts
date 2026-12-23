/**
 * Colour as if printed off a block: ink that didn't take everywhere, hatching, a dry brush. The textures are worked
 * out once, from numbers, and laid over whatever has been filled.
 */

import { gouge } from "./edges";
import { newCanvas, type Ctx } from "./pen";
import { rng } from "@/engine/noise";
import { css, type RGB } from "@/game/palette";

function tile(size: number, paint: (px: Uint8ClampedArray, at: (x: number, y: number) => number) => void): HTMLCanvasElement {
  const [c, ctx] = newCanvas(size, size);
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
  const [c, ctx] = newCanvas(size, size);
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
export function inkPattern(ctx: Ctx, kind: Kind): CanvasPattern {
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
  ctx.fillStyle = inkPattern(ctx, kind);
  ctx.fill();
  ctx.globalAlpha = a;
}

/** Over whatever has just been filled, without the colour. */
export function inkOver(ctx: Ctx, kind: Kind, alpha: number): void {
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * alpha;
  ctx.fillStyle = inkPattern(ctx, kind);
  ctx.fill();
  ctx.globalAlpha = a;
}
