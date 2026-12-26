/** Higher: bell towers, and the poles they were put up with. */

import { cut } from "@/art/paper/edges";
import { balcony, beam, greatBell, lancet, tower } from "@/art/scenery/cutouts/buildings";
import { card, inside, shadedRound } from "@/art/scenery/cutouts/card";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloudBanks, paler } from "@/art/scenery/cutouts/weather";
import { birds, sit } from "@/art/scenery/hanging/flying";
import { hung } from "@/art/scenery/hanging/onStrings";
import { tassel } from "@/art/scenery/hanging/shapes";
import { vane } from "@/art/scenery/hanging/turning";
import { type Place } from "@/art/scenery/place";
import { mix } from "@/game/palette";

export const steeples: Place = {
  dial: { corners: 5, on: "sky" },
  air: 0.66,
  wrap: "y",
  brighter: "above",
  drift: { deep: 6, mid: 8 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    for (const [x, w] of [
      [476, 70],
      [604, 38],
    ] as const)
      tower(q, paler(c, 0.46), r, x, w, x % 3, false);
    const near = { ...c, body: mix(c.body, c.th.wall, 0.4), glow: mix(c.glow, c.sun, 0.7) };
    for (const [x, w, y] of [
      [96, 150, 330],
      [690, 170, 760],
    ] as const) {
      // A belfry, open on both sides, on a stalk.
      tower(q, near, r, x + w * 0.2, w * 0.6, x % 3, false);
      const room = () => {
        cut(
          q,
          [
            [x, y],
            [x + w / 2, y - w * 1.3],
            [x + w, y],
            [x + w, y + w * 1.1],
            [x, y + w * 1.1],
          ],
          2,
          x
        );
        lancet(q, x + w * 0.18, y + w * 0.12, w * 0.64, w * 0.82);
      };
      card(q, room, mix(near.body, c.lit, 0.16), 14);
      inside(q, room, () => shadedRound(q, r, c, x, y - w, w, w * 2.2));
      greatBell(q, r, paler(c, 0.12), x + w / 2, y + w * 0.26, w * 0.4, 0);
      balcony(q, near, x, w, y + w * 1.08);
    }
  },
  mid: cloudBanks([560, 260, 280, 80], [120, 700, 260, 80]),
  near(q, c, r) {
    for (const x of [44, 956]) {
      beam(q, r, c, x, -40, x, 1040, 26);
      const way = x < 500 ? 1 : -1;
      for (const y of [140, 640]) {
        beam(q, r, c, x - way * 60, y, x + way * 62, y, 18);
        beam(q, r, c, x - way * 50, y + 330, x + way * 40, y + 20, 14);
      }
    }
  },
  front: CORNER_WISPS,
  close: CLOSE_PUFFS,
  hanging: () => [
    vane("far", 171, 140, 44),
    vane("far", 775, 548, 50),
    hung("far", 171, 500, 210, tassel(18), 3),
    hung("far", 775, 950, 190, tassel(18), 3),
    birds("near", [sit(98, 629), sit(84, 629), sit(898, 129)], 12),
    hung("near", 104, 148, 90, null, 5, 500),
  ],
};
