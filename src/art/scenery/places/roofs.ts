/** The same corner with the room tipped over: out on the roofs, and everybody at home. */

import { box, cut } from "@/art/paper/edges";
import type { Pt } from "@/art/paper/pen";
import { card, inside, gougeMarks, shadedRound } from "@/art/scenery/cutouts/card";
import { flatBoxes } from "@/art/scenery/cutouts/signs";
import { HIGH_CLOUDS, darkCorner } from "@/art/scenery/cutouts/weather";
import { birds, smoke } from "@/art/scenery/hanging/flying";
import { strung, type Wash } from "@/art/scenery/hanging/onStrings";
import { vane } from "@/art/scenery/hanging/turning";
import { type Place, blank } from "@/art/scenery/place";
import { css, mix } from "@/game/palette";

export const roofs: Place = {
  dial: { corners: 7, on: "sky" },
  facing: "tiles",
  air: 0.7,
  leans: 0.14,
  wrap: null,
  drift: { deep: 4 },
  deep: HIGH_CLOUDS,
  far(q, c, r) {
    for (const [x, y, w] of [
      [-250, 520, 140],
      [-130, 470, 100],
      [-20, 600, 130],
      [96, 520, 104],
      [330, 610, 120],
      [470, 540, 96],
      [580, 480, 110],
      [712, 560, 120],
      [850, 420, 170],
      [1030, 560, 120],
    ] as const) {
      const block = () =>
        cut(
          q,
          [
            [x, y],
            [x + w / 2, y - w * 0.7],
            [x + w, y],
            [x + w, 1260],
            [x, 1260],
          ],
          2,
          x
        );
      card(q, block, c.body, 12);
      inside(q, block, () => {
        shadedRound(q, r, c, x, y - w, w, 900);
        for (let j = 0; j < 9; j++)
          for (let i = 0; i < 3; i++)
            if (r() < 0.5) {
              q.fillStyle = css(r() < 0.6 ? c.glow : c.dim, 0.25 + r() * 0.3);
              q.fillRect(x + w * (0.16 + i * 0.27), y + 26 + j * 48, w * 0.14, 18);
            }
      });
    }
  },
  mid(q, c, r) {
    const roof = (pts: Pt[], seed: number) => {
      const trace = () => cut(q, pts, 3, seed);
      card(q, trace, c.body, 20);
      inside(q, trace, () => {
        // Tiles.
        for (let y = 560; y < 1250; y += 30) {
          q.strokeStyle = css(y % 90 ? c.dim : c.lit, 0.3);
          q.lineWidth = 2.6;
          q.beginPath();
          for (let x = ((y / 30) % 2) * 20 - 280; x < 1200; x += 40) {
            q.moveTo(x, y);
            q.quadraticCurveTo(x + 20, y + 17 + r() * 3, x + 40, y);
          }
          q.stroke();
        }
      });
    };
    for (const [x, y, w, h] of [
      [66, 640, 54, 180],
      [872, 560, 58, 160],
    ] as const) {
      const stack = () => cut(q, box(x, y, w, h), 2, x);
      card(q, stack, c.body, 14);
      inside(q, stack, () => shadedRound(q, r, c, x, y, w, h));
      card(q, () => cut(q, box(x - 8, y - 10, w + 16, 18), 1.6, x + 3), mix(c.body, c.lit, 0.3), 8);
    }
    roof(
      [
        [-260, 850],
        [220, 720],
        [560, 1260],
        [-260, 1260],
      ],
      3
    );
    roof(
      [
        [300, 1260],
        [680, 830],
        [1200, 610],
        [1200, 1260],
      ],
      9
    );
    // Put out by the chimney, as you would.
    flatBoxes(q, c, 128, 752, 74, 3, 1);
  },
  near(q, c, r) {
    const eave = (x: number, way: number) => {
      const trace = () =>
        cut(
          q,
          [
            [x, 560],
            [x + way * 150, 1060],
            [x, 1060],
          ],
          3,
          x + 2
        );
      card(q, trace, c.body, 20);
      inside(q, trace, () =>
        gougeMarks(q, r, [way > 0 ? x : x - 200, 560, 200, 500], 70, c.lit, 0.35, () => (way > 0 ? 1.2 : 1.94), 50, 3)
      );
    };
    eave(-10, 1);
    eave(1010, -1);
  },
  front: blank,
  close(q, c) {
    darkCorner(q, c, 1000, 0, -120, 120);
    darkCorner(q, c, 0, 0, 160, 150);
  },
  hanging: () => {
    const wire = strung("front", [-30, 74], [1030, 52], 1.003, Array<Wash>(9).fill("gap"), 10);
    return [
      smoke("mid", 93, 622, 16),
      smoke("mid", 901, 542, 18),
      vane("mid", 700, 790, 40),
      strung("near", [20, 236], [360, 60], 1.03, ["square", "shirt", "net", "square"], 40),
      wire,
      strung("front", [-30, 96], [1030, 88], 1.006, Array<Wash>(9).fill("gap"), 10),
      birds(
        "front",
        [4, 6, 7, 9].map((i) => () => [wire.s.x[i], wire.s.y[i] - 2] as const),
        14
      ),
    ];
  },
};
