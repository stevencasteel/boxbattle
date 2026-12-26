/** What goes through a post room: pigeonholes, letters, parcels, labels, and a great deal of string. Nothing on any of it can be read. */

import { box, cut, gouge } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";

/** Somebody's address, from a long way off. */
function scribble(q: Ctx, color: RGB, alpha: number, x: number, y: number, w: number, rows: number, gap: number): void {
  q.fillStyle = css(color, alpha);
  q.beginPath();
  for (let i = 0; i < rows; i++)
    gouge(q, x + (i === rows - 1 ? w * 0.2 : 0), y + i * gap, 0, w * (0.94 - (i % 2) * 0.24), 2, wander(i + x) * 3);
  q.fill();
}

/** Tied both ways, with a bow. Its foot is at `y`. */
export function parcel(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, color: RGB, tilt = 0): void {
  q.save();
  q.translate(x + w / 2, y);
  q.rotate(tilt);
  const front = () => cut(q, box(-w / 2, -h, w, h), 1.6, x + h);
  card(q, front, color, 12);
  inside(q, front, () => {
    // The flap at the end of it, folded in, and the side away from the light.
    q.fillStyle = css(mix(color, c.dim, 0.5), 0.5);
    q.beginPath();
    q.moveTo(w / 2, -h);
    q.lineTo(w * 0.26, -h * 0.5);
    q.lineTo(w / 2, 0);
    q.fill();
    q.fillStyle = css(mix(color, c.lit, 0.8), 0.8);
    q.fillRect(-w / 2, -h, w, Math.max(2, h * 0.03));
    gougeMarks(q, r, [-w / 2, -h, w * 0.9, h], (w * h) / 2600, c.dim, 0.2, DOWN, 34, 2);
    const label = () => cut(q, box(-w * 0.36, -h * 0.4, w * 0.36, h * 0.26), 0.8, x);
    card(q, label, mix(color, BONE, c.day ? 0.6 : 0.2), 3);
    scribble(q, c.dim, 0.7, -w * 0.32, -h * 0.33, w * 0.26, 3, h * 0.06);
  });
  const string = css(mix(c.dim, INK, 0.3));
  q.strokeStyle = string;
  q.lineWidth = Math.max(1.8, w * 0.016);
  q.beginPath();
  const [kx, ky] = [w * 0.09, -h * 0.55];
  q.moveTo(kx, -h - 1);
  q.lineTo(kx + 2, 0);
  q.moveTo(-w / 2 - 1, ky);
  q.lineTo(w / 2 + 1, ky + 2);
  for (const d of [-1, 1]) {
    q.moveTo(kx, ky);
    q.bezierCurveTo(kx + d * w * 0.05, ky - w * 0.14, kx + d * w * 0.2, ky - w * 0.08, kx, ky);
    q.quadraticCurveTo(kx + d * w * 0.04, ky + w * 0.06, kx + d * w * 0.09, ky + w * 0.12);
  }
  q.stroke();
  q.restore();
}

/** What is in one of them. */
function contents(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number, kind: number): void {
  const paper = mix(c.body, c.lit, 0.62);
  if (kind < 0.36) {
    // Letters, on edge, leaning on one another.
    const n = 3 + Math.floor(r() * 5);
    const lean = 0.06 + r() * 0.24;
    for (let i = 0; i < n; i++) {
      const [ex, tall] = [x + s * (0.1 + i * 0.085), s * (0.5 + r() * 0.22)];
      card(
        q,
        () =>
          cut(
            q,
            [
              [ex + tall * lean, y + s - tall],
              [ex + tall * lean + s * 0.05, y + s - tall],
              [ex + s * 0.05, y + s],
              [ex, y + s],
            ],
            0.6,
            ex
          ),
        mix(paper, i % 3 ? c.body : c.tint, 0.2 + (i % 2) * 0.2),
        3,
        0.2
      );
    }
  } else if (kind < 0.52) parcel(q, r, c, x + s * 0.16, y + s, s * 0.62, s * (0.4 + r() * 0.2), mix(c.body, c.lit, 0.3));
  else if (kind < 0.62) {
    // Rolled up, end on.
    for (const [dx, dy] of [
      [0.24, 0.16],
      [0.54, 0.16],
      [0.39, 0.42],
    ]) {
      card(q, () => q.arc(x + s * dx, y + s * (1 - dy), s * 0.145, 0, TAU), paper, 3, 0.2);
      q.strokeStyle = css(c.dim, 0.8);
      q.lineWidth = 1.6;
      q.beginPath();
      for (let t = 0; t < 40; t++)
        q.lineTo(x + s * dx + Math.cos(t * 0.4) * s * 0.0034 * t, y + s * (1 - dy) + Math.sin(t * 0.4) * s * 0.0034 * t);
      q.stroke();
    }
  }
}

