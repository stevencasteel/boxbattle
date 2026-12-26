/**
 * One of THE SHEARS. The ring you would put a finger through is his head, with his eye in it like a monocle; then a neck and
 * a bow tie; then the hole where the rivet was; and the rest of him is edge. They were a pair, and never twins: one has a
 * round ring and a needle of a point, and the other a long one, and the point clipped.
 */

import { gaze } from "./gaze";
import { BOARD, CREAM, HOLE, JAPAN, STEEL } from "./materials";
import { NOWHERE, clockwise, keptRim, rimOf, through, type Knot } from "./outline";
import { card, crease, facet, lookFrom, loose, place, plainBack, puppet, puppetOutline, type Piece } from "./puppet";
import { redEdge, rivet, splayed, streak } from "./trim";
import { inkOver } from "@/art/paper/ink";
import { disc, type Ctx, type Pt } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import type { BladePose } from "@/game/inside/bosses/poses";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";

/** From where the rivet was: forwards along x is the point, and the edge is on the side of +y. */
interface Make {
  steel: Knot[];
  /** Where the edge begins and ends. */
  edge: readonly [Pt, Pt];
  /** The ridge down it. */
  ridge: readonly [Pt, Pt];
  shank: Knot[];
  /** The ring: its middle, how far it goes each way, how thick it is, and how it leans. */
  ring: readonly [number, number, number, number, number, number];
  eye: readonly [number, number, number];
  teeth: number;
  lid: number;
  slant: number;
}

const MAKES: readonly [Make, Make] = [
  {
    steel: [
      [-20, -15, 1],
      [30, -21],
      [90, -17],
      [157, 11, 1],
      [80, 14],
      [20, 15, 1],
      [6, 21],
      [-18, 15, 1],
    ],
    edge: [
      [158, 11],
      [21, 14],
    ],
    ridge: [
      [-16, -2],
      [150, 8],
    ],
    shank: [
      [10, -13, 1],
      [-28, -8],
      [-46, 4],
      [-52, 30],
      [-34, 30],
      [-22, 16],
      [8, 15, 1],
    ],
    ring: [-66, 23, 32, 32, 10, 0],
    eye: [-66, 23, 19],
    teeth: 17,
    lid: 0.3,
    slant: 0.13,
  },
  {
    steel: [
      [-20, -16, 1],
      [30, -26],
      [96, -25],
      [142, -10],
      [154, 2, 1],
      [149, 14, 1],
      [80, 15],
      [20, 15, 1],
      [4, 22],
      [-18, 16, 1],
    ],
    edge: [
      [150, 14],
      [21, 14],
    ],
    ridge: [
      [-16, -4],
      [148, 2],
    ],
    shank: [
      [10, -14, 1],
      [-20, -11],
      [-38, 0],
      [-42, 26],
      [-24, 28],
      [-16, 16],
      [8, 15, 1],
    ],
    ring: [-58, 27, 45, 27, 9, -0.16],
    eye: [-73, 29, 14.5],
    teeth: 13,
    lid: 0.42,
    slant: -0.1,
  },
];

const TIE: Knot[] = [
  [5, -4, 1],
  [12, -14],
  [13, -25, 1],
  [0, -23],
  [-13, -25, 1],
  [-12, -14],
  [-5, -4, 1],
  [-5, 4, 1],
  [-12, 14],
  [-13, 25, 1],
  [0, 23],
  [13, 25, 1],
  [12, 14],
  [5, 4, 1],
];

/** The same one, turned over, so that its edge is on the other side. */
const over = (k: Make): Make => {
  const knots = (q: Knot[]) => [...q].reverse().map(([x, y, hard]): Knot => [x, -y, hard]);
  const flip = ([x, y]: Pt): Pt => [x, -y];
  const [x, y, w, h, thick, lean] = k.ring;
  return {
    ...k,
    steel: knots(k.steel),
    shank: knots(k.shank),
    edge: [flip(k.edge[1]), flip(k.edge[0])],
    ridge: [flip(k.ridge[0]), flip(k.ridge[1])],
    ring: [x, -y, w, h, thick, -lean],
    eye: [k.eye[0], -k.eye[1], k.eye[2]],
  };
};
const TURNED = MAKES.map(over);

