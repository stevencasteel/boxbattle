/** The outlines of his saw teeth, his glass blades and the plate they are fixed to, for `figure`, `saw` and `glass`. */

import { keptPath, tracePoints } from "./cutting";
import type { Figure } from "./figure";
import type { Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";

/** Round a saw's tooth. It leans the way he turns, and the side it leads with is the side that cuts. */
const steelTooth = (l: number, w: number): Pt[] => [
  [-16, -w * 0.6],
  [l * 0.42, -w * 0.2],
  [l, w * 0.3],
  [l * 0.34, w * 0.36],
  [l * 0.06, w * 0.46],
  [-16, w * 0.56],
];

/** The outline of his `i`th blade, whichever kind he has. */
export const bladeRim = (f: Figure, i: number): Path2D =>
  keptPath(`blade/${f.form.index}/${i}`, 0, (p) =>
    tracePoints(p, (f.form.material === "glass" ? glassBlade : steelTooth)(bladeLength(f, i), bladeWidth(f, i)))
  );

/** How long this one is, from where it is fixed. */
export const bladeLength = (f: Figure, i: number): number => (f.form.limbs[i].reach - f.form.limbs[i].root) * 100;

/** And how wide, at its widest. */
export const bladeWidth = (f: Figure, i: number): number => f.form.limbs[i].wide * 100;

/** A flake off something bigger: widest a third of the way up, and nothing about it straight. */
export const glassBlade = (l: number, w: number): Pt[] => [
  [-4, -5],
  [l * 0.34, -w * 0.5],
  [l * 0.62, -w * 0.3],
  [l, 0],
  [l * 0.66, w * 0.27],
  [l * 0.4, w * 0.49],
  [-4, 6],
];

/** Round the middle of him, without any of them. */
export function hubRim(f: Figure): Pt[] {
  const glass = f.form.material === "glass";
  const r = f.form.inner * 100;
  return pointsAround(glass ? 26 : 44, (i) => (glass ? r * 1.56 + wander(i * 3.7) * 12 + (i % 2) * 7 : r), f.spin);
}

/** `n` points round the middle, each as far out as `d` says. */
export const pointsAround = (n: number, d: (i: number) => number, a = 0): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => [Math.cos((i / n) * TAU + a) * d(i), Math.sin((i / n) * TAU + a) * d(i)]);
