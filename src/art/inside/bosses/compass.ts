/**
 * COMPASS, a pair of dividers and a duellist. Everything about him is leg. A small round brass head with a knob on it, held
 * very high; a pleated ruff, which hides the hinge; and two long legs with a knee in each. One ends in a needle and the other
 * in a red pencil.
 */

import { gaze } from "./gaze";
import { BOARD, BRASS, CREAM, HOLE, STEEL, WOOD, type Stuff } from "./materials";
import { through, type Knot } from "./outline";
import { card, crease, facet, lookFrom, loose, place, plainBack, puppet, puppetOutline, spot, type Piece } from "./puppet";
import { peephole, rivet, splayed, streak } from "./trim";
import { keptPath, tracePoints } from "@/art/king/cutting";
import { blob } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import type { CompassPose } from "@/game/inside/bosses/poses";
import { BLOOD, INK, RED, css, mix, type Theme } from "@/game/palette";

/** From the hinge to the knee, and from the knee to the tip. */
export const THIGH = 112;
export const SHIN = 118;
/** How far a knee goes. */
const BEND = 0.7;
/** The middle of his head, over the hinge. */
const HEAD = -44;

const UPPER: Knot[] = [
  [-6, -9],
  [14, -13],
  [46, -15],
  [84, -10],
  [THIGH - 6, -10, 1],
  [THIGH + 5, -7],
  [THIGH + 5, 7],
  [THIGH - 6, 10, 1],
  [84, 9],
  [46, 12],
  [14, 12],
  [-6, 9],
];
const LOWER: Knot[] = [
  [-9, 0],
  [0, -10],
  [10, -9],
  [30, -13],
  [62, -7],
  [80, -6, 1],
  [80, 6, 1],
  [62, 6],
  [30, 8],
  [10, 9],
  [0, 10],
];
/** How far along the shin the holder goes, that whatever he stands on is held in. */
const HELD = 74;
/** And the pencil is held higher up, so that you can see what it is. */
const CLASP = 52;

const HEADS: Knot[] = [
  [-7, 24, 1],
  [-22, 12],
  [-25, -4],
  [-16, -20],
  [-6, -25, 1],
  [-6, -31, 1],
  [-11, -36],
  [-8, -46],
  [0, -50],
  [8, -46],
  [11, -36],
  [6, -31, 1],
  [6, -25, 1],
  [16, -20],
  [25, -4],
  [22, 12],
  [7, 24, 1],
];

const PLEATS = 9;
/** A fan of paper, folded and gathered: out, and in again. */
const RUFF: Pt[] = Array.from({ length: PLEATS * 4 }, (_, i): Pt => {
  const a = (i / (PLEATS * 4)) * TAU - Math.PI / 2;
  const q = i % 2 ? 0.8 : 1.04;
  return [Math.cos(a) * 41 * q, Math.sin(a) * 15 * q];
});

interface Leg {
  upper: DOMMatrix;
  lower: DOMMatrix;
}
function legOf(p: CompassPose, a: number, knee: number): Leg {
  const turned = p.face < 0 ? Math.PI - a : a;
  const bend = knee * BEND * (p.face < 0 ? -1 : 1);
  // Bent, his foot is still where the angle says that it is: only the knee goes out to the side.
  const far = Math.hypot(THIGH + SHIN * Math.cos(bend), SHIN * Math.sin(bend));
  const swing = turned - p.tilt * (p.face < 0 ? -1 : 1) - Math.asin((SHIN * Math.sin(bend)) / far);
  const upper = place(0, 0, swing);
  return { upper, lower: upper.multiply(place(THIGH, 0, bend)) };
}

function legPieces(p: CompassPose, time: number, which: "needle" | "pencil"): Piece[] {
  const back = p.side === "back";
  const { upper, lower } = legOf(p, p[which], which === "needle" ? p.kneeNeedle : p.kneePencil);
  const n = which === "needle" ? 0 : 1;
  const way = n ? 1 : -1;
  const upperRim = keptPath(`compass/upper`, time, (q, seed) => tracePoints(q, through(UPPER, 0.7, seed)));
  const lowerRim = keptPath(`compass/lower`, time, (q, seed) => tracePoints(q, through(LOWER, 0.7, seed)));
  const footRim = keptPath(`compass/${which}`, 0, (q) => tracePoints(q, n ? PENCIL : NEEDLE));
  const lowerAt = loose(p, lower, 2 + n, way * 150, -40);
  return [
    { rim: footRim, at: loose(p, lower, 4 + n, way * 210, -10), paint: (ctx, light) => (n ? pencil : needle)(ctx, light, back) },
    {
      rim: lowerRim,
      at: lowerAt,
      paint: (ctx, light) => {
        if (back) plainBack(ctx, lowerRim, light, [], 4);
        else card(ctx, lowerRim, STEEL, light, { deep: 4, wear: 0.3, on: () => shank(ctx, light, STEEL, 12, HELD) });
        if (!back) collar(ctx, light, (n ? CLASP : HELD) - 4);
      },
    },
    {
      rim: upperRim,
      at: loose(p, upper, n, way * 90, -110),
      paint: (ctx, light) => {
        if (back) plainBack(ctx, upperRim, light, [[56, 0, 0.04, 52]], 4);
        else {
          card(ctx, upperRim, STEEL, light, { deep: 4, wear: 0.3, on: () => shank(ctx, light, STEEL, 20, THIGH - 12) });
          collar(ctx, light, 24);
        }
        if (back) splayed(ctx, THIGH, 0, 7, light, 1.2);
        else rivet(ctx, THIGH, 0, 8, BRASS, light);
      },
    },
  ];
}

