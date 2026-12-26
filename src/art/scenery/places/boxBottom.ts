/** The bottom of the box, where you land and come back to. The lid is open, a very long way up, and the light falls straight in. */

import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { DOWN, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { makersMark, panel, shreds, tape } from "@/art/scenery/cutouts/carton";
import { cutEdge, peeled } from "@/art/scenery/cutouts/corrugated";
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

/** The light on the far wall: the shape of the way in, pulled out of square because it comes in at a slant. */
const BEAM: readonly Pt[] = [
  [420, WALL.y],
  [WALL.top1 - 4, WALL.y],
  [WALL.x1 - 8, 1000],
  [560, 1000],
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
    strength: 1.4,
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
    // Somebody had the tape off it once, and the top sheet came too.
    const wall = { ...c, body: back, lit, dim: mix(back, th.wall, 0.6) };
    peeled(q, wall, { at: [704, 742], size: [44, 118], seed: 6, bare: 0 });
    peeled(q, { ...wall, body: side, dim: mix(side, th.wall, 0.6) }, { at: [116, 640], size: [52, 128], seed: 13, bare: 0 });
    makersMark(q, 500, 500, 128, mix(th.field, th.wall, 0.5), 0.62);
    // What gets in has a hard edge, and only half of the mark is in it.
    const beam = () => {
      for (const [x, y] of BEAM) q.lineTo(x, y);
      q.closePath();
    };
    inside(q, beam, () => {
      const g = q.createLinearGradient(0, WALL.y, 0, 1000);
      g.addColorStop(0, css(mix(lit, BONE, 0.2), 0.62));
      g.addColorStop(0.7, css(lit, 0.34));
      g.addColorStop(1, css(lit, 0.26));
      q.fillStyle = g;
      q.fillRect(0, 0, SIZE, SIZE);
      gougeMarks(q, r, [330, WALL.y, 460, 800], 70, BONE, 0.14, DOWN, 90, 2.4);
    });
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
    // The end of the tape, hanging all the way down it.
    tape(q, 372, 186, 520, 44, 1.67, mix(back, lit, 0.34), BONE);
    // The four flaps, thrown back.
    const flap = mix(th.field, th.haze, 0.8);
    panel(q, r, [MOUTH[0], MOUTH[1], [640, 84], [360, 84]], flap, BONE, 10);
    panel(q, r, [[262, -20], MOUTH[3], MOUTH[0], [226, 120], [120, -20]], mix(flap, th.field, 0.35), lit, 16);
    panel(q, r, [[738, -20], MOUTH[2], MOUTH[1], [774, 120], [880, -20]], mix(flap, th.field, 0.62), lit, 16);
    // They are as thick as this. Not the far one: that lies level, and would look like a shelf.
    const cardboard = { ...c, body: flap, lit: mix(lit, BONE, 0.4), dim: mix(th.field, th.wall, 0.4) };
    cutEdge(q, cardboard, [286, 34], MOUTH[0], 15);
    cutEdge(q, cardboard, MOUTH[1], [714, 34], 15);
    printed(q, 0.28, 0.07);
  },
  deep: blank,
  far: blank,
  mid(q, c, r) {
    shreds(q, r, c, 540, 930, 500, 200, 78);
    shreds(q, r, c, -90, 940, 400, 170, 50);
  },
  near(q, c, r) {
    shreds(q, r, c, -140, 990, 380, 130, 26);
    shreds(q, r, c, 720, 1000, 430, 160, 30);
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
