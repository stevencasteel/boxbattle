/** What is on a draughtsman's board: set squares, a protractor, the long rule, and what has been drawn so far. */

import { box, cut } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { card, gougeMarks, inside } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { BLACK } from "@/art/scenery/tones";
import { TAU } from "@/engine/math";
import { hash, wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";

/** White pencil: over it twice, not quite in the same place. */
export function pencil(q: Ctx, c: Tones, alpha: number, wide: number, trace: () => void): void {
  for (const [d, a] of [
    [0, 1],
    [1.3, 0.4],
  ] as const) {
    q.save();
    q.translate(d, d * 0.7);
    q.strokeStyle = css(mix(c.lit, c.tint, 0.75), alpha * a);
    q.lineWidth = wide;
    q.beginPath();
    trace();
    q.stroke();
    q.restore();
  }
}

/** From here to there, and a bit over at both ends, the way it is done. */
export function ruled(q: Ctx, [x0, y0]: Pt, [x1, y1]: Pt, over = 14): void {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [ux, uy] = [((x1 - x0) / d) * over, ((y1 - y0) / d) * over];
  q.moveTo(x0 - ux, y0 - uy);
  q.lineTo((x0 + x1) / 2 + wander(x0 + y1) * 0.8, (y0 + y1) / 2 + wander(y0 + x1) * 0.8);
  q.lineTo(x1 + ux, y1 + uy);
}

/** How long something is: a line beside it with a slash at each end, and what might be a number. */
export function dimension(q: Ctx, c: Tones, [x0, y0]: Pt, [x1, y1]: Pt, seed: number): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const long = Math.hypot(x1 - x0, y1 - y0);
  q.save();
  q.translate(x0, y0);
  q.rotate(a);
  pencil(q, c, 0.5, 1.5, () => {
    q.moveTo(-10, 0);
    q.lineTo(long / 2 - 24, 0);
    q.moveTo(long / 2 + 24, 0);
    q.lineTo(long + 10, 0);
    for (const x of [0, long]) {
      q.moveTo(x - 6, 7);
      q.lineTo(x + 6, -7);
      q.moveTo(x, -12);
      q.lineTo(x, 12);
    }
    // Not a number that anybody could read.
    for (let i = 0; i < 4; i++) {
      const x = long / 2 - 14 + i * 8;
      const tall = 5 + hash(seed + i) * 5;
      q.moveTo(x, tall / 2);
      q.lineTo(x + 1.5, -tall / 2);
      if (hash(seed + i * 7) > 0.4) q.lineTo(x + 5, -tall / 2 + 2);
    }
  });
  q.restore();
}

/** Marks along an edge from (0, 0) to (long, 0), every so often a longer one. */
function graduated(q: Ctx, c: Tones, long: number, gap: number, tall: number, way: number): void {
  q.fillStyle = css(mix(c.lit, c.tint, 0.6), 0.7);
  for (let i = 1; i * gap < long; i++) {
    const t = tall * (i % 10 ? (i % 5 ? 0.45 : 0.72) : 1);
    q.fillRect(i * gap, way > 0 ? 0 : -t, 1.7, t);
  }
}

/** A set square with its right angle at (x, y). `wide` and `tall` are the two sides of it. */
export function setSquare(q: Ctx, r: Rand, c: Tones, x: number, y: number, wide: number, tall: number, a: number, lift = 18): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const [sx, sy] = [Math.sign(wide), Math.sign(tall)];
  const [w, h] = [Math.abs(wide), Math.abs(tall)];
  q.scale(sx, sy);
  // The hole is the same shape, and as far from each side.
  const rim = Math.min(w, h) * 0.17;
  const slope = rim + (rim * Math.hypot(w, h)) / h;
  const inner = w - slope;
  const shape = () => {
    cut(
      q,
      [
        [0, 0],
        [w, 0],
        [0, h],
      ],
      1.2,
      x + 1,
      40
    );
    cut(
      q,
      [
        [rim, rim],
        [inner, rim],
        [rim, rim + ((inner - rim) * h) / w],
      ],
      1.2,
      x + 7,
      40
    );
  };
  card(q, shape, mix(c.body, c.lit, 0.16), lift);
  inside(q, shape, () => {
    // Bevelled: one long face of it is turned to the light.
    q.fillStyle = css(mix(c.body, c.lit, 0.55));
    q.beginPath();
    cut(
      q,
      [
        [w, 0],
        [w - slope * 0.2, 0],
        [0, h - (slope * 0.2 * h) / w],
        [0, h],
      ],
      0,
      1
    );
    q.fill();
    q.fillStyle = css(mix(c.dim, BLACK, 0.1), 0.5);
    q.fillRect(0, 0, w, rim * 0.16);
    gougeMarks(q, r, [0, 0, w, h], (w * h) / 5200, c.lit, 0.25, () => 0.6, 70, 2);
    graduated(q, c, w * 0.86, 12, rim * 0.5, 1);
  });
  q.restore();
}

