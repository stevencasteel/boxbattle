/**
 * Sand on a ringing plate. It is shaken off wherever the plate moves and gathers along the lines where it keeps
 * still, so every note draws a figure of its own.
 *
 * Our plates are four times as long as they are deep. On one like that, four half-waves along is the very same pitch
 * as one across, and eight along the same as two across; so those can sound together, and what they draw is neither.
 */

/** Half-waves along a plate, and across it. */
type Wave = readonly [along: number, across: number];

/** From the lowest note up: bars, a zigzag, bars with a line through them, two rails, and a chain of diamonds. */
const FIGURES: readonly (readonly Wave[])[] = [
  [[4, 0]],
  [
    [4, 0],
    [0, 1],
  ],
  [[4, 1]],
  [[0, 2]],
  [
    [8, 0],
    [0, 2],
  ],
];

/** How far the plate moves at a place: `u` from 0 to 1 along it and `v` across. Nothing means sand. */
function moves(note: number, u: number, v: number): number {
  return FIGURES[note % FIGURES.length].reduce((sum, [m, n]) => sum + Math.cos(m * Math.PI * u) * Math.cos(n * Math.PI * v), 0);
}

/** About how far that place is from anywhere that keeps still, on a plate this long and this deep. */
export function fromStill(note: number, u: number, v: number, long: number, deep: number): number {
  const e = 1e-3;
  const f = moves(note, u, v);
  const slope = Math.hypot((moves(note, u + e, v) - f) / (e * long), (moves(note, u, v + e) - f) / (e * deep));
  return Math.abs(f) / Math.max(slope, 1e-3);
}
