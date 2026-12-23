/** Farther along the same road: a street with the lights off. */

import { box, cut } from "@/art/paper/edges";
import { house } from "@/art/scenery/cutouts/buildings";
import { card, inside, shadedRound } from "@/art/scenery/cutouts/card";
import { ridge, tree } from "@/art/scenery/cutouts/land";
import { crown } from "@/art/scenery/cutouts/signs";
import { creeper, strung } from "@/art/scenery/hanging/onStrings";
import { type Place } from "@/art/scenery/place";
import { ruins } from "./ruins";
import { css, mix } from "@/game/palette";

export const street: Place = {
  ...ruins,
  dial: { corners: 11, on: "sky" },
  air: 0.6,
  mid(q, c, r) {
    const f = ridge(q, r, c, 800, 24, 1.1, 14);
    // They were all home once.
    for (const [x, s] of [
      [60, 84],
      [176, 70],
      [560, 92],
      [690, 74],
      [800, 84],
    ] as const)
      house(q, r, c, x, f(x) + 8, s, 0);
    for (const x of [320, 480]) tree(q, r, c, x, f(x) + 8, 84);
  },
  marks: [
    {
      // The only one with anything in the window.
      depth: "mid",
      at: 0.52,
      x: 300,
      y: 470,
      w: 360,
      h: 360,
      paint(q, c, r) {
        const shop = () => cut(q, box(50, 110, 250, 240), 2, 3);
        card(q, shop, c.body, 14);
        inside(q, shop, () => shadedRound(q, r, c, 50, 110, 250, 240));
        card(
          q,
          () =>
            cut(
              q,
              [
                [26, 114],
                [66, 50],
                [284, 50],
                [324, 114],
              ],
              2,
              6
            ),
          c.dim,
          8
        );
        q.fillStyle = css(c.glow, 0.24);
        q.fillRect(74, 170, 136, 92);
        q.fillStyle = css(c.dim);
        for (const [i, n] of [4, 7, 11].entries()) {
          q.beginPath();
          crown(q, 98 + i * 44, 260, 32, n);
          q.fill();
        }
        q.fillRect(236, 186, 44, 164);
        for (let i = 0; i < 9; i++)
          card(
            q,
            () =>
              cut(
                q,
                [
                  [60 + i * 26, 130],
                  [86 + i * 26, 130],
                  [86 + i * 26, 154],
                  [73 + i * 26, 164],
                  [60 + i * 26, 154],
                ],
                0.8,
                i
              ),
            mix(c.body, c.lit, i % 2 ? 0.7 : 0.1),
            4
          );
      },
    },
  ],
  hanging: () => [
    strung("mid", [240, 690], [566, 670], 1.04, ["lamp", "lamp", "gap", "lamp"], 34),
    ...[
      [420, 80],
      [474, 120],
      [872, 90],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
