/** The second road: a long way across, past what was put up in his honour. */

import { silhouette } from "@/art/king/silhouette";
import { blob, box, cut } from "@/art/paper/edges";
import { beam, brokenPipe, column, lancet, shard } from "@/art/scenery/cutouts/buildings";
import { DOWN, ALONG, card, inside, gougeMarks, shadedRound } from "@/art/scenery/cutouts/card";
import { ridge, vine } from "@/art/scenery/cutouts/land";
import { flatBoxes, squareHole, tally } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS } from "@/art/scenery/cutouts/weather";
import { birds, sit } from "@/art/scenery/hanging/flying";
import { creeper, strung } from "@/art/scenery/hanging/onStrings";
import { type Place, type Paint } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Arches, going on a good deal longer than they need to. */
const arches: Paint = (q, c, r) => {
  const trace = () => {
    cut(q, box(-60, 470, 1120, 600), 0, 2);
    for (let i = -1; i < 9; i++) lancet(q, i * 125 + 22, 530, 82, 600);
    // Somebody has been taking the squares out of it.
    for (let i = -1; i < 17; i++) if ((i + 34) % 8 < 5) squareHole(q, i * 62.5 + 31, 500, 20, wander(((i + 16) % 16) * 5) * 0.1);
  };
  card(q, trace, c.body, 14);
  inside(q, trace, () => {
    gougeMarks(q, r, [0, 470, 1000, 14], 60, c.lit, 0.6, ALONG, 46, 2.4);
    gougeMarks(q, r, [0, 510, 1000, 500], 130, c.dim, 0.45, DOWN, 60, 2.6);
  });
};

const PLINTH = 360;

export const ruins: Place = {
  dial: { corners: 7, on: "sky" },
  air: 0.62,
  wrap: "x",
  drift: { deep: 4 },
  deep: HIGH_CLOUDS,
  far: arches,
  mid(q, c, r) {
    const f = ridge(q, r, c, 800, 30, 3.1, 14);
    column(q, r, c, 120, 640, 50, 300, true);
    column(q, r, c, 196, 716, 46, 200, true);
    column(q, r, c, 760, 590, 56, 360, true);
    shard(q, c, 850, f(850) - 6, 40, 0.3);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 884, 20, 5.1, 18);
    brokenPipe(q, r, c, 560, f(560) - 10, 50, 220, 1.4);
    for (let i = 0; i < 7; i++) {
      const x = r() * SIZE;
      shard(q, c, x, f(x) - 4, 18 + r() * 18, r() * 3);
    }
  },
  front(q, c, r) {
    for (const [x, l] of [
      [60, 60],
      [110, 100],
      [780, 50],
      [830, 90],
    ] as const)
      vine(q, r, c, x, 24, l, 26);
  },
  close(q, c, r) {
    for (const [x, l] of [
      [240, 90],
      [310, 130],
      [380, 80],
    ] as const)
      vine(q, r, { ...c, lit: c.body }, x, 0, l, 60);
  },
  marks: [
    {
      // They had got as far as the ninth point.
      depth: "mid",
      at: 0.17,
      x: 380,
      y: 400,
      w: 420,
      h: 440,
      paint(q, c, r) {
        const [x, y, R] = [200, 170, 112];
        const body = () => silhouette(q, x, y, R, 3, 0, [1.7, 3.1]);
        card(
          q,
          () =>
            cut(
              q,
              [
                [x - 26, y + 80],
                [x + 26, y + 80],
                [x + 36, PLINTH],
                [x - 36, PLINTH],
              ],
              2,
              3
            ),
          c.body,
          8
        );
        card(q, body, c.body, 14);
        inside(q, body, () => shadedRound(q, r, c, x - R, y - R, R * 2, R * 2));
        q.fillStyle = css(c.dim);
        q.beginPath();
        blob(q, x, y, 30, 1, 5);
        q.fill();
        const base = () => cut(q, box(x - 90, 330, 180, 120), 2, 6);
        card(q, base, c.body, 12);
        tally(q, c, x - 62, 356, 9, 28);
        // And the poles for the ones who were doing it.
        for (const px of [44, 330]) beam(q, r, c, px, 30, px, 440, 10);
        for (const py of [92, 226]) beam(q, r, c, 20, py, 356, py, 9);
        beam(q, r, c, 44, 330, 330, 226, 7);
      },
    },
    {
      // Notices. He has improved since the last one.
      depth: "mid",
      at: 0.84,
      x: 420,
      y: 520,
      w: 380,
      h: 300,
      paint(q, c, r) {
        const wall = () =>
          cut(
            q,
            [
              [10, 300],
              [16, 70],
              [90, 52],
              [150, 84],
              [260, 40],
              [362, 66],
              [370, 300],
            ],
            3,
            7
          );
        card(q, wall, c.body, 14);
        inside(q, wall, () => gougeMarks(q, r, [0, 40, 380, 260], 60, c.dim, 0.5, ALONG, 40, 3));
        for (const i of [0, 1, 2]) {
          const x = 84 + i * 104;
          card(
            q,
            () =>
              cut(
                q,
                [
                  [x - 36, 118],
                  [x + 36, 116 + i * 2],
                  [x + 35, 204],
                  [x - 34 + i * 8, 208],
                ],
                1.2,
                i
              ),
            mix(c.body, c.lit, 0.24 + i * 0.16),
            5
          );
          q.fillStyle = css(c.dim, 0.7);
          q.beginPath();
          silhouette(q, x, 162, 31, i);
          q.fill();
          q.fillStyle = css(c.lit);
          q.beginPath();
          q.arc(x, 162, 6, 0, TAU);
          q.fill();
        }
        flatBoxes(q, c, 330, 292, 70, 3, 1);
      },
    },
  ],
  hanging: () => [
    strung("mid", [788, 596], [1146, 646], 1.06, ["flag", "flag", "gap", "flag", "flag", "flag", "gap", "flag"], 24),
    birds("mid", [sit(136, 640), sit(152, 640), sit(780, 588)], 12),
    ...[
      [420, 80],
      [474, 120],
      [872, 90],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
