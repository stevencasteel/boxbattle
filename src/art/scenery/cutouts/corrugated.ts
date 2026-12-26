/**
 * Corrugated card: two flat sheets with a wavy one between them. Cut across, you see the wave. With the top sheet torn
 * off, you see the ribs.
 */

import { inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { card, inside, scale } from "./card";
import { REACH_IN, comingRound, down, type Inward } from "./sides";
import type { Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BLACK } from "@/art/scenery/tones";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** From one rib to the next. Goes into a sheet a whole number of times, so that it meets itself. */
export const RIB = SIZE / 64;

/**
 * One board standing on end and seen from the edge, `t` thick, from the top of a sheet to the foot of it. The wave goes
 * up it. Boards that lie flat are for standing on, and there are none of those in the scenery.
 */
export function onEnd(q: Ctx, c: Tones, x: number, t: number, lift = 10): void {
  // A whole number of waves, so that it meets itself.
  const pitch = SIZE / Math.round(SIZE / (t * 1.3));
  const lean = (y: number) => x + Math.sin((y / SIZE) * TAU + x) * t * 0.1;
  const band = (from: number, to: number) => {
    for (let y = -60; y <= SIZE + 60; y += 20) q.lineTo(lean(y) + from, y);
    for (let y = SIZE + 60; y >= -60; y -= 20) q.lineTo(lean(y) + to, y);
    q.closePath();
  };
  const shape = () => band(0, t);
  card(q, shape, mix(c.dim, BLACK, 0.3), lift, 0.2);
  inside(q, shape, () => {
    q.lineJoin = "round";
    for (const [dx, color, wide] of [
      [t * 0.07, mix(c.dim, BLACK, 0.55), t * 0.16],
      [0, mix(c.body, c.lit, 0.55), t * 0.14],
    ] as const) {
      q.beginPath();
      for (let y = -60; y < SIZE + 60; y += pitch / 10) q.lineTo(lean(y) + t / 2 + dx + Math.sin((y / pitch) * TAU + x) * t * 0.28, y);
      q.strokeStyle = css(color);
      q.lineWidth = wide;
      q.stroke();
    }
    // The two flat sheets, the one on the left in the light.
    for (const [from, to, tone] of [
      [-2, t * 0.15, mix(c.body, c.lit, 0.75)],
      [t * 0.86, t + 2, mix(c.body, c.dim, 0.2)],
    ] as const) {
      q.beginPath();
      band(from, to);
      q.fillStyle = css(tone);
      q.fill();
    }
  });
}

/** The cut edge of a board that goes from `a` to `b`, `t` thick. */
export function cutEdge(q: Ctx, c: Tones, [x0, y0]: Pt, [x1, y1]: Pt, t: number): void {
  const long = Math.hypot(x1 - x0, y1 - y0);
  q.save();
  q.translate(x0, y0);
  q.rotate(Math.atan2(y1 - y0, x1 - x0));
  const edge = () => q.rect(0, 0, long, t);
  card(q, edge, mix(c.dim, BLACK, 0.25), 6, 0.2);
  inside(q, edge, () => {
    q.strokeStyle = css(mix(c.body, c.lit, 0.7));
    q.lineWidth = t * 0.17;
    q.beginPath();
    for (let x = 0; x <= long; x += t / 7) q.lineTo(x, t / 2 + Math.sin((x / t) * 4.8) * t * 0.26);
    q.stroke();
    q.fillStyle = css(mix(c.body, c.lit, 0.9));
    q.fillRect(0, 0, long, t * 0.16);
    q.fillStyle = css(mix(c.body, c.lit, 0.3));
    q.fillRect(0, t * 0.85, long, t * 0.15);
  });
  q.restore();
}

/** Where the flat sheet has been pulled off, and it is only ribs. */
export function peeled(q: Ctx, c: Tones, t: Tear): void {
  const shape = () => round(q, t, () => 0, 3);
  q.beginPath();
  round(q, t, () => 6, 5);
  q.fillStyle = css(mix(c.body, c.lit, 0.8));
  q.fill();
  inside(q, shape, () => {
    const [[x, y], [w, h]] = [t.at, t.size];
    ribs(q, c, x - w * 1.6, y - h * 1.6, x + w * 1.6, y + h * 1.6);
  });
}

/** Ribs, over everything there is from `x0` to `x1`. */
function ribs(q: Ctx, c: Tones, x0: number, y0: number, x1: number, y1: number): void {
  q.fillStyle = css(mix(c.body, c.dim, 0.75));
  q.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (const [at, wide, tone] of [
    [0.12, 0.34, mix(c.body, c.lit, 0.55)],
    [0.64, 0.36, mix(c.dim, BLACK, 0.45)],
  ] as const) {
    q.fillStyle = css(tone);
    for (let x = Math.floor(x0 / RIB) * RIB; x < x1; x += RIB) q.fillRect(x + RIB * at, y0, RIB * wide, y1 - y0);
  }
  q.beginPath();
  q.rect(x0, y0, x1 - x0, y1 - y0);
  inkOver(q, "worn", 0.5);
}

/** A wall down one side that has been torn off, as far in as `inward`, with `bare` of the ribs showing along the tear. */
export function tornSide(q: Ctx, c: Tones, way: 1 | -1, inward: Inward, bare: Inward, seed: number, lift = 22): void {
  const rag = (u: number, k: number) => comingRound(u, 60, seed + k) * 4 + comingRound(u, 170, seed + k * 2) * 3;
  const edge = (u: number) => inward(u) + rag(u, 1);
  const flat = (u: number) => inward(u) - Math.max(6, bare(u)) + rag(u, 5) * 1.5;
  const wall = () => down(q, way, edge, 3);
  card(q, wall, mix(c.body, c.dim, 0.75), lift, 0.2);
  inside(q, wall, () => {
    ribs(q, c, way > 0 ? -100 : SIZE - REACH_IN - 60, -80, way > 0 ? REACH_IN + 60 : SIZE + 100, SIZE + 80);
    // The flat sheet, and the torn edge of it, which is pale and has fibres.
    card(q, () => down(q, way, (u) => flat(u) + 8 + rag(u, 9), 3), mix(c.body, c.lit, 0.9), 10, 0.2);
    const top = () => down(q, way, flat, 3);
    card(q, top, c.body, 0, 0.3);
    inside(q, top, () => {
      q.fillStyle = css(c.dim, 0.16);
      for (let x = way > 0 ? 0 : SIZE - RIB * 16; x < (way > 0 ? RIB * 16 : SIZE); x += RIB) q.fillRect(x, -80, RIB * 0.36, SIZE + 160);
    });
  });
}

/** Somewhere the card has been torn right through. */
export interface Tear {
  at: Pt;
  /** Across and down, from the middle. */
  size: Pt;
  seed: number;
  /** How much of the top sheet came away round it. */
  bare: number;
}

/** Round the edge of a tear, `out` beyond the hole and `rag` ragged. */
function round(q: Ctx, { at: [x, y], size: [w, h], seed }: Tear, out: (a: number) => number, rag: number): void {
  const n = 150;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    // Big slow bites that come back to where they began, and small quick ones.
    const big = wander(seed * 7 + Math.cos(a) * 2.6 + 30) * 0.15 + wander(seed * 3 + Math.sin(a) * 3.4 + 70) * 0.13;
    const o = out(a) + (i % n ? wander(seed * 11 + i * 0.83) * rag : 0);
    const [px, py] = [x + Math.cos(a) * (w * (1 + big) + o), y + Math.sin(a) * (h * (1 + big) + o)];
    if (i) q.lineTo(px, py);
    else q.moveTo(px, py);
  }
  q.closePath();
}

