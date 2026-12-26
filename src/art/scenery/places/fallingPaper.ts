/** The third road: everything that was up there, on its way down with you. */

import { brokenPipe, frame, greatBell, shard } from "@/art/scenery/cutouts/buildings";
import { boxNet } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloud, clouds, paler } from "@/art/scenery/cutouts/weather";
import { falling, flock } from "@/art/scenery/hanging/flying";
import { type Place, type Hanging } from "@/art/scenery/place";
import { mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Out at the sides: what is in the middle is what you have to see. */
const BANKS = [
  [-150, 300, 330, 100],
  [840, 640, 340, 110],
] as const;

const DOWNPOUR = (): Hanging[] => [falling("far", 9, 9, [4, 3], 26, 5), falling("near", 6, 14, [4, 3, 5], 60, 8), flock("far", 5, 15)];

export const fallingPaper: Place = {
  dial: { corners: 11, on: "sky" },
  wrap: "y",
  drift: { deep: 6 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    const pale = paler(c, c.day ? 0 : 0.1);
    brokenPipe(q, r, pale, 170, 200, 70, 330, 0.5);
    frame(q, r, pale, 720, 170, 190, 0.5);
    greatBell(q, r, pale, 860, 460, 110, 0.7);
    frame(q, r, pale, 270, 640, 150, -0.34);
    brokenPipe(q, r, pale, 640, 720, 60, 290, -0.7);
    boxNet(q, pale, 420, 420, 44, 0.6);
    for (let i = 0; i < 9; i++) shard(q, pale, r() * SIZE, r() * SIZE, 12 + r() * 16, r() * 6);
  },
  // Paler than what is behind it, because by now you are falling through the light and not away from it.
  mid(q, c, r) {
    const pale = { ...paler(c, c.day ? 0.5 : 0.42), body: mix(c.body, mix(c.th.haze, c.sun, 0.4), c.day ? 0.55 : 0.5) };
    for (const [x, y, w, h] of BANKS) cloud(q, r, pale, x, y, w, h);
  },
  near: clouds([-230, 780, 310, 120], [930, 160, 300, 110]),
  front: CORNER_WISPS,
  close: CLOSE_PUFFS,
  hanging: DOWNPOUR,
};
