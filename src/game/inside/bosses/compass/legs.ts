import type { Spot } from "../../room";
import type { CompassPose } from "../poses";

/** The sums for a pair of compasses: where her hinge is and which way her legs go, from where her points have to be. */

/** From the hinge to either point, when it is straight. */
export const LEG = 230;
/** The middle of her head, over the hinge. */
export const HEAD = 58;
const DOWN = Math.PI / 2;

/** How she is standing: where the hinge is, which way each leg goes from it, and which way up the rest of her is. */
export interface Stance extends Spot {
  needle: number;
  pencil: number;
  tilt: number;
}

export const round = (c: Spot, a: number, r: number): Spot => ({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r });
const towards = (a: Spot, b: Spot): number => Math.atan2(b.y - a.y, b.x - a.x);

/** With one point here and the other there, and the hinge over both. */
export function feet(needle: Spot, pencil: Spot): Stance {
  const [dx, dy] = [pencil.x - needle.x, pencil.y - needle.y];
  const d = Math.min(LEG * 1.98, Math.hypot(dx, dy));
  // Both of them in the same place: straight up over it.
  if (d < 1) return onToe(needle.x, needle.y, DOWN);
  const up = Math.sqrt(LEG ** 2 - (d / 2) ** 2);
  // Whichever way over them is up.
  const s = dx < 0 ? -1 : 1;
  const hinge = { x: (needle.x + pencil.x) / 2 + (dy / d) * up * s, y: (needle.y + pencil.y) / 2 - (dx / d) * up * s };
  return { ...hinge, needle: towards(hinge, needle), pencil: towards(hinge, pencil), tilt: 0 };
}

/**
 * Round her needle, which is in the page at `c`, with the pencil `r` away from it in the direction `a`. The hinge comes along
 * behind, if she is going `way`; and her head is always on the outside.
 */
export function about(c: Spot, r: number, a: number, way: number): Stance {
  const hinge = round(c, a - way * Math.acos(Math.min(1, r / (2 * LEG))), LEG);
  const tip = round(c, a, r);
  const out = towards({ x: (c.x + tip.x) / 2, y: (c.y + tip.y) / 2 }, hinge);
  return { ...hinge, needle: towards(hinge, c), pencil: towards(hinge, tip), tilt: out + DOWN };
}

/** Which way the pencil has to be for her to be standing straight up over her needle. */
export const upright = (r: number, way: number): number => -DOWN + way * Math.acos(Math.min(1, r / (2 * LEG)));

/** On the needle alone, with the other leg out that way. */
export const onToe = (x: number, y: number, pencil: number): Stance => ({ x, y: y - LEG, needle: DOWN, pencil, tilt: 0 });

export const headOf = (p: Pick<CompassPose, "x" | "y" | "tilt">): Spot => ({
  x: p.x + Math.sin(p.tilt) * HEAD,
  y: p.y - Math.cos(p.tilt) * HEAD,
});

/**
 * What there is of her skirt, when she spins: how far below the hinge each tier of it is, how far out it goes to either side, and
 * half of how deep it is.
 */
export const SKIRT = [
  { down: 176, out: 150, r: 32 },
  { down: 114, out: 84, r: 32 },
  { down: 60, out: 40, r: 27 },
] as const;
