/**
 * THE STAMP. A turned handle with a postmaster's cap on it, a moustache, and shoulders of brass-bound wood. The red
 * underneath is what he prints with, and it is the only part of him that he would call work.
 */

import { gaze } from "./gaze";
import { BOARD, BRASS, CREAM, HOLE, JAPAN, WOOD } from "./materials";
import { NOWHERE, clockwise, keptRim, mirrored, rimOf, through, type Knot, type Rim } from "./outline";
import { card, crease, facet, lookFrom, loose, place, plainBack, puppet, puppetOutline, type Piece } from "./puppet";
import { chipped, peephole, rivet, splayed, streak } from "./trim";
import { tracePoints } from "@/art/king/cutting";
import { box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { StampPose } from "@/game/inside/bosses/poses";
import { BLOOD, BONE, INK, RED, css, mix, type Theme } from "@/game/palette";

/** Half as wide as the block is, and where the top and the bottom of it are. */
const HALF = 100;
const TOP = -36;
const FOOT = 40;
/** How much red there is under that, and how far down the handle goes. */
const RUBBER = 20;
const PRESS = 40;

const HANDLE: Knot[] = [
  [0, -186],
  [26, -182],
  [46, -162],
  [50, -138],
  [40, -112],
  [23, -98],
  [19, -91, 1],
  [30, -86],
  [30, -78],
  [19, -73, 1],
  [16, -62],
  [22, -44],
  [36, -30, 1],
  [36, 0, 1],
  [0, 0],
];
const CAP: Knot[] = [
  [0, -212],
  [34, -211],
  [58, -200],
  [56, -190],
  [46, -182, 1],
  [47, -166, 1],
  [52, -158],
  [50, -150],
  [30, -157],
  [0, -160],
];
const TASH: Knot[] = [
  [0, -123],
  [10, -128],
  [26, -122],
  [40, -116],
  [52, -122],
  [58, -132],
  [55, -139],
  [66, -135],
  [66, -118],
  [52, -103],
  [30, -101],
  [12, -106],
  [0, -114],
];
const BLOCK: Knot[] = [
  [0, TOP],
  [HALF - 16, TOP, 1],
  [HALF - 4, TOP + 10],
  [HALF, TOP + 24],
  [HALF, FOOT, 1],
  [0, FOOT],
];

/** The outline of what he prints with: straight along the top, and points all along the bottom. */
function rubber(time: number): Pt[] {
  const n = 11;
  const w = HALF - 7;
  const low: Pt[] = Array.from({ length: n * 2 + 1 }, (_, i): Pt => {
    const x = w - (i / (n * 2)) * w * 2;
    return [x, FOOT + (i % 2 ? RUBBER + 1 + wander(i * 1.3 + time) : 9)];
  });
  return [[-w, FOOT - 6], [w, FOOT - 6], ...low];
}

/** One side of an outline, up to a crooked line down the middle: how he splits. */
function split(pts: readonly Pt[], way: number): Pt[] {
  const seam = (y: number) => (Math.abs(((y + 200) % 18) - 9) - 4.5) * 1.6;
  const kept = pts.filter(([x, y]) => (x - seam(y)) * way > 0);
  const ys = kept.map(([, y]) => y);
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const along = Array.from({ length: 10 }, (_, i): Pt => {
    const y = low + ((high - low) * i) / 9;
    return [seam(y), y];
  });
  const a = [...kept].sort((p, q) => Math.atan2(p[1], p[0] - way * 40) * way - Math.atan2(q[1], q[0] - way * 40) * way);
  // Round the outside, then back up the crack.
  const start = a.findIndex(([, y], i) => y - a[(i + a.length - 1) % a.length][1] < -20 && i > 0);
  const round = start > 0 ? [...a.slice(start), ...a.slice(0, start)] : a;
  return clockwise([...round, ...along.reverse()]);
}

function pieces(p: StampPose, time: number): { all: Piece[]; eye: Piece } {
  const back = p.side === "back";
  const down = p.pressed * PRESS - p.wind * 9;
  const kept = (key: string, half: Knot[], amp: number) =>
    keptRim(`stamp/${key}`, time, (seed) => [through(mirrored(half), amp, seed + key.length, 7)]);
  const handleRim = kept("handle", HANDLE, 0.9);
  const capRim = kept("cap", CAP, 0.8);
  const tashRim = kept("tash", TASH, 0.5);
  const handleAt = loose(p, place(0, down), 1, 40, -190, 0.3);
  const headAt = loose(p, place(0, down - p.wind * 3 - 13 * p.hurt), 2, -60, -260, 0.75);
  const tashAt = loose(p, place(0, down + p.wind * 2 + 5 * p.hurt), 3, 110, -170, 0.5);
  const blockPts = through(mirrored(BLOCK), 1.1, 5, 8);
  const redPts = rubber(0);

  const block = (rim: Rim, at: DOMMatrix): Piece => ({
    rim,
    at,
    paint: (ctx, light) => {
      if (back) {
        plainBack(ctx, rim, light, [[0, 6, 0.03, 150]], 7);
        for (const x of [-72, 72]) splayed(ctx, x, -14, 9, light, 0.4 + x);
        return;
      }
      card(ctx, rim, WOOD, light, { deep: 7, wear: 0.36, on: () => blockFace(ctx, light) });
    },
  });
  const red = (rim: Rim, at: DOMMatrix): Piece => ({
    rim,
    at,
    paint: () => {},
    red: (ctx, light) => printer(ctx, rim.path, light, p.inked),
  });
  const whole = (pts: Pt[], way?: number) => rimOf(way ? split(pts, way) : clockwise([...pts]));
  const body: Piece[] =
    p.gone > 0
      ? [-1, 1].flatMap((way, i) => [
          red(whole(redPts), loose(p, new DOMMatrix(), 4 + i, way * 20, 40)),
          block(whole(blockPts, way), loose(p, new DOMMatrix(), i, way * 120, -90)),
        ])
      : [red(whole(redPts), new DOMMatrix()), block(whole(blockPts), new DOMMatrix())];
  if (p.gone > 0) body.splice(2, 1);

  return {
    all: [
      {
        rim: handleRim,
        at: handleAt,
        paint: (ctx, light) => {
          if (back) plainBack(ctx, handleRim, light, [], 6);
          else card(ctx, handleRim, WOOD, light, { deep: 6, wear: 0.32, on: () => turned(ctx, light) });
        },
      },
      ...body,
      {
        rim: capRim,
        at: headAt,
        paint: (ctx, light) => {
          if (back) plainBack(ctx, capRim, light, [[0, -196, -0.04, 62]], 5);
          else card(ctx, capRim, JAPAN, light, { deep: 5, wear: 0.26, on: () => uniform(ctx, light) });
        },
      },
      {
        rim: tashRim,
        at: tashAt,
        paint: (ctx, light) =>
          card(ctx, tashRim, back ? BOARD : CREAM, light, { deep: 4, wear: 0.2, on: () => (back ? undefined : combed(ctx, light)) }),
      },
    ],
    eye: {
      rim: NOWHERE,
      at: handleAt,
      paint: (ctx, light) => {
        // Under the cap and over the moustache.
        if (back) peephole(ctx, 0, -141, 17, light, 3);
        gaze(ctx, p, 0, -141, back ? 9.5 : 15, lookFrom(p), {
          skin: back ? BOARD : WOOD,
          lid: 0.42,
          slant: -0.06,
          pupil: 0.44,
          under: 0.3,
        });
      },
    },
  };
}

/** On a lathe: bright down one side, dark down the other, and a groove wherever he was cut in. */
function turned(ctx: Ctx, light: Pt): void {
  for (const [x0, x1, a] of [
    [-80, -20, Math.PI],
    [-20, 8, -2],
    [8, 26, 0.3],
    [26, 80, 0.7],
  ])
    facet(
      ctx,
      [
        [x0, -240],
        [x1, -240],
        [x1, 20],
        [x0, 20],
      ],
      WOOD,
      a,
      light,
      0.75,
      a > 0.5 && a < 1 ? 0.45 : 0
    );
  ctx.strokeStyle = css(WOOD.lo, 0.45);
  ctx.lineWidth = 1.3;
  // The grain goes up him, and round a knot.
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    for (let y = -190; y < 10; y += 12) ctx.lineTo(-44 + i * 11 + wander(i * 3 + y * 0.03) * 5, y);
    ctx.stroke();
  }
  // A brass ring for a collar.
  ctx.beginPath();
  cut(ctx, box(-40, -90, 80, 16), 0.5, 3);
  ink(ctx, BRASS.base, 0.35);
  for (const [x, w, a] of [
    [-40, 16, Math.PI],
    [12, 28, 0.4],
  ])
    facet(
      ctx,
      [
        [x, -90],
        [x + w, -90],
        [x + w, -74],
        [x, -74],
      ],
      BRASS,
      a,
      light,
      0.9
    );
  for (const y of [-97, -90, -74, -68, -45]) {
    ctx.fillStyle = css(HOLE, 0.45);
    ctx.fillRect(-60, y, 120, 1.8);
  }
  streak(
    ctx,
    [
      [-40, -124],
      [-42, -140],
      [-36, -156],
    ],
    4,
    0.6
  );
}

