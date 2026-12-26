/** Higher: bell towers, and the poles they were put up with. */

import { box, cut, gouge } from "@/art/paper/edges";
import { balcony, beam, greatBell, lancet, tower } from "@/art/scenery/cutouts/buildings";
import { card, inside } from "@/art/scenery/cutouts/card";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloudBanks, paler } from "@/art/scenery/cutouts/weather";
import { birds, sit } from "@/art/scenery/hanging/flying";
import { hung } from "@/art/scenery/hanging/onStrings";
import { SHOP, crownShop } from "@/art/scenery/cutouts/shop";
import { type Place } from "@/art/scenery/place";
import { css, mix } from "@/game/palette";

export const steeples: Place = {
  dial: { corners: 5, on: "sky" },
  air: 0.66,
  wrap: "y",
  brighter: "above",
  drift: { deep: 6, mid: 8 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    tower(q, paler(c, 0.46), r, 470, 74, 1, false);
    // One of them is bigger than all of the rest put together, and dark, and you go up beside it for a long time.
    const dark = { ...c, body: mix(c.body, c.th.wall, 0.74), dim: mix(c.dim, c.th.wall, 0.6), glow: mix(c.glow, c.sun, 0.7) };
    const [x, w] = [668, 420];
    const shaft = () => {
      cut(q, box(x, -40, w, 1100), 2.6, 7, 40);
      lancet(q, x + 82, 236, 226, 430);
    };
    card(q, shaft, dark.body, 24);
    inside(q, shaft, () => {
      for (let y = 20; y < 1000; y += 50) {
        q.fillStyle = css(dark.lit, 0.34);
        q.beginPath();
        for (let i = x + 8 + r() * 40; i < 1000; i += 70 + r() * 40) gouge(q, i, y, 0, 48 + r() * 24, 2.4, 1);
        q.fill();
      }
      // The light comes round the edge of it, and round the edge of the hole in it.
      q.fillStyle = css(mix(dark.body, c.sun, 0.5));
      q.fillRect(x, -40, 7, 1100);
      q.strokeStyle = css(mix(dark.body, c.sun, 0.34));
      q.lineWidth = 9;
      q.beginPath();
      lancet(q, x + 82, 236, 226, 430);
      q.stroke();
    });
    // And one bell in it, as big as a room.
    inside(
      q,
      () => lancet(q, x + 82, 236, 226, 430),
      () => greatBell(q, r, dark, x + 195, 330, 170, 0)
    );
    for (const y of [676, 180]) balcony(q, dark, x - 8, w, y);
  },
  mid: cloudBanks([90, 640, 300, 84]),
  near(q, c, r) {
    beam(q, r, c, 44, -40, 44, 1040, 26);
    for (const y of [140, 640]) {
      beam(q, r, c, -16, y, 106, y, 18);
      beam(q, r, c, -6, y + 330, 84, y + 20, 14);
    }
  },
  front: CORNER_WISPS,
  close: CLOSE_PUFFS,
  marks: [
    {
      // He has been in to look.
      depth: "far",
      at: 0.55,
      x: -96,
      y: 40,
      w: SHOP[0],
      h: SHOP[1],
      paint: crownShop(true),
    },
  ],
  hanging: () => [
    birds("far", [sit(700, 178), sit(720, 178), sit(704, 674)], 12),
    birds("near", [sit(98, 629), sit(84, 629)], 12),
    hung("near", 104, 148, 90, null, 5, 500),
  ],
};
