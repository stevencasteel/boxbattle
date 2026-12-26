/** Outlines that bend: a few points to go through, and a knife that goes through them and never quite straight. */

import type { Pt } from "@/art/paper/pen";
import { wander } from "@/engine/noise";

/** Somewhere to go through. With a 1 after it, it is a corner. */
export type Knot = readonly [number, number, 1?];

/** The same outline, always clockwise, so that pieces laid over one another add up and never cancel out. */
export function clockwise(pts: Pt[]): Pt[] {
  let area = 0;
  pts.forEach(([x, y], i) => {
    const [u, v] = pts[(i + 1) % pts.length];
    area += x * v - u * y;
  });
  return area < 0 ? pts.reverse() : pts;
}

/** All the way round, through each of them, and back. */
export function through(knots: readonly Knot[], amp: number, seed: number, step = 9): Pt[] {
  const n = knots.length;
  const out: Pt[] = [];
  let d = seed * 7.3;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [knots[(i + n - 1) % n], knots[i], knots[(i + 1) % n], knots[(i + 2) % n]];
    const run = [p2[0] - p1[0], p2[1] - p1[1]];
    const from = p1[2] ? run : [(p2[0] - p0[0]) / 2, (p2[1] - p0[1]) / 2];
    const to = p2[2] ? run : [(p3[0] - p1[0]) / 2, (p3[1] - p1[1]) / 2];
    const len = Math.hypot(run[0], run[1]);
    const k = Math.max(1, Math.round(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const [t2, t3] = [t * t, t * t * t];
      const at = (c: 0 | 1) => p1[c] * (2 * t3 - 3 * t2 + 1) + from[c] * (t3 - 2 * t2 + t) + p2[c] * (3 * t2 - 2 * t3) + to[c] * (t3 - t2);
      // A corner is where it was put.
      const o = j ? wander(d + (t * len) / 22) * amp : 0;
      out.push([at(0) - (run[1] / (len || 1)) * o, at(1) + (run[0] / (len || 1)) * o]);
    }
    d += len / 22 + 3.1;
  }
  return clockwise(out);
}

/** The same on both sides of `x = 0`: given the right half, from the top down. */
export const mirrored = (half: readonly Knot[]): Knot[] => [
  ...half,
  ...[...half]
    .reverse()
    .filter(([x]) => Math.abs(x) > 0.01)
    .map(([x, y, hard]): Knot => [-x, y, hard]),
];
