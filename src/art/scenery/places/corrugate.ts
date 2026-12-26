/** The first face: caves in corrugated card. Every wall is torn through, and there is light a long way in. */

import { box, cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { RIB, strata, tornSheet, type Tear } from "@/art/scenery/cutouts/corrugated";
import { squareHole } from "@/art/scenery/cutouts/signs";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { hung } from "@/art/scenery/hanging/onStrings";
import { piece, type Body } from "@/art/scenery/hanging/shapes";
import { blank, type Place } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The way in, and what is at the end of it. */
const LIGHT = [640, 372] as const;

/** A strip that has nearly come off, ribs and all. */
const strip =
  (w: number, h: number): Body =>
  (ctx, c) => {
    piece(ctx, c, () => cut(ctx, box(-w / 2, -4, w, h), 2.4, h), mix(c.body, c.lit, 0.4), 5);
    ctx.fillStyle = css(c.dim, 0.8);
    for (let y = 6; y < h - 10; y += 9) ctx.fillRect(-w / 2 + 3, y, w - 6, 3.4);
  };

export const corrugate: Place = {
  dial: null,
  facing: "flutes",
  wrap: "xy",
  ways: { front: "y", close: null },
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
    pool(q, r, LIGHT, [330, 160], 3, mix(th.haze, th.field, 0.3), mix(th.haze, BONE, 0.32), 0.9);
    // A way out: it has four sides, so somebody cut it.
    halo(q, ...LIGHT, 190, mix(th.haze, BONE, 0.8), 0.75);
    q.fillStyle = css(mix(th.haze, BONE, 0.86));
    q.beginPath();
    squareHole(q, LIGHT[0] + 4, LIGHT[1] - 2, 74, 0.12);
    q.fill();
    // One cave inside another, each a step darker, all the way back to where you are.
    for (let i = 3; i >= 0; i--) {
      const u = i / 3;
      const body = mix(mix(th.field, th.haze, 0.16), mix(th.haze, BONE, 0.04), u ** 1.2 * 0.8);
      const tones = { ...c, body, lit: mix(body, lit, 0.36), dim: mix(body, th.wall, 0.42) };
      const size = 96 + (1 - u) * 260;
      tornSheet(
        q,
        tones,
        [
          {
            at: [LIGHT[0] - (1 - u) * 46, LIGHT[1] + (1 - u) * 50],
            size: [size * 1.06, size * 0.94],
            seed: i * 5 + 2,
            bare: 20 + (1 - u) * 26,
          },
        ],
        14 + (1 - u) * 12
      );
    }
    printed(q, 0.3, 0.05);
  },
  deep: blank,
  far(q, c) {
    const tears: Tear[] = [
      { at: [560, 430], size: [330, 300], seed: 4, bare: 52 },
      { at: [148, 868], size: [92, 78], seed: 9, bare: 34 },
    ];
    tornSheet(q, c, tears);
  },
  mid(q, c, r) {
    // A pillar that goes all the way up, and one that has come down.
    const lump = (u: number, k: number) => wander(Math.cos(u * TAU) * 2 + k) * 34 + wander(Math.sin(u * TAU) * 2.4 + k * 3) * 26;
    strata(q, r, c, 0, SIZE, 30, (u) => [36 + lump(u, 5), 190 + lump(u, 21)]);
    strata(q, r, c, 640, 210, 30, (u) => [830 - u * 60 + lump(u, 33) * 0.6, 930 + u * 50 + lump(u, 44) * 0.6]);
  },
  near(q, c, r) {
    strata(q, r, c, 700, 260, 44, (u) => [930 - u ** 0.7 * 190, 1130 + u * 60]);
    strata(q, r, c, 60, 250, 44, (u) => [800 + u * 90, 1100 - u * 60]);
  },
  front(q, c, r) {
    // What you are looking through is torn as well.
    const wob = (u: number, k: number) => wander(Math.cos(u * TAU) * 3 + k) * 10 + wander(Math.sin(u * TAU) * 3 + k) * 8;
    strata(q, r, c, 0, SIZE, RIB * 3.2, (u) => [-60, 50 + wob(u, 8)]);
    strata(q, r, c, 0, SIZE, RIB * 3.2, (u) => [950 + wob(u, 60), 1060]);
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 230, 170);
    darkCorner(q, c, 1000, 0, -150, 250);
  },
  hanging: () => [hung("mid", 330, 0, 90, strip(34, 96), 5, 700), hung("mid", 880, 850, 60, strip(26, 70), 5, 700)],
};
