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

/** One ply down each side: the torn white of it first, and then the face of it, which has torn a little farther back. */
function ply(q: Ctx, body: RGB, torn: RGB, inward: number, rough: number, seed: number): void {
  bothSides(q, (way) => {
    const k = seed + (way > 0 ? 0 : 5);
    const edge = (u: number) => inward + comingRound(u, 5, k) * rough + comingRound(u, 23, k + 1) * rough * 0.2;
    for (const [color, back, shade] of [
      [torn, 0, 0.42],
      [body, 9, 0],
    ] as const) {
      q.save();
      if (shade) {
        q.shadowColor = `rgb(0 0 0 / ${shade})`;
        q.shadowBlur = 26;
        q.shadowOffsetX = way * 9;
      }
      q.fillStyle = css(color);
      q.beginPath();
      down(q, way, (u) => edge(u) - back * (1.3 + comingRound(u, 31, k + 2)));
      q.fill();
      q.restore();
    }
  });
}

/** Glue that was drawn out when they came apart, and set. */
function strings(q: Ctx, c: Tones, r: () => number, n: number, x0: number, x1: number): void {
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
          [500 - w * 0.62, -40],
          [500 + w * 0.62, -40],
          [500 + w * 0.3, 1040],
          [500 - w * 0.36, 1040],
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
    ply(q, mix(c.th.field, c.th.haze, 0.28), mix(c.th.haze, BONE, 0.3), 392, 34, 3);
    strings(q, c, r, 4, 340, 660);
  },
  mid(q, c) {
    ply(q, mix(c.th.field, c.th.haze, 0.1), mix(c.th.field, c.th.haze, 0.62), 290, 40, 11);
  },
  near(q, c) {
    ply(q, mix(c.th.field, c.th.wall, 0.45), mix(c.th.field, c.th.haze, 0.34), 178, 34, 19);
  },
  front: blank,
  close: blank,
};
