/** The second corner: the workshop. This is where points are made. */

import { silhouette } from "@/art/king/silhouette";
import { box, cut } from "@/art/paper/edges";
import { beam } from "@/art/scenery/cutouts/buildings";
import { DOWN, ALONG, card, inside, gougeMarks } from "@/art/scenery/cutouts/card";
import { heightMarks, star, shears, loosePoint } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS, darkCorner } from "@/art/scenery/cutouts/weather";
import { hung, mobile, nailed } from "@/art/scenery/hanging/onStrings";
import { framed, hangingShears } from "@/art/scenery/hanging/shapes";
import { wheel } from "@/art/scenery/hanging/turning";
import { type Place } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";

export const loft: Place = {
  dial: { corners: 7, on: "far" },
  facing: "timber",
  air: 0.7,
  wrap: null,
  drift: { deep: 3 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    // Boards, with the light coming between them.
    for (let i = 0; i < 15; i++) {
      const x = -10 + i * 70;
      const gap = 6 + (i % 3) * 3;
      const board = () => cut(q, box(x, -30, 70 - gap, 1090), 1.8, i * 7);
      card(q, board, mix(c.body, c.dim, (i % 4) * 0.1), 8);
      inside(q, board, () => {
        gougeMarks(q, r, [x, 0, 66, 1000], 26, c.dim, 0.4, DOWN, 90, 2.4);
        gougeMarks(q, r, [x, 0, 14, 1000], 12, c.lit, 0.4, DOWN, 80, 2);
      });
    }
    // What he has in mind, pinned up in order.
    for (const i of [0, 1, 2, 3]) {
      const [x, y] = [206 + i * 196, 440 + wander(i * 4) * 16];
      const paper = () =>
        cut(
          q,
          [
            [x - 46, y - 52],
            [x + 46, y - 54 + i],
            [x + 44, y + 54],
            [x - 47, y + 50],
          ],
          1.4,
          i
        );
      card(q, paper, mix(c.body, c.lit, 0.55), 6, 0.2);
      q.strokeStyle = css(c.dim, 0.75);
      q.lineWidth = 2.4;
      q.beginPath();
      if (i) silhouette(q, x, y, 38, i - 1);
      else star(q, x, y, 32, 4);
      q.stroke();
      q.lineWidth = 1;
      q.beginPath();
      q.arc(x, y, 32, 0, TAU);
      q.moveTo(x - 40, y);
      q.lineTo(x + 40, y);
      q.stroke();
    }
  },
  mid(q, c, r) {
    beam(q, r, c, -40, 330, 420, -60, 40);
    beam(q, r, c, 1040, 330, 580, -60, 40);
    // The bench, and what he left on it.
    const bench = () => cut(q, box(-30, 812, 1060, 40), 2.4, 4);
    for (const x of [300, 470, 660]) beam(q, r, c, x, 830, x, 1040, 34);
    card(q, bench, c.body, 14);
    inside(q, bench, () => gougeMarks(q, r, [0, 812, 1000, 9], 60, c.lit, 0.7, ALONG, 50, 2));
    shears(q, c, 352, 806, 62, 1.35);
    for (const [x, s, a] of [
      [612, 24, 0.5],
      [652, 17, 2.7],
      [700, 28, 1.7],
    ] as const)
      card(q, () => loosePoint(q, x, 812 - s * 0.7, s, a), mix(c.body, c.lit, 0.3), 5);
    // A square sheet, with one of those cut out of it.
    card(
      q,
      () => {
        cut(
          q,
          [
            [428, 812],
            [436, 738],
            [512, 744],
            [506, 812],
          ],
          1.4,
          9
        );
        loosePoint(q, 471, 780, 24, -1.4);
      },
      mix(c.body, c.lit, 0.4),
      7
    );
  },
  near(q, c, r) {
    beam(q, r, c, 34, -40, 34, 1050, 96);
    beam(q, r, c, 966, -40, 966, 1050, 96);
    beam(q, r, c, -40, 58, 1040, 58, 46);
    heightMarks(q, { ...c, lit: mix(c.lit, c.th.haze, 0.5) }, 50, 760, 74, 7, 34);
  },
  front(q, c, r) {
    beam(q, r, c, -30, 210, 190, -20, 40);
    beam(q, r, c, 1030, 210, 810, -20, 40);
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 200, 260);
    darkCorner(q, c, 1000, 0, -200, 260);
  },
  hanging: () => [
    nailed("far", 884, 560, framed(96, 1), 0.06),
    nailed("far", 136, 566, framed(82, "turned"), -0.08),
    wheel("mid", 786, 780, 60, 0.35, "gear", 9),
    mobile("mid", 176, 70, 70, 34, [null, 0, 1]),
    hung("near", 872, 78, 120, hangingShears(38)),
  ],
};
