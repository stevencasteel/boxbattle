/** Out on the edge of the box, at the top of the seam. It is the meadow, and all of it is a long way down. */

import { box, cut } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { ridge, tree } from "@/art/scenery/cutouts/land";
import { house } from "@/art/scenery/cutouts/buildings";
import { cloud } from "@/art/scenery/cutouts/weather";
import { blank, type Place, type Rand, type Tones } from "@/art/scenery/place";
import { wander } from "@/engine/noise";
import { INK, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Where the card stops, and there is nothing under you. */
const END = 806;
/** The top of what you are standing on. */
const GROUND = 880;

/** The pillars that the first bells hang on, from up here. */
function pillars(q: Ctx, r: Rand, c: Tones): void {
  for (const [i, tall] of [70, 104, 134, 118, 82, 112, 160, 130].entries()) {
    const [x, y] = [330 + i * 38, 800 - tall];
    const it = () => cut(q, box(x, y, 26, tall + 90), 1.4, i);
    card(q, it, mix(c.body, i % 2 ? c.tint : c.lit, 0.4), 6);
    inside(q, it, () => gougeMarks(q, r, [x, y, 26, tall], 9, c.dim, 0.5, DOWN, 18, 1.6));
    q.fillStyle = css(c.dim, 0.8);
    q.fillRect(x - 3, y + 8, 32, 5);
  }
}

/** What is left of the flap, and the edge you came out over: it is as dark as anything, because the light is all on the other side of it. */
const LIP: readonly Pt[] = [
  [-60, -60],
  [148, -60],
  [122, 70],
  [142, 150],
  [96, 236],
  [112, 330],
  [70, 420],
  [84, 520],
  [40, 640],
  [48, 740],
  [14, 850],
  [10, 924],
];

function lip(q: Ctx, r: Rand, c: Tones): void {
  const dark = mix(c.th.slab, INK, 0.88);
  const lit = mix(dark, c.th.haze, 0.46);
  const y = GROUND + 34;
  const shape = (out: number) => () => {
    for (const [i, [ax, ay]] of LIP.entries()) {
      const [bx, by] = LIP[i + 1] ?? [40, y];
      for (let k = 0; k < 8; k++) {
        const u = k / 8;
        q.lineTo(ax + (bx - ax) * u + wander(i * 8 + k + 5) * 7 + out, ay + (by - ay) * u);
      }
    }
    for (let x = 40; x < END - 14; x += 13) q.lineTo(x, y + wander(x / 22) * 8 - out * 0.7);
    // And then it has torn off, a ply at a time.
    for (const [x, d] of [
      [END + 6, 6],
      [END - 2, 22],
      [END + 16, 36],
      [END + 5, 56],
      [END + 24, 82],
      [END + 12, 110],
      [END + 30, 190],
    ] as const)
      q.lineTo(x + out, y + d - 26);
    q.lineTo(-60, SIZE + 100);
    q.closePath();
  };
  // The torn edge of it, with the light coming through, and then the face.
  card(q, shape(7), lit, 16, 0.3);
  q.fillStyle = css(dark);
  q.beginPath();
  shape(0)();
  q.fill();
  inside(q, shape(0), () => gougeMarks(q, r, [-20, -20, 860, 1100], 34, mix(dark, c.th.haze, 0.3), 0.3, DOWN, 40, 2));
}

export const boxEdge: Place = {
  dial: null,
  wrap: null,
  facing: "card",
  deep(q, c, r) {
    cloud(q, r, { ...c, body: mix(c.body, c.sun, 0.7) }, 560, 330, 270, 74);
    cloud(q, r, { ...c, body: mix(c.body, c.sun, 0.8) }, 690, 470, 150, 44);
    ridge(q, r, c, 690, 26, 3.3, 8);
  },
  far(q, c, r) {
    const f = ridge(q, r, c, 760, 30, 1.4, 10);
    for (const [x, s] of [
      [212, 26],
      [252, 36],
      [686, 30],
      [724, 22],
    ] as const)
      house(q, r, c, x, f(x) + 6, s, 0.9);
    pillars(q, r, c);
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 846, 22, 4.2, 14);
    for (const x of [150, 640, 900, 948]) tree(q, r, c, x, f(x) + 8, 40 + r() * 18);
  },
  near: blank,
  front: (q, c, r) => lip(q, r, c),
  close: blank,
};
