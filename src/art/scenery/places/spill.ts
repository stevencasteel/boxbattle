/**
 * The fourth face: ink in wet paper that has been folded, and folded again. What came through on both sides of every
 * fold is a moth. Black is only at the very edges of it, because the black that matters here is what you stand on.
 */

import { blob, gouge } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { bloom, folded, pour, run, spatter } from "@/art/scenery/cutouts/inkblots";
import { bothSides, comingRound, down } from "@/art/scenery/cutouts/sides";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { blank, type Place, type Tones } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { BONE, css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Where it was folded towards you. It was folded away from you along both sides of the sheet. */
const FOLD = 500;

/** How far down the sides there is the most of it. */
const FULL = [0.06, 0.55] as const;
/** What is running down the sides: how far in, from where, how wide, and how far it has got. */
const RUNS = [
  [74, 80, 26, 330],
  [108, 70, 15, 210],
  [134, 62, 8, 90],
  [70, 566, 28, 350],
  [104, 562, 15, 240],
  [132, 554, 8, 110],
] as const;

/** The two sorts of fold: which side of each is away from the light, and how sharp it is. */
function folds(q: Ctx, c: Tones): void {
  const { th } = c;
  for (const [x, wide, dark] of [
    [FOLD, 210, 0.36],
    [0, -170, 0.2],
    [SIZE, -170, 0.2],
  ] as const) {
    const g = q.createLinearGradient(x, 0, x + wide, 0);
    g.addColorStop(0, css(th.wall, dark));
    g.addColorStop(1, css(th.wall, 0));
    q.fillStyle = g;
    q.fillRect(Math.min(x, x + wide), 0, Math.abs(wide), SIZE);
    q.fillStyle = css(wide > 0 ? BONE : th.wall, wide > 0 ? 0.55 : 0.4);
    q.beginPath();
    for (let y = 0; y < SIZE; y += 125) gouge(q, x - 2, y - 12, Math.PI / 2, 150, 2.4, 1);
    q.fill();
  }
}

/** One half of it: two wings with an eye on the upper one, a feeler, and half of a body. */
function halfMoth(q: Ctx, paper: RGB, ink: RGB): void {
  const wing = (at: Pt, a: number, size: Pt, seed: number, steps: number) => {
    q.save();
    q.translate(...at);
    q.rotate(a);
    bloom(q, 0, 0, ...size, seed, paper, ink, steps);
    q.restore();
  };
  wing([352, 640], -0.6, [118, 176], 8, 4);
  wing([268, 366], 0.42, [246, 168], 3, 5);
  // Where the paper kept some of it off.
  const [x, y] = [236, 356];
  for (const [r, u] of [
    [46, 0.12],
    [30, 0.85],
    [12, 0.2],
  ] as const) {
    q.fillStyle = css(mix(paper, ink, u));
    q.beginPath();
    blob(q, x, y, r, 2.4, 5);
    q.fill();
  }
  q.strokeStyle = css(mix(paper, ink, 0.86));
  q.lineCap = "round";
  q.lineWidth = 7;
  q.beginPath();
  q.moveTo(486, 250);
  q.bezierCurveTo(476, 170, 430, 150, 398, 172);
  q.stroke();
  q.fillStyle = css(mix(paper, ink, 0.86));
  q.beginPath();
  q.arc(396, 174, 10, 0, TAU);
  q.fill();
  bloom(q, FOLD, 452, 44, 236, 12, paper, ink, 3);
}

export const spill: Place = {
  dial: null,
  facing: "wet",
  wrap: "xy",
  // The moth and the fold go by together, or it wouldn't be the same on both sides of it.
  ways: { mid: "y", near: "y", front: "y", close: null },
  light: {
    at: [500, -1400],
    shafts: [
      [Math.PI / 2 - 0.07, 0.05],
      [Math.PI / 2 + 0.07, 0.05],
    ],
    strength: 0.8,
  },
  sky(q, c, r) {
    const { th } = c;
    plain(q, mix(th.field, th.haze, 0.3));
    // The part it hasn't got to yet.
    pool(q, r, [500, 420], [620, 260], 4, mix(th.field, th.haze, 0.5), mix(th.haze, BONE, 0.34), 1.04);
    printed(q, 0.24, 0.1);
  },
  deep: blank,
  far(q, c, r) {
    const { th } = c;
    const paper = mix(th.haze, th.field, 0.06);
    const ink = mix(th.field, th.haze, 0.1);
    folded(q, FOLD, () => halfMoth(q, paper, ink), 0.92);
    // And something that hasn't made up its mind yet, on the other folds.
    for (const x of [0, SIZE]) folded(q, x, () => bloom(q, x, 860, 170, 92, 14, paper, mix(ink, paper, 0.3), 3), 1);
    q.fillStyle = css(mix(ink, paper, 0.3));
    folded(q, FOLD, () => {
      q.beginPath();
      spatter(q, r, [170, 740], 120, 9);
      q.fill();
    });
    folds(q, c);
  },
  mid(q, c) {
    // It has come in at both sides, and is running down.
    const ink = mix(c.th.wall, c.th.field, 0.2);
    const soak = (u: number) => {
      // It has gathered where it is running from.
      const full = Math.max(...FULL.map((at) => Math.exp(-((((u - at + 1.5) % 1) - 0.5) ** 2) * 260)));
      return 58 + full * 84 + comingRound(u, 3, 3) * 14 + Math.abs(comingRound(u, 11, 8)) * 26 + Math.abs(comingRound(u, 31, 5)) * 11;
    };
    bothSides(q, (way) => {
      const x = (d: number) => (way > 0 ? d : SIZE - d);
      pour(
        q,
        ink,
        () => down(q, way, soak, 3),
        ...RUNS.map(
          ([d, y, wide, long]) =>
            () =>
              run(q, x(d), y, wide, long)
        )
      );
    });
  },
  near: blank,
  front(q, c) {
    // It has soaked in from both sides.
    q.fillStyle = css(c.body);
    bothSides(q, (way) => {
      q.beginPath();
      down(q, way, (u) => 38 + Math.abs(comingRound(u, 9, 2 + way)) * 22 + Math.abs(comingRound(u, 31, 6 + way)) * 11, 3);
      q.fill();
    });
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 230);
    darkCorner(q, c, 1000, 0, -170, 230);
  },
};
