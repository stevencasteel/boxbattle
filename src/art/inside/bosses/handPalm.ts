/**
 * The palm of THE HAND, and the back of it: two plates of folded paper with a side as thick as a book between them, a slit that
 * something looks out of, and what comes up out of the knuckles when it is a fist.
 */

import { gaze } from "./gaze";
import { KNUCKLES, seen, type Finger, type V3 } from "./handBones";
import { flatten, sawn, sewn, spotOn, stitched, takes, turned, WORN, type Paper } from "./handParts";
import { HOLE } from "./materials";
import { clockwise, rimOf, through, type Knot } from "./outline";
import { crease, lookFrom, type Piece } from "./puppet";
import { splayed } from "./trim";
import { fillPoints, tracePoints } from "@/art/king/cutting";
import { tape } from "@/art/king/fastenings";
import { inkOver } from "@/art/paper/ink";
import { cutline } from "../cutline";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import type { HandPose } from "@/game/inside/bosses/poses";
import { BLOOD, BONE, INK, RED, css, mix, type Theme } from "@/game/palette";

/** How thick it is, from the middle; how much of that is straight up and down, before it is bevelled; and what is left flat. */
const DEEP = 40;
const SIDE = 0.45;
const FLAT = [0.9, 0.945] as const;

/** The back of it, from the wrist round by the thumb. */
const PALM: Knot[] = [
  [-62, 146, 1],
  [-80, 84],
  [-108, 44],
  [-112, 0],
  [-106, -54],
  [-109, -98],
  [-82, -128],
  [-52, -122],
  [-25, -142],
  [4, -127],
  [32, -132],
  [58, -110],
  [84, -104],
  [109, -80],
  [112, -20],
  [98, 50],
  [66, 146, 1],
];
/** All the way round it, finely for the flat of it, and in long straight folds for the side. */
const FINE = through(PALM, 1, 3, 12);
const FOLDS = through(PALM, 0, 3, 30);

/** Where the slit is that it looks out of. Low, so that a fist doesn't cover it. */
const SLIT: Pt = [0, 56];

/** Which of its two faces you are looking at, and how much of that: 1 is the whole of the back of it, and -1 the whole of the palm. */
export const showing = (p: HandPose): number => Math.cos(clamp(p.palm) * Math.PI);

/** The side of it, all round, and the bevel up to whichever face is towards you. The fingers go in over this, and under the face. */
export function sides(p: HandPose, s: Paper, at: DOMMatrix): Piece {
  const near = showing(p) >= 0 ? 1 : -1;
  const mid = DEEP * SIDE;
  const n = FOLDS.length;
  const ring = (z: number) => clockwise(FOLDS.map(([x, y]) => spotOn(p, x, y, z)));
  const walls = FOLDS.map(([x, y], i) => {
    const [u, v] = FOLDS[(i + 1) % n];
    return { a: [x, y] as Pt, b: [u, v] as Pt, out: [v - y, x - u] as Pt };
  });
  const wall = ({ a, b }: (typeof walls)[number]): Pt[] => [
    spotOn(p, ...a, mid),
    spotOn(p, ...b, mid),
    spotOn(p, ...b, -mid),
    spotOn(p, ...a, -mid),
  ];
  // Turned on its edge, it is still as thick as it is.
  const edgeOn = Math.abs(showing(p)) < 0.995;
  const rim = rimOf(ring(mid), ring(-mid), ...(edgeOn ? walls.map((w) => clockwise(wall(w))) : []));
  return {
    rim,
    at,
    paint: (ctx) => {
      ctx.fillStyle = css(mix(s.lo, s.base, 0.3));
      ctx.fill(rim.path);
      ctx.strokeStyle = css(mix(s.lo, INK, 0.5));
      ctx.lineWidth = 3;
      ctx.stroke(rim.path);
      const seam: [Pt, Pt][] = [];
      for (const w of walls) {
        const long = Math.hypot(...w.out) || 1;
        const [nx, ny] = [w.out[0] / long, w.out[1] / long];
        const straight = turned(p, [nx, ny, 0]);
        if (straight[2] > 0.02) {
          fillPoints(ctx, wall(w), css(takes(s, straight)));
          seam.push([spotOn(p, ...w.a, 0), spotOn(p, ...w.b, 0)]);
        }
        const [k, q] = FLAT;
        const up = turned(p, [nx * 0.75, ny * 0.75, 0.66 * near]);
        if (up[2] > 0)
          fillPoints(
            ctx,
            [
              spotOn(p, ...w.a, mid * near),
              spotOn(p, ...w.b, mid * near),
              spotOn(p, w.b[0] * k, w.b[1] * q, DEEP * near),
              spotOn(p, w.a[0] * k, w.a[1] * q, DEEP * near),
            ],
            css(takes(s, up))
          );
      }
      // It is sewn up all the way round the side.
      if (p.side !== "back") sewn(ctx, seam, s);
    },
  };
}

