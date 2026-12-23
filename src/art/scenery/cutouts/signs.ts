/** Signs of him, and of the squares he has been taking: nobody mentions them, but they are in every place. */

import { box, cut, gouge } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import { card } from "./card";
import type { Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";

/** So many points, from `n` upwards; and at four, no points at all. */
export function star(q: Ctx, x: number, y: number, R: number, n: number, a = -Math.PI / 2): void {
  const deep = n === 4 ? 0 : 0.56 + Math.min(0.24, n * 0.014);
  for (let i = 0; i < (deep ? n * 2 : n); i++) {
    const t = a + (n === 4 ? Math.PI / 4 : 0) + (i / (deep ? n * 2 : n)) * TAU;
    const s = deep && i % 2 ? R * deep : R;
    if (i) q.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
    else q.moveTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
  }
  q.closePath();
}

/** One of the things he sticks on himself, before he has. */
export function loosePoint(q: Ctx, x: number, y: number, R: number, a: number): void {
  for (let i = 0; i < 3; i++) {
    const t = a + (i / 3) * TAU;
    const s = i ? R * 0.8 : R * 1.2;
    if (i) q.lineTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
    else q.moveTo(x + Math.cos(t) * s, y + Math.sin(t) * s);
  }
  q.closePath();
}

/** Somebody has been counting: in fives, and he has never needed more than eleven. */
export function tally(q: Ctx, c: Tones, x: number, y: number, n: number, h = 30): void {
  q.fillStyle = css(mix(c.lit, c.glow, 0.4), 0.9);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [g, k] = [Math.floor(i / 5), i % 5];
    const gx = x + g * h * 1.6;
    if (k < 4) gouge(q, gx + k * h * 0.26, y + wander(i * 3 + x) * 3, Math.PI / 2 + wander(i + x) * 0.1, h, 4.4, 1);
    else gouge(q, gx - h * 0.2, y + h * 0.76, -0.5, h * 1.36, 4.4, 1);
  }
  q.fill();
}

/** Up the side of a door, the way you would measure a child. */
export function heightMarks(q: Ctx, c: Tones, x: number, y: number, step: number, to: number, w: number): void {
  q.strokeStyle = q.fillStyle = css(c.lit, 0.95);
  q.lineWidth = 2.4;
  for (let n = 4; n <= to; n++) {
    const at = y - (n - 4) * step;
    q.beginPath();
    q.moveTo(x, at);
    q.lineTo(x + w, at + wander(n * 7) * 2);
    q.stroke();
    q.beginPath();
    star(q, x + w * 0.62, at - 13, 9, n);
    q.fill();
  }
}

/** Round the outside of six squares, all joined: as wide as three and as long as four. */
export const NET = [
  [-0.5, 0],
  [0.5, 0],
  [0.5, 2],
  [1.5, 2],
  [1.5, 3],
  [0.5, 3],
  [0.5, 4],
  [-0.5, 4],
  [-0.5, 2],
  [-1.5, 2],
  [-1.5, 1],
  [-0.5, 1],
] as const;

/** Six squares, all joined. Nobody has said what it is for. */
export function boxNet(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const trace = () =>
    cut(
      q,
      NET.map(([u, v]) => [u * s, (v - 2) * s] as const),
      1,
      x,
      18
    );
  card(q, trace, mix(c.body, c.lit, 0.4), 8);
  q.strokeStyle = css(c.dim, 0.8);
  q.lineWidth = 1.6;
  q.setLineDash([4, 4]);
  q.strokeRect(-s / 2, -s, s, s);
  q.beginPath();
  q.moveTo(-s / 2, s);
  q.lineTo(s / 2, s);
  q.stroke();
  q.setLineDash([]);
  q.restore();
}

/** Folded flat and leaned against something. */
export function flatBoxes(q: Ctx, c: Tones, x: number, y: number, s: number, n: number, way = 1): void {
  for (let i = 0; i < n; i++) {
    const [dx, lean] = [x + way * i * s * 0.2, way * (0.24 + i * 0.06) * s];
    card(
      q,
      () =>
        cut(
          q,
          [
            [dx + lean, y - s],
            [dx + lean + way * s * 0.09, y - s],
            [dx + way * s * 0.09, y],
            [dx, y],
          ],
          1,
          i + x
        ),
      i % 2 ? c.body : mix(c.body, c.lit, 0.35),
      5
    );
  }
}

/** A hole with corners, where somebody was. */
export function squareHole(q: Ctx, x: number, y: number, s: number, a = 0): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  cut(q, box(-s / 2, -s / 2, s, s), 1.2, x, 9);
  q.restore();
}

/** Open, and pointing along `a`. */
export function shears(q: Ctx, c: Tones, x: number, y: number, s: number, a: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  for (const way of [1, -1]) {
    card(
      q,
      () =>
        cut(
          q,
          [
            [way * -s * 0.1, 0],
            [way * s * 0.13, -s],
            [way * s * 0.05, 0],
          ],
          0.8,
          x
        ),
      mix(c.body, c.lit, 0.6),
      4
    );
    q.strokeStyle = css(c.body);
    q.lineWidth = s * 0.09;
    q.beginPath();
    q.ellipse(way * s * 0.17, s * 0.32, s * 0.12, s * 0.2, way * -0.4, 0, TAU);
    q.stroke();
  }
  q.restore();
}

/** Teeth all round, and a hole through the middle. */
export function crown(q: Ctx, x: number, y: number, w: number, n: number): void {
  const h = w * 0.62;
  q.moveTo(x - w / 2, y);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    q.lineTo(x - w * 0.58 + u * w * 1.16, y - h * (0.8 + 0.2 * Math.sin(u * Math.PI)));
    if (i < n - 1) q.lineTo(x - w * 0.5 + (u + 0.5 / (n - 1)) * w, y - h * 0.4);
  }
  q.lineTo(x + w / 2, y);
  q.closePath();
}
