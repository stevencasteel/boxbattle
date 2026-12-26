/** The third corner: a hedge nobody has been able to get the better of. */

import { blob } from "@/art/paper/edges";
import { card, gougeMarks, inside } from "@/art/scenery/cutouts/card";
import { briar, ridge } from "@/art/scenery/cutouts/land";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { falling } from "@/art/scenery/hanging/flying";
import { hung } from "@/art/scenery/hanging/onStrings";
import { scrap } from "@/art/scenery/hanging/shapes";
import { type Place } from "@/art/scenery/place";
import { wander } from "@/engine/noise";
import { mix } from "@/game/palette";

/** The hole in the hedge. */
const HOLLOW = { x: 500, y: 590 } as const;

export const thicket: Place = {
  dial: { corners: 11, on: "sky" },
  facing: "tin",
  air: 0.7,
  wrap: null,
  mist: { deep: 0, far: 0.12 },
  deep(q, c, r) {
    // The sky under the arch is the lightest thing here. It is the way out, and he is in it.
    const pale = mix(c.th.haze, c.sun, 0.62);
    for (const [i, R] of [430, 340, 250].entries())
      card(q, () => blob(q, HOLLOW.x, HOLLOW.y, R, 9, i * 3 + 2), mix(c.body, pale, 0.34 + i * 0.3), 8, 0.3);
    ridge(q, r, { ...c, body: mix(c.body, c.th.wall, 0.2) }, 850, 22, 0.7, 10);
  },
  far(q, c, r) {
    // The hedge: one dark thing from side to side, grown up over a hole that somebody must have kept open.
    const dark = { ...c, body: mix(c.th.wall, c.th.field, 0.3), dim: c.th.wall, lit: mix(c.th.field, c.th.haze, 0.34) };
    const hedge = () => {
      const [x, y] = [HOLLOW.x, HOLLOW.y];
      q.moveTo(-60, 1080);
      for (let i = 0; i <= 56; i++) {
        const u = i / 56;
        // Higher in the middle, and all teeth along the top.
        const top = 330 - Math.sin(u * Math.PI) ** 0.8 * 170 + wander(i * 0.9) * 26 - (i % 2 ? 24 + 22 * wander(i * 2.3) : 0);
        q.lineTo(-60 + u * 1120, top);
      }
      q.lineTo(1060, 1080);
      q.lineTo(x + 318, 1080);
      for (let i = 0; i <= 40; i++) {
        const a = 0.42 - (i / 40) * (Math.PI + 0.84);
        const R = 330 + wander(i * 1.3 + 7) * 10 - (i % 4 === 2 ? 34 : 0);
        q.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R * 1.02);
      }
      q.lineTo(x - 318, 1080);
      q.closePath();
    };
    card(q, hedge, dark.body, 24);
    inside(q, hedge, () => {
      gougeMarks(
        q,
        r,
        [0, 160, 1000, 840],
        150,
        dark.lit,
        0.5,
        (x, y) => Math.atan2(y - HOLLOW.y, x - HOLLOW.x) + Math.PI / 2 + 0.3,
        60,
        4
      );
      // What it is made of, where it comes to the edge.
      for (let i = 0; i < 9; i++) {
        const a = 0.2 - (i / 8) * (Math.PI + 0.4);
        const [x, y] = [HOLLOW.x + Math.cos(a) * 392, HOLLOW.y + Math.sin(a) * 392];
        briar(q, r, { ...dark, body: mix(dark.body, dark.lit, 0.3) }, x, y, a - 1.9, 300, 26, 1.5);
      }
    });
  },
  mid(q, c, r) {
    // A way in, and no way through.
    briar(q, r, c, -20, 1010, -1.35, 1500, 54, 2.5);
    briar(q, r, c, 1020, 1010, -1.8, 1500, 54, -2.5);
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
  hanging: () => [hung("front", 88, 300, 50, scrap(20, 9), 2, 500), falling("mid", 8, 7, [3], 36, 4)],
};