/** Whichever face is towards you. Edge on, there is nothing of it left. */
export function plate(p: HandPose, s: Paper, at: DOMMatrix, fingers: readonly Finger[]): Piece {
  const much = showing(p);
  const z = much >= 0 ? DEEP : -DEEP;
  const face = clockwise(FINE.map(([x, y]) => spotOn(p, x * FLAT[0], y * FLAT[1], z)));
  const rim = rimOf(face);
  return {
    rim,
    at,
    inside: true,
    worn: WORN,
    paint: (ctx) => {
      ctx.save();
      // The fingers are in the shade of it, where they go in.
      ctx.translate(-2, -6);
      ctx.fillStyle = css(INK, 0.26);
      ctx.fill(rim.path);
      ctx.restore();
      ctx.strokeStyle = css(mix(s.lo, INK, 0.5));
      ctx.lineWidth = 2.4;
      ctx.stroke(rim.path);
      ctx.save();
      ctx.clip(rim.path);
      (much >= 0 ? knuckleSide : palmSide)(ctx, p, s, z);
      ctx.restore();
      if (p.side === "back" && Math.abs(much) > 0.3)
        for (const f of fingers.slice(1)) splayed(ctx, f[0].at[0], f[0].at[1] + 34, 10, [-0.7, -0.7], f[0].at[0] * 0.02);
    },
  };
}

/** How high they stand in an open hand, and how much higher in a fist; and how much of the top of that is red. */
const FOLDED = 15;
const RISES = 128;
const BITES = 74;

/**
 * A fold over each knuckle. As the hand closes they stand up, and by the time that it is a fist they are the front of it: four
 * great points, and red as far down as they are sharp.
 */
export function peaks(p: HandPose, s: Paper, at: DOMMatrix): Piece[] {
  const sharp = p.sharp ?? 1;
  return KNUCKLES.map(([x, y], i): Piece => {
    const c = clamp((p.fingers[i + 1] - 0.3) / 0.62);
    const rise = c * c * (3 - 2 * c) * lerp(0.12, 1, sharp);
    const big = i === 3 ? 0.84 : i === 1 ? 1.08 : 1;
    const high = (FOLDED + RISES * rise) * big;
    const w = (20 + 10 * rise) * big;
    const z = DEEP * 0.86;
    const on = (u: number, v: number, up: number) => spotOn(p, x * 0.94 + u, y + v, z + up);
    const tip = on(x * 0.06, 12 - high, 6 + 12 * rise);
    const [left, right, tail] = [on(-w, 20, 0), on(w, 20, 0), on(0, 34 + 26 * rise, 2)];
    // Red from the top down, so that there is none until it is high enough to hurt.
    const red = clamp((Math.min(BITES, high - 34) / high) * sharp);
    const part = (q: Pt, k: number): Pt => [lerp(tip[0], q[0], k), lerp(tip[1], q[1], k)];
    const [l, r] = [part(left, red), part(right, red)];
    // Away from the hand on both sides, whichever way round that is.
    const way = Math.sign((right[0] - left[0]) * (tip[1] - left[1]) - (right[1] - left[1]) * (tip[0] - left[0])) < 0 ? 1 : -1;
    const deep = 4.2 * clamp(red * 4) * way;
    const [up, down] = red > 0.02 ? [sawn(l, tip, 7, deep, i * 9), sawn(tip, r, 7, deep, i * 9 + 4)] : [[l], [r]];
    const middle = part(tail, red * 0.8);
    const rim = rimOf(clockwise([left, l, ...up, tip, ...down, r, right, tail]));
    const lit = (lean: V3) => css(takes(s, turned(p, lean)));
    return {
      rim,
      at,
      paint: (ctx) => {
        ctx.strokeStyle = css(mix(s.lo, INK, 0.6));
        ctx.lineWidth = 3;
        ctx.stroke(rim.path);
        fillPoints(ctx, [left, tip, tail], lit([-0.8, -0.35, 0.6]));
        fillPoints(ctx, [right, tip, tail], lit([0.85, 0.1, 0.5]));
      },
      red: (ctx) => {
        if (red <= 0.02) return;
        fillPoints(ctx, [l, ...up, tip, middle], css(RED));
        fillPoints(ctx, [tip, ...down, r, middle], css(mix(RED, BLOOD, 0.55)));
      },
    };
  });
}

