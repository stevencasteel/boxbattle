/** Farther along the same road: a street with the lights off. */

import { box, cut } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { ridge } from "@/art/scenery/cutouts/land";
import { SHOP, crownShop } from "@/art/scenery/cutouts/shop";
import { creeper, strung } from "@/art/scenery/hanging/onStrings";
import { type Place, type Rand, type Tones } from "@/art/scenery/place";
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

/** One narrow house, with its feet at `x` and its head somewhere else. `to` is which side of it the light is on. */
function front(q: Ctx, r: Rand, c: Tones, x: number, w: number, top: number, lean: number, kind: number, to: 1 | -1): void {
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
        q.fillStyle = css(c.lit, 0.5);
        q.fillRect(w * u - 3, y + 47, w * 0.22 + 6, 4);
      }
    // All down the edge that looks at it, a fold's width.
    const edge = () => cut(q, box(to > 0 ? w - 7 : -4, -4, 11, 1100 - top), 1.6, x + 9, 34);
    q.fillStyle = css(mix(c.body, c.sun, 0.6));
    q.beginPath();
    edge();
    q.fill();
  });
  q.restore();
}

export const street: Place = {
  ...ruins,
  dial: { corners: 7, on: "sky" },
  air: 0.86,
  mist: { far: 0.3 },
  far(q, c, r) {
    q.translate(170, 0);
    // The other end of it, where it goes round a corner.
    const roofs = () =>
      cut(
        q,
        [
          [400, 1080],
          [400, 700],
          [460, 640],
          [520, 700],
          [520, 672],
          [600, 672],
          [600, 716],
          [660, 650],
          [720, 716],
          [800, 716],
          [800, 1080],
        ],
        2,
        3
      );
    card(q, roofs, mix(c.body, c.th.haze, 0.3), 8);
    // They have been leaning together so long that it looks like something they are saying.
    const dark = { ...c, body: mix(c.body, c.th.wall, 0.72), dim: mix(c.dim, c.th.wall, 0.6) };
    for (const [x, w, top, lean, kind, to] of [
      [70, 146, 330, 0.05, 0, 1],
      [-60, 150, 226, 0.035, 3, 1],
      [196, 170, 196, 0.1, 1, 1],
      [796, 168, 270, -0.09, 0, -1],
    ] as const)
      front(q, r, dark, x, w, top, lean, kind, to);
  },
  mid(q, c, r) {
    ridge(q, r, c, 824, 20, 1.1, 14);
  },
  marks: [
    {
      // The only one with anything in the window.
      depth: "mid",
      at: 0.7,
      x: 120,
      y: 360,
      w: SHOP[0],
      h: SHOP[1],
      paint: crownShop(false),
    },
  ],
  hanging: () => [
    strung("far", [420, 470], [752, 452], 1.06, ["gap", "lamp", "gap", "lamp", "gap"], 34),
    ...[
      [420, 80],
      [474, 120],
      [872, 90],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
