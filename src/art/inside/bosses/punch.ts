/**
 * PUNCH, from the side: a heavy foot with a window in it, a jaw on a hinge at the back, a lever on top of that, and a round
 * tooth. The jaw is his mouth, the lever is his brow, and what he has eaten shows in the window.
 */

import { gaze } from "./gaze";
import { BOARD, ENAMEL, HOLE, IRON, STEEL } from "./materials";
import { through, type Knot } from "./outline";
import { card, crease, facet, lookFrom, loose, place, plainBack, puppet, puppetOutline, type Piece } from "./puppet";
import { chipped, peephole, redEdge, rivet, splayed, streak } from "./trim";
import { keptPath, tracePoints } from "@/art/king/cutting";
import { box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { type Ctx, type Pt } from "@/art/paper/pen";
import { hash } from "@/engine/noise";
import type { PunchPose } from "@/game/inside/bosses/poses";
import { BLOOD, BONE, INK, css, mix, type Theme } from "@/game/palette";

/** Where he is hinged, and how far that opens; and how much farther the lever goes. */
const HINGE: Pt = [-54, 6];
const WIDE = 0.78;
const LIFT = 0.2;
/** Where the tooth is, along the jaw, and half as wide as it is. */
const TOOTH = 96;
const BORE = 18;

const FOOT: Knot[] = [
  [-84, 92, 1],
  [-88, 50],
  [-82, 6],
  [-62, -18],
  [-36, -8],
  [-26, 26, 1],
  [20, 32],
  [80, 27, 1],
  [92, 44],
  [90, 92, 1],
];
const JAW: Knot[] = [
  [-24, 10],
  [-26, -26],
  [4, -52],
  [52, -58],
  [104, -46],
  [138, -18],
  [142, 10],
  [132, 24, 1],
  [96, 18],
  [48, 24],
  [12, 28],
];
const LEVER: Knot[] = [
  [-30, -10],
  [-36, -44],
  [-20, -78],
  [10, -102],
  [36, -122],
  [66, -122],
  [88, -106],
  [126, -101],
  [152, -98],
  [165, -82],
  [156, -65],
  [126, -62],
  [92, -66],
  [54, -72],
  [16, -54],
  [0, -14],
];
const EYE: Pt = [50, -95];

const kept = (key: string, time: number, knots: Knot[], amp: number) =>
  keptPath(`punch/${key}`, time, (p, seed) => tracePoints(p, through(knots, amp, seed + key.length)));

function pieces(p: PunchPose, time: number): { all: Piece[]; eye: Piece } {
  const back = p.side === "back";
  const jaw = loose(p, place(...HINGE, -p.jaw * WIDE), 1, 60, -120);
  const lever = loose(p, place(...HINGE, -p.jaw * (WIDE + LIFT) - p.wind * 0.07), 2, -90, -190);
  const foot = loose(p, new DOMMatrix(), 0, -30, -40);
  const tooth = loose(p, place(...HINGE, -p.jaw * WIDE), 3, 150, -60);
  const spring = loose(p, place(...HINGE, -p.jaw * WIDE), 4, 30, -260);

  const footRim = kept("foot", time, FOOT, 1.4);
  const jawRim = kept("jaw", time, JAW, 1.5);
  const leverRim = kept("lever", time, LEVER, 1.4);
  const toothRim = new Path2D();
  tracePoints(toothRim, [
    [TOOTH - BORE, 0],
    [TOOTH + BORE, 0],
    [TOOTH + BORE + 1, 46],
    [TOOTH + BORE - 5, 62],
    [TOOTH - BORE + 5, 62],
    [TOOTH - BORE - 1, 46],
  ]);
  const springRim = new Path2D();
  const long = 26 + 26 * (p.jaw * LIFT + p.wind * 0.07) * 4;
  springRim.rect(106, -44 - long, 22, long + 2);

  return {
    all: [
      { rim: springRim, at: spring, paint: (ctx) => coil(ctx, 117, -44, -46 - long) },
      { rim: toothRim, at: tooth, paint: (ctx, light) => bite(ctx, light) },
      {
        rim: footRim,
        at: foot,
        paint: (ctx, light) => {
          if (back) {
            plainBack(ctx, footRim, light, [[12, 66, 0.05, 104]], 7);
            return;
          }
          card(ctx, footRim, IRON, light, { deep: 7, wear: 0.4, on: () => footFace(ctx, light, p.fed) });
        },
      },
      {
        rim: jawRim,
        at: jaw,
        paint: (ctx, light) => {
          if (back) {
            plainBack(ctx, jawRim, light, [[86, -18, 0.35, 84]], 6);
            crease(
              ctx,
              [
                [0, -40],
                [134, 12],
              ],
              light,
              0.22
            );
            return;
          }
          card(ctx, jawRim, ENAMEL, light, { deep: 6, wear: 0.3, on: () => jawFace(ctx, light) });
        },
      },
      {
        rim: leverRim,
        at: lever,
        paint: (ctx, light) => {
          if (back) {
            plainBack(ctx, leverRim, light, [], 5);
            splayed(ctx, 0, 0, 12, light);
            return;
          }
          card(ctx, leverRim, ENAMEL, light, { deep: 5, wear: 0.3, on: () => leverFace(ctx, light) });
          rivet(ctx, 0, 0, 13, STEEL, light);
        },
      },
    ],
    eye: {
      rim: new Path2D(),
      at: lever,
      paint: (ctx, light) => {
        const look = lookFrom(p, -p.jaw * (WIDE + LIFT));
        if (back) peephole(ctx, ...EYE, 21, light, 4);
        gaze(ctx, p, ...EYE, back ? 12 : 17, look, { skin: back ? BOARD : ENAMEL, lid: 0.24, slant: -0.42, pupil: 0.46 });
      },
    },
  };
}

/** What keeps his brow up. */
function coil(ctx: Ctx, x: number, from: number, to: number): void {
  const n = 5;
  ctx.lineJoin = "round";
  for (const [w, c] of [
    [6.5, INK],
    [3.4, STEEL.base],
    [1.2, STEEL.hi],
  ] as const) {
    ctx.beginPath();
    for (let i = 0; i <= n * 2; i++) ctx.lineTo(x + (i % 2 ? 8 : -8), from + ((to - from) * i) / (n * 2));
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.stroke();
  }
}

/** A steel tube, sharp all round the end of it. */
function bite(ctx: Ctx, light: Pt): void {
  const [l, r] = [TOOTH - BORE, TOOTH + BORE];
  ctx.beginPath();
  cut(ctx, box(l, 0, BORE * 2, 48), 0.6, 3);
  ink(ctx, STEEL.base, 0.3);
  const strips = [0, 0.18, 0.4, 0.72, 1];
  strips.slice(1).forEach((b, i) => {
    const a = strips[i];
    const lean = Math.PI - ((a + b) / 2) * Math.PI;
    facet(
      ctx,
      [
        [l + (r - l) * a, 0],
        [l + (r - l) * b, 0],
        [l + (r - l) * b, 48],
        [l + (r - l) * a, 48],
      ],
      STEEL,
      -lean,
      light,
      0.9
    );
  });
  // You can see a little way up inside it.
  ctx.beginPath();
  ctx.ellipse(TOOTH, 48, BORE, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = css(mix(BLOOD, HOLE, 0.45));
  ctx.fill();
  redEdge(ctx, [r + 1.5, 46], [l - 1.5, 46], { teeth: 4, deep: 17, rough: 0.09 }, 5, 7);
}

function footFace(ctx: Ctx, light: Pt, fed: number): void {
  // Cast in one piece: the top of it, then the side.
  facet(
    ctx,
    [
      [-30, 20],
      [96, 20],
      [96, 41],
      [-22, 41],
    ],
    IRON,
    -Math.PI / 2,
    light,
    0.85
  );
  facet(
    ctx,
    [
      [-100, 100],
      [-100, 82],
      [100, 80],
      [100, 100],
    ],
    IRON,
    Math.PI / 2,
    light,
    0.75,
    0.4
  );
  // The hole that the tooth goes down.
  ctx.beginPath();
  ctx.ellipse(HINGE[0] + TOOTH, 32, BORE + 3, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = css(HOLE);
  ctx.fill();
  tray(ctx, light, fed);
}

/** What he has had so far. */
function tray(ctx: Ctx, light: Pt, fed: number): void {
  const [x, y, w, h] = [-50, 50, 120, 28];
  ctx.save();
  ctx.beginPath();
  cut(ctx, box(x, y, w, h), 1, 6);
  ctx.fillStyle = css(HOLE);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const n = Math.round(fed * 34);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 13);
    const u = x + 5 + ((i % 13) * (w - 8)) / 13 + hash(i) * 5 + (row % 2) * 4;
    const v = y + h - 5 - row * 8 - hash(i + 60) * 4;
    ctx.beginPath();
    ctx.ellipse(u, v, 7, 3 + hash(i + 9) * 3.4, hash(i + 20) * 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = css(mix(BONE, INK, 0.5));
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(u + light[0], v + light[1] * 1.6, 6.6, 2.8 + hash(i + 9) * 3.2, hash(i + 20) * 2 - 1, 0, Math.PI * 2);
    ctx.fillStyle = css(mix(BONE, i % 3 ? BONE : ENAMEL.base, 0.35));
    ctx.fill();
  }
  // The glass in front of it.
  ctx.beginPath();
  for (const [a, b] of [
    [12, 26],
    [32, 37],
  ]) {
    ctx.moveTo(x + a + 14, y);
    ctx.lineTo(x + b + 14, y);
    ctx.lineTo(x + b, y + h);
    ctx.lineTo(x + a, y + h);
    ctx.closePath();
  }
  ctx.fillStyle = css(BONE, 0.16);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  cut(ctx, box(x, y, w, h), 1, 6);
  ctx.strokeStyle = css(mix(STEEL.base, IRON.base, 0.4));
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function jawFace(ctx: Ctx, light: Pt): void {
  // His cheek, and the shade under it.
  facet(
    ctx,
    [
      [-40, 8],
      [20, -8],
      [112, -14],
      [150, 0],
      [150, 40],
      [-40, 40],
    ],
    ENAMEL,
    Math.PI / 2 - 0.2,
    light,
    0.62,
    0.3
  );
  facet(
    ctx,
    [
      [112, -14],
      [104, -60],
      [160, -40],
      [160, 0],
    ],
    ENAMEL,
    -0.1,
    light,
    0.5
  );
  // A bare steel lip.
  ctx.beginPath();
  tracePoints(
    ctx,
    through(
      [
        [150, 12],
        [96, 8],
        [48, 14],
        [6, 18],
        [6, 40, 1],
        [150, 40, 1],
      ],
      0.6,
      2
    )
  );
  ink(ctx, STEEL.base, 0.45);
  inkOver(ctx, "drag", 0.3);
  crease(
    ctx,
    [
      [6, 18],
      [48, 14],
      [96, 8],
      [150, 12],
    ],
    light,
    0.5
  );
  streak(
    ctx,
    [
      [2, -38],
      [30, -47],
      [62, -49],
      [92, -44],
    ],
    7,
    0.75
  );
  streak(
    ctx,
    [
      [100, -41],
      [110, -36],
      [116, -31],
    ],
    6,
    0.7
  );
  chipped(ctx, IRON, light, [
    [136, -10, 7],
    [22, 6, 5],
    [84, -4, 3.6],
    [-14, -34, 4],
    [70, 9, 3],
  ]);
}

function leverFace(ctx: Ctx, light: Pt): void {
  facet(
    ctx,
    [
      [-50, 0],
      [-20, -46],
      [24, -80],
      [92, -80],
      [140, -68],
      [190, -76],
      [190, -40],
      [40, -40],
      [10, 0],
    ],
    ENAMEL,
    Math.PI / 2 - 0.3,
    light,
    0.62,
    0.3
  );
  streak(
    ctx,
    [
      [-28, -46],
      [-14, -72],
      [10, -90],
    ],
    7,
    0.75
  );
  // Where a thumb goes, and has gone for years.
  ctx.beginPath();
  tracePoints(
    ctx,
    through(
      [
        [106, -96],
        [130, -96],
        [152, -92],
        [156, -84],
        [138, -84],
        [112, -88],
      ],
      0.8,
      4
    )
  );
  ink(ctx, IRON.base, 0.45);
  chipped(ctx, IRON, light, [
    [92, -72, 4.5],
    [158, -72, 5],
    [-28, -20, 4.5],
    [28, -112, 4],
  ]);
}

export function punch(ctx: Ctx, p: PunchPose, time: number, th: Theme): void {
  const { all, eye } = pieces(p, time);
  puppet(ctx, p, th, all, [eye]);
}

/** Only where he would be cut out, for when he is on the other side of the page. */
export function punchOutline(ctx: Ctx, p: PunchPose, th: Theme): void {
  puppetOutline(ctx, p, th, pieces(p, 0).all, 230 + 500 * p.gone);
}