/** Down the middle of it, folded: one side to the light. */
function shank(ctx: Ctx, light: Pt, s: Stuff, from: number, to: number): void {
  for (const way of [-1, 1])
    facet(
      ctx,
      [
        [from - 30, 0],
        [to + 30, 0],
        [to + 30, way * 30],
        [from - 30, way * 30],
      ],
      s,
      (way * Math.PI) / 2,
      light,
      1
    );
  crease(
    ctx,
    [
      [from, 0],
      [to, 0],
    ],
    light,
    0.35,
    1.3
  );
  const lit = light[1] > 0 ? 1 : -1;
  streak(
    ctx,
    [
      [from + 14, lit * 5],
      [(from + to) / 2, lit * 6.5],
      [to - 18, lit * 4.5],
    ],
    2.6,
    0.75
  );
}

/** A turned brass ring round it. */
function collar(ctx: Ctx, light: Pt, x: number): void {
  for (const [u, w, h] of [
    [x - 4, 5, 13],
    [x + 1, 6, 15.5],
    [x + 7, 4, 12],
  ]) {
    ctx.beginPath();
    ctx.rect(u, -h, w, h * 2);
    ink(ctx, mix(BRASS.base, INK, 0.1), 0.3);
    facet(
      ctx,
      [
        [u, 0],
        [u + w, 0],
        [u + w, h],
        [u, h],
      ],
      BRASS,
      Math.PI / 2,
      light,
      0.9
    );
    facet(
      ctx,
      [
        [u, -h],
        [u + w, -h],
        [u + w, -h * 0.35],
        [u, -h * 0.35],
      ],
      BRASS,
      -Math.PI / 2,
      light,
      0.9
    );
    ctx.fillStyle = css(INK, 0.45);
    ctx.fillRect(u + w - 1, -h, 1, h * 2);
  }
}

const NEEDLE: Pt[] = [
  [HELD - 10, -6],
  [90, -6],
  [96, -4.4],
  [SHIN, 0],
  [96, 4.4],
  [90, 6],
  [HELD - 10, 6],
];
const PENCIL: Pt[] = [
  [30, -9],
  [84, -9],
  [SHIN, 0],
  [84, 9],
  [30, 9],
];

function needle(ctx: Ctx, light: Pt, back: boolean): void {
  ctx.beginPath();
  ctx.rect(HELD - 12, -6, 24, 12);
  ink(ctx, back ? BOARD.base : STEEL.lo, 0.3);
  spike(ctx, light, 88, 6.5);
}

/** The part of him that hurts, on either leg. */
function spike(ctx: Ctx, light: Pt, from: number, w: number): void {
  for (const way of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(from, 0);
    ctx.lineTo(from, way * w);
    ctx.lineTo(from + 7, way * w * 0.72);
    ctx.lineTo(SHIN + 2, 0);
    ctx.closePath();
    ctx.fillStyle = css(way * light[1] > 0 ? RED : mix(RED, BLOOD, 0.55));
    ctx.fill();
  }
}

