/** The third corner: a hedge nobody has been able to get the better of. */

import { house } from "@/art/scenery/cutouts/buildings";
import { briar, ridge } from "@/art/scenery/cutouts/land";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { falling } from "@/art/scenery/hanging/flying";
import { hung, nailed } from "@/art/scenery/hanging/onStrings";
import { framed, hangingNet, scrap } from "@/art/scenery/hanging/shapes";
import { type Place } from "@/art/scenery/place";

export const thicket: Place = {
  dial: { corners: 11, on: "sky" },
  facing: "tin",
  air: 0.7,
  wrap: null,
  drift: { deep: 3 },
  deep(q, c, r) {
    ridge(q, r, c, 560, 30, 0.7, 10);
  },
  far(q, c, r) {
    // Trees that gave up.
    for (const [x, s] of [
      [70, 1.1],
      [250, 0.7],
      [770, 0.8],
      [940, 1.15],
    ] as const) {
      for (let i = 0; i < 6; i++)
        briar(q, r, c, x + (i - 3) * 6, 860, -Math.PI / 2 + (i - 2.5) * 0.22, 520 * s * (0.7 + r() * 0.4), 18 * s, (r() - 0.5) * 1.6);
    }
    ridge(q, r, c, 760, 26, 2.6, 12);
    house(q, r, c, 470, 756, 56, 0);
  },
  mid(q, c, r) {
    // A way in, and no way through.
    briar(q, r, c, -20, 1010, -1.35, 1500, 54, 2.5);
    briar(q, r, c, 1020, 1010, -1.8, 1500, 54, -2.5);
    briar(q, r, c, 40, 1040, -1.1, 420, 30, 3.4);
    briar(q, r, c, 960, 1040, -2.05, 420, 30, -3.4);
    ridge(q, r, c, 900, 16, 4.4, 10);
  },
  near(q, c, r) {
    briar(q, r, c, -26, 1010, -1.72, 760, 62, 1.3);
    briar(q, r, c, 1026, 1010, -1.42, 760, 62, -1.3);
    briar(q, r, c, -30, 120, 0.2, 420, 40, -3.2);
    briar(q, r, c, 1030, 90, 2.9, 420, 40, 3.4);
  },
  front(q, c, r) {
    // No farther in than where nobody has any business: these are in front of his warnings.
    briar(q, r, c, -34, 300, -1.02, 270, 40, 3);
    briar(q, r, c, 1034, 300, -2.12, 270, 40, -3);
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 200, 220);
    darkCorner(q, c, 1000, 0, -200, 220);
  },
  hanging: () => [
    nailed("far", 236, 420, framed(92, 3), 0.2),
    hung("mid", 196, 262, 60, scrap(26, 3), 2, 500),
    hung("mid", 806, 236, 56, hangingNet(19), 2, 600),
    hung("front", 88, 300, 50, scrap(20, 9), 2, 500),
    falling("mid", 8, 7, [3], 36, 4),
  ],
};