const seenFlat = (p: HandPose, x: number, y: number, z: number): [number, number] => {
  const [u, v] = seen(p, [x, y, z]);
  return [u, v];
};

/** A face of it, given by its corners on the flat hand, and by which way it leans there. */
function plane(ctx: Ctx, p: HandPose, s: Paper, z: number, pts: readonly Pt[], lean: V3, hatched = 0): void {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(...seenFlat(p, x, y, z));
  ctx.closePath();
  const out = z > 0 ? 1 : -1;
  ctx.fillStyle = css(takes(s, turned(p, [lean[0], lean[1], lean[2] * out])));
  ctx.fill();
  if (hatched) inkOver(ctx, "shade", hatched);
}
const lineOn = (p: HandPose, z: number, pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => flatten(seen(p, [x, y, z])));

/** The gaps between the knuckles, and where the three seams on the back of a glove run to. */
const DARTS: readonly [Pt, Pt][] = [
  [
    [-52, -118],
    [-26, 14],
  ],
  [
    [4, -124],
    [2, 6],
  ],
  [
    [59, -108],
    [30, 16],
  ],
];

function knuckleSide(ctx: Ctx, p: HandPose, s: Paper, z: number): void {
  // Four long planes, like the ribs of a fan, one to each finger.
  const top: Pt[] = [[-140, -140], DARTS[0][0], DARTS[1][0], DARTS[2][0], [140, -110]];
  const foot: Pt[] = [[-70, 140], DARTS[0][1], DARTS[1][1], DARTS[2][1], [80, 140]];
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-160, -200],
      [160, -200],
      [160, 160],
      [-160, 160],
    ],
    [0, 0.25, 1]
  );
  for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [top[i], top[i + 1], foot[i + 1], foot[i]];
    const m: Pt = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 60];
    const low: Pt = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
    plane(ctx, p, s, z, [[a[0], a[1] - 60], m, low, d], [-0.62, -0.15, 1]);
    plane(ctx, p, s, z, [m, [b[0], b[1] - 60], c, low], [0.55, 0, 1]);
  }
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-120, 40],
      [-26, 14],
      [2, 6],
      [30, 16],
      [130, 30],
      [90, 140],
      [-90, 140],
    ],
    [0, 0.45, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [2, 6],
      [30, 16],
      [130, 30],
      [90, 140],
      [20, 140],
    ],
    [0.5, 0.4, 1],
    0.22
  );
  for (const [a, b] of DARTS) {
    const line = lineOn(p, z, [a, b]);
    crease(ctx, line, [-0.7, -0.7], 0.5, 3.4);
    stitched(
      ctx,
      lineOn(p, z, [
        [a[0] + 7, a[1]],
        [b[0] + 5, b[1] - 6],
      ]),
      s
    );
  }
  if (p.side === "back") strapped(ctx, p, z);
}

