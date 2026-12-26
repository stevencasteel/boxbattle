/** The inside of a carton: walls going up, flaps, light along the seams, tape, and the shreds things are packed in. */

import { cut } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside, scale } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { BLACK } from "@/art/scenery/tones";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix, type RGB } from "@/game/palette";

/** One wall of it, whatever shape that is from here. The grain goes `way`. */
export function panel(
  q: Ctx,
  r: Rand,
  pts: readonly Pt[],
  color: RGB,
  lit: RGB,
  lift = 0,
  way: (x: number, y: number) => number = DOWN
): void {
  const shape = () => cut(q, pts, 1.4, pts[0][0] + pts[1][1], 40);
  card(q, shape, color, lift, 0.32);
  const [xs, ys] = [pts.map(([x]) => x), pts.map(([, y]) => y)];
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  inside(q, shape, () => {
    gougeMarks(q, r, [x, y, w, h], (w * h) / 3400, lit, 0.22, way, 70, 2);
    gougeMarks(q, r, [x, y, w, h], (w * h) / 5200, mix(color, BLACK, 0.4), 0.3, way, 80, 2.4);
  });
}

/** Light getting in along a seam: hard and white where it is open, and soft on the card either side. */
export function seam(q: Ctx, [x0, y0]: Pt, [x1, y1]: Pt, wide: number, color: RGB): void {
  const long = Math.hypot(x1 - x0, y1 - y0);
  q.save();
  q.translate(x0, y0);
  q.rotate(Math.atan2(y1 - y0, x1 - x0));
  q.shadowColor = css(color);
  q.fillStyle = css(color);
  for (const [blur, k] of [
    [wide * 9, 1],
    [wide * 3, 0.9],
  ] as const) {
    q.shadowBlur = blur * scale;
    q.beginPath();
    // It doesn't meet everywhere.
    const n = Math.max(4, Math.round(long / 34));
    const half = (i: number) => (i % n ? wide * k * (0.34 + 0.4 * Math.abs(wander(i * 1.3 + x0))) : 0.4);
    for (let i = 0; i <= n; i++) q.lineTo((i / n) * long, -half(i));
    for (let i = n; i >= 0; i--) q.lineTo((i / n) * long, half(i + 7 * +(i % n > 0)));
    q.fill();
  }
  q.restore();
}

/** Parcel tape: ragged where it was torn off, and shiny. */
export function tape(q: Ctx, x: number, y: number, long: number, wide: number, a: number, color: RGB, shine: RGB): void {
  q.save();
  q.translate(x, y);
  q.rotate(a);
  const strip = () => {
    const teeth = 7;
    for (let i = 0; i <= teeth; i++) q.lineTo(i % 2 ? 5 : 0, (i / teeth - 0.5) * wide);
    for (let i = teeth; i >= 0; i--) q.lineTo(long - (i % 2 ? 0 : 5), (i / teeth - 0.5) * wide);
    q.closePath();
  };
  card(q, strip, color, 5, 0.2);
  inside(q, strip, () => {
    q.fillStyle = css(shine, 0.4);
    q.fillRect(0, -wide * 0.34, long, wide * 0.1);
    q.fillRect(0, wide * 0.2, long, wide * 0.04);
  });
  q.restore();
}

/** The round mark a box maker prints on the bottom, worn nearly away. */
export function makersMark(q: Ctx, x: number, y: number, R: number, color: RGB, alpha: number): void {
  q.save();
  q.translate(x, y);
  q.rotate(-0.12);
  q.strokeStyle = q.fillStyle = css(color, alpha);
  for (const [k, w] of [
    [1, 0.05],
    [0.7, 0.025],
  ] as const) {
    q.lineWidth = R * w;
    q.beginPath();
    q.arc(0, 0, R * k, 0.2, TAU + 0.02);
    q.stroke();
  }
  // Round it, what were letters; in it, the box.
  for (let i = 0; i < 34; i++) {
    if (i % 9 === 8) continue;
    q.save();
    q.rotate((i / 34) * TAU);
    q.fillRect(-R * 0.03, -R * 0.93, R * (i % 3 ? 0.03 : 0.07), R * 0.14);
    q.restore();
  }
  q.lineWidth = R * 0.04;
  q.lineJoin = "round";
  const at = (i: number) => [Math.cos((i / 6) * TAU + Math.PI / 6) * R * 0.46, Math.sin((i / 6) * TAU + Math.PI / 6) * R * 0.46] as const;
  q.beginPath();
  for (let i = 0; i < 6; i++) q.lineTo(...at(i));
  q.closePath();
  for (const i of [0, 2, 4]) {
    q.moveTo(0, 0);
    q.lineTo(...at(i + 3 > 5 ? i - 3 : i + 3));
  }
  q.stroke();
  q.restore();
}

/** Shredded paper, in a heap from `x` to `x + w` along `y`, as high as `h` in the middle. */
export function shreds(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number, n: number): void {
  const heap = () => {
    q.moveTo(x - 150, y + 260);
    for (let i = 0; i <= 24; i++) q.lineTo(x + (i / 24) * w, y - Math.sin((i / 24) * Math.PI) * h * (0.62 + wander(i + x) * 0.12));
    q.lineTo(x + w + 150, y + 260);
    q.closePath();
  };
  card(q, heap, mix(c.body, c.dim, 0.5), 12);
  for (let i = 0; i < n; i++) {
    const u = r();
    const top = Math.sin(u * Math.PI) * h;
    const [px, py] = [x + u * w, y + 14 - r() * top];
    const [s, a, wide] = [26 + r() * 46, r() * TAU, 8 + r() * 7];
    // Each has been through a machine, and has a curl in it.
    const curl = () => {
      const m = 9;
      const at = (k: number, d: number): Pt => {
        const t = a + (k / m) * (2.4 + (i % 3));
        const R = s * (0.35 + 0.1 * (k / m));
        return [px + Math.cos(t) * (R + d) + (k / m) * s * 0.7, py + Math.sin(t) * (R + d) * 0.5];
      };
      for (let k = 0; k <= m; k++) q.lineTo(...at(k, 0));
      for (let k = m; k >= 0; k--) q.lineTo(...at(k, wide));
      q.closePath();
    };
    // The ones on top are in the light.
    const high = 0.1 + 0.5 * ((y - py) / h) + r() * 0.3;
    card(q, curl, mix(c.body, i % 7 ? c.th.haze : c.tint, Math.max(0.06, i % 7 ? high : high * 0.6)), 3, 0.2);
  }
}
