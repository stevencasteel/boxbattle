/** The second corner: the workshop. This is where points are made. */

import { silhouette } from "@/art/king/silhouette";
import { box, cut } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import { beam } from "@/art/scenery/cutouts/buildings";
import { DOWN, ALONG, card, inside, gougeMarks } from "@/art/scenery/cutouts/card";
import { heightMarks, star, shears, loosePoint } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS, darkCorner } from "@/art/scenery/cutouts/weather";
import { hung, mobile, nailed } from "@/art/scenery/hanging/onStrings";
import { framed, hangingShears } from "@/art/scenery/hanging/shapes";
import { wheel } from "@/art/scenery/hanging/turning";
import type { Ctx } from "@/art/paper/pen";
import { type Place, type Rand, type Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";

/** Where they used to swing the sacks in. */
const HATCH = { x: 60, y: 56, w: 352, h: 352 } as const;

/** Four timbers round it, a bar across, and the hook. */
function hatch(q: Ctx, c: Tones, r: Rand): void {
  const { x, y, w, h } = HATCH;
  // Glazed since, and never cleaned: his moons hang in front of it, and they have to be the brightest things up here.
  const pane = () => cut(q, box(x, y, w, h), 1, 5);
  q.save();
  q.beginPath();
  pane();
  q.fillStyle = css(mix(c.th.wall, c.th.tint, 0.06), 0.92);
  q.fill();
  q.clip();
  q.lineWidth = 26;
  q.strokeStyle = css(c.dim, 0.5);
  q.strokeRect(x, y, w, h);
  inkOver(q, "bare", 0.1);
  q.restore();
  // What does get in catches the insides of the frame that face it.
  q.fillStyle = css(mix(c.body, c.sun, 0.66));
  q.fillRect(x + w - 17, y + 14, 6, h - 26);
  q.fillRect(x + 12, y + h - 17, w - 24, 6);
  const lit = { ...c, body: mix(c.body, c.dim, 0.35) };
  beam(q, r, lit, x + w * 0.5, y, x + w * 0.5, y + h, 12);
  beam(q, r, lit, x, y + h * 0.5, x + w, y + h * 0.5, 12);
  for (const [x0, y0, x1, y1] of [
    [x, y - 12, x, y + h + 12],
    [x + w, y - 12, x + w, y + h + 12],
    [x - 22, y, x + w + 22, y],
    [x - 30, y + h, x + w + 30, y + h],
  ] as const)
    beam(q, r, lit, x0, y0, x1, y1, 24);
}

export const loft: Place = {
  dial: { corners: 7, on: "sky" },
  facing: "timber",
  air: 0.95,
  wrap: null,
  drift: { deep: 3 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    // Boards, with the light coming between them.
    for (let i = 0; i < 15; i++) {
      const x = -10 + i * 70;
      const gap = 6 + (i % 3) * 3;
      const board = () => {
        const w = 70 - gap;
        // Above the hatch and below it, if that is where it goes.
        if (x + w < HATCH.x || x > HATCH.x + HATCH.w) cut(q, box(x, -30, w, 1090), 1.8, i * 7);
        else {
          cut(q, box(x, -30, w, HATCH.y + 30), 1.8, i * 7);
          cut(q, box(x, HATCH.y + HATCH.h, w, 1090 - HATCH.y - HATCH.h), 1.8, i * 7 + 3);
        }
      };
      card(q, board, mix(c.body, c.dim, (i % 4) * 0.1), 8);
      inside(q, board, () => {
        gougeMarks(q, r, [x, 0, 66, 1000], 26, c.dim, 0.4, DOWN, 90, 2.4);
        gougeMarks(q, r, [x, 0, 14, 1000], 12, c.lit, 0.4, DOWN, 80, 2);
      });
    }
    hatch(q, c, r);
    // And lies on the boards across the room, below everything that hangs: four panes of it, leaning.
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ] as const) {
      const [px, py] = [470 + i * 118 + j * 62, 556 + j * 104 + i * 18];
      q.beginPath();
      cut(
        q,
        [
          [px, py],
          [px + 104, py + 16],
          [px + 158, py + 106],
          [px + 54, py + 90],
        ],
        2,
        i * 5 + j * 3
      );
      q.fillStyle = css(c.sun, 0.27);
      q.fill();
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