/** For the pair of them, riveted together again: `flip` for the one that is the other way up. */
interface Riveted {
  flip: boolean;
}

/** One of them, about where its rivet was, pointing along `a`. `n` is only for how it comes to pieces. */
export function bladePieces(p: BladePose, a: number, time: number, riveted?: Riveted, n = 0): { all: Piece[]; eye: Piece } {
  const up = riveted?.flip ? -1 : 1;
  const k = (riveted?.flip ? TURNED : MAKES)[p.which];
  const back = p.side === "back";
  const at = place(0, 0, a);
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const steelAt = loose(p, at, n, c * 90, s * 60 - 80);
  const handleAt = loose(p, at, n + 1, -c * 90, -s * 60 - 150, 0.7);
  const tieAt = loose(p, at.translate(-33, 5 * up, 0).rotate(8 * up), n + 2, s * 60, -240, 3);
  const key = `blade/${p.which}/${up}/`;
  const steelRim = keptRim(`${key}steel${!!riveted}`, time, (seed) => {
    const steel = through(k.steel, 0.9, seed + p.which * 5, 12);
    // Nothing in the hole. You can see through.
    return riveted ? [steel] : [steel, round(1, -1, 7.5)];
  });
  const shankRim = keptRim(`${key}shank`, time, (seed) => [through(k.shank, 0.8, seed + 3)]);
  const ringRim = keptRim(`${key}ring`, time, (seed) => {
    const [x, y, w, h, thick, lean] = k.ring;
    return [oval(x, y, w, h, lean, 1.1, seed), oval(x, y, w - thick, h - thick, lean, 0.7, seed + 9).reverse()];
  });
  const parts = [shankRim, ringRim];
  const handleRim = keptRim(`${key}handle`, time, () => parts.flatMap(({ rings }) => rings));
  const tieRim = keptRim(`${key}tie`, time, (seed) => [through(TIE, 0.6, seed, 5)]);
  const eyeRim = rimOf(clockwise(round(k.eye[0], k.eye[1], k.eye[2] * 1.2)));

  return {
    all: [
      {
        rim: handleRim,
        at: handleAt,
        paint: (ctx, light) => {
          if (back) plainBack(ctx, handleRim, light, [], 5, parts);
          else card(ctx, handleRim, JAPAN, light, { deep: 5, wear: 0.25, glint: 0.6, bevel: 2.4, parts, on: () => lacquer(ctx, k) });
        },
      },
      {
        rim: steelRim,
        at: steelAt,
        paint: (ctx, light) => {
          if (back) plainBack(ctx, steelRim, light, [[62, -4 * up, 0.06, 62]], 5);
          else card(ctx, steelRim, STEEL, light, { deep: 5, wear: 0.34, on: () => ground(ctx, k, light, up) });
          if (!riveted) return;
          if (back) splayed(ctx, 0, 0, 10, light);
          else rivet(ctx, 0, 0, 11.5, STEEL, light);
        },
        red: (ctx) => {
          const out = p.sharp ?? 1;
          if (out > 0.03) redEdge(ctx, k.edge[0], k.edge[1], { teeth: k.teeth, deep: 8.5 * out, rough: 0.1 }, 4 + p.which, 7 * out);
        },
      },
      {
        rim: tieRim,
        small: true,
        at: tieAt,
        paint: (ctx, light) => {
          card(ctx, tieRim, back ? BOARD : CREAM, light, { deep: 3, wear: 0.2, on: () => (back ? undefined : knot(ctx, light)) });
        },
      },
      {
        rim: eyeRim,
        small: true,
        at: handleAt,
        paint: (ctx) => {
          ctx.fillStyle = css(HOLE);
          ctx.fill(eyeRim.path);
        },
      },
    ],
    eye: {
      rim: NOWHERE,
      at: handleAt,
      paint: (ctx) => {
        const [x, y, r] = k.eye;
        ctx.translate(x, y);
        // His head goes round, and he goes on looking at you the right way up.
        ctx.rotate(-a);
        gaze(ctx, p, 0, 0, r, lookFrom(p), { skin: back ? BOARD : JAPAN, lid: k.lid, slant: k.slant, pupil: 0.42, under: 0.24 });
      },
    },
  };
}

