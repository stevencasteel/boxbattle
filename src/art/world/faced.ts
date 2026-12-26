/**
 * What the ground inside the box is faced with. Some of it is very big there, so instead of being marked out piece by
 * piece, as in facing.ts, each kind is printed once as a tile that meets itself on every side, and laid from the top
 * left corner of whatever it is on. There is one for the front of a thing and another for the edge of something thin.
 */

import { gouge } from "@/art/paper/edges";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import type { Facing } from "@/art/scenery/place";
import { isDay } from "@/art/scenery/tones";
import { TAU } from "@/engine/math";
import { hash } from "@/engine/noise";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";

export type Faced = Exclude<Facing, "stone" | "timber" | "tiles" | "tin">;

/** How finely a tile is printed. */
const FINE = 2;
/** How wide every tile is, and how tall one for a front is. */
const WIDE = 240;
const TALL = 160;

/** What a tile is marked with. */
interface Pens {
  q: Ctx;
  /** How tall it is: `TALL`, or however thick the thing is. */
  h: number;
  dark(alpha: number): string;
  pale(alpha: number): string;
}

/** The wave in a board from `y` down to `y + t`, and the flat sheet over and under it. */
function board(p: Pens, y: number, t: number, slip: number): void {
  const { q, dark, pale } = p;
  const pitch = WIDE / Math.round(WIDE / (t * 1.3));
  q.fillStyle = dark(0.6);
  q.fillRect(0, y, WIDE, t);
  q.lineJoin = "round";
  q.beginPath();
  for (let x = -pitch; x <= WIDE + pitch; x += pitch / 12) q.lineTo(x, y + t / 2 + Math.sin((x / pitch) * TAU + slip) * t * 0.29);
  q.strokeStyle = pale(p.h < TALL ? 0.8 : 0.36);
  q.lineWidth = t * 0.15;
  q.stroke();
  q.fillStyle = pale(p.h < TALL ? 0.6 : 0.28);
  q.fillRect(0, y, WIDE, t * 0.16);
  q.fillStyle = dark(0.35);
  q.fillRect(0, y + t * 0.86, WIDE, t * 0.14);
}

/** Strokes along the grain, scattered, and coming back in at the other side. */
function fibres({ q, h }: Pens, n: number, long: number, seed: number): void {
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [x, y] = [hash(i * 3.3 + seed) * WIDE, hash(i * 7.9 + seed) * (h - 4) + 2];
    for (const dx of [0, -WIDE]) gouge(q, x + dx, y, 0, long * (0.5 + hash(i + seed)), 1.4, hash(i * 2.1) * 3 - 1.5);
  }
  q.fill();
}

