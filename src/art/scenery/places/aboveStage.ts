/** And at the top there is no more sky, only what the sky was hanging from. */

import { blob, box, cut } from "@/art/paper/edges";
import { beam, frame } from "@/art/scenery/cutouts/buildings";
import { card } from "@/art/scenery/cutouts/card";
import { HIGH_CLOUDS, CLOSE_PUFFS, CORNER_WISPS, cloud, paler } from "@/art/scenery/cutouts/weather";
import { hung } from "@/art/scenery/hanging/onStrings";
import { sandbag } from "@/art/scenery/hanging/shapes";
import { type Place } from "@/art/scenery/place";
import { css, mix } from "@/game/palette";

export const aboveStage: Place = {
  dial: { corners: 5, on: "sky" },
  air: 0.58,
  wrap: "y",
  brighter: "above",
  deep: HIGH_CLOUDS,
  drift: { deep: 4 },
  far(q, c, r) {
    // Pieces of weather, let down on ropes.
    for (const [x, y, w, h] of [
      [90, 330, 300, 90],
      [600, 820, 320, 90],
    ] as const) {
      q.strokeStyle = css(c.lit, 0.6);
      q.lineWidth = 3;
      q.beginPath();
      for (const u of [0.24, 0.76]) {
        q.moveTo(x + w * u, y);
        q.lineTo(x + w * u, y - 1000);
      }
      q.stroke();
      cloud(q, r, paler(c, 0.4), x, y, w, h);
    }
    // The back of a flat: a square, with a brace across it.
    frame(q, r, c, 730, 330, 250, 0);
    beam(q, r, c, 640, 420, 820, 240, 16);
  },
  mid(q, c, r) {
    const pale = paler(c, 0.12);
    for (const y of [180, 680]) {
      beam(q, r, pale, -40, y, 1040, y, 18);
      for (const x of [240, 760]) {
        q.fillStyle = css(pale.body);
        q.fillRect(x - 2, y - 520, 4, 520);
      }
    }
  },
  near(q, c, r) {
    for (const x of [40, 960]) {
      beam(q, r, c, x, -40, x, 1040, 60);
      const way = x < 500 ? 1 : -1;
      for (const y of [90, 340, 590, 840]) {
        // Cleats, with the ropes made fast.
        card(q, () => cut(q, box(x + way * 26 - (way < 0 ? 34 : 0), y, 34, 12), 1.2, y), mix(c.body, c.lit, 0.3), 6);
        card(q, () => blob(q, x + way * 44, y + 28, 17, 2, y, 1.5), c.body, 5);
      }
    }
  },
  front: CORNER_WISPS,
  close: CLOSE_PUFFS,
  hanging: () => [
    hung("mid", 160, 188, 150, sandbag(30), 3),
    hung("mid", 846, 688, 120, sandbag(30), 3),
    hung("near", 84, 380, 130, null, 5),
    hung("near", 916, 130, 170, null, 5),
  ],
};