/** Half round, and marked all the way. Its straight side is along `a` from (x, y), which is the middle of it. */
export function protractor(q: Ctx, r: Rand, c: Tones, x: number, y: number, R: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const half = (s: number, foot: number) => {
    q.moveTo(-s, foot);
    for (let i = 0; i <= 48; i++)
      q.lineTo(-Math.cos((i / 48) * Math.PI) * (s + wander(i * 0.7 + x) * 1.2), foot - Math.sin((i / 48) * Math.PI) * s);
    q.closePath();
  };
  const shape = () => {
    half(R, 0);
    half(R * 0.56, -R * 0.13);
  };
  card(q, shape, mix(c.body, c.lit, 0.14), 18);
  inside(q, shape, () => {
    q.strokeStyle = css(mix(c.body, c.lit, 0.6));
    q.lineWidth = R * 0.03;
    q.beginPath();
    q.arc(0, 0, R * 0.985, Math.PI, TAU - 0.6);
    q.stroke();
    q.fillStyle = css(mix(c.lit, c.tint, 0.6), 0.75);
    for (let i = 1; i < 60; i++) {
      q.save();
      q.rotate(-(i / 60) * Math.PI);
      const t = R * (i % 10 ? (i % 5 ? 0.05 : 0.08) : 0.14);
      q.fillRect(R * 0.95 - t, -0.9, t, 1.8);
      q.restore();
    }
    gougeMarks(q, r, [-R, -R, R * 2, R], R / 8, c.lit, 0.22, () => 0.6, 60, 2);
  });
  q.restore();
}

/** The rule that goes right across the board and up and down on two cords. As long as a sheet, so that it never ends. */
export function parallelRule(q: Ctx, r: Rand, c: Tones, y: number, tall: number, long: number): void {
  q.strokeStyle = css(mix(c.body, c.lit, 0.5));
  q.lineWidth = 3;
  q.beginPath();
  for (const u of [0.14, 0.86]) {
    q.moveTo(long * u, y - long);
    q.lineTo(long * u, y + long);
  }
  q.stroke();
  const bar = () => q.rect(-1, y, long + 2, tall);
  q.save();
  q.beginPath();
  q.rect(-1, y - 40, long + 2, tall + 90);
  q.clip();
  q.fillStyle = "rgb(0 0 0 / 0.2)";
  q.fillRect(-1, y + 8, long + 2, tall + 10);
  q.fillRect(-1, y + 8, long + 2, tall + 5);
  q.restore();
  card(q, bar, mix(c.body, c.lit, 0.1), 0);
  inside(q, bar, () => {
    q.fillStyle = css(mix(c.body, c.lit, 0.62));
    q.fillRect(-1, y, long + 2, tall * 0.1);
    q.fillStyle = css(c.dim, 0.7);
    q.fillRect(-1, y + tall * 0.62, long + 2, tall * 0.05);
    gougeMarks(q, r, [0, y + tall * 0.2, long - 90, tall * 0.8], 26, c.lit, 0.2, () => 0, 90, 2);
    q.translate(0, y + tall * 0.1);
    graduated(q, c, long + 1, long / 80, tall * 0.36, 1);
  });
  for (const u of [0.14, 0.86]) card(q, () => cut(q, box(long * u - 16, y + tall * 0.2, 32, tall * 0.6), 1, u), mix(c.body, c.lit, 0.4), 6);
}