/** Six-sided, painted, and sharpened with a knife. */
function pencil(ctx: Ctx, light: Pt, back: boolean): void {
  const paint = back ? BOARD : CREAM;
  for (const [y0, y1, a] of [
    [-9, -4, -Math.PI / 2],
    [-4, 4, 0.6],
    [4, 9, Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.rect(30, y0, 50, y1 - y0);
    ink(ctx, mix(paint.base, paint.lo, a > 1 ? 0.7 : a > 0 ? 0.25 : 0), 0.3);
  }
  const wood: Pt[] = [
    [75, -9],
    [81, -6],
    [77, -3],
    [83, 0],
    [77, 3],
    [81, 6],
    [75, 9],
    [104, 4.5],
    [104, -4.5],
  ];
  ctx.beginPath();
  for (const [x, y] of wood) ctx.lineTo(x, y);
  ctx.closePath();
  ink(ctx, WOOD.hi, 0.3);
  spike(ctx, light, 98, 6);
}

function pieces(p: CompassPose, time: number): { all: Piece[]; eye: Piece } {
  const back = p.side === "back";
  const headAt = loose(p, place(0, HEAD, p.wind * -0.12), 5, 30, -230);
  const ruffAt = loose(p, place(0, -14, 0.03), 3, -70, -170);
  const headRim = keptPath("compass/head", time, (q, seed) => tracePoints(q, through(HEADS, 0.7, seed, 6)));
  const ruffRim = keptPath("compass/ruff", time, (q) => tracePoints(q, RUFF));
  const hub = keptPath("compass/hub", 0, (q) => blob(q, 0, 0, 15, 0.4, 2));
  return {
    all: [
      // The one that is planted is the one that he is behind.
      ...legPieces(p, time, p.planted ? "needle" : "pencil"),
      ...legPieces(p, time, p.planted ? "pencil" : "needle"),
      {
        rim: hub,
        at: loose(p, new DOMMatrix(), 6, 0, -60),
        paint: (ctx, light) => (back ? splayed(ctx, 0, 0, 11, light, 0.2) : rivet(ctx, 0, 0, 13.5, BRASS, light)),
      },
      {
        rim: headRim,
        at: headAt,
        paint: (ctx, light) => {
          if (back) plainBack(ctx, headRim, light, [], 4);
          else card(ctx, headRim, BRASS, light, { deep: 5, wear: 0.34, on: () => brow(ctx, light) });
        },
      },
      {
        rim: ruffRim,
        at: ruffAt,
        paint: (ctx, light) =>
          card(ctx, ruffRim, back ? BOARD : CREAM, light, { deep: 4, wear: 0.2, bevel: 1.4, on: () => pleats(ctx, light, back) }),
      },
    ],
    eye: {
      rim: new Path2D(),
      at: headAt,
      paint: (ctx, light) => {
        if (back) peephole(ctx, 0, -2, 18, light, 7);
        gaze(ctx, p, 0, -2, back ? 10.5 : 14.5, lookFrom(p), {
          skin: back ? BOARD : BRASS,
          lid: 0.4,
          slant: 0.2,
          pupil: 0.46,
          under: 0.2,
        });
      },
    },
  };
}

function brow(ctx: Ctx, light: Pt): void {
  facet(
    ctx,
    [
      [2, -60],
      [40, -60],
      [40, 40],
      [6, 40],
      [12, 0],
    ],
    BRASS,
    0.4,
    light,
    0.7,
    0.35
  );
  for (const y of [-26, -31]) {
    ctx.fillStyle = css(INK, 0.45);
    ctx.fillRect(-14, y, 28, 1.6);
  }
  // Milled, so that it can be turned with two fingers.
  ctx.fillStyle = css(HOLE, 0.4);
  for (const x of [-7, -3, 1, 5]) ctx.fillRect(x, -46, 1.4, 12);
  streak(
    ctx,
    [
      [-20, 2],
      [-20, -8],
      [-13, -17],
    ],
    3.4,
    0.8
  );
}

function pleats(ctx: Ctx, light: Pt, back: boolean): void {
  const s = back ? BOARD : CREAM;
  const n = RUFF.length;
  for (let i = 0; i < n; i++) {
    const [a, b] = [RUFF[i], RUFF[(i + 1) % n]];
    const lean = Math.atan2(a[1] + b[1], a[0] + b[0]) + (i % 2 ? 1.3 : -1.3);
    facet(ctx, [[a[0] * 0.2, a[1] * 0.2 - 4], a, b], s, lean, light, 0.95);
  }
  disc(ctx, 0, -5, 9);
  ctx.fillStyle = css(mix(s.lo, INK, 0.5), 0.6);
  ctx.fill();
}

/** Where the tip of each leg is, in the room: the same sum as the drawing does. */
export function compassTips(p: CompassPose): { needle: Pt; pencil: Pt } {
  const at = (a: number, knee: number): Pt => {
    const m = new DOMMatrix()
      .translateSelf(p.x, p.y)
      .rotateSelf((p.tilt * 180) / Math.PI)
      .scaleSelf(p.sx * (p.face < 0 ? -1 : 1), p.sy);
    return spot(m.multiply(legOf(p, a, knee).lower), SHIN, 0);
  };
  return { needle: at(p.needle, p.kneeNeedle), pencil: at(p.pencil, p.kneePencil) };
}

export function compass(ctx: Ctx, p: CompassPose, time: number, th: Theme): void {
  const { all, eye } = pieces(p, time);
  puppet(ctx, p, th, all, [eye]);
}

/** Only where he would be cut out, for when he is on the other side of the page. */
export function compassOutline(ctx: Ctx, p: CompassPose, th: Theme): void {
  puppetOutline(ctx, p, th, pieces(p, 0).all, 270 + 500 * p.gone);
}