const FRONT: Record<Faced, (p: Pens) => void> = {
  /** The flat of it, folded once. */
  card(p) {
    const { q, dark, pale } = p;
    q.fillStyle = dark(0.3);
    fibres(p, 26, 60, 2);
    q.fillStyle = pale(0.3);
    fibres(p, 16, 44, 9);
    q.fillStyle = dark(0.5);
    q.fillRect(118, 0, 3, TALL);
    q.fillStyle = pale(0.4);
    q.fillRect(121, 0, 2, TALL);
  },
  flutes(p) {
    for (const [i, t] of [40, 36, 44, 40].entries()) board(p, [0, 40, 76, 120][i], t, i * 2.1);
  },
  /** Twill: every thread goes over two and under one. */
  cloth({ q, h, dark, pale }) {
    q.lineWidth = 1.7;
    for (let x = -h; x < WIDE; x += 8) {
      for (const [d, style] of [
        [0, dark(0.4)],
        [2.6, pale(0.2)],
      ] as const) {
        q.strokeStyle = style;
        q.setLineDash([5 + hash(x) * 4, 2.4]);
        q.beginPath();
        q.moveTo(x + d, h);
        q.lineTo(x + d + h, 0);
        q.stroke();
      }
    }
    q.setLineDash([]);
  },
  /** Squared, for drawing things on. */
  graph({ q, h, pale }) {
    q.fillStyle = pale(0.26);
    for (let i = 0; i < WIDE; i += 20) q.fillRect(i, 0, 1, h);
    for (let i = 0; i < h; i += 20) q.fillRect(0, i, WIDE, 1);
    q.fillStyle = pale(0.5);
    for (let i = 0; i < WIDE; i += 80) q.fillRect(i - 0.8, 0, 1.8, h);
    for (let i = 0; i < h; i += 80) q.fillRect(0, i - 0.8, WIDE, 1.8);
  },
  /** Soaked, and it has dried and been soaked again: every time leaves a line. */
  wet({ q, h, dark, pale }) {
    for (const [k, base] of [30, 84, 138].entries()) {
      const at = (x: number) =>
        base +
        Math.sin((x / WIDE) * TAU + k * 2) * 9 +
        Math.sin((x / WIDE) * TAU * 3 + k) * 6 +
        Math.sin((x / WIDE) * TAU * 7 + k * 5) * 2.4;
      q.beginPath();
      q.moveTo(0, at(0));
      for (let x = 0; x <= WIDE; x += 4) q.lineTo(x, at(x));
      for (let x = WIDE; x >= 0; x -= 4) q.lineTo(x, Math.min(h, at(x) + 26));
      q.fillStyle = dark(0.3);
      q.fill();
      q.beginPath();
      for (let x = 0; x <= WIDE; x += 4) q.lineTo(x, at(x));
      q.strokeStyle = pale(0.42);
      q.lineWidth = 1.8;
      q.stroke();
    }
  },
  /** Files, in a heap, with a tab here and there. */
  manila(p) {
    const { q, h, dark, pale } = p;
    for (let y = 0, i = 0; y < h; y += 16, i++) {
      q.fillStyle = dark(0.42);
      q.fillRect(0, y + 14, WIDE, 2);
      q.fillStyle = dark(0.16);
      q.fillRect(0, y + 7 + (i % 3), WIDE, 1.2);
      q.fillStyle = pale(0.4);
      q.fillRect(0, y, WIDE, 2.4);
      if (hash(i * 5) < 0.45) continue;
      const x = 14 + hash(i * 3) * 150;
      q.fillStyle = pale(0.45);
      q.fillRect(x, y + 3, 44, 10);
      q.fillStyle = dark(0.4);
      q.fillRect(x + 44, y + 3, 2, 11);
      q.fillRect(x + 7, y + 7, 22, 1.6);
    }
  },
};

const EDGE: Record<Faced, (p: Pens) => void> = {
  card({ q, h, dark, pale }) {
    q.fillStyle = dark(0.55);
    q.fillRect(0, h * 0.58, WIDE, 1.8);
    q.fillStyle = pale(0.35);
    q.fillRect(0, h * 0.72, WIDE, 1.6);
  },
  flutes: (p) => board(p, 0, p.h, 0),
  /** A hem. */
  cloth({ q, h, dark, pale }) {
    for (let x = 4; x < WIDE; x += 16) {
      q.fillStyle = dark(0.6);
      q.fillRect(x + 1, h * 0.62 + 1, 9, 2.6);
      q.fillStyle = pale(0.9);
      q.fillRect(x, h * 0.62, 9, 2.2);
    }
  },
  /** A rule. */
  graph({ q, h, pale }) {
    q.fillStyle = pale(0.8);
    for (let i = 0; i * 8 < WIDE; i++) q.fillRect(i * 8, 4, 1.3, h * (i % 5 ? 0.24 : 0.5));
  },
  wet({ q, h, dark, pale }) {
    q.beginPath();
    for (let x = 0; x <= WIDE; x += 4) q.lineTo(x, h * 0.66 + Math.sin((x / WIDE) * TAU * 5) * 1.8 + Math.sin((x / WIDE) * TAU * 2) * 1.4);
    q.strokeStyle = pale(0.5);
    q.lineWidth = 1.5;
    q.stroke();
    q.lineTo(WIDE, h);
    q.lineTo(0, h);
    q.fillStyle = dark(0.5);
    q.fill();
  },
  manila({ q, h, dark, pale }) {
    q.fillStyle = dark(0.4);
    for (const k of [0.46, 0.66, 0.84]) q.fillRect(0, h * k, WIDE, 1.2);
    q.fillStyle = pale(0.5);
    q.fillRect(0, h * 0.52, WIDE, 1.2);
  },
};

