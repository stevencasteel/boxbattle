/**
 * What BLOT turns into. Each is only its right half, from the top of the fold down to the bottom of it; the left is the
 * same ink, pressed. They all have as many of everything as each other, so that any can run into any other.
 */

import { mirrored, through, type Knot } from "./outline";
import type { Pt } from "@/art/paper/pen";
import { turnTo } from "@/engine/math";
import type { BlotShape } from "@/game/inside/bosses/poses";

/** Where the paper shows through: its middle, how far it goes each way, how it leans, and how square it is, 0 to 1. */
export type Gap = readonly [x: number, y: number, w: number, h: number, lean: number, square: number];
/** A red point, as it is drawn: the middle of the foot of it, which way it goes, how long it is, and how wide. */
type Spine = readonly [x: number, y: number, a: number, long: number, wide: number];
/**
 * And as it is kept: how far round the outline it stands, how far it leans from straight out, how long it is, and how wide.
 * That way it is always on the edge of the ink, whatever the ink is doing.
 */
export type Thorn = readonly [at: number, lean: number, long: number, wide: number];

export interface Print {
  half: readonly Pt[];
  /** The first is the eye. */
  gaps: readonly Gap[];
  thorns: readonly Thorn[];
  /** Where along the edge the wet of it catches the light: from here to there. */
  shine: readonly [number, number];
}

interface Drawing {
  knots: Knot[];
  gaps: Gap[];
  spines: Spine[];
  shine: readonly [Pt, Pt];
}

const GAPS = 5;
/** How many points there are to a half. */
export const ROUND = 168;

