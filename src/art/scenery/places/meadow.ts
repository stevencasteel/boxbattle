/** Where it starts and where it ends. Hills, and houses with four sides, and trees that match. */

import { box, cut } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import { house } from "@/art/scenery/cutouts/buildings";
import { ALONG, card, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { reeds, ridge, tree } from "@/art/scenery/cutouts/land";
import { heightMarks } from "@/art/scenery/cutouts/signs";
import { cloud } from "@/art/scenery/cutouts/weather";
import { creeper } from "@/art/scenery/hanging/onStrings";
import { wheel } from "@/art/scenery/hanging/turning";
import { type Place, type Rand, type Tones, blank } from "@/art/scenery/place";
import { hash, wander } from "@/engine/noise";
import { INK, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The line of a hill, from `ridge`. */
type Line = (x: number) => number;

/** Fields, all of them four-sided, stitched together over a hill. */
function fields(q: Ctx, r: Rand, c: Tones, f: Line, deep: number, wide: number): void {
  const land = () => {
    q.moveTo(-40, SIZE + 40);
    for (let x = -40; x <= SIZE + 40; x += 20) q.lineTo(x, f(x) + 3);
    q.lineTo(SIZE + 40, SIZE + 40);
    q.closePath();
  };
  inside(q, land, () => {
    const n = Math.round(SIZE / wide);
    for (let j = 0, y = 0; j < 4; j++) {
      // The nearer they are, the more of them you see.
      const tall = deep * (0.55 + j * 0.4);
      for (let i = -1; i <= n; i++) {
        const [x0, x1] = [i * wide, (i + 1) * wide];
        const lean = (x: number, d: number) => x + (d / deep) * 13;
        const patch = () =>
          cut(
            q,
            [
              [lean(x0, y), f(x0) + y],
              [lean(x1, y), f(x1) + y],
              [lean(x1, y + tall), f(x1) + y + tall],
              [lean(x0, y + tall), f(x0) + y + tall],
            ],
            1.2,
            i * 3 + j
          );
        // The same at both edges, because it comes round again.
        const pick = Math.floor(hash(((i + n) % n) * 7 + j * 13) * 4);
        q.beginPath();
        patch();
        q.fillStyle = css([c.sun, c.dim, c.tint, c.lit][pick], [0.5, 0.42, 0.5, 0.3][pick]);
        q.fill();
        q.strokeStyle = css(c.dim, 0.5);
        q.lineWidth = 1.4;
        q.stroke();
        if (pick < 3)
          inside(q, patch, () =>
            gougeMarks(q, r, [x0, f(x0) + y - 12, wide, tall + 24], wide / 6, pick ? c.lit : c.dim, 0.45, ALONG, 24, 1.8)
          );
      }
      y += tall;
    }
  });
}

/** Weather, let down on two threads: it is a theatre. */
function hungCloud(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  q.strokeStyle = css(c.dim, 0.5);
  q.lineWidth = 1.5;
  q.beginPath();
  for (const u of [0.28, 0.72]) {
    q.moveTo(x + w * u, y);
    q.lineTo(x + w * u, -20);
  }
  q.stroke();
  cloud(q, r, { ...c, body: mix(c.body, c.sun, 0.8) }, x, y, w, h);
}

/**
 * What you are looking out from under: leaves, square like everything else that grows here, all the way along the top the way
 * a theatre has them, and lower at the corners. It goes by with you, so there is nowhere it can stop.
 */
function canopy(q: Ctx, r: Rand, c: Tones): void {
  const shade = mix(c.tint, INK, 0.44);
  const low = (x: number) => 18 + 112 * (Math.abs(x - SIZE / 2) / (SIZE / 2)) ** 3 + wander(x / 90) * 9;
  for (const row of [1, 0.72, 0.44, 0.16]) {
    for (let x = 0; x < SIZE; x += 21) {
      const s = 28 + r() * 13;
      const leaf = () => cut(q, box(-s / 2, -s / 2, s, s), 1.1, x + row * 9);
      q.save();
      q.translate(x + r() * 16, 14 + low(x) * row - r() * 10);
      q.rotate(0.5 + (r() - 0.5) * 1.2);
      // The lowest are the farthest in, and have the most air in front of them.
      card(q, leaf, mix(mix(shade, INK, r() * 0.24), c.tint, row * 0.3), 8, 0.2);
      // Folded down the middle: one half of it has the light.
      inside(q, leaf, () => {
        q.fillStyle = css(mix(c.tint, c.sun, 0.45), 0.34);
        q.beginPath();
        q.moveTo(-s, -s);
        q.lineTo(s, s);
        q.lineTo(-s, s);
        q.fill();
      });
      q.restore();
    }
  }
}

export const meadow: Place = {
  dial: { corners: 4, on: "sky" },
  wrap: "x",
  deep(q, c, r) {
    // The sun has the sky to itself when you set out, and again when it is all over: it has gone by that far in between.
    hungCloud(q, r, c, 426, 210, 178, 66);
    hungCloud(q, r, c, 452, 366, 104, 34);
    ridge(q, r, c, 560, 44, 3.3, 8);
  },
  far(q, c, r) {
    const f = ridge(q, r, c, 640, 60, 1.4, 10);
    fields(q, r, c, f, 34, 100);
    for (const [x, s] of [
      [560, 30],
      [606, 44],
      [662, 56],
      [736, 40],
      [786, 30],
      [92, 30],
      [130, 40],
    ] as const)
      house(q, r, c, x, f(x) + 6, s, 0.9);
    for (const x of [530, 830, 868, 190, 226]) tree(q, r, c, x, f(x) + 6, 52 + r() * 26);
  },
  mid(q, c, r) {
    const f = ridge(q, r, c, 735, 46, 4.2, 14);
    fields(q, r, c, f, 46, 125);
    for (const x of [60, 118, 330, 900, 948]) tree(q, r, c, x, f(x) + 8, 88 + r() * 46);
  },
  near(q, c, r) {
    const f = ridge(q, r, c, 838, 26, 2.2, 16);
    for (let i = 0; i < 34; i++) {
      const x = r() * SIZE;
      reeds(q, r, c, x, x + 26, f(x) + 8, 34);
    }
  },
  front: (q, c, r) => canopy(q, r, c),
  close: blank,
  marks: [
    {
      // The door he left by, and how many sides he had when he did.
      depth: "mid",
      at: 0.5,
      x: 330,
      y: 480,
      w: 330,
      h: 330,
      paint(q, c, r) {
        house(q, r, c, 80, 300, 160, 0.5);
        const door = () => cut(q, box(124, 214, 62, 96), 1.2, 4);
        card(q, door, c.dim, 4);
        card(
          q,
          () =>
            cut(
              q,
              [
                [124, 214],
                [96, 222],
                [96, 318],
                [124, 310],
              ],
              1,
              5
            ),
          mix(c.body, c.lit, 0.5),
          5
        );
        heightMarks(q, { ...c, lit: mix(c.dim, c.th.edge, 0.4) }, 188, 262, 20, 4, 18);
      },
    },
  ],
  hanging: () => [
    wheel("far", 420, 585, 58, 0.22, "mill"),
    ...[
      [196, 70],
      [844, 84],
    ].map(([x, l]) => creeper("front", x, 24, l, 24)),
  ],
};