/** Black lacquer, a brass band, and a badge with nothing on it. */
function uniform(ctx: Ctx, light: Pt): void {
  facet(
    ctx,
    [
      [-80, -230],
      [80, -230],
      [80, -198],
      [-80, -194],
    ],
    JAPAN,
    -Math.PI / 2,
    light,
    0.5
  );
  ctx.beginPath();
  cut(ctx, box(-60, -183, 120, 11), 0.6, 8);
  ink(ctx, BRASS.base, 0.35);
  facet(
    ctx,
    [
      [16, -183],
      [60, -183],
      [60, -172],
      [16, -172],
    ],
    BRASS,
    0.5,
    light,
    0.8
  );
  streak(
    ctx,
    [
      [-46, -200],
      [-24, -205],
      [2, -206],
    ],
    4,
    0.7
  );
  // The peak of it.
  ctx.beginPath();
  tracePoints(
    ctx,
    through(
      [
        [-54, -168],
        [0, -174],
        [54, -168],
        [52, -150],
        [0, -162],
        [-52, -150],
      ],
      0.5,
      4
    )
  );
  ink(ctx, mix(JAPAN.base, JAPAN.lo, 0.6), 0.2);
  streak(
    ctx,
    [
      [-40, -164],
      [-14, -169],
      [10, -169],
    ],
    2.6,
    0.65
  );
  rivet(ctx, 0, -190, 8.5, BRASS, light);
}

