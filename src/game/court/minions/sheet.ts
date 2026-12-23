/** Squares of paper, and what they can be folded into. Each kind of minion has one, and so does each little square it was. */

/** Across, down, and towards you. */
export type V3 = [number, number, number];

/**
 * A square of paper and what it has been made into. Every corner of every crease is somewhere on the square, -1
 * to 1, and somewhere else on the thing; and it gets from one to the other at one of a few steps, the way you
 * would do it with your hands. So folding it up, undoing it, and the creases it keeps are all this one list.
 */
export interface Sheet {
  flat: V3[];
  bent: V3[];
  step: number[];
  steps: number;
  faces: Face[];
}
/** x and y on the square, then x, y and z on the thing, then which step takes it from one to the other. */
export type Corner = readonly [number, number, number, number, number, number];
/** Three corners, by number. */
export type Face = [number, number, number];

export const sheetOf = (corners: readonly Corner[], faces: readonly Face[]): Sheet => ({
  flat: corners.map(([x, y]) => [x, y, 0]),
  bent: corners.map(([, , x, y, z]) => [x, y, z]),
  step: corners.map((c) => c[5]),
  steps: Math.max(...corners.map((c) => c[5])) + 1,
  // All of them the same way up while it is flat.
  faces: faces.map(([a, b, c]) =>
    (corners[b][0] - corners[a][0]) * (corners[c][1] - corners[a][1]) > (corners[b][1] - corners[a][1]) * (corners[c][0] - corners[a][0])
      ? [a, b, c]
      : [a, c, b]
  ),
});

/** Where each step of it begins, 0 to 1, and how long each takes: the next has begun before the last is done. */
export const stepAt = (s: Sheet, k: number): number => 0.14 + (k / s.steps) * 0.7;

/** One half of something that is the same on both sides, turned into the other: about its length, or across its width. */
export const mirrored = (half: readonly Corner[], lengthways: boolean): Corner[] =>
  half.map(([a, b, c, d, e, k]) => (lengthways ? [a, -b, c, -d, e, k] : [-a, b, -c, d, e, k]));
/** And the faces of both: the first `mid` corners are on the fold and belong to both halves, which have `n` more each. */
export const both = (faces: readonly Face[], mid: number, n: number): Face[] => [
  ...faces,
  ...faces.map((f) => f.map((i) => (i < mid ? i : i + n)) as Face),
];
