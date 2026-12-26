/** The bottom of the box, where you land and come back to. The lid is open, a very long way up, and the light falls straight in. */

import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { makersMark, panel, shreds, tape } from "@/art/scenery/cutouts/carton";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { falling } from "@/art/scenery/hanging/flying";
import { blank, type Place } from "@/art/scenery/place";
import type { Pt } from "@/art/paper/pen";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The far wall of it, which is narrower at the top because that is a long way off; and the open top. */
const WALL = { x0: 214, x1: 786, top0: 330, top1: 670, y: 176 } as const;
/** Up through the top: this side of it is over your head. */
const MOUTH: readonly Pt[] = [
  [WALL.top0, WALL.y],
  [WALL.top1, WALL.y],
  [728, 40],
  [272, 40],
];

export const boxBottom: Place = {
  dial: null,
  facing: "card",
  wrap: null,
  light: {
    at: [500, -1100],
    shafts: [
      [Math.PI / 2 + 0.015, 0.105],
      [Math.PI / 2 - 0.02, 0.07],
      [Math.PI / 2 + 0.05, 0.03],
    ],
    strength: 2.7,
  },
  sky(q, c, r) {
    const { th } = c;
    const lit = mix(th.haze, BONE, 0.24);
    const back = mix(th.field, th.haze, 0.46);
    const side = mix(th.field, th.haze, 0.12);
    plain(q, th.field);
    // Outside.
    pool(q, r, [500, 90], [420, 90], 4, mix(th.haze, BONE, 0.3), mix(th.haze, BONE, 0.85), 0.6);
    // The two sides, the far one, and what there is between them and you.
    panel(
      q,
      r,
      [
        [-20, -20],
        [272, 40],
        [WALL.top0, WALL.y],
        [WALL.x0, 1010],
        [-20, 1010],
      ],
      side,
      lit,
      0,
      (x) => 1.45 - x / 900
    );
    panel(
      q,
      r,
      [
        [1020, -20],
        [728, 40],
        [WALL.top1, WALL.y],
        [WALL.x1, 1010],
        [1020, 1010],
      ],
      mix(side, th.wall, 0.35),
      lit,
      0,
      (x) => 1.69 + (1000 - x) / 900
    );
    panel(
      q,
      r,
      [
        [WALL.top0, WALL.y],
        [WALL.top1, WALL.y],
        [WALL.x1, 1010],
        [WALL.x0, 1010],
      ],
      back,
      lit
    );
    // Where the light gets to on it: the shape of the way in, longer and longer.
    const g = q.createLinearGradient(0, WALL.y, 0, 960);
    g.addColorStop(0, css(mix(back, lit, 0.9), 0.85));
    g.addColorStop(1, css(mix(back, lit, 0.5), 0));
    q.fillStyle = g;
    q.beginPath();
    for (const [x, y] of [
      [392, WALL.y],
      [640, WALL.y],
      [720, 960],
      [316, 960],
    ] as const)
      q.lineTo(x, y);
    q.fill();
    // The corners of it, and the folds across.
    for (const [a, b] of [
      [
        [WALL.top0, WALL.y],
        [WALL.x0, 1010],
      ],
      [
        [WALL.top1, WALL.y],
        [WALL.x1, 1010],
      ],
    ] as const) {
      q.strokeStyle = css(mix(th.field, th.wall, 0.8), 0.8);
      q.lineWidth = 7;
      q.beginPath();
      q.moveTo(a[0], a[1]);
      q.lineTo(b[0], b[1]);
      q.stroke();
      q.strokeStyle = css(lit, 0.5);
      q.lineWidth = 2;
      q.beginPath();
      q.moveTo(a[0] + 5, a[1]);
      q.lineTo(b[0] + 6, b[1]);
      q.stroke();
    }
    makersMark(q, 506, 470, 118, mix(th.field, th.wall, 0.3), 0.42);
    // The four flaps, thrown back.
    const flap = mix(th.field, th.haze, 0.8);
    panel(q, r, [MOUTH[0], MOUTH[1], [640, 84], [360, 84]], flap, BONE, 10);
    panel(q, r, [[262, -20], MOUTH[3], MOUTH[0], [226, 120], [120, -20]], mix(flap, th.field, 0.35), lit, 16);
    panel(q, r, [[738, -20], MOUTH[2], MOUTH[1], [774, 120], [880, -20]], mix(flap, th.field, 0.62), lit, 16);
    printed(q, 0.28, 0.07);
  },
  deep: blank,
  far: blank,
  mid(q, c, r) {
    // Where it was mended.
    tape(q, 124, 330, 190, 58, 1.72, mix(c.body, c.th.haze, 0.4), c.th.haze);
    shreds(q, r, c, 520, 920, 500, 210, 150);
    shreds(q, r, c, -90, 930, 430, 150, 100);
  },
  near(q, c, r) {
    shreds(q, r, c, -140, 990, 380, 130, 70);
    shreds(q, r, c, 720, 1000, 430, 160, 80);
  },
  front(q, c) {
    // The near side of the box: you are looking over the edge of it.
    for (const way of [1, -1]) {
      const x = way > 0 ? 0 : SIZE;
      q.fillStyle = css(c.body);
      q.beginPath();
      for (const [dx, y] of [
        [-60, -40],
        [92, -40],
        [50, 420],
        [54, 1040],
        [-60, 1040],
      ] as const)
        q.lineTo(x + way * dx, y);
      q.fill();
    }
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 260);
    darkCorner(q, c, 1000, 0, -170, 260);
  },
  hanging: () => [falling("mid", 7, 5, [4], 14, 3)],
};