function combed(ctx: Ctx, light: Pt): void {
  for (const way of [-1, 1]) {
    facet(
      ctx,
      [
        [0, -100],
        [way * 30, -112],
        [way * 56, -112],
        [way * 60, -98],
        [0, -92],
      ],
      CREAM,
      Math.PI / 2,
      light,
      0.7
    );
    ctx.strokeStyle = css(CREAM.lo, 0.8);
    ctx.lineWidth = 1.4;
    for (const o of [0, 6, 11]) {
      ctx.beginPath();
      ctx.moveTo(way * 5, -121 + o);
      ctx.quadraticCurveTo(way * 34, -118 + o * 0.8, way * (58 - o * 0.3), -122 + o * 0.7);
      ctx.stroke();
    }
  }
  crease(
    ctx,
    [
      [0, -126],
      [0, -108],
    ],
    light,
    0.6
  );
}

function blockFace(ctx: Ctx, light: Pt): void {
  // The top of him, that you can see a little of; then the front.
  facet(
    ctx,
    [
      [-120, -60],
      [120, -60],
      [120, TOP + 11],
      [-120, TOP + 11],
    ],
    WOOD,
    -Math.PI / 2,
    light,
    0.8
  );
  crease(
    ctx,
    [
      [-120, TOP + 12],
      [120, TOP + 12],
    ],
    light,
    0.4
  );
  ctx.strokeStyle = css(WOOD.lo, 0.5);
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    for (let x = -104; x <= 104; x += 13) ctx.lineTo(x, -18 + i * 10 + wander(i * 5 + x * 0.022) * 7);
    ctx.stroke();
  }
  // The hole that the handle goes down.
  ctx.beginPath();
  ctx.ellipse(0, TOP + 4, 42, 7, 0, 0, TAU);
  ctx.fillStyle = css(HOLE, 0.85);
  ctx.fill();
  label(ctx, light);
  // Bound along the bottom, and at the shoulders.
  const brass = (pts: Pt[], seed: number, a: number) => {
    ctx.save();
    ctx.beginPath();
    cut(ctx, pts, 0.7, seed);
    ctx.fillStyle = css(INK, 0.4);
    ctx.translate(-light[0] * 2, -light[1] * 2);
    ctx.fill();
    ctx.translate(light[0] * 2, light[1] * 2);
    ink(ctx, mix(BRASS.base, a > 0 ? BRASS.lo : BRASS.hi, 0.18), 0.4);
    inkOver(ctx, "gleam", 0.4);
    ctx.restore();
  };
  brass(box(-110, 26, 220, 20), 2, 1);
  for (const way of [-1, 1]) {
    brass(
      [
        [way * 110, -50],
        [way * 58, -50],
        [way * 66, -20],
        [way * 78, -6],
        [way * 110, 2],
      ],
      7 + way,
      way
    );
    streak(
      ctx,
      [
        [way * 66, -30],
        [way * 78, -32],
        [way * 90, -28],
      ],
      3,
      0.7
    );
    rivet(ctx, way * 80, -17, 4.5, BRASS, light);
    rivet(ctx, way * 90, 34, 3.6, BRASS, light);
    rivet(ctx, way * 34, 34, 3.6, BRASS, light);
  }
  ctx.fillStyle = css(BONE, 0.6);
  ctx.fillRect(-98, 27, 196, 1.6);
  chipped(ctx, { ...WOOD, base: WOOD.lo }, light, [
    [-52, 18, 4],
    [58, -2, 3.4],
  ]);
}

