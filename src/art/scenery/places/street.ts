/** Farther along the same road: a street with the lights off. */

import { box, cut, gouge } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { ALONG, DOWN, card, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { ridge } from "@/art/scenery/cutouts/land";
import { clouds } from "@/art/scenery/cutouts/weather";
import { crown } from "@/art/scenery/cutouts/signs";
import { SHOP, crownShop } from "@/art/scenery/cutouts/shop";
import { creeper } from "@/art/scenery/hanging/onStrings";
import { type Paint, type Place, type Rand, type Tones } from "@/art/scenery/place";
import { ruins } from "./ruins";
import { css, mix } from "@/game/palette";

/** The tops of them: a plain gable, steps, one with a slope to it, and one with a flat front to look taller than it is. */
const TOPS: readonly ((w: number) => Pt[])[] = [
  (w) => [
    [0, 0],
    [w / 2, -w * 0.62],
    [w, 0],
  ],
  (w) =>
    [0, 1, 2, 3, 4, 5, 6].flatMap((i): Pt[] => {
      const up = -(3 - Math.abs(3 - i)) * w * 0.2;
      return [
        [(i * w) / 7, up],
        [((i + 1) * w) / 7, up],
      ];
    }),
  (w) => [
    [0, -w * 0.16],
    [w, -w * 0.62],
  ],
  (w) => [
    [0, 0],
    [w * 0.12, 0],
    [w * 0.12, -w * 0.3],
    [w * 0.88, -w * 0.3],
    [w * 0.88, 0],
    [w, 0],
  ],
];

/** One narrow house, with its feet at `x` and its head somewhere else. `lit` is where the light gets to one edge of it: which, and from how far down to how far. */
function front(
  q: Ctx,
  r: Rand,
  c: Tones,
  [x, w, top, lean, kind]: readonly [number, number, number, number, number],
  lit?: readonly [to: 1 | -1, from: number, until: number]
): void {
  q.save();
  q.translate(x, 900);
  q.rotate(lean);
  q.translate(0, top - 900);
  const trace = () => {
    cut(q, [...TOPS[kind](w), [w, 1100 - top], [0, 1100 - top]], 2.2, x + kind, 40);
  };
  card(q, trace, c.body, 18);
  inside(q, trace, () => {
    gougeMarks(q, r, [0, -w, w, 1000], 40, c.dim, 0.6, DOWN, 80, 3);
    for (let y = 46; y < 420; y += 92)
      for (const u of [0.2, 0.58]) {
        q.fillStyle = css(c.dim, 0.85);
        q.beginPath();
        cut(q, box(w * u, y, w * 0.22, 46), 1.2, y + u);
        q.fill();
      }
    if (lit) worn(q, r, c, lit[0] > 0 ? w - 2 : 2, lit[1], lit[2]);
  });
  q.restore();
}

/** An edge that has the light behind it, down from one place to another: a few cuts, no two alike, and less of them the farther down. */
function worn(q: Ctx, r: Rand, c: Tones, x: number, from: number, until: number): void {
  for (let y = from, i = 0; y < until; i++) {
    const u = (y - from) / (until - from);
    const long = 50 + r() * 100;
    q.fillStyle = css(mix(c.body, c.sun, 0.66 * (1 - u) + 0.1));
    q.beginPath();
    gouge(q, x + (r() - 0.5) * 3, y, Math.PI / 2 + (r() - 0.5) * 0.02, long, 4 + r() * 5 * (1 - u), (r() - 0.5) * 4);
    q.fill();
    y += long * (0.7 + r() * 0.7);
  }
}

/** Nobody has a lamp on. */
const dark = (c: Tones): Tones => ({ ...c, body: mix(c.body, c.th.wall, 0.78), dim: mix(c.dim, c.th.wall, 0.6) });
/** Where the first of them is, on the sheet that they are on. */
const HERE = 880;
/** They have been leaning together so long that it looks like something they are saying. Then there is a gap, with the light in it. */
const houses: Paint = (q, c, r) => {
  const d = dark(c);
  front(q, r, d, [-30, 160, 290, 0.02, 0]);
  front(q, r, d, [220, 150, 330, 0.06, 0]);
  front(q, r, d, [80, 176, 206, 0.045, 3]);
  front(q, r, d, [340, 180, 176, 0.1, 1], [1, 30, 620]);
  // And the one on the other side of the gap is about to say it louder.
  front(q, r, d, [1470, 170, 270, -0.05, 3]);
  front(q, r, d, [1640, 170, 200, -0.03, 1]);
  front(q, r, d, [1330, 190, 150, -0.17, 0], [-1, 10, 640]);
};

/** How wide the way into it is, and how thick each side of that. */
const GATE = { wide: 680, side: 110 } as const;
/**
 * The way into it. It is a good deal higher than anybody but him has ever needed, the top of it is out of sight, and it has his
 * sign cut through it. You see all of the rest from under there.
 */
const gateway: Paint = (q, c, r) => {
  const d = dark(c);
  const [x, w] = [40 + GATE.side, GATE.wide];
  const wall = () => {
    cut(
      q,
      [
        [40, 1080],
        [48, 470],
        [22, 470],
        [22, 400],
        [44, 400],
        [40, -60],
        [x + w + 98, -60],
        [x + w + 100, 330],
        [x + w + 122, 330],
        [x + w + 122, 400],
        [x + w + 97, 400],
        [x + w + 104, 1080],
      ],
      3,
      8,
      36
    );
    // The arch of it: flat, with a point to it that isn't quite in the middle.
    q.moveTo(x, 1090);
    q.lineTo(x - 4, 520);
    q.quadraticCurveTo(x + 6, 290, x + w * 0.52, 196);
    q.quadraticCurveTo(x + w - 8, 300, x + w + 3, 540);
    q.lineTo(x + w, 1090);
    q.closePath();
    crown(q, x + w * 0.52, 148, 150, 7);
  };
  card(q, wall, d.body, 24);
  inside(q, wall, () => {
    gougeMarks(q, r, [0, 0, 1010, 1020], 130, mix(d.body, c.lit, 0.4), 0.5, ALONG, 46, 2.6);
    worn(q, r, c, x - 2, 470, 960);
    worn(q, r, c, x + w + 4, 520, 900);
  });
};

export const street: Place = {
  ...ruins,
  dial: { corners: 7, on: "sky" },
  air: 0.86,
  mist: { far: 0.3 },
  deep: clouds([120, 520, 360, 80], [720, 600, 300, 60]),
  far(q, c) {
    // The other end of it, where it goes round a corner.
    const roofs = () =>
      cut(
        q,
        [
          [-60, 1080],
          [-60, 716],
          [60, 716],
          [60, 690],
          [150, 690],
          [150, 730],
          [214, 662],
          [278, 730],
          [400, 730],
          [400, 700],
          [460, 640],
          [520, 700],
          [520, 672],
          [600, 672],
          [600, 716],
          [660, 650],
          [720, 716],
          [940, 716],
          [940, 1080],
        ],
        2,
        3
      );
    card(q, roofs, mix(c.body, c.th.haze, 0.26), 8);
  },
  mid(q, c, r) {
    // A step paler than what stands on it, or that would be standing on nothing.
    ridge(q, r, { ...c, body: mix(c.body, c.th.haze, 0.17) }, 824, 20, 1.1, 14);
  },
  marks: [
    { depth: "far", at: 0, x: HERE, y: 0, w: 1840, h: 1030, paint: houses },
    { depth: "mid", at: 0, x: 1950, y: 0, w: 1010, h: 1030, paint: gateway },
    {
      // The only one with anything in the window.
      depth: "mid",
      at: 0.7,
      x: 330,
      y: 360,
      w: SHOP[0],
      h: SHOP[1],
      paint: crownShop(false),
    },
  ],
  hanging: () => [
    ...[
      [420, 80],
      [474, 120],
      [872, 90],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
