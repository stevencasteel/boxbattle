/** What the instruments share: a piece of one, the colours it is drawn in, and how it rings. */

import { gouge } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { wander } from "@/engine/noise";
import { BONE, css, mix, type RGB, type Theme } from "@/game/palette";

/** One pipe, moon, petal or side: there is one to every bell. */
export interface Piece {
  /** Which it is, of how many. */
  i: number;
  n: number;
  x: number;
  y: number;
  /** 0 dark, 1 lit; and how recently it was struck. */
  on: number;
  hit: number;
  /** Knocked about. */
  jolt: number;
  /** 0 not here yet, 1 in place. */
  t: number;
}

/** What they are all drawn with. */
export interface Kit {
  ctx: Ctx;
  th: Theme;
  /** The colour of the light. */
  hue: RGB;
  time: number;
  /** Card nobody has lit, its light side and its dark side. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  /** How far the light carries: half as far by day. */
  glow: number;
  /** How far over anything with its feet on the ground is leaning here. */
  leans: number;
  /** How hard the hatching is cut. */
  hatch: number;
}

/** Seconds since it was struck: `hit` dies away at a known rate, so it is also a clock. */
export const sinceStruck = (p: Piece): number => (p.hit > 1e-12 ? -Math.log(Math.min(1, p.hit)) / 7 : 9);

/** To and fro since then, `beats` radians a second, dying away. Never starts with a jump. */
export const ring = (p: Piece, beats: number, fade: number): number => {
  const t = sinceStruck(p);
  return t > 6 / fade ? 0 : Math.sin(t * beats) * Math.exp(-t * fade);
};

/** The colour of a piece, by how lit it is and how recently struck. */
export const paint = (k: Kit, p: Piece): RGB => mix(mix(k.body, k.hue, p.on * 0.52), BONE, p.hit * 0.34);

/** Laid on what is behind it. */
function shadow(ctx: Ctx, trace: () => void, alpha: number): void {
  ctx.save();
  ctx.translate(7, 11);
  ctx.beginPath();
  trace();
  ctx.fillStyle = `rgb(0 0 0 / ${alpha})`;
  ctx.fill();
  ctx.restore();
}

/** A piece of card, and its shadow. */
export function part(k: Kit, trace: () => void, color: RGB, wear = 0.42): void {
  const { ctx } = k;
  shadow(ctx, trace, isDay(k.th) ? 0.17 : 0.3);
  ctx.beginPath();
  trace();
  ink(ctx, color, isDay(k.th) ? wear * 0.5 : wear);
}

/** The light down one side of something round: a few long strokes, not a stripe. */
export function shine(ctx: Ctx, x: number, y: number, h: number, w: number, color: RGB, seed: number): void {
  ctx.fillStyle = css(color, 0.62);
  ctx.beginPath();
  for (let i = 0, at = y; at < y + h; i++) {
    const len = Math.min(y + h - at, 90 + (wander(seed * 7 + i * 2.7) + 1) * 90);
    gouge(ctx, x + wander(seed * 3 + i) * w * 0.4, at, Math.PI / 2, len, w * (0.8 + wander(i * 5 + seed) * 0.3), 1);
    at += len + 12;
  }
  ctx.fill();
}
