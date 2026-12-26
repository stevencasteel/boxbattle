/**
 * COMPASS, a pair of dividers and a duellist. Everything about him is leg: a fencer's, heavy in the thigh and then as fine as
 * he could be made, and black down the inside of each. A round brass head with a knob on it, held very high and always inclined
 * towards the foot that is about to move; a pleated ruff, which hides the hinge. One foot is a needle, and the other a pencil.
 */

import { skirt, skirtOutline } from "./compassSkirt";
import { gaze } from "./gaze";
import { BOARD, BRASS, CREAM, HOLE, JAPAN, STEEL, WOOD } from "./materials";
import { NOWHERE, clockwise, keptRim, through, type Knot } from "./outline";
import { card, crease, facet, lookFrom, loose, place, plainBack, puppet, puppetOutline, spot, type Piece } from "./puppet";
import { peephole, redEdge, rivet, splayed, streak } from "./trim";
import { fillPoints } from "@/art/king/cutting";
import { ink } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import type { CompassPose } from "@/game/inside/bosses/poses";
import { BLOOD, BONE, INK, RED, css, mix, type Theme } from "@/game/palette";

/** From the hinge to the knee, and from the knee to the tip. */
export const THIGH = 112;
export const SHIN = 118;
/** How far a knee goes. */
const BEND = 0.7;
/** The middle of his head, over the hinge. */
const HEAD = -52;
/** How much larger that is than it was first drawn, so that there is somebody up there. */
const PROUD = 1.24;

const UPPER: Knot[] = [
  [-8, -12],
  [14, -20],
  [44, -24],
  [82, -16],
  [THIGH - 7, -12, 1],
  [THIGH + 5, -9],
  [THIGH + 5, 9],
  [THIGH - 7, 12, 1],
  [82, 14],
  [44, 19],
  [14, 18],
  [-8, 12],
];
const LOWER: Knot[] = [
  [-10, 0],
  [0, -12],
  [12, -13],
  [28, -15],
  [52, -8],
  [72, -5, 1],
  [72, 5, 1],
  [52, 6],
  [28, 10],
  [12, 12],
  [0, 12],
];
/** How far along the shin the holder goes, that whatever he stands on is held in. */
const HELD = 62;
/** And the pencil is held higher up, so that you can see what it is. */
const CLASP = 34;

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
  return [Math.cos(a) * 52 * q, Math.sin(a) * 19 * q];
});

const PLAIN = [Array.from({ length: 16 }, (_, i): Pt => [Math.cos((i / 16) * TAU) * 50, Math.sin((i / 16) * TAU) * 17])];

const grown = HEADS.map(([x, y, hard]): Knot => [x * PROUD, y * PROUD, hard]);
const HUB = Array.from({ length: 8 }, (_, i): Knot => [Math.cos((i / 8) * TAU) * 16, Math.sin((i / 8) * TAU) * 16]);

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
  const sharp = n ? p.sharpPencil : p.sharpNeedle;
  const way = n ? 1 : -1;
  const upperRim = keptRim(`compass/upper`, time, (seed) => [through(UPPER, 0.7, seed)]);
  const lowerRim = keptRim(`compass/lower`, time, (seed) => [through(LOWER, 0.7, seed)]);
  const footRim = keptRim(`compass/${which}`, 0, () => [clockwise([...(n ? PENCIL : NEEDLE)])]);
  const lowerAt = loose(p, lower, 2 + n, way * 150, -40);
  return [
    {
      rim: footRim,
      at: loose(p, lower, 4 + n, way * 210, -10),
      paint: (ctx, light) => (n ? pencil : needle)(ctx, light, back),
      red: (ctx, light) => (n ? lead : point)(ctx, light, Math.min(1, sharp)),
    },
    {
      rim: lowerRim,
      at: lowerAt,
      paint: (ctx, light) => {
        if (back) plainBack(ctx, lowerRim, light, [], 4);
        else card(ctx, lowerRim, STEEL, light, { deep: 4, wear: 0.3, on: () => shank(ctx, light, way, 12, HELD) });
        if (!back) collar(ctx, light, (n ? CLASP : HELD) - 4, n ? 1.25 : 0.8);
      },
      red: (ctx) => keen(ctx, sharp, 8, HELD + 12, 12, 9),
    },
    {
      rim: upperRim,
      at: loose(p, upper, n, way * 90, -110),
      paint: (ctx, light) => {
        if (back) plainBack(ctx, upperRim, light, [[56, 0, 0.04, 52]], 4);
        else {
          card(ctx, upperRim, STEEL, light, { deep: 4, wear: 0.3, on: () => shank(ctx, light, way, 20, THIGH - 12) });
          collar(ctx, light, 24, 1.6);
        }
        if (back) splayed(ctx, THIGH, 0, 8, light, 1.2);
        else rivet(ctx, THIGH, 0, 10.5, BRASS, light);
      },
      red: (ctx) => keen(ctx, sharp, 34, THIGH - 10, 19, 14),
    },
  ];
}

