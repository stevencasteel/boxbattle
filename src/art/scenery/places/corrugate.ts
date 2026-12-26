/** The first face: caves in corrugated card. Every wall is torn through, and there is light a long way in. */

import { halo } from "@/art/paper/halo";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { onEnd, tornSheet, tornSide, type Tear } from "@/art/scenery/cutouts/corrugated";
import { bothSides, comingRound } from "@/art/scenery/cutouts/sides";
import { squareHole } from "@/art/scenery/cutouts/signs";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { blank, type Place } from "@/art/scenery/place";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The way in, and what is at the end of it. */
const LIGHT = [640, 372] as const;

export const corrugate: Place = {
  dial: null,
  facing: "flutes",
  wrap: "xy",
  ways: { mid: "y", near: "y", front: "y", close: null },
  light: {
    at: [760, -500],
    shafts: [
      [1.62, 0.05],
      [1.74, 0.03],
      [1.9, 0.06],
    ],
    strength: 1.1,
  },
  sky(q, c, r) {
    const { th } = c;
    const lit = mix(th.haze, BONE, 0.3);
    plain(q, th.field);
    pool(q, r, LIGHT, [360, 230], 3, mix(th.haze, th.field, 0.3), mix(th.haze, BONE, 0.32), 0.9);
    // A way out: it has four sides, so somebody cut it.
    halo(q, ...LIGHT, 190, mix(th.haze, BONE, 0.8), 0.75);
    q.fillStyle = css(mix(th.haze, BONE, 0.86));
    q.beginPath();
    squareHole(q, LIGHT[0] + 4, LIGHT[1] - 2, 74, 0.12);
    q.fill();
    // One cave inside another, each a step darker, all the way back to where you are.
    const caves = [0, 1, 2, 3].map((i): Tear => {
      const near = 1 - i / 3;
      const size = 168 + near * 236;
      return { at: [LIGHT[0] - near * 46, LIGHT[1] + near * 50], size: [size * 1.06, size * 0.94], seed: i * 5 + 2, bare: 14 + near * 14 };
    });
    for (let i = 3; i >= 0; i--) {
      const u = i / 3;
      const body = mix(mix(th.field, th.haze, 0.16), mix(th.haze, BONE, 0.22), u ** 0.9 * 0.86);
      const tones = { ...c, body, lit: mix(body, lit, 0.36), dim: mix(body, th.wall, 0.42) };
      tornSheet(q, tones, [caves[i]], 26 - u * 12, caves[i - 1]);
    }
    printed(q, 0.3, 0.05);
  },
  deep: blank,
  far(q, c) {
    // All that is left of the nearest wall of it: one long rag, going by. Any more, and the light would be gone as soon as you went anywhere.
    q.beginPath();
    q.rect(-0.5, -0.5, SIZE + 1, SIZE + 1);
    q.clip();
    bothSides(q, (way) =>
      tornSide(
        q,
        c,
        way,
        (u) => 46 + comingRound(u, 3, way + 6) * 26 + comingRound(u, 7, way + 21) * 10,
        (u) => 20 + comingRound(u, 5, way + 8) * 10,
        way + 5
      )
    );
  },
  mid(q, c) {
    bothSides(q, (way) => {
      const k = way > 0 ? 3 : 11;
      tornSide(
        q,
        c,
        way,
        (u) => 134 + comingRound(u, 3, k) * 40 + comingRound(u, 8, k + 1) * 14,
        (u) => 40 + comingRound(u, 5, k + 2) * 30,
        k
      );
    });
  },
  near: blank,
  front(q, c) {
    // You are looking out between boards, on end.
    const own = { ...c, body: mix(c.body, c.th.field, 0.55), lit: mix(c.body, c.th.haze, 0.55) };
    bothSides(q, (way) => {
      for (const [at, t] of [
        [-8, 34],
        [28, 26],
      ] as const)
        onEnd(q, own, way > 0 ? at : SIZE - at - t, t);
    });
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 230, 170);
    darkCorner(q, c, 1000, 0, -150, 250);
  },
};
