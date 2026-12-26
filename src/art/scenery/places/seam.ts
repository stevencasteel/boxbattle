/**
 * Between two sheets of the box, where the glue has gone. There is one long crack of daylight, and all the way down both sides
 * of it there are torn plies, each a little nearer and a little darker, with strings of old glue across from one to the other.
 */

import { cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { plain, printed } from "@/art/scenery/cutouts/backing";
import { bothSides, comingRound, down, thisSheet } from "@/art/scenery/cutouts/sides";
import { blank, type Place, type Tones } from "@/art/scenery/place";
import { BONE, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** It has torn wider on one side than on the other. */
const WIDER = 1.17;
/** How far in the farthest of the plies comes. */
const FAR = 376;

/**
 * One ply down each side: the torn edge of it first, and then the face of it, which has torn a little farther back. Neither is ever
 * as pale as the edge of something you can stand on, and the nearer it is the darker they both are.
 */
function ply(q: Ctx, body: RGB, torn: RGB, inward: number, rough: number, seed: number): void {
  bothSides(q, (way) => {
    const k = seed + (way > 0 ? 0 : 5);
    const edge = (u: number) =>
      inward * (way > 0 ? WIDER : 2 - WIDER) + comingRound(u, 5, k) * rough + comingRound(u, 23, k + 1) * rough * 0.2;
    for (const [color, back, shade] of [
      [torn, 0, 0.5],
      [body, 13, 0],
    ] as const) {
      q.save();
      if (shade) {
        q.shadowColor = `rgb(0 0 0 / ${shade})`;
        q.shadowBlur = 26;
        q.shadowOffsetX = way * 9;
      }
      q.fillStyle = css(color);
      q.beginPath();
      down(q, way, (u) => edge(u) - back * (1.2 + comingRound(u, 31, k + 2) + comingRound(u, 7, k + 3) * 0.7));
      q.fill();
      q.restore();
    }
  });
}

/** Glue that was drawn out when they came apart, and set. It goes in behind a ply on either side that is torn as far in as `inward`. */
function strings(q: Ctx, c: Tones, r: () => number, n: number, inward: number): void {
  const [x0, x1] = [inward * WIDER - 90, SIZE - inward * (2 - WIDER) + 90];
  thisSheet(q, () => {
    for (let i = 0; i < n; i++) {
      const y = 200 + ((i + r() * 0.6) / n) * (SIZE - 420);
      // Never level, or somebody would try to stand on one.
      const way = i % 2 ? 1 : -1;
      const [y0, y1] = [y - way * 130, y + way * 130];
      const w = 2.5 + r() * 3;
      q.fillStyle = css(mix(c.body, c.lit, 0.6), 0.55);
      q.beginPath();
      q.moveTo(x0, y0 - w * 3);
      q.quadraticCurveTo(500, y + 60, x1, y1 - w * 3);
      q.lineTo(x1, y1 + w * 3);
      q.quadraticCurveTo(500, y + 60 + w, x0, y0 + w * 3);
      q.closePath();
      q.fill();
    }
  });
}

export const seam: Place = {
  dial: null,
  facing: "card",
  wrap: "y",
  light: {
    at: [500, 90],
    shafts: [
      [1.571, 0.09],
      [1.36, 0.035],
      [1.8, 0.04],
    ],
    strength: 0.9,
  },
  sky(q, c) {
    const { th } = c;
    const light = mix(th.haze, BONE, 0.5);
    plain(q, th.field);
    // All the daylight there is.
    for (const [w, a] of [
      [330, 0.1],
      [210, 0.16],
      [120, 0.3],
      [54, 0.9],
    ] as const) {
      q.fillStyle = css(light, a);
      q.beginPath();
      cut(
        q,
        [
          [548 - w * 0.8, -40],
          [548 + w * 0.8, -40],
          [474 + w * 0.17, 1040],
          [474 - w * 0.2, 1040],
        ],
        w * 0.09,
        w
      );
      q.fill();
    }
    halo(q, 500, 120, 420, light, 0.4);
    printed(q, 0.22, 0.06);
  },
  deep: blank,
  far(q, c, r) {
    strings(q, c, r, 4, FAR);
    ply(q, mix(c.th.field, c.th.haze, 0.36), mix(c.th.field, c.th.haze, 0.58), FAR, 34, 3);
  },
  mid(q, c) {
    ply(q, mix(c.th.field, c.th.haze, 0.09), mix(c.th.field, c.th.haze, 0.27), 278, 40, 11);
  },
  near(q, c) {
    ply(q, mix(c.th.field, c.th.wall, 0.62), mix(c.th.field, c.th.haze, 0.06), 172, 34, 19);
  },
  front: blank,
  close: blank,
};