/** When she steps on you all of it hurts, and so all of it is red: teeth down both edges, from here to there along it. */
function keen(ctx: Ctx, sharp: number, from: number, to: number, w0: number, w1: number): void {
  if (sharp < 1.5) return;
  const edge = { teeth: 6, deep: 9, rough: 0.12 };
  redEdge(ctx, [from, -w0], [to, -w1], edge, 5, 9);
  redEdge(ctx, [to, w1], [from, w0], edge, 11, 9);
}

/** Down the middle of it, folded: bright steel on the one side, and blacked on the inside, so that he is never lost in the light. */
function shank(ctx: Ctx, light: Pt, way: number, from: number, to: number): void {
  for (const side of [-1, 1])
    facet(
      ctx,
      [
        [from - 30, 0],
        [to + 30, 0],
        [to + 30, side * 30],
        [from - 30, side * 30],
      ],
      side === way ? JAPAN : STEEL,
      (side * Math.PI) / 2,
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
    0.4,
    1.4
  );
  streak(
    ctx,
    [
      [from + 14, -way * 7],
      [(from + to) / 2, -way * 9],
      [to - 14, -way * 5],
    ],
    3.6,
    0.8
  );
}

/** A turned brass ring round it. */
function collar(ctx: Ctx, light: Pt, x: number, k: number): void {
  for (const [u, w, h] of [
    [x - 4, 5, 13 * k],
    [x + 1, 6, 15.5 * k],
    [x + 7, 4, 12 * k],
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

/** Where the red begins on each of them. */
const STUNG = 78;
const LEAD = 92;
const NEEDLE: Pt[] = [
  [HELD - 10, -7],
  [STUNG, -6.5],
  [STUNG + 4, -9],
  [SHIN + 3, 0],
  [STUNG + 4, 9],
  [STUNG, 6.5],
  [HELD - 10, 7.5],
];
const FAT = 13;
/** What a pencil writes in when it doesn't mean any harm. */
const LEADEN = mix(JAPAN.base, STEEL.base, 0.35);
const PENCIL: Pt[] = [
  [16, -FAT],
  [74, -FAT],
  [SHIN + 2, 0],
  [74, FAT],
  [16, FAT],
];

/** A long steel spike, ground to three faces. */
function needle(ctx: Ctx, light: Pt, back: boolean): void {
  const s = back ? BOARD : STEEL;
  for (const [y0, y1, a] of [
    [-7.5, -2, -Math.PI / 2],
    [-2, 7.5, Math.PI / 2],
  ])
    facet(
      ctx,
      [
        [HELD - 10, y0],
        [STUNG + 8, y0 * 0.85],
        [STUNG + 8, y1 * 0.85],
        [HELD - 10, y1],
      ],
      s,
      a,
      light
    );
}

/** The end of it, that he means. Cut with teeth down both sides, so that it takes hold. */
function point(ctx: Ctx, light: Pt, sharp: number): void {
  const [tip, w]: [Pt, number] = [[SHIN + 3, 0], 6];
  fillPoints(ctx, [[STUNG, -w], tip, [STUNG, w]], css(mix(STEEL.lo, RED, sharp)));
  fillPoints(ctx, [[STUNG, 0], tip, [STUNG, light[1] > 0 ? -w : w]], css(mix(mix(STEEL.lo, INK, 0.4), mix(RED, BLOOD, 0.55), sharp)));
  // The teeth only come out when she means it.
  if (sharp < 0.5) return;
  const edge = { teeth: 5, deep: 3.6, rough: 0.08 };
  redEdge(ctx, [STUNG, -w], [SHIN - 6, -1.4], edge, 3, 2);
  redEdge(ctx, [SHIN - 6, 1.4], [STUNG, w], edge, 8, 2);
}

/** Six-sided, lacquered black with a stripe, and sharpened with a knife. */
function pencil(ctx: Ctx, light: Pt, back: boolean): void {
  const [dark, pale] = back ? [BOARD, BOARD] : [JAPAN, CREAM];
  for (const [y0, y1, s, a] of [
    [-FAT, -5, dark, -Math.PI / 2],
    [-5, 5, pale, 0.4],
    [5, FAT, dark, Math.PI / 2],
  ] as const)
    facet(
      ctx,
      [
        [16, y0],
        [78, y0],
        [78, y1],
        [16, y1],
      ],
      s,
      a,
      light
    );
  const wood: Pt[] = [
    [73, -FAT],
    [80, -9],
    [74, -5],
    [82, 0],
    [74, 5],
    [80, 9],
    [73, FAT],
    [LEAD + 4, 6.6],
    [LEAD + 4, -6.6],
  ];
  ctx.beginPath();
  for (const [x, y] of wood) ctx.lineTo(x, y);
  ctx.closePath();
  ink(ctx, back ? BOARD.hi : WOOD.hi, 0.3);
}

/** And red lead in it, thick, and freshly sharpened. */
function lead(ctx: Ctx, light: Pt, sharp: number): void {
  const w = 7.8;
  fillPoints(
    ctx,
    [
      [LEAD, -w],
      [SHIN + 2, 0],
      [LEAD, w],
      [LEAD + 4, 0],
    ],
    css(mix(LEADEN, RED, sharp))
  );
  const side = light[1] > 0 ? -1 : 1;
  fillPoints(
    ctx,
    [
      [LEAD + 4, 0],
      [SHIN + 2, 0],
      [LEAD, side * w],
    ],
    css(mix(mix(LEADEN, INK, 0.5), mix(RED, BLOOD, 0.55), sharp))
  );
}

/** Where he has put his foot down there is a hole, and the page is standing up all round it. */
function pucker(ctx: Ctx, th: Theme): void {
  const n = 9;
  const at = (i: number, q: number): Pt => {
    const a = (i / n) * TAU + 0.3;
    return [Math.cos(a) * q, Math.sin(a) * q * 0.6];
  };
  for (let i = 0; i < n; i++) {
    const out = 17 + (i % 3) * 4;
    const lit = Math.cos((i / n) * TAU + 0.3 + 2.36);
    fillPoints(ctx, [at(i - 0.5, 6), at(i, out), at(i + 0.5, 6)], css(mix(th.slab, lit > 0 ? BONE : INK, 0.35 + Math.abs(lit) * 0.4)));
  }
  fillPoints(
    ctx,
    Array.from({ length: n }, (_, i) => at(i - 0.5, 6.5)),
    css(HOLE)
  );
}

function pieces(p: CompassPose, time: number, th: Theme): { all: Piece[]; eye: Piece } {
  const back = p.side === "back";
  // Inclined towards the foot that goes next.
  const next = p.planted ? p.pencil : p.needle;
  const incline = (Math.cos(next) * (p.face < 0 ? -1 : 1) - Math.sin(p.tilt)) * 0.26;
  const headAt = loose(p, place(0, -10, incline - p.wind * 0.12).translate(0, HEAD + 10), 5, 30, -230, 1);
  const ruffAt = loose(p, place(0, -15, 0.03 + incline * 0.4), 3, -70, -170, 0.8);
  // Flat on the page, however he is standing.
  const [fx, fy] = spot(legOf(p, p.needle, p.kneeNeedle).lower, SHIN - 3, 0);
  const foot = place(fx, fy, -p.tilt * (p.face < 0 ? -1 : 1));
  const headRim = keptRim("compass/head", time, (seed) => [through(grown, 0.7, seed, 6)]);
  const ruffRim = keptRim("compass/ruff", 0, () => [clockwise([...RUFF])]);
  // Nobody would cut round every one of the pleats.
  const ruffCut = { ...ruffRim, rings: PLAIN };
  const hub = keptRim("compass/hub", 0, () => [through(HUB, 0.4, 2)]);
  return {
    all: [
      // The one that is planted is the one that he is behind.
      ...legPieces(p, time, p.planted ? "needle" : "pencil"),
      ...legPieces(p, time, p.planted ? "pencil" : "needle"),
      ...(p.planted && p.gone <= 0 ? [{ rim: NOWHERE, at: foot, paint: (ctx: Ctx) => pucker(ctx, th) }] : []),
      {
        rim: hub,
        at: loose(p, new DOMMatrix(), 6, 0, -60),
        paint: (ctx, light) => (back ? splayed(ctx, 0, 0, 11, light, 0.2) : rivet(ctx, 0, 0, 14.5, BRASS, light)),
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
        rim: ruffCut,
        at: ruffAt,
        paint: (ctx, light) =>
          card(ctx, ruffRim, back ? BOARD : CREAM, light, { deep: 4, wear: 0.2, bevel: 1.4, on: () => pleats(ctx, light, back) }),
      },
    ],
    eye: {
      rim: NOWHERE,
      at: headAt,
      paint: (ctx, light) => {
        if (back) peephole(ctx, 0, -2, 22, light, 7);
        gaze(ctx, p, 0, -2, back ? 13 : 18, lookFrom(p, incline), {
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
  ctx.scale(PROUD, PROUD);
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
  disc(ctx, 0, -6, 11);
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
  const { all, eye } = pieces(p, time, th);
  puppet(ctx, p, th, all, [eye]);
  skirt(ctx, p);
}

/** Only where he would be cut out, for when he is on the other side of the page. */
export function compassOutline(ctx: Ctx, p: CompassPose, th: Theme): void {
  puppetOutline(ctx, p, th, pieces(p, 0, th).all);
  skirtOutline(ctx, p, th);
}