/**
 * The whole of a sheet, with holes torn in it, the ribs showing round each. None of them may reach the edge of it. If
 * you will only see it through a hole in the next one, say so with `seen`, and the rest of it isn't printed.
 */
export function tornSheet(q: Ctx, c: Tones, tears: readonly Tear[], lift = 26, seen?: Tear): void {
  q.save();
  if (seen) {
    const [[x, y], [w, h]] = [seen.at, seen.size];
    q.beginPath();
    q.rect(x - w * 1.3 - 12, y - h * 1.3 - 12, w * 2.6 + 24, h * 2.6 + 24);
    q.clip();
  }
  const hole = (t: Tear) => round(q, t, () => 0, 5);
  const all = () => {
    q.rect(-1, -1, SIZE + 2, SIZE + 2);
    tears.forEach(hole);
  };
  // Only its shadow, and only in the holes: the sheet beside this one is the same sheet.
  for (const t of tears) {
    q.save();
    q.beginPath();
    hole(t);
    q.clip();
    q.shadowColor = "rgb(0 0 0 / 0.55)";
    q.shadowBlur = lift * scale;
    q.shadowOffsetX = lift * 0.45 * scale;
    q.shadowOffsetY = lift * 0.7 * scale;
    q.beginPath();
    all();
    q.fill("evenodd");
    q.restore();
  }
  card(q, all, c.body, 0, 0.3);
  inside(q, all, () => {
    // Under the flat sheet you can just feel the ribs.
    q.fillStyle = css(c.dim, 0.16);
    for (let x = 0; x < SIZE; x += RIB) q.fillRect(x, 0, RIB * 0.36, SIZE);
  });
  for (const t of tears) bared(q, c, t, hole);
  q.restore();
}

/** Where the flat sheet has come away. */
function bared(q: Ctx, c: Tones, t: Tear, hole: (t: Tear) => void): void {
  // More of it on some sides than on others.
  const wide = (a: number) =>
    t.bare * (0.62 + 0.5 * wander(t.seed * 5 + Math.cos(a) * 2 + 11) + 0.45 * wander(t.seed + Math.sin(a) * 2.2 + 50));
  const { at, size } = t;
  const [w, h] = [size[0] * 1.5 + t.bare * 2, size[1] * 1.5 + t.bare * 2];
  const strip = (extra: number, rag: number) => () => {
    round(q, t, (a) => Math.max(5, wide(a)) + extra, rag);
    hole(t);
  };
  // The torn edge of the flat sheet: pale, and it has fibres.
  q.beginPath();
  strip(9, 11)();
  q.fillStyle = css(mix(c.body, c.lit, 0.95));
  q.fill("evenodd");
  inside(q, strip(0, 6), () => {
    ribs(q, c, at[0] - w, at[1] - h, at[0] + w, at[1] + h);
    // It is a little way down from the flat sheet, which throws a shadow on it.
    q.shadowColor = "rgb(0 0 0 / 0.6)";
    q.shadowBlur = 9 * scale;
    q.shadowOffsetX = 5 * scale;
    q.shadowOffsetY = 7 * scale;
    q.beginPath();
    q.rect(at[0] - w * 2, at[1] - h * 2, w * 4, h * 4);
    round(q, t, (a) => Math.max(5, wide(a)), 6);
    q.fill("evenodd");
  });
}
