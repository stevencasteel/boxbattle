import { TAU } from "@/engine/math";
import { hex, type RGB } from "@/game/palette";

/**
 * The king, six times over. He starts as a square with one silly point taped on it, and every fight tears
 * something out of him that he covers with something longer. All of it is measured in his own radius.
 */

/** What he has made himself out of. */
export type Material = "card" | "paint" | "tin" | "steel" | "creep" | "glass";

/**
 * How he carries himself. `tip`: upright, rocking from corner to corner. `lop`: pulled round by his heavy side,
 * and up again slowly. `roll`: goes round as far as he has gone along. `turn`: steadily, like a machine.
 * `still`: hardly at all.
 */
export type Carry = "tip" | "lop" | "roll" | "turn" | "still";

export interface LimbShape {
  /** Which way it points when he is the right way up. */
  readonly a: number;
  /** Where it is fixed on, and where it ends. */
  readonly root: number;
  readonly reach: number;
  /** All the way across, where it is widest. */
  readonly wide: number;
  /** How far over to one side it was put on. */
  readonly lean: number;
  /** Not a thing stuck on him, but a corner of this one of his sheets. */
  readonly sheet?: number;
}

/** One big square sheet: which limb is at each of its corners, and null where the corner has gone. */
export interface SheetShape {
  readonly a: number;
  readonly corners: readonly (number | null)[];
}

/** How firmly his points are fixed on: what pulls them straight, what stops them, and how far they trail. */
export interface Fixing {
  readonly pull: number;
  readonly damp: number;
  readonly drag: number;
}

export interface Form {
  readonly index: number;
  readonly material: Material;
  readonly carry: Carry;
  /** Radians a second, when nothing in particular is turning him. */
  readonly idle: number;
  readonly limbs: readonly LimbShape[];
  readonly sheets: readonly SheetShape[];
  /** How much of each edge he has made sharp, and so red, from the tip back: 0 to 1. All of it only at the very end. */
  readonly sharp: number;
  /** Radius of the solid part of him, not counting any sheets. */
  readonly inner: number;
  readonly fixing: Fixing;
  /** What comes off him when he is hit. */
  readonly bits: readonly RGB[];
}

const UP = -Math.PI / 2;
const QUARTER = Math.PI / 2;

/** The first one he ever made. It is always the last of his limbs, on with the same tape, and always a little late. */
export const LATE: Fixing = { pull: 62, damp: 4.6, drag: 1.9 };
const CROOKED: LimbShape = { a: UP + 0.36, root: 0.86, reach: 1.46, wide: 0.54, lean: -0.06 };

const corner = (a: number, reach: number, sheet: number): LimbShape => ({ a, root: 0.7, reach, wide: 0.5, lean: 0, sheet });
const point = (a: number, root: number, reach: number, wide: number, lean = 0): LimbShape => ({ a, root, reach, wide, lean });

/** Ten of them, and the crooked one where the eleventh would be. */
const ring = (
  root: number,
  wide: number,
  lean: number,
  reach: (i: number) => number,
  off: (i: number) => number = () => 0
): LimbShape[] => [
  ...Array.from({ length: 10 }, (_, i) => point(CROOKED.a + ((i + 1) / 11) * TAU + off(i), root, reach(i), wide, lean)),
  { ...CROOKED, root: 0.88, reach: 1.48 },
];

const CARD_BITS = [hex("#b5573b"), hex("#d59a6c"), hex("#eadbb4")];

