/** The first face: caves in corrugated card. Every wall is torn through, and there is light a long way in. */

import { halo } from "@/art/paper/halo";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { onEnd, tornSheet, tornSide, type Tear } from "@/art/scenery/cutouts/corrugated";
import { bothSides, comingRound } from "@/art/scenery/cutouts/sides";
import { boxNet, flatBoxes, squareHole } from "@/art/scenery/cutouts/signs";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { blob, cut } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { DOWN, card, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { panel } from "@/art/scenery/cutouts/carton";
import { blank, type Place, type Rand, type Tones } from "@/art/scenery/place";
import { BLACK } from "@/art/scenery/tones";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** What isn't the same from one cave to the next. */
interface Cave {
  /** The way in, and what is at the end of it. */
  light: Pt;
  /** How much of it gets as far as you. */
  strength?: number;
}

const cave = ({ light: LIGHT, strength = 1.1 }: Cave): Place => ({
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
    // The nearest wall of it is more hole than card, or the light would be gone as soon as you went anywhere.
    tornSheet(q, c, [
      { at: [LIGHT[0] * 0.5 + 200, LIGHT[1] * 0.4 + 291], size: [392, 372], seed: 4, bare: 46 },
      { at: [70, 930], size: [62, 54], seed: 9, bare: 26 },
    ]);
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
});

/** Where he lives, and as good a cave as any. */
export const corrugate = cave({ light: [640, 372] });

/** The dark at the back of a cave, with light coming into it from one place. */
function lit(q: Ctx, c: Tones, r: Rand, at: Pt, size: number, squash = 1): void {
  const { th } = c;
  plain(q, mix(th.field, th.haze, 0.14));
  pool(q, r, at, [size, size * 0.34], 5, mix(th.field, th.haze, 0.3), mix(th.haze, BONE, 0.42), squash);
  halo(q, ...at, size * 0.8, mix(th.haze, BONE, 0.7), 0.5);
}

/** Slats, that something once came packed in, as high as the box is. The light is on the other side of them, and comes in between. */
export const slats: Place = {
  ...cave({ light: [330, 470] }),
  sky(q, c, r) {
    const { th } = c;
    plain(q, mix(th.haze, BONE, 0.26));
    halo(q, 380, 420, 420, mix(th.haze, BONE, 0.7), 0.6);
    const boards: readonly [x: number, w: number, lean: number][] = [
      [-60, 150, 0],
      [104, 128, 0.012],
      [252, 96, -0.008],
      [392, 170, 0.006],
      [580, 118, -0.03],
      [722, 140, 0.012],
      [884, 160, 0],
    ];
    for (const [i, [x, w, lean]] of boards.entries()) {
      const near = 1 - Math.min(1, Math.abs(x + w / 2 - 380) / 620);
      const tone = mix(mix(th.field, th.haze, 0.24), th.haze, near * 0.34);
      // One of them came away from its nail, a long time ago.
      const top = i === 4 ? 210 : -40;
      const board = () =>
        cut(
          q,
          [
            [x + lean * 1000, top],
            [x + w + lean * 1000, top + (i === 4 ? 66 : 0)],
            [x + w, 1040],
            [x, 1040],
          ],
          2.4,
          i + 3
        );
      card(q, board, tone, 18, 0.3);
      inside(q, board, () => {
        gougeMarks(q, r, [x, 0, w, 1000], 46, mix(tone, BLACK, 0.4), 0.4, DOWN, 120, 3);
        // The side of it that has the light coming round it.
        q.fillStyle = css(mix(th.haze, BONE, 0.2), 0.35 + near * 0.35);
        q.fillRect(x - 40 + (lean > 0 ? lean * 500 : 0), -40, 46, 1080);
        for (const y of [130 + i * 23, 850 - i * 17]) {
          q.beginPath();
          blob(q, x + w * 0.55, y, 7, 1, i);
          q.fillStyle = css(mix(tone, BLACK, 0.6));
          q.fill();
        }
      });
    }
    printed(q, 0.3, 0.05);
  },
  far(q, c) {
    const own = { ...c, body: mix(c.body, c.th.haze, 0.22), lit: mix(c.body, c.th.haze, 0.8) };
    for (const [x, t] of [
      [690, 74],
      [806, 38],
    ])
      onEnd(q, own, x, t, 22);
  },
};

/** Something heavy was put down on this corner of the box, a long time ago, and it has never got over it. It let some of the day in. */
export const crushed: Place = {
  ...cave({ light: [820, 150], strength: 1.3 }),
  sky(q, c, r) {
    const { th } = c;
    plain(q, mix(th.haze, BONE, 0.8));
    halo(q, 940, 60, 460, BONE, 0.9);
    const corner = (size: Pt, seed: number, bare: number): Tear => ({ at: [1010, -20], size, seed, bare });
    for (const [i, t] of [corner([430, 300], 8, 24), corner([590, 420], 3, 34), corner([760, 590], 13, 44)].entries()) {
      const body = mix(mix(th.field, th.haze, 0.2), mix(th.haze, BONE, 0.1), (1 - i / 2) * 0.7);
      tornSheet(q, { ...c, body, lit: mix(body, BONE, 0.3), dim: mix(body, th.wall, 0.42) }, [t], 30 - i * 6);
    }
    // What was the side of it: folds, one on another, each pushed out past the last, as far as the floor.
    const rows = 7;
    for (let i = 0; i < rows; i++) {
      const [y, out] = [330 + i * 96, (i % 2 ? 250 : 90) + (i % 3) * 34];
      const fold: Pt[] = [
        [1010, y - 60],
        [940 - out * 0.8, y - 34],
        [880 - out, y + 22],
        [950 - out * 0.7, y + 70],
        [1010, y + 66],
      ];
      const tone = i % 2 ? mix(th.field, th.haze, 0.52 - i * 0.03) : mix(th.field, th.haze, 0.16);
      panel(q, r, fold, tone, mix(c.lit, BONE, 0.2), 20, () => 0.2);
    }
    printed(q, 0.3, 0.05);
  },
  far: blank,
};

/** Boxes that were never made up, leaned one against another. It is a long way up, and the light is there too. */
export const flats: Place = {
  ...cave({ light: [500, 40], strength: 1.7 }),
  sky(q, c, r) {
    const { th } = c;
    lit(q, c, r, [500, -30], 640, 0.86);
    const back = { ...c, body: mix(th.field, th.haze, 0.4), lit: mix(th.haze, BONE, 0.2) };
    flatBoxes(q, back, 560, 1010, 620, 5);
    const own = { ...c, body: mix(th.field, th.haze, 0.24), lit: mix(th.haze, BONE, 0.06) };
    flatBoxes(q, own, 330, 1010, 470, 5, -1);
    // One that somebody undid, and stood up against the rest, and went away.
    boxNet(q, { ...own, body: mix(th.field, th.haze, 0.46) }, 640, 640, 172, 0.13);
    printed(q, 0.3, 0.05);
  },
  far: blank,
};

/** Somebody eats here. What he doesn't want has been drifting up for years, and the light is on the other side of it, low down. */
export const drift: Place = {
  ...cave({ light: [560, 800], strength: 0.5 }),
  sky(q, c, r) {
    const { th } = c;
    lit(q, c, r, [560, 800], 560, 0.8);
    // Three of them, one in front of another, each darker than the last and higher at the other end.
    for (const [k, [base, high, at]] of (
      [
        [830, 250, 0.86],
        [900, 300, 0.2],
        [990, 260, 0.7],
      ] as const
    ).entries()) {
      const top = (x: number) => base - high * Math.exp(-(((x / SIZE - at) / 0.34) ** 2)) + Math.sin(x * 0.02 + k) * 9;
      const tone = mix(mix(th.haze, BONE, 0.3), th.field, 0.34 + k * 0.24);
      q.fillStyle = css(tone);
      q.beginPath();
      q.moveTo(-10, 1010);
      for (let x = -10; x <= 1010; x += 10) q.lineTo(x, top(x) + 12);
      q.lineTo(1010, 1010);
      q.fill();
      const size = 17 + k * 9;
      // From the back of the heap forward, or they would all be lying on air.
      const all = Array.from({ length: 170 - k * 30 }, () => [r() * 1040 - 20, r() ** 1.7] as const).sort((a, b) => a[1] - b[1]);
      for (const [i, [x, u]] of all.entries()) {
        const y = top(x) + u * (1010 - top(x));
        card(
          q,
          () => q.ellipse(x, y, size, size * (0.4 + r() * 0.55), r() * 3, 0, Math.PI * 2),
          mix(tone, i % 4 ? th.haze : BONE, 0.06 + r() * 0.3 * (1 - u)),
          5,
          0.2
        );
      }
    }
    printed(q, 0.3, 0.05);
  },
  far: blank,
};
