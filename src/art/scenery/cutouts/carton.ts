/** The inside of a carton: walls going up, flaps, light along the seams, tape, and the shreds things are packed in. */

import { cut } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside, scale } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { BLACK } from "@/art/scenery/tones";
import { TAU, clamp } from "@/engine/math";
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
  const high = (u: number) => Math.sin(clamp(u) * Math.PI) * h * (0.72 + wander(u * 5 + x) * 0.2);
  const heap = () => {
    q.moveTo(x - 60, y + 260);
    for (let i = 0; i <= 24; i++) q.lineTo(x + (i / 24) * w, y - high(i / 24) * 0.8);
    q.lineTo(x + w + 60, y + 260);
    q.closePath();
  };
  card(q, heap, mix(c.body, c.dim, 0.6), 12);
  for (let i = 0; i < n; i++) {
    // The ones at the back first, and the ones on top last.
    const u = r();
    const up = (0.25 + r() * 0.75) * (0.4 + (0.6 * i) / n);
    const [px, py] = [x + u * w, y + 24 - up * high(u) * 1.1];
    // Each came through the machine a different length, and sprang back as much as it wanted to: some hardly at all.
    const long = 40 + r() ** 2 * 170;
    const curl = r() < 0.3 ? 0 : 12 + r() * 18;
    const [turns, a, from, wide] = [0.8 + long / 80, (r() - 0.5) * 1.5 + (r() < 0.5 ? Math.PI : 0), r() * TAU, 7 + r() * 6];
    const bend = (r() - 0.5) * long * 0.7;
    const at = (k: number): Pt => {
      const t = from + k * turns * TAU;
      const [ax, ay] = [(k - 0.5) * long + Math.cos(t) * curl, Math.sin(t) * curl * 0.8 + (k - 0.5) ** 2 * bend];
      return [px + ax * Math.cos(a) - ay * Math.sin(a), py + ax * Math.sin(a) + ay * Math.cos(a) + (k - 0.5) ** 2 * 24];
    };
    // A strip that turns edge on to you, and face on again, as it goes round.
    const strip = () => {
      const m = Math.round(8 + turns * 9);
      const side = (k: number, way: number): Pt => {
        const t = from + k * turns * TAU;
        const half = (curl ? wide * (0.32 + 0.68 * Math.abs(Math.sin(t * 0.5))) : wide) / 2;
        const [ax, ay] = at(k);
        return [ax + way * half * 0.5, ay + way * half];
      };
      for (let k = 0; k <= m; k++) q.lineTo(...side(k / m, -1));
      for (let k = m; k >= 0; k--) q.lineTo(...side(k / m, 1));
      q.closePath();
    };
    const light = 0.12 + 0.4 * up + r() ** 3 * 0.45;
    card(q, strip, mix(c.body, i % 6 ? c.th.haze : c.tint, light), 3, 0.2);
  }
}
