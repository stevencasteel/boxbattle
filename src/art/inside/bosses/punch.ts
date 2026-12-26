/**
 * PUNCH, from the side: a heavy foot with a window in it, a great jaw on a hinge at the back, a tooth in that as thick as an
 * arm, and on top of them a short lever, with a pad for the heel of a hand. He is nearly all mouth. His eye is by the hinge,
 * where he has to look along the whole of himself to see out, and what he has eaten shows in the window.
 */

import { gaze } from "./gaze";
import { BOARD, ENAMEL, HOLE, IRON, STEEL } from "./materials";
import { NOWHERE, clockwise, keptRim, rimOf, through, type Knot } from "./outline";
import { card, crease, facet, lookFrom, loose, place, plainBack, puppet, puppetOutline, type Piece } from "./puppet";
import { chipped, peephole, redEdge, rivet, splayed, streak } from "./trim";
import { fillPoints, tracePoints } from "@/art/king/cutting";
import { box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { type Ctx, type Pt } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import { hash } from "@/engine/noise";
import type { PunchPose } from "@/game/inside/bosses/poses";
import { BLOOD, BONE, INK, css, mix, type Theme } from "@/game/palette";

/** Where he is hinged, and how far that opens; and how much farther the lever goes. */
const HINGE: Pt = [-54, 6];
const WIDE = 0.78;
const LIFT = 0.06;
/** Where the tooth is, along the jaw, and half as wide as it is. */
const TOOTH = 98;
const BORE = 23;
/** How much farther out it comes when he means to go right through. */
const LONG = 74;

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
  [-26, 14],
  [-30, -14],
  [-10, -40],
  [36, -50],
  [96, -52],
  [142, -42],
  [160, -14],
  [160, 12],
  [150, 30, 1],
  [122, 23],
  [96, 20],
  [48, 25],
  [12, 31],
];
const LEVER: Knot[] = [
  [-28, -4],
  [-37, -34],
  [-35, -68],
  [-17, -90],
  [10, -95],
  [32, -93, 1],
  [96, -94],
  [118, -100],
  [130, -88],
  [124, -72],
  [106, -66],
  [84, -62],
  [40, -57, 1],
  [20, -44],
  [2, -8],
];
const EYE: Pt = [-1, -62];
/** Over it, a bar of iron, which he can only hold one way. */
const BROW: Pt[] = [
  [-31, -72],
  [-27, -83],
  [22, -106],
  [29, -97],
  [25, -88],
  [-22, -68],
];

const kept = (key: string, time: number, knots: Knot[], amp: number) =>
  keptRim(`punch/${key}`, time, (seed) => [through(knots, amp, seed + key.length)]);

