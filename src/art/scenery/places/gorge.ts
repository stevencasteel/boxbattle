/** The same corner, pulled apart. There was a bridge. */

import { cut, gouge } from "@/art/paper/edges";
import type { Ctx, Pt } from "@/art/paper/pen";
import { beam, house } from "@/art/scenery/cutouts/buildings";
import { card, inside } from "@/art/scenery/cutouts/card";
import { flatBoxes } from "@/art/scenery/cutouts/signs";
import { darkCorner, paler } from "@/art/scenery/cutouts/weather";
import { falling } from "@/art/scenery/hanging/flying";
import { chain } from "@/art/scenery/hanging/onStrings";
import { type Place, type Rand, type Tones } from "@/art/scenery/place";
import { wander } from "@/engine/noise";
import { css } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** Two sides of a drop, each layer farther in than the one in front of it. */
function cliffs(q: Ctx, c: Tones, r: Rand, reaches: readonly (readonly [number, number])[], pale: number): void {
  reaches.forEach(([reach, rough], k) => {
    const tone = paler(c, pale * (1 - k / reaches.length));
    for (const way of [1, -1]) {
      const at = (x: number) => (way > 0 ? x : SIZE - x);
      const pts: Pt[] = [[at(-60), -40]];
      const n = 13;
      for (let i = 0; i <= n; i++)
        pts.push([at(Math.max(30, reach + wander(i * 0.9 + reach + way * 3) * 74 * rough + (i % 2 ? 14 : -12))), -40 + (i / n) * 1120]);
      pts.push([at(-60), 1080]);
      const trace = () => cut(q, pts, 4, reach + way);
      card(q, trace, tone.body, 24);
      inside(q, trace, () => {
        // Strata.
        for (let y = 0; y < 1040; y += 34) {
          q.fillStyle = css((y / 34) % 3 < 1 ? tone.lit : tone.dim, 0.42);
          q.beginPath();
          for (let i = 0; i < 6; i++) gouge(q, at(r() * reach), y + r() * 20, way * 0.12, way * (50 + r() * 70), 3, 4);
          q.fill();
        }
      });
    }
  });
}

export const gorge: Place = {
  dial: { corners: 11, on: "far" },
  facing: "tin",
  air: 0.9,
  wrap: null,
  deep(q, c, r) {
    cliffs(q, c, r, [[400, 1.3]], 0);
  },
  far(q, c, r) {
    cliffs(q, c, r, [[300, 1.4]], 0);
    house(q, r, c, 214, 470, 50, 0);
  },
  mid(q, c, r) {
    cliffs(q, c, r, [[176, 1]], 0);
    for (const x of [196, 804]) {
      beam(q, r, c, x, 380, x, 480, 16);
      beam(q, r, c, x + (x < 500 ? -120 : 120), 470, x + (x < 500 ? 24 : -24), 470, 14);
    }
    flatBoxes(q, c, 836, 464, 50, 3, 1);
  },
  near: (q, c, r) => cliffs(q, c, r, [[92, 0.6]], 0),
  front: (q, c, r) => cliffs(q, c, r, [[36, 0.4]], 0),
  close(q, c) {
    darkCorner(q, c, 0, 0, 170, 300);
    darkCorner(q, c, 1000, 0, -170, 300);
  },
  hanging: () => [
    chain("mid", 218, 472, 9, 32, "plank"),
    chain("mid", 782, 472, 5, 32, "plank"),
    chain("near", 116, 0, 15, 15, "link"),
    chain("near", 880, 0, 10, 15, "link"),
    falling("far", 16, 5, [4], 40, 7),
    falling("near", 7, 7, [4], 76, 9),
  ],
};