const known = new Map<string, CanvasPattern>();

/** Printed the first time it is wanted, for each place. */
function tile(ctx: Ctx, th: Theme, kind: Faced, h: number, edge: boolean): CanvasPattern {
  const key = `${kind}${edge}${h}${th.slab}`;
  let p = known.get(key);
  if (!p) {
    if (known.size > 24) known.clear();
    const [c, q] = newCanvas(WIDE * FINE, h * FINE);
    q.scale(FINE, FINE);
    const day = isDay(th);
    const [ink, light] = [mix(th.slab, INK, day ? 0.5 : 0.66), mix(th.slab, BONE, day ? 0.6 : 0.42)];
    (edge ? EDGE : FRONT)[kind]({ q, h, dark: (a) => css(ink, a), pale: (a) => css(light, a) });
    known.set(key, (p = ctx.createPattern(c, "repeat")!));
  }
  return p;
}

/** Its face, over whatever has been filled already, on anything with its top left corner at (x, y). */
export function faced(ctx: Ctx, th: Theme, kind: Faced, x: number, y: number, w: number, h: number, edge = false): void {
  ctx.save();
  ctx.translate(x, y);
  // A tile is printed finer than it is seen.
  const p = tile(ctx, th, kind, edge ? Math.max(4, Math.round(h)) : TALL, edge);
  p.setTransform(new DOMMatrix().scale(1 / FINE));
  if (kind === "wet" && edge) hangingDrips(ctx, th, x, w, h);
  ctx.fillStyle = p;
  ctx.beginPath();
  ctx.rect(1, 1, w - 2, h - 2);
  ctx.fill();
  if (!edge && kind === "cloth") hem(ctx, th, w);
  ctx.restore();
}

/** Two rows of stitches along the top, which is where a hem goes. */
function hem(ctx: Ctx, th: Theme, w: number): void {
  ctx.strokeStyle = css(mix(th.slab, BONE, 0.5), 0.75);
  ctx.lineWidth = 2.4;
  ctx.setLineDash([11, 7]);
  ctx.beginPath();
  for (const y of [15, 22]) {
    ctx.moveTo(6, y);
    ctx.lineTo(w - 6, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}

/** It has run a little way down off the edge, and stopped. A bead on the end of each, with the light down one side of it. */
function hangingDrips(ctx: Ctx, th: Theme, seed: number, w: number, h: number): void {
  const n = Math.max(1, Math.round(w / 64));
  const all = Array.from({ length: n }, (_, i) => ({
    x: 14 + ((i + 0.2 + hash(i * 3.1 + seed) * 0.6) / n) * (w - 28),
    half: 2.4 + hash(i + seed) * 1.8,
    long: 7 + hash(i * 4.7 + seed) ** 2 * 24,
  }));
  ctx.fillStyle = css(mix(th.slab, INK, 0.3));
  ctx.beginPath();
  for (const { x, half, long } of all) {
    ctx.moveTo(x - half * 3, h - 2);
    ctx.quadraticCurveTo(x - half * 0.7, h, x - half * 0.7, h + long * 0.6);
    ctx.quadraticCurveTo(x - half * 1.3, h + long + half, x, h + long + half * 1.4);
    ctx.quadraticCurveTo(x + half * 1.3, h + long + half, x + half * 0.7, h + long * 0.6);
    ctx.quadraticCurveTo(x + half * 0.7, h, x + half * 3, h - 2);
  }
  ctx.fill();
  ctx.fillStyle = css(mix(th.slab, th.haze, 0.6), 0.8);
  ctx.beginPath();
  for (const { x, half, long } of all) gouge(ctx, x - half * 0.3, h + 2, Math.PI / 2, long, 0.8);
  ctx.fill();
}