function pieces(p: PunchPose, time: number): { all: Piece[]; eye: Piece } {
  const back = p.side === "back";
  const jaw = loose(p, place(...HINGE, -p.jaw * WIDE), 1, 60, -120, 0.4);
  const lift = -p.jaw * WIDE - 0.05 - (p.jaw * LIFT + p.wind * 0.1);
  const lever = loose(p, place(...HINGE, lift), 2, -90, -190, 0.9);
  // The foot goes round the same hinge, as far as right over behind him.
  const foot = loose(p, place(...HINGE, p.foot).translateSelf(-HINGE[0], -HINGE[1]), 0, -30, -40);
  const tooth = loose(p, place(...HINGE, -p.jaw * WIDE), 3, 150, -60, 0.4);
  const spring = loose(p, place(...HINGE, -p.jaw * WIDE), 4, 30, -260);

  const footRim = kept("foot", time, FOOT, 1.4);
  const jawRim = kept("jaw", time, JAW, 1.5);
  const leverRim = kept("lever", time, LEVER, 1.4);
  const out = p.drill * LONG;
  const toothRim = rimOf([
    [TOOTH - BORE, 0],
    [TOOTH + BORE, 0],
    [TOOTH + BORE + 1, 50 + out],
    [TOOTH + BORE - 5, 72 + out],
    [TOOTH - BORE + 5, 72 + out],
    [TOOTH - BORE - 1, 50 + out],
  ]);
  const springRim = rimOf(clockwise(box(62, -76 - 60 * (p.jaw * LIFT + p.wind * 0.1), 22, 40)));
  const browRim = rimOf(clockwise([...BROW]));

  return {
    all: [
      { rim: springRim, at: spring, paint: (ctx) => coil(ctx, 73, -44, -68 - 60 * (p.jaw * LIFT + p.wind * 0.1)) },
      { rim: toothRim, at: tooth, paint: (ctx, light) => tube(ctx, light, out), red: (ctx) => teeth(ctx, out) },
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
        // What he does about anybody who thinks that it is a seat.
        ...(p.buck > 0.05 && {
          red: (ctx: Ctx) => redEdge(ctx, [-34, -78], [124, -97], { teeth: 7, deep: 30 * p.buck, rough: 0.12 }, 4, 8),
        }),
      },
    ],
    eye: {
      rim: NOWHERE,
      at: lever,
      paint: (ctx, light) => {
        const look = lookFrom(p, lift);
        if (back) peephole(ctx, ...EYE, 23, light, 4);
        gaze(ctx, p, ...EYE, back ? 13 : 20, look, { skin: back ? BOARD : ENAMEL, lid: 0.14, slant: -0.4, pupil: 0.42 });
        // Up in the middle, and it goes up farther the less he likes it.
        const s = back ? BOARD : IRON;
        ctx.translate(-2, -8 * p.wind - 9 * p.hurt);
        ctx.rotate(-0.12 * (p.wind + p.hurt));
        card(ctx, browRim, s, light, { deep: 4, wear: 0.3, glint: 0.9, bevel: 1.8 });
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

/** A steel tube. */
function tube(ctx: Ctx, light: Pt, out: number): void {
  const l = TOOTH - BORE;
  const h = 54 + out;
  ctx.beginPath();
  cut(ctx, box(l, 0, BORE * 2, h), 0.6, 3);
  ink(ctx, STEEL.base, 0.3);
  const strips = [0, 0.16, 0.38, 0.7, 1];
  strips.slice(1).forEach((b, i) => {
    const a = strips[i];
    const at = (u: number, y: number): Pt => [lerp(l, l + BORE * 2, u), y];
    facet(ctx, [at(a, 0), at(b, 0), at(b, h), at(a, h)], STEEL, -Math.PI + ((a + b) / 2) * Math.PI, light, 0.9);
  });
  // In the shade of the jaw it comes out of.
  ctx.fillStyle = css(INK, 0.35);
  ctx.fillRect(l, 18, BORE * 2, 9);
}

/** Sharp all round the end of it. You can see a little way up inside. */
function teeth(ctx: Ctx, out: number): void {
  const [l, r] = [TOOTH - BORE, TOOTH + BORE];
  ctx.translate(0, out);
  ctx.beginPath();
  ctx.ellipse(TOOTH, 53, BORE, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = css(mix(BLOOD, HOLE, 0.45));
  ctx.fill();
  redEdge(ctx, [r + 1.5, 51], [l - 1.5, 51], { teeth: 4, deep: 23, rough: 0.09 }, 5, 9);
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
  // The top of his snout, the side of it, and the shade under his cheek.
  facet(
    ctx,
    [
      [-40, -70],
      [150, -70],
      [138, -30],
      [30, -30],
      [-8, -16],
      [-40, -4],
    ],
    ENAMEL,
    -Math.PI / 2,
    light,
    0.55
  );
  facet(
    ctx,
    [
      [-40, 12],
      [20, -2],
      [132, -4],
      [170, 6],
      [170, 40],
      [-40, 40],
    ],
    ENAMEL,
    Math.PI / 2 - 0.2,
    light,
    0.66,
    0.3
  );
  facet(
    ctx,
    [
      [138, -30],
      [150, -70],
      [180, -40],
      [180, 40],
      [140, 40],
      [132, -4],
    ],
    ENAMEL,
    0.1,
    light,
    0.55,
    0.25
  );
  // A bare steel lip.
  fillLip(ctx, light);
  streak(
    ctx,
    [
      [0, -28],
      [34, -39],
      [70, -42],
      [104, -42],
    ],
    7,
    0.75
  );
  streak(
    ctx,
    [
      [114, -41],
      [124, -38],
      [130, -35],
    ],
    6,
    0.7
  );
  chipped(ctx, IRON, light, [
    [148, -10, 7],
    [22, 10, 5],
    [84, -8, 3.6],
    [-14, -20, 4],
    [58, 4, 3],
  ]);
  // Two bolts, where the tooth is held.
  for (const x of [TOOTH - 14, TOOTH + 14]) rivet(ctx, x, -16, 5, STEEL, light);
}

function fillLip(ctx: Ctx, light: Pt): void {
  ctx.beginPath();
  tracePoints(
    ctx,
    through(
      [
        [170, 14],
        [96, 9],
        [48, 14],
        [6, 20],
        [6, 44, 1],
        [170, 44, 1],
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
      [6, 20],
      [48, 14],
      [96, 9],
      [170, 14],
    ],
    light,
    0.5
  );
}

function leverFace(ctx: Ctx, light: Pt): void {
  // Down the side of his head and along under the pad, away from the light.
  facet(
    ctx,
    [
      [-50, 10],
      [-12, -34],
      [24, -46],
      [36, -71],
      [104, -73],
      [140, -72],
      [140, -40],
      [20, -20],
      [10, 10],
    ],
    ENAMEL,
    Math.PI / 2 - 0.3,
    light,
    0.62,
    0.3
  );
  // Where a hand goes, and has gone for years: worn down to the iron, and rolled over at the end.
  fillPoints(
    ctx,
    [
      [38, -110],
      [102, -110],
      [98, -86],
      [70, -84],
      [42, -85],
    ],
    css(IRON.base)
  );
  inkOver(ctx, "gleam", 0.45);
  crease(
    ctx,
    [
      [100, -92],
      [103, -78],
      [116, -76],
      [120, -87],
      [111, -90],
    ],
    light,
    0.6,
    2
  );
  streak(
    ctx,
    [
      [-30, -40],
      [-30, -60],
      [-20, -78],
    ],
    6,
    0.75
  );
  chipped(ctx, IRON, light, [
    [52, -66, 4],
    [-28, -20, 4.5],
  ]);
}

export function punch(ctx: Ctx, p: PunchPose, time: number, th: Theme): void {
  const { all, eye } = pieces(p, time);
  puppet(ctx, p, th, all, [eye]);
}

/** Only where he would be cut out, for when he is on the other side of the page. */
export function punchOutline(ctx: Ctx, p: PunchPose, th: Theme): void {
  puppetOutline(ctx, p, th, pieces(p, 0).all);
}