const DRAWINGS: Record<BlotShape, Drawing> = {
  drop: {
    knots: [
      [0, -132, 1],
      [6, -104],
      [15, -78],
      [30, -54],
      [52, -50],
      [80, -64],
      [100, -72],
      [112, -62],
      [104, -48],
      [80, -36],
      [64, -16],
      [70, 2],
      [98, 8],
      [122, 18],
      [124, 34],
      [106, 40],
      [82, 32],
      [68, 44],
      [70, 62],
      [86, 80],
      [90, 98],
      [76, 104],
      [62, 90],
      [46, 74],
      [34, 82],
      [32, 104],
      [24, 118],
      [15, 106],
      [10, 108],
      [7, 126],
      [0, 136],
    ],
    gaps: [
      [27, 2, 14, 18, 0.1, 0],
      [50, 34, 3.4, 12, -0.5, 0],
      [16, 46, 3, 8, 0.5, 0],
      [9, -52, 1.8, 13, 0.16, 0],
      [0, 74, 2.6, 10, 0, 0],
    ],
    spines: [
      [110, -66, -0.35, 19, 15],
      [124, 26, 0.1, 20, 16],
      [86, 100, 0.95, 20, 15],
      [24, 117, 1.5, 19, 13],
    ],
    shine: [
      [9, -96],
      [28, -56],
    ],
  },
  // It has let go. Nothing on it is sharp, and its eyes have slid down with the rest of it.
  puddle: {
    knots: [
      [0, -52],
      [26, -58],
      [56, -53],
      [82, -34],
      [100, -14],
      [128, -4],
      [152, 10],
      [170, 28],
      [160, 41],
      [126, 44],
      [104, 39],
      [84, 45],
      [48, 43],
      [22, 47],
      [0, 44],
    ],
    gaps: [
      [41, -12, 16, 15, 0.35, 0],
      [108, 20, 9, 3.2, 0.3, 0],
      [16, 22, 3, 8, 0.5, 0],
      [70, 24, 5, 2.4, 0.1, 0],
      [0, -30, 1.8, 9, 0, 0],
    ],
    spines: [],
    shine: [
      [24, -57],
      [80, -36],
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
      [133, -96, -0.5, 25, 16],
      [119, -44, 0.3, 21, 16],
      [105, 50, 0.2, 21, 16],
      [83, 104, 1.35, 25, 15],
    ],
    shine: [
      [64, -77],
      [116, -101],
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
    ],
    shine: [
      [38, 16],
      [21, 66],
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
    ],
    shine: [
      [26, -111],
      [100, -68],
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
      [129, -53, 1.65, 19, 12],
      [115, -52, 1.8, 14, 10],
      [119, -23, -1.75, 14, 10],
      [105, -31, -1.6, 11, 9],
      [118, 104, 0.35, 14, 11],
      [55, 104, 0.35, 12, 10],
    ],
    shine: [
      [91, 8],
      [101, 72],
    ],
  },
  // Flat out: everything it has is out in front, or gone out behind.
  reach: {
    knots: [
      [0, -34],
      [36, -38],
      [76, -40],
      [102, -54],
      [104, -84, 1],
      [122, -76],
      [142, -70],
      [168, -56],
      [200, -44],
      [204, -30, 1],
      [176, -28],
      [156, -20, 1],
      [178, -10],
      [188, 2, 1],
      [164, 8],
      [140, 6],
      [148, 26],
      [176, 46],
      [202, 58],
      [200, 70],
      [170, 66],
      [130, 42],
      [98, 22],
      [58, 14],
      [40, 34],
      [24, 60],
      [8, 74],
      [0, 72],
    ],
    gaps: [
      [142, -46, 10, 7, 0.45, 0],
      [112, -62, 2.4, 9, 0.2, 0],
      [80, -14, 22, 3, 0.12, 0],
      [36, -8, 15, 3, -0.1, 0],
      [122, 14, 3, 12, -0.8, 0],
    ],
    spines: [
      [196, -30, 1.65, 19, 12],
      [178, -28, 1.7, 15, 11],
      [180, -8, -1.4, 14, 10],
      [164, -17, -1.3, 11, 9],
      [203, 64, 0.35, 13, 10],
    ],
    shine: [
      [28, -37],
      [92, -46],
    ],
  },
  // And gathered up again, with all of its feet in one place.
  gather: {
    knots: [
      [0, -26],
      [30, -46],
      [70, -56],
      [100, -62],
      [100, -92, 1],
      [120, -84],
      [140, -76],
      [166, -62],
      [196, -50],
      [200, -36, 1],
      [174, -34],
      [154, -26, 1],
      [174, -14],
      [182, -2, 1],
      [158, 4],
      [136, 2],
      [128, 24],
      [112, 48],
      [122, 68],
      [114, 77],
      [90, 74],
      [92, 44],
      [90, 20],
      [72, 18],
      [66, 42],
      [78, 64],
      [70, 76],
      [44, 72],
      [36, 44],
      [18, 26],
      [0, 26],
    ],
    gaps: [
      [138, -52, 10, 7, 0.45, 0],
      [108, -70, 2.4, 9, 0.2, 0],
      [78, -26, 22, 3, -0.1, 0],
      [32, -14, 13, 3, -0.4, 0],
      [104, 16, 3, 12, 0.3, 0],
    ],
    spines: [
      [192, -36, 1.65, 19, 12],
      [174, -34, 1.7, 15, 11],
      [176, -13, -1.4, 14, 10],
      [160, -23, -1.3, 11, 9],
      [121, 72, 0.5, 13, 10],
    ],
    shine: [
      [34, -47],
      [92, -61],
    ],
  },
  // The square, and the two marks. There is only one person that could be.
  you: {
    knots: [
      [0, -92],
      [44, -93],
      [92, -92, 1],
      [94, -46],
      [91, 0],
      [94, 46],
      [92, 92, 1],
      [46, 94],
      [0, 91],
    ],
    gaps: [
      [24, -8, 9, 25, 0, 1],
      [72, -60, 0, 0, -0.78, 0],
      [60, 60, 0, 0, 0.78, 0],
      [74, 74, 0, 0, 0.78, 0],
      [0, 60, 0, 0, 0, 0],
    ],
    spines: [
      [92, -56, 0, 23, 24],
      [91, 0, 0, 23, 24],
      [92, 56, 0, 23, 24],
    ],
    shine: [
      [22, -92],
      [78, -92],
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
  if (d.gaps.length !== GAPS) throw new Error("A blot has lost some ink.");
  const near = ([x, y]: Pt) => half.reduce((best, q, i) => (off(q, x, y) < off(half[best], x, y) ? i : best), 0);
  return {
    half,
    gaps: d.gaps,
    thorns: d.spines
      .map(([x, y, a, l, wide]): Thorn => {
        const i = near([x, y]);
        const [nx, ny] = outwards(half, i);
        return [i, Math.max(-LEAN, Math.min(LEAN, turnTo(Math.atan2(ny, nx), a))), l, wide];
      })
      .sort((p, q) => p[0] - q[0]),
    shine: [near(d.shine[0]), near(d.shine[1])],
  };
}

/** How far a point may lean from straight out of the ink. */
const LEAN = 0.6;
const off = ([u, v]: Pt, x: number, y: number) => Math.hypot(u - x, v - y);

/** Straight out of the ink, at this place on the edge of it. */
export function outwards(pts: readonly Pt[], i: number, over = 4): Pt {
  const at = Math.round(i);
  const [[ax, ay], [bx, by]] = [pts[Math.max(0, at - over)], pts[Math.min(pts.length - 1, at + over)]];
  const d = Math.hypot(bx - ax, by - ay) || 1;
  return [(by - ay) / d, (ax - bx) / d];
}

const between = <T extends readonly number[]>(a: T, b: T, t: number): T => a.map((v, i) => v + (b[i] - v) * t) as unknown as T;

/** Which of these becomes which of those, in the order that they stand in, so that none ever has to pass another. */
function pairs(a: readonly Thorn[], b: readonly Thorn[]): [Thorn, Thorn][] {
  const none = ([at, lean]: Thorn): Thorn => [at, lean, 0, 0];
  if (!a.length) return b.map((q) => [none(q), q]);
  if (!b.length) return a.map((q) => [q, none(q)]);
  const [[p, ...ps], [q, ...qs]] = [a, b];
  // One that has nothing to turn into goes back in where it stands, and a new one comes out where it will stand.
  const ways: [Thorn, Thorn][][] = [[[p, q], ...pairs(ps, qs)]];
  if (a.length > b.length) ways.push([[p, none(p)], ...pairs(ps, b)]);
  if (b.length > a.length) ways.push([[none(q), q], ...pairs(a, qs)]);
  const far = (w: [Thorn, Thorn][]) => w.reduce((sum, [u, v]) => sum + Math.abs(u[0] - v[0]), 0);
  return ways.reduce((best, w) => (far(w) < far(best) ? w : best));
}

const paired = new Map<string, [Thorn, Thorn][]>();
function pairsOf(from: BlotShape, to: BlotShape): [Thorn, Thorn][] {
  const key = `${from}/${to}`;
  let p = paired.get(key);
  if (!p) paired.set(key, (p = pairs(printOf(from).thorns, printOf(to).thorns)));
  return p;
}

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
    thorns: pairsOf(from, to).map(([p, q]) => between(p, q, ease((p[0] + q[0]) / 2 / ROUND))),
    shine: between(a.shine, b.shine, ease(0.3)),
  };
}
