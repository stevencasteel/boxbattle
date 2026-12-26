/** The third road: everything that was up there, on its way down with you. */

import { brokenPipe, frame, greatBell, shard } from "@/art/scenery/cutouts/buildings";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloud, paler } from "@/art/scenery/cutouts/weather";
import { falling, flock } from "@/art/scenery/hanging/flying";
import { type Place, type Hanging, type Tones } from "@/art/scenery/place";
import { mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Out at the sides: what is in the middle is what you have to see. */
const BANKS = [
  [-150, 300, 330, 100],
  [840, 640, 340, 110],
] as const;

const CLOSER = [
  [-210, 800, 290, 100],
  [930, 180, 280, 100],
] as const;
/** With the light coming up through it from underneath. */
const light = (c: Tones): Tones => {
  const pale = paler(c, 0.5);
  return { ...pale, body: mix(mix(c.th.haze, c.sun, 0.42), c.th.field, c.day ? 0 : 0.08), dim: mix(c.th.haze, c.th.field, 0.4) };
};

const DOWNPOUR = (): Hanging[] => [falling("far", 9, 9, [4, 3], 26, 5), falling("near", 6, 14, [4, 3, 5], 60, 8), flock("far", 5, 15)];

export const fallingPaper: Place = {
  dial: { corners: 11, on: "sky" },
  wrap: "y",
  drift: { deep: 6 },
  deep: (q, c, r) => HIGH_CLOUDS(q, light(c), r),
  brighter: "below",
  // Only a few things, out at the sides and with a good deal of air in front of them. What is dark here is what you land on.
  far(q, c, r) {
    const pale = paler(c, c.day ? 0.24 : 0.5);
    brokenPipe(q, r, pale, 120, 210, 56, 270, 0.5);
    greatBell(q, r, pale, 890, 440, 84, 0.6);
    frame(q, r, pale, 130, 720, 130, -0.34);
    brokenPipe(q, r, pale, 850, 860, 48, 230, -0.6);
    for (let i = 0; i < 6; i++) shard(q, pale, r() * SIZE, r() * SIZE, 10 + r() * 12, r() * 6);
  },
  // Paler than the sky, because by now you are falling through the light and not away from it.
  mid(q, c, r) {
    for (const [x, y, w, h] of BANKS) cloud(q, r, light(c), x, y, w, h);
  },
  near(q, c, r) {
    for (const [x, y, w, h] of CLOSER) cloud(q, r, light(c), x, y, w, h);
  },
  front: CORNER_WISPS,
  close: CLOSE_PUFFS,
  hanging: DOWNPOUR,
};