/** A wall of pigeonholes, `cols` by `rows`, each `s` from the next. `full` is how many of them have anything in. */
export function pigeonholes(q: Ctx, r: Rand, c: Tones, x: number, y: number, cols: number, rows: number, s: number, full: number): void {
  const wood = s * 0.1;
  const deep = mix(c.body, c.dim, 0.95);
  q.fillStyle = css(c.body);
  q.fillRect(x - 0.6, y - 0.6, cols * s + 1.2, rows * s + 1.2);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const [hx, hy, w] = [x + i * s + wood, y + j * s + wood * 0.8, s - wood];
      const h = s - wood * 2.4;
      const hole = () => cut(q, box(hx, hy, w - wood * 0.4, h), 1, i * 5 + j * 11);
      q.beginPath();
      hole();
      q.fillStyle = css(deep);
      q.fill();
      inside(q, hole, () => {
        // The light gets as far as the right side of it, and the floor.
        q.fillStyle = css(mix(c.body, c.lit, 0.16));
        q.beginPath();
        q.moveTo(hx + w, hy);
        q.lineTo(hx + w * 0.82, hy + h * 0.16);
        q.lineTo(hx + w * 0.82, hy + h * 0.86);
        q.lineTo(hx, hy + h * 0.86);
        q.lineTo(hx, hy + h);
        q.lineTo(hx + w, hy + h);
        q.fill();
        if (r() < full) contents(q, r, c, hx, hy, h, r() * 0.62);
        // And the top and the left of it throw a shadow on whatever is inside.
        q.fillStyle = css(mix(c.dim, INK, 0.3), 0.3);
        q.fillRect(hx, hy, w, h * 0.13);
        q.fillRect(hx, hy, w * 0.08, h);
      });
      // The front edge of the shelf, in the light, and whose it is.
      q.fillStyle = css(mix(c.body, c.lit, 0.75));
      q.fillRect(hx, hy + h, w - wood * 0.4, 2.4);
      const label = () => cut(q, box(hx + w * 0.3, hy + h + wood * 0.34, w * 0.36, wood * 0.9), 0.5, i + j * 3);
      card(q, label, mix(c.body, c.lit, 0.95), 2, 0.2);
      scribble(q, c.dim, 0.8, hx + w * 0.35, hy + h + wood * 0.82, w * 0.24, 1, 4);
    }
}

/** A luggage label, hanging by its string from (0, 0). */
export function label(q: Ctx, c: Tones, s: number, color: RGB): void {
  const trace = () => {
    cut(
      q,
      [
        [-s * 0.18, s * 0.3],
        [s * 0.18, s * 0.3],
        [s * 0.4, s * 0.56],
        [s * 0.4, s * 1.7],
        [-s * 0.4, s * 1.7],
        [-s * 0.4, s * 0.56],
      ],
      0.8,
      s,
      18
    );
    q.moveTo(s * 0.09, s * 0.52);
    q.arc(0, s * 0.52, s * 0.09, 0, TAU);
  };
  card(q, trace, color, 8, 0.24);
  q.strokeStyle = css(mix(c.dim, INK, 0.3));
  q.lineWidth = Math.max(1.6, s * 0.03);
  q.beginPath();
  q.moveTo(0, 0);
  q.quadraticCurveTo(-s * 0.12, s * 0.3, 0, s * 0.5);
  q.quadraticCurveTo(s * 0.12, s * 0.3, 0, 0);
  q.stroke();
  scribble(q, c.dim, 0.75, -s * 0.28, s * 0.94, s * 0.54, 4, s * 0.17);
}
