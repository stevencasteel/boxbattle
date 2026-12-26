/**
 * Corrugated card: two flat sheets with a wavy one between them. Cut across, you see the wave. With the top sheet torn
 * off, you see the ribs.
 */

import { box, cut } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { ALONG, card, gougeMarks, inside, scale } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BLACK } from "@/art/scenery/tones";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** From one rib to the next. Goes into a sheet a whole number of times, so that it meets itself. */
export const RIB = SIZE / 64;

/** One board seen from the edge, lying flat with its top left corner at (x, y), `t` thick. */
export function boardEdge(q: Ctx, c: Tones, x: number, y: number, w: number, t: number, lift = 8): void {
  const shape = () => cut(q, box(x, y, w, t), 1.3, x + y);
  card(q, shape, mix(c.dim, BLACK, 0.3), lift, 0.2);
  inside(q, shape, () => {
    // The wave starts wherever this board happened to be cut.
    const pitch = t * 1.3;
    const from = x - pitch + ((x * 7 + y) % pitch);
    q.lineJoin = "round";
    for (const [dy, color, wide] of [
      [t * 0.07, mix(c.dim, BLACK, 0.55), t * 0.16],
      [0, mix(c.body, c.lit, 0.7), t * 0.15],
    ] as const) {
      q.beginPath();
      for (let px = from; px < x + w + pitch; px += pitch / 10)
        q.lineTo(px, y + t / 2 + dy + Math.sin((px / pitch) * TAU) * t * 0.3 + wander(px / 23) * 0.8);
      q.strokeStyle = css(color);
      q.lineWidth = wide;
      q.stroke();
    }
    // The two flat sheets, the top one in the light.
    q.fillStyle = css(mix(c.body, c.lit, 0.9));
    q.fillRect(x - 2, y - 2, w + 4, 2 + t * 0.17);
    q.fillStyle = css(mix(c.body, c.dim, 0.2));
    q.fillRect(x - 2, y + t * 0.84, w + 4, t * 0.2);
  });
}

/** A heap of offcuts, one on another, all the way from `y` down to `y + h`. `at` is how far out each side of it goes at a height. */
export function strata(
  q: Ctx,
  r: Rand,
  c: Tones,
  y: number,
  h: number,
  thick: number,
  at: (u: number) => readonly [left: number, right: number]
): void {
  const n = Math.max(1, Math.round(h / thick));
  const t = h / n;
  // From the bottom, so that each throws its shadow on the one it lies on.
  for (let i = n - 1; i >= 0; i--) {
    const [x0, x1] = at((i + 0.5) / n);
    const [a, b] = [x0 + (r() - 0.5) * t * 1.1, x1 + (r() - 0.5) * t * 1.1];
    if (b - a < t) continue;
    if (r() > 0.76) {
      // Now and then one lies the other way round, and there is only the flat of it.
      const slip = () => cut(q, box(a, y + i * t, b - a, t + 1), 1.4, i * 3 + y);
      card(q, slip, mix(c.body, c.dim, 0.35), 8);
      inside(q, slip, () => gougeMarks(q, r, [a, y + i * t, b - a, t], (b - a) / 20, c.dim, 0.5, ALONG, 40, 2));
    } else boardEdge(q, c, a, y + i * t, b - a, t + 1);
  }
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

/** The whole of a sheet, with holes torn in it, the ribs showing round each. None of them may reach the edge of it. */
export function tornSheet(q: Ctx, c: Tones, tears: readonly Tear[], lift = 26): void {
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
    q.fillStyle = css(mix(c.body, c.dim, 0.75));
    q.fillRect(at[0] - w, at[1] - h, w * 2, h * 2);
    for (let x = Math.floor((at[0] - w) / RIB) * RIB; x < at[0] + w; x += RIB) {
      q.fillStyle = css(mix(c.body, c.lit, 0.55));
      q.fillRect(x + RIB * 0.12, at[1] - h, RIB * 0.34, h * 2);
      q.fillStyle = css(mix(c.dim, BLACK, 0.45));
      q.fillRect(x + RIB * 0.64, at[1] - h, RIB * 0.36, h * 2);
    }
    q.beginPath();
    q.rect(at[0] - w, at[1] - h, w * 2, h * 2);
    inkOver(q, "worn", 0.5);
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
