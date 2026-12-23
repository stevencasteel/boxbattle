/** Hills, and what grows on them. */

import { box, cut, gouge } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { card, inside, gougeMarks, scale } from "./card";
import type { Rand, Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The line of the land. Joins up with itself at the edges. */
export function ridge(q: Ctx, r: Rand, c: Tones, y: number, amp: number, seed: number, lift = 18, strokes = 1): (x: number) => number {
  const f = (x: number) => {
    const a = (x / SIZE) * TAU;
    return y + Math.sin(a + seed) * amp * 0.55 + Math.sin(a * 2 + seed * 2.3) * amp * 0.32 + Math.sin(a * 5 + seed * 4.1) * amp * 0.1;
  };
  const trace = () => {
    q.moveTo(-60, SIZE + 80);
    for (let x = -60; x <= SIZE + 60; x += 14) q.lineTo(x, f(x) + wander(((x + SIZE) % SIZE) / 22 + seed * 11) * 2.6);
    q.lineTo(SIZE + 60, SIZE + 80);
    q.closePath();
  };
  card(q, trace, c.body, lift);
  inside(q, trace, () => {
    // Ploughed: furrows that follow the hill down.
    for (let k = 0; k < 9 * strokes; k++) {
      const down = 10 + k * (13 + k * 2.2);
      q.fillStyle = css(k % 3 ? c.dim : c.lit, 0.44 - k * 0.022);
      q.beginPath();
      for (let x = -40 + r() * 60; x < SIZE + 40; x += 40 + r() * 70)
        gouge(q, x, f(x) + down, Math.atan2(f(x + 30) - f(x), 30), 30 + r() * 54, 2.6 + r() * 1.6, 2);
      q.fill();
    }
  });
  return f;
}

/** Clipped into a box, as trees are where he comes from. */
export function tree(q: Ctx, r: Rand, c: Tones, x: number, y: number, s: number): void {
  card(
    q,
    () =>
      cut(
        q,
        [
          [x - s * 0.05, y],
          [x - s * 0.03, y - s],
          [x + s * 0.03, y - s],
          [x + s * 0.06, y],
        ],
        1.5,
        x
      ),
    c.dim,
    4
  );
  const crown = () => cut(q, box(x - s * 0.33, y - s * 1.4, s * 0.66, s * 0.74), s * 0.014, x * 0.3, 14);
  card(q, crown, c.body, 10);
  inside(q, crown, () => {
    gougeMarks(q, r, [x - s * 0.5, y - s * 1.6, s * 0.55, s], s / 3, c.lit, 0.6, () => -0.9, s * 0.16, 2.4);
    gougeMarks(q, r, [x, y - s * 1.4, s * 0.5, s], s / 3, c.dim, 0.5, () => -0.9, s * 0.18, 2.6);
  });
}

/** Grass, close to, along the bottom. */
export function reeds(q: Ctx, r: Rand, c: Tones, x0: number, x1: number, y: number, tall: number): void {
  for (let x = x0; x < x1; x += 7 + r() * 9) {
    q.fillStyle = css(mix(c.body, r() < 0.3 ? c.lit : c.dim, r() * 0.5));
    q.beginPath();
    gouge(q, x, y + 10, -Math.PI / 2 + (r() - 0.5) * 0.6, tall * (0.45 + r() * 0.75), 3 + r() * 3, (r() - 0.5) * 34);
    q.fill();
  }
}

/** Leaves on a hanging stem. */
export function vine(q: Ctx, r: Rand, c: Tones, x: number, y: number, len: number, s: number): void {
  const at = (t: number): Pt => [x + Math.sin(t * 3 + x) * 16 * t, y + t * len];
  q.strokeStyle = css(c.body);
  q.lineWidth = 4;
  q.beginPath();
  for (let i = 0; i <= 12; i++) q.lineTo(...at(i / 12));
  q.stroke();
  const n = Math.round(len / 24);
  for (let i = 1; i <= n; i++) {
    const [lx, ly] = at(i / n);
    const a = (i % 2 ? 0.5 : Math.PI - 0.5) + (r() - 0.5) * 0.5;
    q.fillStyle = css(i % 3 ? c.body : mix(c.body, c.lit, 0.35));
    q.beginPath();
    gouge(q, lx, ly, a, s * (0.8 + r() * 0.5), s * 0.42, 3);
    q.fill();
  }
}

/** A thorny arm, curling in on itself. Never red, so never dangerous. */
export function briar(q: Ctx, r: Rand, c: Tones, x: number, y: number, a: number, len: number, wide: number, curl: number): void {
  const pts: Pt[] = [];
  let [px, py, pa] = [x, y, a];
  const n = 46;
  for (let i = 0; i <= n; i++) {
    pts.push([px, py]);
    pa += (curl * (0.3 + (i / n) * 1.9)) / n;
    px += (Math.cos(pa) * len) / n;
    py += (Math.sin(pa) * len) / n;
  }
  const w = (i: number) => wide * (1 - i / n) ** 0.7 * 0.5 + 1.2;
  const side = (i: number): Pt => {
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    return [-(by - ay) / d, (bx - ax) / d];
  };
  const trace = () => {
    for (let i = 0; i <= n; i++) {
      const [nx, ny] = side(i);
      const thorn = i % 5 === 2 && i < n - 4 ? wide * 0.62 * (1 - i / n) + 7 : 0;
      q.lineTo(pts[i][0] + nx * (w(i) + thorn), pts[i][1] + ny * (w(i) + thorn));
    }
    for (let i = n; i >= 0; i--) {
      const [nx, ny] = side(i);
      const thorn = i % 5 === 0 && i > 2 && i < n - 4 ? wide * 0.62 * (1 - i / n) + 7 : 0;
      q.lineTo(pts[i][0] - nx * (w(i) + thorn), pts[i][1] - ny * (w(i) + thorn));
    }
    q.closePath();
  };
  q.save();
  q.shadowColor = "rgb(0 0 0 / 0.4)";
  q.shadowBlur = 14 * scale;
  q.shadowOffsetX = 6 * scale;
  q.shadowOffsetY = 10 * scale;
  q.beginPath();
  trace();
  q.fillStyle = css(c.body);
  q.fill();
  q.restore();
  q.beginPath();
  trace();
  inkOver(q, "worn", 0.3);
  // A lit edge down one side of it.
  q.fillStyle = css(c.lit, 0.6);
  q.beginPath();
  for (let i = 1; i < n - 3; i += 3) {
    const [nx, ny] = side(i);
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 2];
    const up = ny * -0.7 + nx * -0.7 > 0 ? 1 : -1;
    gouge(
      q,
      ax + nx * w(i) * 0.5 * up,
      ay + ny * w(i) * 0.5 * up,
      Math.atan2(by - ay, bx - ax),
      (len / n) * 2.6 * (0.8 + r() * 0.4),
      1.8,
      0
    );
  }
  q.fill();
}
