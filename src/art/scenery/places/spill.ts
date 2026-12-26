/** The fourth face: black ink in wet paper, folded over on itself. It is still coming up, and still running down. */

import { gouge } from "@/art/paper/edges";
import { plain, pool, printed } from "@/art/scenery/cutouts/backing";
import { bloom, blot, crease, folded, pour, run, spatter } from "@/art/scenery/cutouts/inkblots";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { blank, type Place } from "@/art/scenery/place";
import { TAU } from "@/engine/math";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Where it was folded. */
const FOLD = 500;

export const spill: Place = {
  dial: null,
  facing: "wet",
  wrap: "xy",
  ways: { front: "y", close: null },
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
    const paper = mix(th.haze, BONE, 0.4);
    plain(q, mix(th.field, th.haze, 0.2));
    // The part it hasn't got to yet.
    folded(q, FOLD, () => pool(q, r, [430, 400], [430, 230], 4, mix(th.field, th.haze, 0.4), paper, 1.06), 1);
    // The fold: one side of it is turned to the light, and the other away.
    const g = q.createLinearGradient(FOLD, 0, FOLD + 170, 0);
    g.addColorStop(0, css(th.wall, 0.42));
    g.addColorStop(1, css(th.wall, 0));
    q.fillStyle = g;
    q.fillRect(FOLD, 0, 170, SIZE);
    q.fillStyle = css(BONE, 0.55);
    q.beginPath();
    for (let y = -20; y < SIZE; y += 120) gouge(q, FOLD - 2, y, Math.PI / 2, 150, 2.6, 1);
    q.fill();
    printed(q, 0.24, 0.1);
  },
  deep: blank,
  far(q, c, r) {
    const { th } = c;
    const paper = mix(th.haze, th.field, 0.1);
    const ink = mix(th.field, th.wall, 0.5);
    folded(q, FOLD, () => {
      // Two wings, and two more under them.
      bloom(q, 170, 240, 270, 230, 3, paper, ink, 5);
      bloom(q, 252, 760, 190, 160, 8, paper, ink, 4);
    });
    bloom(q, FOLD, 990, 110, 120, 12, paper, ink, 4);
    q.fillStyle = css(mix(ink, paper, 0.3));
    folded(q, FOLD, () => {
      q.beginPath();
      spatter(q, r, [350, 530], 110, 11);
      q.fill();
    });
  },
  mid(q, c, r) {
    // It has filled the crease that goes across, and is running down out of it.
    folded(
      q,
      FOLD,
      () =>
        pour(
          q,
          mix(c.th.wall, c.th.field, 0.3),
          () => crease(q, -1, FOLD + 1, 0, 44),
          () => run(q, 72, 20, 40, 430),
          () => run(q, 150, 20, 24, 250),
          () => run(q, 226, 20, 15, 120),
          () => run(q, 330, 20, 20, 70),
          () => blot(q, 40, 690, 150, 80, 5),
          () => spatter(q, r, [170, 660], 70, 6)
        ),
      1
    );
  },
  near(q, c) {
    pour(
      q,
      mix(c.body, c.th.wall, 0.4),
      () => blot(q, 30, 84, 150, 60, 9),
      () => run(q, -40, 96, 24, 150),
      () => run(q, 34, 100, 40, 290),
      () => run(q, 100, 96, 20, 100)
    );
  },
  front(q, c) {
    // It has soaked in from both sides.
    q.fillStyle = css(c.body);
    for (const way of [1, -1]) {
      const x = way > 0 ? 0 : SIZE;
      q.beginPath();
      q.moveTo(x - way * 60, -1);
      for (let y = 0; y <= SIZE; y += 4) {
        const a = (y / SIZE) * TAU;
        const soak =
          40 +
          Math.sin(a * 2 + 1 + way) * 6 +
          Math.abs(Math.sin(a * 5 + Math.sin(a * 2) * 2 + way)) * 16 +
          Math.abs(Math.sin(a * 13 + Math.sin(a * 3) * 3)) * 9;
        q.lineTo(x + way * soak, y);
      }
      q.lineTo(x - way * 60, SIZE + 1);
      q.fill();
    }
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 230);
    darkCorner(q, c, 1000, 0, -170, 230);
  },
};
