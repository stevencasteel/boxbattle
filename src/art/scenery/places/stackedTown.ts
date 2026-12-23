/** The first road: a town built on top of itself, with weather in it. */

import { box, cut } from "@/art/paper/edges";
import { balcony, tower } from "@/art/scenery/cutouts/buildings";
import { card, inside, shadedRound } from "@/art/scenery/cutouts/card";
import { crown, squareHole } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloudBanks } from "@/art/scenery/cutouts/weather";
import { birds, sit } from "@/art/scenery/hanging/flying";
import { hung, strung } from "@/art/scenery/hanging/onStrings";
import { lamp } from "@/art/scenery/hanging/shapes";
import { type Place } from "@/art/scenery/place";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

export const stackedTown: Place = {
  dial: { corners: 5, on: "sky" },
  air: 0.74,
  wrap: "y",
  drift: { deep: 5, mid: -7 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    for (const [x, w, k] of [
      [110, 100, 0],
      [560, 74, 1],
      [790, 120, 2],
    ] as const) {
      tower(q, c, r, x, w, k, true);
      for (const y of [240 + k * 90, 720 + k * 60]) balcony(q, c, x, w, y);
    }
    // One bridge between them, and one that didn't make it.
    const bridge = () => {
      q.moveTo(210, 420);
      q.lineTo(564, 420);
      q.lineTo(564, 446);
      q.quadraticCurveTo(388, 446, 214, 520);
      q.closePath();
    };
    card(q, bridge, c.body, 14);
    card(
      q,
      () =>
        cut(
          q,
          [
            [632, 890],
            [752, 890],
            [730, 912],
            [700, 906],
            [634, 930],
          ],
          2,
          4
        ),
      c.body,
      12
    );
  },
  mid: cloudBanks([80, 260, 260, 80], [610, 640, 300, 90]),
  near(q, c) {
    // The backs of two houses, close enough to climb.
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const wall = () => {
        cut(
          q,
          [
            [at(-40), -30],
            [at(92), -30],
            [at(92), 1030],
            [at(-40), 1030],
          ],
          3,
          way + 4,
          40
        );
        for (const y of [220, 610]) squareHole(q, at(62), y + way * 60, 26);
      };
      card(q, wall, c.body, 20);
      for (const y of [120, 480, 820])
        card(
          q,
          () =>
            cut(
              q,
              [
                [at(80), y + way * 40],
                [at(116), y + way * 40],
                [at(110), y + way * 40 + 16],
                [at(80), y + way * 40 + 16],
              ],
              1.4,
              y
            ),
          c.body,
          8
        );
    }
  },
  front: CORNER_WISPS,
  close: CLOSE_PUFFS,
  marks: [
    {
      // Somebody up here sells crowns. They come with as many points as you like.
      depth: "far",
      at: 0.24,
      x: 250,
      y: 330,
      w: 300,
      h: 300,
      paint(q, c, r) {
        const shop = () => cut(q, box(46, 80, 208, 190), 2, 3);
        card(q, shop, mix(c.body, c.dim, 0.35), 14);
        inside(q, shop, () => shadedRound(q, r, c, 46, 80, 208, 190));
        card(
          q,
          () =>
            cut(
              q,
              [
                [30, 84],
                [60, 30],
                [240, 30],
                [270, 84],
              ],
              2,
              6
            ),
          c.dim,
          8
        );
        q.fillStyle = css(c.glow, 0.34);
        q.fillRect(66, 132, 116, 78);
        q.fillStyle = css(c.dim);
        for (const [i, n] of [3, 5, 7].entries()) {
          q.beginPath();
          crown(q, 88 + i * 36, 208, 26, n);
          q.fill();
        }
        q.fillRect(200, 142, 36, 128);
        for (let i = 0; i < 7; i++)
          card(
            q,
            () =>
              cut(
                q,
                [
                  [56 + i * 27, 100],
                  [83 + i * 27, 100],
                  [83 + i * 27, 122],
                  [69 + i * 27, 130],
                  [56 + i * 27, 122],
                ],
                0.8,
                i
              ),
            i % 2 ? c.lit : c.body,
            4
          );
      },
    },
  ],
  hanging: () => [
    strung("far", [212, 640], [558, 610], 1.03, ["shirt", "square", "square", "shirt"], 38),
    strung("far", [636, 212], [788, 236], 1.05, ["square", "shirt"], 34),
    birds("near", [sit(104, 158), sit(900, 438), sit(890, 438)], 12),
    hung("near", 110, 534, 44, lamp(16)),
    hung("near", 890, 794, 60, lamp(16)),
  ],
};
