/** And the same again with nothing left in it: only him, and him, and him, all the way in. */

import { silhouette } from "@/art/king/silhouette";
import { box, cut } from "@/art/paper/edges";
import { card, inside, gougeMarks } from "@/art/scenery/cutouts/card";
import { boxNet } from "@/art/scenery/cutouts/signs";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { falling } from "@/art/scenery/hanging/flying";
import { hung } from "@/art/scenery/hanging/onStrings";
import { framed } from "@/art/scenery/hanging/shapes";
import { type Place, MIDDLE, blank, type Paint } from "@/art/scenery/place";
import { css } from "@/game/palette";

/** A sheet with a hole in it the shape of him. */
const holed =
  (fight: number, R: number, a: number, worn = 90): Paint =>
  (q, c, r) => {
    const { x, y } = MIDDLE;
    const trace = () => {
      cut(q, box(-60, -60, 1120, 1160), 0, 1);
      silhouette(q, x, y, R, fight, a);
    };
    card(q, trace, c.body, 26);
    inside(q, trace, () => gougeMarks(q, r, [0, 0, 1000, 1030], worn, c.lit, 0.3, (px, py) => Math.atan2(py - y, px - x), 40, 2));
    // The knife went over twice.
    q.strokeStyle = css(c.lit, 0.5);
    q.lineWidth = 2;
    q.beginPath();
    silhouette(q, x, y, R + 13, fight, a);
    q.stroke();
  };

export const nowhere: Place = {
  dial: { corners: 11, on: "mid", broken: true },
  facing: "tin",
  air: 1.6,
  wrap: null,
  rock: { deep: 0.03, far: -0.026, mid: 0.018 },
  deep: holed(5, 236, 0.1),
  far(q, c, r) {
    holed(3, 380, 0)(q, c, r);
    boxNet(q, { ...c, lit: c.body }, 216, 806, 40, 0.24);
  },
  mid: holed(2, 580, 0.12, 60),
  near: holed(0, 860, -0.05, 40),
  front: blank,
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 190);
    darkCorner(q, c, 1000, 0, -170, 190);
  },
  hanging: () => [
    hung("mid", 170, 0, 170, framed(96, "empty"), 2),
    hung("mid", 846, 0, 230, framed(80, "empty"), 2),
    hung("near", 92, 0, 420, null, 2, 500),
    hung("near", 912, 0, 340, null, 2, 500),
    falling("far", 8, 4, [4], 16, 3),
  ],
};
