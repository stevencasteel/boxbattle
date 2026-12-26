/** The first road: a town built on top of itself, with weather in it. */

import { cut } from "@/art/paper/edges";
import { balcony, tower } from "@/art/scenery/cutouts/buildings";
import { card } from "@/art/scenery/cutouts/card";
import { squareHole } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloudBanks, paler } from "@/art/scenery/cutouts/weather";
import { birds, sit } from "@/art/scenery/hanging/flying";
import { hung, strung } from "@/art/scenery/hanging/onStrings";
import { lamp } from "@/art/scenery/hanging/shapes";
import { type Place } from "@/art/scenery/place";
import { mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

export const stackedTown: Place = {
  dial: { corners: 5, on: "sky" },
  air: 0.74,
  wrap: "y",
  brighter: "above",
  drift: { deep: 5, mid: -7 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    // Two rows of it: the far ones hardly darker than the sky, and the near ones out at the sides, so that there is a way up between.
    const [pale, dark] = [paler(c, 0.46), { ...c, body: mix(c.body, c.th.wall, 0.42), glow: mix(c.glow, c.sun, 0.7) }];
    for (const [t, x, w, k] of [
      [pale, 300, 64, 3],
      [pale, 542, 84, 1],
      [dark, 78, 116, 0],
      [dark, 806, 130, 2],
    ] as const) {
      tower(q, t, r, x, w, k % 3, true);
      for (const y of [240 + (k % 3) * 90, 720 + (k % 3) * 60]) balcony(q, t, x, w, y);
    }
    // One bridge between them, and one that didn't make it.
    const bridge = () => {
      q.moveTo(194, 420);
      q.lineTo(544, 420);
      q.lineTo(544, 446);
      q.quadraticCurveTo(388, 446, 214, 520);
      q.closePath();
    };
    card(q, bridge, paler(c, 0.22).body, 14);
    card(
      q,
      () =>
        cut(
          q,
          [
            [632, 890],
            [700, 890],
            [684, 912],
            [662, 906],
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
  hanging: () => [
    strung("far", [194, 640], [544, 610], 1.03, ["shirt", "square", "square", "shirt"], 38),
    strung("far", [626, 212], [806, 236], 1.05, ["square", "shirt"], 34),
    birds("near", [sit(104, 158), sit(900, 438), sit(890, 438)], 12),
    hung("near", 110, 534, 44, lamp(16)),
    hung("near", 890, 794, 60, lamp(16)),
  ],
};
