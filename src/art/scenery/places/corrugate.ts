/** The first face: caves in corrugated card. Every wall is torn through, and there is light a long way in. */

import { halo } from "@/art/paper/halo";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { onEnd, tornSheet, tornSide, type Tear } from "@/art/scenery/cutouts/corrugated";
import { bothSides, comingRound } from "@/art/scenery/cutouts/sides";
import { flatBoxes, squareHole } from "@/art/scenery/cutouts/signs";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import type { Pt } from "@/art/paper/pen";
import { card } from "@/art/scenery/cutouts/card";
import { panel } from "@/art/scenery/cutouts/carton";
import { blank, type Paint, type Place } from "@/art/scenery/place";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** What isn't the same from one cave to the next. */
interface Cave {
  /** The way in, and what is at the end of it. */
  light: Pt;
  /** How large that is, and how much of it gets as far as you. */
  wide?: number;
  strength?: number;
  /** Something that somebody left here: a long way off, and near. */
  far?: Paint;
  mid?: Paint;
}

const cave = ({ light: LIGHT, wide = 1, strength = 1.1, far = blank, mid = blank }: Cave): Place => ({
  dial: null,
  facing: "flutes",
  wrap: "xy",
  ways: { mid: "y", near: "y", front: "y", close: null },
  light: {
    at: [LIGHT[0] + (LIGHT[0] < 500 ? -120 : 120), -500],
    shafts: [
      [1.62, 0.05],
      [1.74, 0.03],
      [1.9, 0.06],
    ],
    strength,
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
    const caves = [0, 1, 2, 3].map((i): Tear => {
      const near = 1 - i / 3;
      const size = (96 + near * 260) * wide;
      return { at: [LIGHT[0] - near * 46, LIGHT[1] + near * 50], size: [size * 1.06, size * 0.94], seed: i * 5 + 2, bare: 20 + near * 26 };
    });
    for (let i = 3; i >= 0; i--) {
      const u = i / 3;
      const body = mix(mix(th.field, th.haze, 0.16), mix(th.haze, BONE, 0.04), u ** 1.2 * 0.8);
      const tones = { ...c, body, lit: mix(body, lit, 0.36), dim: mix(body, th.wall, 0.42) };
      tornSheet(q, tones, [caves[i]], 26 - u * 12, caves[i - 1]);
    }
    printed(q, 0.3, 0.05);
  },
  deep: blank,
  far(q, c, r) {
    // The nearest wall of it is more hole than card, or the light would be gone as soon as you went anywhere.
    tornSheet(q, c, [
      { at: [LIGHT[0] * 0.5 + 200, LIGHT[1] * 0.4 + 291], size: [392, 372], seed: 4, bare: 46 },
      { at: [70, 930], size: [62, 54], seed: 9, bare: 26 },
    ]);
    far(q, c, r);
  },
  mid(q, c, r) {
    mid(q, c, r);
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
});

/** Where he lives, and as good a cave as any. */
export const corrugate = cave({ light: [640, 372] });

/** Slats, that something once came packed in, standing about in the way of the light. */
export const slats = cave({
  light: [330, 470],
  far(q, c) {
    const own = { ...c, body: mix(c.body, c.th.haze, 0.22), lit: mix(c.body, c.th.haze, 0.8) };
    for (const [x, t] of [
      [604, 40],
      [668, 26],
      [760, 52],
      [872, 34],
    ])
      onEnd(q, own, x, t, 16);
  },
});

/** Something heavy was put down on this corner of the box, a long time ago, and it has never got over it. */
export const crushed = cave({
  light: [560, 330],
  wide: 1.12,
  far(q, c, r) {
    // Folds, one on another, each pushed out past the last.
    const rows = 6;
    for (let i = 0; i < rows; i++) {
      const [y, out] = [40 + i * 58, i % 2 ? 130 : 56];
      const fold: Pt[] = [
        [1000, y - 34],
        [900 - out * 1.5, y - 18],
        [852 - out * 1.7, y + 16],
        [908 - out * 1.2, y + 44],
        [1000, y + 40],
      ];
      const tone = i % 2 ? mix(c.body, c.th.haze, 0.42) : mix(c.body, c.th.wall, 0.36);
      panel(q, r, fold, tone, mix(c.lit, BONE, 0.2), 16, () => 0.2);
    }
  },
});

/** Boxes that were never made up. It is a long way up, and the light is there too. */
export const flats = cave({
  light: [520, 210],
  wide: 0.86,
  far(q, c) {
    const own = { ...c, body: mix(c.body, c.th.haze, 0.3), lit: mix(c.th.haze, BONE, 0.24) };
    flatBoxes(q, own, 700, 1004, 430, 7);
    flatBoxes(q, own, 196, 1004, 300, 4, -1);
  },
});

/** Somebody eats here. What he doesn't want has been drifting up against the sides for years. */
export const drift = cave({
  light: [700, 560],
  wide: 0.8,
  strength: 0.8,
  mid(q, c, r) {
    for (const [x, w, h] of [
      [-70, 330, 150],
      [700, 380, 210],
    ]) {
      const n = 150;
      for (let i = 0; i < n; i++) {
        const u = r();
        const top = Math.sin(u * Math.PI) * h;
        const y = 1000 - r() ** 1.4 * top;
        const [px, size] = [x + u * w, 15 + r() * 9];
        card(
          q,
          () => q.ellipse(px, y, size, size * (0.3 + r() * 0.6), r() * 3, 0, Math.PI * 2),
          mix(c.body, i % 5 ? c.th.haze : BONE, 0.25 + r() * 0.5),
          4,
          0.2
        );
      }
    }
  },
});
