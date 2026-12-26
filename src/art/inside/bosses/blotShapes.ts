/**
 * What BLOT turns into. Each is only its right half, from the top of the fold down to the bottom of it; the left is the
 * same ink, pressed. They all have as many of everything as each other, so that any can run into any other.
 */

import { mirrored, through, type Knot } from "./outline";
import type { Pt } from "@/art/paper/pen";
import type { BlotShape } from "@/game/inside/bosses/poses";

/** Where the paper shows through: its middle, how far it goes each way, how it leans, and how square it is, 0 to 1. */
export type Gap = readonly [x: number, y: number, w: number, h: number, lean: number, square: number];
/** A red point: the middle of the foot of it, which way it goes, how long it is, and how wide. */
export type Spine = readonly [x: number, y: number, a: number, long: number, wide: number];

export interface Print {
  half: readonly Pt[];
  /** The first is the eye. */
  gaps: readonly Gap[];
  spines: readonly Spine[];
}

interface Drawing {
  knots: Knot[];
  gaps: Gap[];
  spines: Spine[];
}

const GAPS = 5;
const SPINES = 6;
/** How many points there are to a half. */
export const ROUND = 168;

const DRAWINGS: Record<BlotShape, Drawing> = {
  drop: {
    knots: [
      [0, -122, 1],
      [7, -98],
      [24, -62],
      [52, -20],
      [78, 26],
      [80, 64],
      [56, 94],
      [26, 106],
      [0, 108],
    ],
    gaps: [
      [28, 24, 13, 17, 0.1, 0],
      [58, 50, 4, 17, -0.25, 0],
      [12, 78, 3, 7, 0.9, 0],
      [8, -52, 2, 12, 0.2, 0],
      [0, 62, 0, 0, 0, 0],
    ],
    spines: [
      [80, 44, 0, 14, 16],
      [70, 82, 0.75, 16, 16],
      [44, 100, 1.2, 17, 16],
      [14, 107, 1.5, 19, 15],
      [70, 82, 0.75, 0, 0],
      [80, 44, 0, 0, 0],
    ],
  },
  moth: {
    knots: [
      [0, -50],
      [8, -56],
      [13, -76],
      [30, -104],
      [50, -116],
      [54, -108],
      [36, -96],
      [24, -74],
      [20, -52],
      [30, -50],
      [66, -78],
      [108, -100],
      [136, -98, 1],
      [128, -64],
      [118, -44],
      [110, -20],
      [92, 0],
      [74, 6, 1],
      [96, 22],
      [106, 48],
      [92, 74],
      [84, 108, 1],
      [68, 84],
      [46, 72],
      [26, 44],
      [17, 30],
      [17, 60],
      [11, 92],
      [0, 112],
    ],
    gaps: [
      [82, -52, 17, 14, -0.3, 0],
      [78, 44, 10, 13, -0.5, 0],
      [40, -34, 13, 3, -0.6, 0],
      [44, 26, 12, 3, 0.7, 0],
      [0, 4, 4, 12, 0, 0],
    ],
    spines: [
      [131, -92, -0.55, 24, 15],
      [126, -62, 0.15, 19, 14],
      [115, -36, 0.35, 17, 14],
      [101, -10, 0.7, 15, 13],
      [104, 52, 0.25, 16, 14],
      [84, 100, 1.35, 23, 13],
    ],
  },
  stag: {
    knots: [
      [0, -26],
      [10, -34],
      [17, -54],
      [18, -82],
      [12, -108],
      [20, -128, 1],
      [30, -100],
      [36, -80],
      [50, -92],
      [58, -118, 1],
      [66, -90],
      [58, -68],
      [76, -64],
      [92, -76],
      [98, -100, 1],
      [108, -72],
      [94, -50],
      [110, -46],
      [132, -58, 1],
      [118, -30],
      [88, -28],
      [56, -42],
      [34, -48],
      [29, -30],
      [50, -34],
      [86, -14, 1],
      [60, 2],
      [40, -4],
      [38, 18],
      [28, 46],
      [19, 70],
      [23, 88],
      [15, 106],
      [0, 112],
    ],
    gaps: [
      [23, 8, 9, 10, 0.5, 0],
      [9, 92, 4.5, 3, 0.7, 0],
      [60, -16, 12, 3, 0.25, 0],
      [8, 50, 2.2, 17, 0.1, 0],
      [0, -8, 5, 9, 0, 0],
    ],
    spines: [
      [19, -117, -1.65, 24, 13],
      [58, -107, -1.55, 24, 13],
      [100, -88, -1.45, 24, 13],
      [125, -50, -0.75, 24, 13],
      [60, -40, 1.2, 0, 0],
      [15, 100, 1.2, 0, 0],
    ],
  },
  skull: {
    knots: [
      [0, -104],
      [18, -112],
      [62, -106],
      [98, -74],
      [110, -30],
      [102, 4],
      [92, 20],
      [98, 40],
      [82, 58],
      [62, 58],
      [58, 72],
      [58, 92],
      [44, 100],
      [20, 96],
      [0, 98],
    ],
    gaps: [
      [49, -14, 28, 25, 0.3, 0.1],
      [7, 34, 5.5, 14, 0.42, 0],
      [80, 34, 8, 4, -0.5, 0],
      [20, 72, 2, 11, 0.04, 0.6],
      [40, 71, 2, 10, -0.06, 0.6],
    ],
    spines: [
      [8, 96, 1.57, 21, 13],
      [23, 95, 1.57, 25, 14],
      [38, 97, 1.5, 21, 13],
      [52, 95, 1.35, 16, 12],
      [106, -56, -0.4, 0, 0],
      [104, 0, 0.3, 0, 0],
    ],
  },
  dogs: {
    knots: [
      [0, -14],
      [18, -20],
      [38, -28],
      [48, -50],
      [46, -84],
      [50, -118, 1],
      [66, -92],
      [86, -88],
      [108, -78],
      [135, -68],
      [136, -52, 1],
      [112, -52],
      [86, -38, 1],
      [108, -30],
      [126, -20, 1],
      [108, -8],
      [90, -6],
      [90, 14],
      [100, 36],
      [100, 66],
      [102, 90],
      [122, 100],
      [116, 110],
      [84, 110],
      [82, 72],
      [72, 46],
      [56, 40],
      [46, 50],
      [50, 72],
      [42, 90],
      [58, 100],
      [52, 110],
      [24, 110],
      [26, 78],
      [14, 58],
      [0, 50],
    ],
    gaps: [
      [82, -66, 9, 7, 0.35, 0],
      [57, -92, 2.4, 11, 0.12, 0],
      [66, -8, 3, 20, -0.35, 0],
      [30, 8, 3, 15, 0.7, 0],
      [0, 14, 4, 15, 0, 0],
    ],
    spines: [
      [129, -53, 1.65, 17, 11],
      [115, -52, 1.8, 14, 10],
      [119, -23, -1.75, 14, 10],
      [105, -31, -1.6, 11, 9],
      [118, 104, 0.35, 14, 11],
      [55, 104, 0.35, 12, 10],
    ],
  },
  you: {
    knots: [
      [0, -90],
      [44, -91],
      [90, -92, 1],
      [92, -46],
      [89, 0],
      [92, 44],
      [90, 90, 1],
      [46, 92],
      [0, 89],
    ],
    gaps: [
      [29, -12, 11, 27, 0, 1],
      [70, -66, 2, 14, -0.78, 0],
      [60, 60, 3, 22, 0.78, 0],
      [74, 74, 2, 10, 0.78, 0],
      [0, 60, 0, 0, 0, 0],
    ],
    spines: [
      [91, -72, 0, 17, 19],
      [91, -44, 0, 17, 19],
      [90, -14, 0, 17, 19],
      [90, 15, 0, 17, 19],
      [91, 44, 0, 17, 19],
      [91, 72, 0, 17, 19],
    ],
  },
};

