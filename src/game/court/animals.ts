import type { Kind } from "./minions";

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
  faces: [number, number, number][];
}

/** `corners` are x and y on the square, then x, y and z on the thing, then which step takes it from one to the other. */
export const sheetOf = (
  corners: readonly (readonly [number, number, number, number, number, number])[],
  faces: [number, number, number][]
): Sheet => ({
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

/** Both sides of something that is the same on both: given one half, corner for corner. */
type Corner = readonly [number, number, number, number, number, number];
type Face = [number, number, number];
const across = (half: readonly Corner[], y: boolean): Corner[] =>
  half.map(([a, b, c, d, e, k]) => (y ? [a, -b, c, -d, e, k] : [-a, b, -c, d, e, k]));
/** And its faces: the first `mid` corners are on the fold and belong to both halves, which have `n` more each. */
const both = (faces: readonly Face[], mid: number, n: number): Face[] => [
  ...faces,
  ...faces.map((f) => f.map((i) => (i < mid ? i : i + n)) as Face),
];

/** An aeroplane. Its nose is the middle of one side, folded in to a point twice over, with the flaps underneath. */
const DART: Sheet = (() => {
  const half: Corner[] = [
    [0.517, 0.2, 0.6, 0.2, 0, 0],
    [-1, 0.2, -0.82, 0.2, 0, 0],
    [-1, 0.828, -1.12, 1.12, 0, 0],
    [-1, 1, -0.95, 0.8, -0.05, 1],
    [0, 1, -0.41, 0.02, -0.05, 1],
    [0.586, 1, 0, 0.41, -0.03, 2],
    [1, 1, 0, 0, -0.03, 2],
  ];
  const faces: Face[] = [
    [0, 1, 3],
    [0, 3, 2],
    [2, 3, 4],
    [2, 4, 5],
    [2, 5, 6],
    [0, 2, 6],
    [0, 6, 7],
    [0, 7, 8],
  ];
  return sheetOf([[1, 0, 1, 0, 0, 0], [-1, 0, -0.72, 0, 0, 0], ...half, ...across(half, true)], both(faces, 2, 7));
})();

/** From in front: two bumps for its eyes, and back legs pleated like a squeezebox. */
const FROG: Sheet = (() => {
  const half: Corner[] = [
    [-1, -1, -0.56, -0.98, 0.1, 1],
    [-1, 0, -0.92, -0.18, 0.05, 2],
    [-1, 0.33, -1.42, 0.16, 0.12, 2],
    [-1, 0.66, -0.8, 0.44, 0.3, 2],
    [-1, 1, -1.38, 0.8, 0.2, 0],
    [-0.5, 1, -0.5, 0.8, 0.42, 0],
  ];
  const faces: Face[] = [
    [0, 1, 3],
    [0, 3, 4],
    [0, 4, 5],
    [0, 5, 6],
    [0, 6, 7],
    [0, 7, 8],
    [0, 8, 2],
  ];
  return sheetOf(
    [[0, 0, 0, 0.02, 0.75, 0], [0, -1, 0, -0.5, 0.35, 1], [0, 1, 0, 0.42, 0.4, 0], ...half, ...across(half, false)],
    both(faces, 3, 6)
  );
})();

/** Four cuts in from the corners, and every other point brought to the middle and pinned there. */
const PINWHEEL: Sheet = (() => {
  const corners: Corner[] = [[0, 0, 0, 0, 0.1, 0]];
  const faces: Face[] = [];
  for (let q = 0; q < 4; q++) {
    const [c, s] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ][q];
    const put = (x: number, y: number, bx: number, by: number, z: number, k: number) =>
      corners.push([x * c - y * s, x * s + y * c, bx * c - by * s, bx * s + by * c, z, k]);
    const i = corners.length;
    put(-0.5, -0.5, -0.46, -0.46, 0.2, q);
    put(-1, -1, -0.04, -0.02, 0.34, q);
    put(0, -1, 0.04, -0.94, 0.3, q);
    put(1, -1, 1, -1, -0.12, q);
    faces.push([i, i + 1, i + 2], [0, i, i + 2], [0, i + 2, i + 3]);
  }
  return sheetOf(corners, faces);
})();

/** The four corners of it are its head, its tail and its wings, the way they always are. */
const CRANE: Sheet = sheetOf(
  [
    [0, 0, 0, 0.44, 0.24, 0],
    [-1, -1, 1.32, -0.62, 0, 1],
    [-0.5, -1, 0.98, -0.98, 0.04, 1],
    [0, -1, 0.44, -0.06, 0.12, 2],
    [1, -1, -0.2, -1.2, 0.5, 0],
    [1, 0, -0.5, 0.02, 0.12, 2],
    [1, 1, -1.22, -0.7, 0, 3],
    [0, 1, -0.46, 0.2, -0.1, 3],
    [-1, 1, 0.1, -1.2, -0.5, 0],
    [-1, 0, 0.46, 0.16, -0.1, 2],
    [-1, -0.5, 0.86, -0.7, -0.04, 1],
    [1, -0.5, -0.6, -0.62, 0.4, 0],
    [-1, 0.5, 0.42, -0.62, -0.4, 0],
  ],
  [
    [1, 2, 10],
    [2, 3, 10],
    [3, 9, 10],
    [3, 0, 9],
    [3, 4, 0],
    [4, 11, 0],
    [11, 5, 0],
    [5, 6, 0],
    [6, 7, 0],
    [7, 8, 0],
    [8, 12, 0],
    [12, 9, 0],
  ]
);

/** A head, two hands to hold, and a skirt. */
const DOLL: Sheet = (() => {
  const half: Corner[] = [
    [-0.4, -1, -0.32, -0.92, 0.05, 2],
    [-0.6, -1, -0.24, -0.42, 0.05, 2],
    [-0.25, -0.55, -0.13, -0.5, 0.1, 2],
    [-1, -1, -1, -0.38, 0, 1],
    [-1, 0, -0.17, 0, 0.05, 1],
    [-1, 1, -0.68, 0.86, 0, 0],
  ];
  const faces: Face[] = [
    [0, 5, 3],
    [3, 5, 4],
    [6, 4, 7],
    [4, 5, 7],
    [5, 1, 7],
    [7, 1, 8],
    [1, 2, 8],
  ];
  return sheetOf(
    [[0, -1, 0, -1.22, 0.1, 2], [0, 0, 0, -0.02, 0.3, 1], [0, 1, 0, 0.74, 0.35, 0], ...half, ...across(half, false)],
    [[0, 5, 11], [5, 1, 11], ...both(faces, 3, 6)]
  );
})();

export const SHEETS: Record<Kind, Sheet> = { dart: DART, frog: FROG, pinwheel: PINWHEEL, crane: CRANE, dolls: DOLL };