export const FORMS: readonly Form[] = [
  {
    index: 0,
    material: "card",
    carry: "tip",
    idle: 0,
    // Cut by eye.
    limbs: [corner(-2.37, 1.19, 0), corner(-0.83, 1.26, 0), corner(0.75, 1.19, 0), corner(2.33, 1.26, 0), CROOKED],
    sheets: [{ a: 0, corners: [0, 1, 2, 3] }],
    sharp: 0.45,
    inner: 0.8,
    fixing: { pull: 170, damp: 9, drag: 0.35 },
    bits: CARD_BITS,
  },
  {
    index: 1,
    material: "paint",
    carry: "lop",
    idle: 0.7,
    limbs: [
      corner(-2.33, 1.13, 0),
      corner(-0.8, 1.17, 0),
      corner(0.77, 1.13, 0),
      corner(2.38, 1.17, 0),
      point(0.14, 0.74, 1.5, 1.12, 0.06),
      point(2.95, 0.78, 1.3, 0.56, -0.2),
      CROOKED,
    ],
    sheets: [{ a: 0, corners: [0, 1, 2, 3] }],
    sharp: 0.42,
    inner: 0.78,
    fixing: { pull: 170, damp: 8, drag: 1 },
    bits: [hex("#c4472f"), hex("#8b4263"), hex("#d79aa0"), hex("#eadbb4")],
  },
  {
    index: 2,
    material: "tin",
    carry: "roll",
    idle: 0.3,
    // Two squares, one across the other. One corner of the second tore off, and he taped the old point over the next.
    limbs: [
      corner(-2.33, 1.17, 0),
      corner(-0.8, 1.2, 0),
      corner(0.77, 1.17, 0),
      corner(2.38, 1.2, 0),
      corner(0.02, 1.3, 1),
      corner(1.63, 1.27, 1),
      CROOKED,
    ],
    sheets: [
      { a: 0, corners: [0, 1, 2, 3] },
      { a: 0.8, corners: [null, 4, 5, null] },
    ],
    sharp: 0.4,
    inner: 0.8,
    fixing: { pull: 230, damp: 10, drag: 0.6 },
    bits: [hex("#a4a9b6"), hex("#6d6c80"), hex("#b5573b"), hex("#dfe2e8")],
  },
  {
    index: 3,
    material: "steel",
    carry: "turn",
    idle: 0.75,
    limbs: ring(0.84, 0.52, 0, () => 1.3),
    sheets: [],
    sharp: 0.36,
    inner: 0.92,
    fixing: { pull: 520, damp: 16, drag: 0.25 },
    bits: [hex("#c6cddb"), hex("#767e95"), hex("#f2433f")],
  },
  {
    index: 4,
    material: "creep",
    carry: "turn",
    idle: 0.5,
    limbs: ring(
      0.72,
      0.48,
      0,
      (i) => [1.47, 1.29, 1.41, 1.5, 1.27, 1.45, 1.33, 1.5, 1.29, 1.43][i],
      (i) => [0.03, -0.05, 0.04, -0.02, 0.05, -0.04, 0.02, 0.04, -0.05, 0.02][i]
    ),
    sheets: [],
    sharp: 0.5,
    inner: 0.84,
    fixing: { pull: 520, damp: 16, drag: 0.25 },
    bits: [hex("#2b3050"), hex("#8f99b8"), hex("#c6cddb"), hex("#f2433f")],
  },
  {
    index: 5,
    material: "glass",
    carry: "still",
    idle: 0.07,
    limbs: ring(0.36, 0.47, 0, () => 1.44),
    sheets: [],
    sharp: 1,
    inner: 0.5,
    fixing: { pull: 620, damp: 20, drag: 0.15 },
    bits: [hex("#14131f"), hex("#3a3f60"), hex("#c9d4f5"), hex("#f2433f")],
  },
];

/** Where the corners of one of his sheets are when nothing is moving; going round from the top left. */
export const cornerAt = (s: SheetShape, j: number): number => s.a - Math.PI * 0.75 + j * QUARTER;

/** The outside of him in fight `index`, for signs and shadows: how far out it is, `n` ways round, 1 at the farthest. */
export function outline(index: number, n = 132): [number, number][] {
  const f = FORMS[index];
  const edges: [number, number, number, number][] = [];
  const add = (pts: readonly (readonly [number, number])[]) =>
    pts.forEach(([x, y], i) => {
      const [u, v] = pts[(i + 1) % pts.length];
      edges.push([x, y, u, v]);
    });
  const at = (a: number, d: number): [number, number] => [Math.cos(a) * d, Math.sin(a) * d];
  for (const s of f.sheets)
    add(
      s.corners.flatMap((l, j): [number, number][] =>
        l === null ? [-0.3, 0.3].map((o) => at(cornerAt(s, j) + o, 0.94)) : [at(f.limbs[l].a, f.limbs[l].reach)]
      )
    );
  if (!f.sheets.length) add(Array.from({ length: 44 }, (_, i) => at((i / 44) * TAU, Math.max(0.7, f.inner))));
  for (const l of f.limbs) {
    if (l.sheet !== undefined) continue;
    const [x, y] = at(l.a, l.root);
    const [c, s] = at(l.a + l.lean, 1);
    const w = l.wide / 2;
    const waist = f.material === "glass" && l.root < 0.5 ? 0.42 : 0;
    add([
      [x + s * w + c * waist, y - c * w + s * waist],
      [x + c * (l.reach - l.root), y + s * (l.reach - l.root)],
      [x - s * w + c * waist, y + c * w + s * waist],
      [x * 0.4, y * 0.4],
    ]);
  }
  /** As far as you can go that way before you are off him. */
  const far = (a: number): number => {
    const [c, s] = [Math.cos(a), Math.sin(a)];
    let best = 0;
    for (const [x, y, u, v] of edges) {
      const [dx, dy] = [u - x, v - y];
      const d = c * dy - s * dx;
      if (Math.abs(d) < 1e-6) continue;
      const k = (x * dy - y * dx) / d;
      const t = (x * s - y * c) / d;
      if (k > best && t >= -1e-6 && t <= 1 + 1e-6) best = k;
    }
    return best;
  };
  // Every tip exactly, and the rest evenly.
  const ways = [
    ...Array.from({ length: n }, (_, i) => (i / n) * TAU - Math.PI),
    ...edges.flatMap(([x, y]) => [Math.atan2(y, x) - 1e-4, Math.atan2(y, x), Math.atan2(y, x) + 1e-4]),
  ].sort((a, b) => a - b);
  return ways.map((a) => at(a, far(a)));
}
