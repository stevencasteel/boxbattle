/**
 * Sand on a ringing plate. It is shaken off wherever the plate moves and gathers along the lines where it keeps
 * still, so every note draws a figure of its own.
 *
 * Our plates are four times as long as they are deep. On one like that two quite different ways of ringing have
 * the very same pitch whenever their numbers make a right triangle: five waves along is the same note as three
 * along and one across, because 3² + 4² = 5². Sounded together they lean on each other, and `lean` is how much.
 */
const PAIRS = [
  { one: [5, 0], other: [3, 1] },
  { one: [10, 0], other: [6, 2] },
  { one: [7, 1], other: [1, 2] },
  { one: [13, 0], other: [5, 3] },
  { one: [9, 1], other: [9, 1] },
] as const;

/** How far the plate moves at a place: `u` from 0 to 1 along it and `v` across. Nothing means sand. */
export function ringing(note: number, lean: number, u: number, v: number): number {
  const { one, other } = PAIRS[note % PAIRS.length];
  const wave = ([m, n]: readonly [number, number]) => Math.cos(m * Math.PI * u) * Math.cos(n * Math.PI * v);
  return Math.cos(lean) * wave(one) + Math.sin(lean) * wave(other);
}
