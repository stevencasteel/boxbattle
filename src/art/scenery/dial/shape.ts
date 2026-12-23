/** The geometry of the dial round the sun: where his corners and yours are on it, and the one line that joins his. */

import type { Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { SUN } from "@/game/tuning";

/** How many corners he counts in. At home he counts in four, like you. */
export type Corners = 4 | 5 | 7 | 11;
/** You are always four. */
export const YOURS = 4;
/** The size the sun was, when he was at home. It goes away from him, and leaves this behind. */
export const RADIUS: number = SUN.near;
/** How far out the second line of the ring is, with the graduations between the two. */
export const RIM = 11;

/** Which corner his pen goes to next: the longest way round that comes back only when it has been to all of them. */
const HOP: Record<Corners, number> = { 4: 1, 5: 2, 7: 3, 11: 4 };

/** Once round is once through his cycle: 0 at the top, and going the way a clock does. */
export const angleOf = (cycle: number): number => cycle * TAU - Math.PI / 2;
/** A place on the dial, measured from the middle of it. */
export const at = (cycle: number, r = RADIUS): Pt => [Math.cos(angleOf(cycle)) * r, Math.sin(angleOf(cycle)) * r];

/** His star, corner by corner, without lifting the pen, and back to where it began. */
export const starOf = (n: Corners): Pt[] => Array.from({ length: n + 1 }, (_, i) => at(((i * HOP[n]) % n) / n));
/** The circle that every line of the star just touches. */
export const heartOf = (n: Corners): number => RADIUS * Math.cos((Math.PI * HOP[n]) / n);

/** How much of the ring is missing in the end: twelve fifths are seven octaves and this much of another. */
export const COMMA = 12 * Math.log2(3 / 2) - 7;