const made = new Map<BlotShape, Print>();

/** Worked out the first time that anybody asks. */
export function printOf(shape: BlotShape): Print {
  let p = made.get(shape);
  if (!p) made.set(shape, (p = build(DRAWINGS[shape])));
  return p;
}

function build(d: Drawing): Print {
  const all = through(mirrored(d.knots), 0, 0, 3);
  const foot = d.knots[d.knots.length - 1];
  const end = all.findIndex(([x], i) => i > 8 && x < -0.01);
  const right: Pt[] = [...all.slice(0, end).map(([x, y]): Pt => [Math.max(0, x), y]), [0, foot[1]]];
  // The same number of points to each, and as far apart as each other.
  const run = [0];
  for (let i = 1; i < right.length; i++) run.push(run[i - 1] + Math.hypot(right[i][0] - right[i - 1][0], right[i][1] - right[i - 1][1]));
  const long = run[run.length - 1];
  let at = 0;
  const half = Array.from({ length: ROUND }, (_, i): Pt => {
    const want = (i / (ROUND - 1)) * long;
    while (at < run.length - 2 && run[at + 1] < want) at++;
    const u = (want - run[at]) / (run[at + 1] - run[at] || 1);
    const [[x, y], [z, w]] = [right[at], right[at + 1]];
    return [x + (z - x) * u, y + (w - y) * u];
  });
  if (d.gaps.length !== GAPS || d.spines.length !== SPINES) throw new Error("A blot has lost some ink.");
  return { half, gaps: d.gaps, spines: d.spines };
}

const between = <T extends readonly number[]>(a: T, b: T, t: number): T => a.map((v, i) => v + (b[i] - v) * t) as unknown as T;

/** On the way from one to another. Ink runs: the top goes first, and the bottom has to catch up. */
export function running(from: BlotShape, to: BlotShape, t: number): Print {
  if (from === to || t <= 0) return printOf(from);
  if (t >= 1) return printOf(to);
  const [a, b] = [printOf(from), printOf(to)];
  const ease = (u: number) => {
    const k = Math.max(0, Math.min(1, t * 1.35 - u * 0.35));
    return k * k * (3 - 2 * k);
  };
  return {
    half: a.half.map((p, i) => between(p, b.half[i], ease(i / (ROUND - 1)))),
    gaps: a.gaps.map((p, i) => between(p, b.gaps[i], ease(0.3 + i * 0.1))),
    // Points draw in before they come out again somewhere else.
    spines: a.spines.map((p, i) => {
      const u = ease(i / SPINES);
      const [x, y, q, long, wide] = between(p, b.spines[i], u);
      const drawn = 1 - Math.sin(u * Math.PI) * 0.85;
      return [x, y, q, long * drawn, wide * drawn] as const;
    }),
  };
}