/** A hole: the other way round from everything else. */
function round(x: number, y: number, r: number): Pt[] {
  return Array.from({ length: 14 }, (_, i): Pt => [x + Math.cos((-i / 14) * TAU) * r, y + Math.sin((-i / 14) * TAU) * r]);
}

function oval(x: number, y: number, w: number, h: number, lean: number, amp: number, seed: number): Pt[] {
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  const ring = Array.from({ length: 12 }, (_, i): Knot => {
    const [u, v] = [Math.cos((i / 12) * TAU) * w, Math.sin((i / 12) * TAU) * h];
    return [x + u * c - v * s, y + u * s + v * c];
  });
  return through(ring, amp, seed, 6);
}

/** Hollow ground: a flat along the back of it, and then down to the edge. */
function ground(ctx: Ctx, k: Make, light: Pt, up: number): void {
  const [[ax, ay], [bx, by]] = k.ridge;
  facet(
    ctx,
    [
      [-30, -40],
      [170, -40],
      [bx + 20, by],
      [ax - 20, ay],
    ],
    STEEL,
    -Math.PI / 2,
    light,
    1
  );
  facet(
    ctx,
    [
      [ax - 20, ay],
      [bx + 20, by],
      [170, 40],
      [-30, 40],
    ],
    STEEL,
    Math.PI / 2,
    light,
    1
  );
  inkOver(ctx, "drag", 0.22);
  crease(ctx, k.ridge, light, 0.35, 1.4);
  // The square end of it, by the rivet.
  facet(
    ctx,
    [
      [-30, -40],
      [15, -40],
      [19, 40],
      [-30, 40],
    ],
    STEEL,
    Math.PI,
    light,
    0.55,
    0.4
  );
  streak(
    ctx,
    [
      [34, ay - 9 * up],
      [66, ay - 10 * up],
      [104, ay - 7 * up],
    ],
    4.5,
    0.8
  );
}

function lacquer(ctx: Ctx, k: Make): void {
  const [x, y, w, h, thick, lean] = k.ring;
  const mid = (a: number): Pt => {
    const [u, v] = [Math.cos(a) * (w - thick * 0.5), Math.sin(a) * (h - thick * 0.5)];
    return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)];
  };
  ctx.lineCap = "round";
  streak(ctx, [3.3, 3.6, 3.9, 4.2, 4.5].map(mid), 3.4, 0.7);
  streak(ctx, [0.6, 0.85, 1.1].map(mid), 2.6, 0.4);
}

function knot(ctx: Ctx, light: Pt): void {
  for (const way of [-1, 1]) {
    facet(
      ctx,
      [
        [0, 0],
        [-16, way * 28],
        [-3, way * 28],
      ],
      CREAM,
      Math.PI,
      light,
      0.9
    );
    facet(
      ctx,
      [
        [0, 0],
        [16, way * 28],
        [5, way * 28],
      ],
      CREAM,
      0,
      light,
      0.9
    );
  }
  disc(ctx, 0, 0, 5.5);
  ctx.fillStyle = css(mix(BONE, INK, 0.08));
  ctx.fill();
  ctx.strokeStyle = css(INK, 0.55);
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

/** Which way it points, on somebody who may have been turned to face the other way. */
export const pointed = (p: BladePose, a = p.a): number => (p.face < 0 ? Math.PI - a : a) - p.tilt * (p.face < 0 ? -1 : 1);

export function blade(ctx: Ctx, p: BladePose, time: number, th: Theme): void {
  const { all, eye } = bladePieces(p, pointed(p), time);
  puppet(ctx, p, th, all, [eye]);
}

/** Only where it would be cut out, for when it is on the other side of the page. */
export function bladeOutline(ctx: Ctx, p: BladePose, th: Theme): void {
  puppetOutline(ctx, p, th, bladePieces(p, pointed(p), 0).all);
}