function palmSide(ctx: Ctx, p: HandPose, s: Paper, z: number): void {
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-160, -200],
      [160, -200],
      [160, 160],
      [-160, 160],
    ],
    [0, 0, 1]
  );
  // The pads under the fingers, the ball of the thumb, and the heel.
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-140, -200],
      [140, -200],
      [130, -40],
      [40, -62],
      [-40, -74],
      [-130, -56],
    ],
    [0, 0.55, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [20, -66],
      [60, -200],
      [150, -200],
      [130, -40],
      [40, -62],
    ],
    [0.55, 0.3, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-130, -56],
      [-58, -40],
      [-26, 20],
      [-20, 130],
      [-130, 130],
    ],
    [-0.65, -0.25, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [-90, 20],
      [-26, 20],
      [-20, 130],
      [-90, 130],
    ],
    [0.1, 0.4, 1]
  );
  plane(
    ctx,
    p,
    s,
    z,
    [
      [130, -40],
      [40, -30],
      [26, 40],
      [30, 130],
      [130, 130],
    ],
    [0.55, 0.15, 1],
    0.2
  );
  for (const line of [
    [
      [-112, -50],
      [-62, -44],
      [-34, -4],
      [-24, 60],
      [-30, 104],
    ],
    [
      [-100, -58],
      [-40, -46],
      [20, -26],
      [66, 10],
    ],
    [
      [-34, -92],
      [0, -76],
      [50, -64],
      [108, -52],
    ],
  ] as Pt[][])
    crease(ctx, lineOn(p, z, line), [-0.7, -0.7], 0.42, 3);
  if (p.side === "back") strapped(ctx, p, z);
}

/** From behind: what it was stuck together with. */
function strapped(ctx: Ctx, p: HandPose, z: number): void {
  const [x, y] = seen(p, [0, -30, z]);
  const wide = Math.abs(Math.cos(p.palm * Math.PI));
  if (wide < 0.4) return;
  tape(ctx, x, y, -0.5, 190 * wide, 24, 3);
  tape(ctx, x, y - 8, 0.62, 180 * wide, 24, 8);
}

/** Where the slit is on the page, how much narrower it is for being turned away, and how far it is open. */
function eyeAt(p: HandPose): { at: Pt; wide: number; open: number } {
  const much = showing(p);
  return { at: spotOn(p, ...SLIT, much > 0 ? DEEP : -DEEP), wide: Math.abs(much), open: p.hurt < 0.45 ? clamp(p.open, 0, 1.2) : 0 };
}
/** How it is cut, this much larger than it is. */
function almond(open: number, k: number, dy = 0): Pt[] {
  const [w, h] = [50, 4 + 24 * open];
  return through(
    [
      [-w * k, 2 + dy, 1],
      [-w * 0.45 * k, -h * 0.86 * k + dy],
      [w * 0.3 * k, -h * k + dy],
      [w * k, -3 + dy, 1],
      [w * 0.4 * k, h * 0.82 * k + dy],
      [-w * 0.4 * k, h * 0.9 * k + dy],
    ],
    0.5,
    2,
    6
  );
}
/** Only the line of it, for when the rest of the hand is only a line. */
export function slitLine(ctx: Ctx, p: HandPose, th: Theme): void {
  const { at, wide, open } = eyeAt(p);
  if (wide < 0.2) return;
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.scale(wide, 1);
  cutline(ctx, (q) => tracePoints(q, almond(open, 1.2)), th, undefined, 0.8);
  cutline(ctx, (q) => disc(q, 0, 0, 17), th, undefined, 0.8);
  ctx.restore();
}
/** Cut in the paper, back and front, and held a little open. */
export function slit(ctx: Ctx, p: HandPose, s: Paper, back: boolean): void {
  const { at, wide, open } = eyeAt(p);
  if (wide < 0.04) return;
  ctx.save();
  ctx.translate(...(at as [number, number]));
  ctx.scale(wide, 1);
  // The paper round it is lifted, above and below.
  fillPoints(ctx, almond(open, 1.34), css(mix(s.lo, s.base, 0.35)));
  fillPoints(ctx, almond(open, 1.28, -3), css(mix(s.hi, BONE, 0.3)));
  fillPoints(ctx, almond(open, 1), css(HOLE));
  if (open > 0.08) {
    ctx.save();
    ctx.beginPath();
    tracePoints(ctx, almond(open, 0.97));
    ctx.clip();
    const [lx, ly] = lookFrom(p);
    const r = 25;
    gaze(ctx, { ...p, open: 1.1 }, lx * 11, ly * 3 + 1, r, [lx, ly], {
      skin: { ...s, lo: HOLE, base: HOLE },
      lid: 0,
      slant: 0,
      pupil: back ? 0.42 : 0.5,
    });
    ctx.restore();
  }
  crease(ctx, almond(open, 1), [-0.6, -0.6], 0.5, 2);
  ctx.restore();
}
