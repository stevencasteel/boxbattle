/** Where it starts and where it ends. Hills, and houses with four sides, and trees that match. */

import { box, cut } from "@/art/paper/edges";
import { house } from "@/art/scenery/cutouts/buildings";
import { card } from "@/art/scenery/cutouts/card";
import { reeds, ridge, tree } from "@/art/scenery/cutouts/land";
import { heightMarks } from "@/art/scenery/cutouts/signs";
import { creeper } from "@/art/scenery/hanging/onStrings";
import { wheel } from "@/art/scenery/hanging/turning";
import { type Place, blank } from "@/art/scenery/place";
import { mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

export const meadow: Place = {
  dial: { corners: 4, on: "sky" },
  wrap: "x",
  deep(q, c, r) {
    ridge(q, r, c, 560, 44, 3.3, 8);
  },
  far(q, c, r) {
    const f = ridge(q, r, c, 640, 60, 1.4, 10);
    for (const [x, s] of [
      [610, 40],
      [668, 52],
      [742, 36],
      [120, 34],
    ] as const)
      house(q, r, c, x, f(x) + 6, s, 0.5);
    for (const x of [560, 806, 850, 180, 216]) tree(q, r, c, x, f(x) + 6, 52 + r() * 26);
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 735, 46, 4.2, 14);
    for (const x of [60, 118, 330, 900, 948]) tree(q, r, c, x, f(x) + 8, 88 + r() * 46);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 838, 26, 2.2, 16);
    for (let i = 0; i < 26; i++) {
      const x = r() * SIZE;
      reeds(q, r, c, x, x + 26, f(x) + 8, 30);
    }
  },
  front: blank,
  close: blank,
  marks: [
    {
      // The door he left by, and how many sides he had when he did.
      depth: "mid",
      at: 0.5,
      x: 330,
      y: 480,
      w: 330,
      h: 330,
      paint(q, c, r) {
        house(q, r, c, 80, 300, 160, 0.5);
        const door = () => cut(q, box(124, 214, 62, 96), 1.2, 4);
        card(q, door, c.dim, 4);
        card(
          q,
          () =>
            cut(
              q,
              [
                [124, 214],
                [96, 222],
                [96, 318],
                [124, 310],
              ],
              1,
              5
            ),
          mix(c.body, c.lit, 0.5),
          5
        );
        heightMarks(q, { ...c, lit: mix(c.dim, c.th.edge, 0.4) }, 188, 262, 20, 4, 18);
      },
    },
  ],
  hanging: () => [
    wheel("far", 420, 585, 58, 0.22, "mill"),
    ...[
      [80, 90],
      [140, 56],
      [704, 84],
      [776, 130],
      [838, 74],
      [908, 116],
      [962, 90],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