/** A paper label, and on it the mark that he makes. */
function label(ctx: Ctx, light: Pt): void {
  ctx.save();
  ctx.translate(0, 0);
  ctx.rotate(-0.02);
  ctx.beginPath();
  cut(ctx, box(-43 - light[0] * 2, -19 - light[1] * 2, 86, 40), 1, 4);
  ctx.fillStyle = css(INK, 0.45);
  ctx.fill();
  ctx.beginPath();
  cut(ctx, box(-43, -19, 86, 40), 1, 4);
  ink(ctx, mix(CREAM.base, BONE, 0.6), 0.3);
  ctx.strokeStyle = css(INK, 0.75);
  ctx.lineWidth = 2;
  disc(ctx, -17, 1, 14.5);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  disc(ctx, -17, 1, 10.5);
  ctx.stroke();
  ctx.fillStyle = css(INK, 0.8);
  ctx.fillRect(-21.5, -3.5, 9, 9);
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    for (let x = 0; x <= 36; x += 3) ctx.lineTo(1 + x, -9 + i * 6.6 + Math.sin(x * 0.42) * 2.2);
    ctx.stroke();
  }
  ctx.restore();
}

/** What hurts. Wet, it shines, and some of it runs. */
function printer(ctx: Ctx, rim: Path2D, light: Pt, inked: number): void {
  if (inked > 0.05) {
    ctx.fillStyle = css(mix(RED, BLOOD, 0.25));
    for (const [i, x] of [-62, -18, 44, 74].entries()) {
      const long = (12 + ((i * 7) % 11)) * inked;
      ctx.beginPath();
      ctx.moveTo(x - 5, FOOT + 6);
      ctx.quadraticCurveTo(x - 2, FOOT + 14, x - 3.2, FOOT + RUBBER + long - 4);
      ctx.arc(x, FOOT + RUBBER + long - 3, 3.4, Math.PI, 0, true);
      ctx.quadraticCurveTo(x + 2, FOOT + 14, x + 5, FOOT + 6);
      ctx.fill();
    }
  }
  ctx.fillStyle = css(mix(BLOOD, INK, 0.35));
  ctx.save();
  ctx.translate(-light[0] * 4, -light[1] * 4);
  ctx.fill(rim);
  ctx.restore();
  ctx.save();
  ctx.clip(rim);
  ctx.beginPath();
  ctx.rect(-HALF, FOOT - 10, HALF * 2, RUBBER + 20);
  ink(ctx, RED, 0.3 * (1 - inked));
  ctx.fillStyle = css(mix(RED, BLOOD, 0.7));
  ctx.fillRect(-HALF, FOOT - 8, HALF * 2, 12);
  if (inked > 0.05) {
    ctx.fillStyle = css(BONE, 0.75 * inked);
    for (let i = 0; i < 9; i++) ctx.fillRect(-84 + i * 19 + wander(i) * 4, FOOT + 6, 8 + wander(i + 7) * 4, 2.2);
  }
  ctx.restore();
}

export function stamp(ctx: Ctx, p: StampPose, time: number, th: Theme): void {
  const { all, eye } = pieces(p, time);
  // His cap comes down over it.
  puppet(ctx, p, th, all, [eye]);
}

/** Only where he would be cut out, for when he is on the other side of the page. */
export function stampOutline(ctx: Ctx, p: StampPose, th: Theme): void {
  puppetOutline(ctx, p, th, pieces(p, 0).all);
}
