/** The sixth face: the lid. It is shut, a long way over your head, and there is a light on outside. */

import { plain, printed } from "@/art/scenery/cutouts/backing";
import { panel, seam, tape } from "@/art/scenery/cutouts/carton";
import { strata } from "@/art/scenery/cutouts/corrugated";
import { setSquare } from "@/art/scenery/cutouts/drafting";
import { parcel } from "@/art/scenery/cutouts/post";
import { bobbin, button, hank } from "@/art/scenery/cutouts/sewing";
import { darkCorner } from "@/art/scenery/cutouts/weather";
import { hung } from "@/art/scenery/hanging/onStrings";
import { piece, type Body } from "@/art/scenery/hanging/shapes";
import { blank, type Place, type Tones } from "@/art/scenery/place";
import type { Ctx, Pt } from "@/art/paper/pen";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The lid from underneath: the far edge of it, and the near one, which is over your head. */
const FAR: readonly [Pt, Pt] = [
  [330, 300],
  [670, 300],
];
const NEAR: readonly [Pt, Pt] = [
  [120, 40],
  [880, 40],
];

/** An end of tape that didn't hold. */
const end =
  (w: number, h: number): Body =>
  (ctx, c) => {
    piece(
      ctx,
      c,
      () => {
        ctx.moveTo(-w / 2, 0);
        ctx.quadraticCurveTo(-w * 0.2, h * 0.5, -w / 2, h);
        for (let i = 0; i <= 6; i++) ctx.lineTo(-w / 2 + (i / 6) * w, h + (i % 2 ? 6 : 0));
        ctx.quadraticCurveTo(w * 0.8, h * 0.5, w / 2, 0);
      },
      mix(c.body, c.lit, 0.5),
      6
    );
  };

/** What something hangs by. It goes up as far as the next thing, and behind that. */
function string(q: Ctx, c: Tones, x: number, y: number): void {
  q.strokeStyle = css(mix(c.body, c.lit, 0.6));
  q.lineWidth = 2.6;
  q.beginPath();
  q.moveTo(x, y + 6);
  q.lineTo(x, y - 700);
  q.stroke();
}

export const lid: Place = {
  dial: null,
  facing: "card",
  wrap: "xy",
  ways: { front: "y", close: null },
  light: {
    at: [500, -260],
    shafts: [
      [1.5708, 0.05],
      [1.2, 0.045],
      [1.94, 0.045],
      [1.42, 0.02],
      [1.74, 0.02],
    ],
    strength: 1.6,
  },
  sky(q, c, r) {
    const { th } = c;
    const light = mix(th.haze, BONE, 0.72);
    const lit = mix(th.haze, th.field, 0.3);
    plain(q, th.field);
    const at = (row: readonly [Pt, Pt], u: number): Pt => [row[0][0] + (row[1][0] - row[0][0]) * u, row[0][1]];
    // The walls, dark at the foot; and the lid, in two halves, with light along every edge.
    panel(q, r, [[-20, -20], NEAR[0], FAR[0], [250, 1010], [-20, 1010]], mix(th.field, th.haze, 0.08), lit);
    panel(q, r, [[1020, -20], NEAR[1], FAR[1], [750, 1010], [1020, 1010]], mix(th.field, th.wall, 0.3), lit);
    panel(q, r, [FAR[0], FAR[1], [750, 1010], [250, 1010]], mix(th.field, th.haze, 0.2), lit);
    for (const [a, b, k] of [
      [0, 0.5, 0.42],
      [0.5, 1, 0.3],
    ] as const)
      panel(q, r, [at(NEAR, a), at(NEAR, b), at(FAR, b), at(FAR, a)], mix(th.field, th.haze, k), lit, 0, (x) =>
        Math.atan2(260, (500 - x) * 0.6)
      );
    // It fans out down the walls from where it gets in.
    for (const [x0, x1, y0, foot, spread] of [
      [330, 670, 300, 760, 40],
      [470, 530, 300, 980, 60],
    ] as const) {
      const g = q.createLinearGradient(0, y0, 0, foot);
      g.addColorStop(0, css(light, 0.34));
      g.addColorStop(1, css(light, 0));
      q.fillStyle = g;
      q.beginPath();
      for (const [x, y] of [
        [x0, y0],
        [x1, y0],
        [x1 + spread, foot],
        [x0 - spread, foot],
      ] as const)
        q.lineTo(x, y);
      q.fill();
    }
    // This one lies flat, so it is kept thin and blue: nobody should take it for something to stand on.
    seam(q, FAR[0], FAR[1], 6, mix(th.haze, BONE, 0.2));
    seam(q, NEAR[0], FAR[0], 9, light);
    seam(q, NEAR[1], FAR[1], 9, light);
    seam(q, at(NEAR, 0.5), at(FAR, 0.5), 15, light);
    // Down the corners, less and less.
    for (let k = 0; k < 6; k++)
      for (const [x, foot] of [
        [FAR[0][0], 250],
        [FAR[1][0], 750],
      ]) {
        const down = (u: number): Pt => [x + (foot - x) * u, FAR[0][1] + 710 * u];
        seam(q, down(k * 0.12), down(k * 0.12 + 0.121), 5 - k * 0.8, mix(light, mix(th.field, th.haze, 0.2), k / 6));
      }
    tape(q, 414, 236, 172, 40, 0.02, mix(th.field, th.haze, 0.7), light);
    printed(q, 0.26, 0.06);
  },
  deep: blank,
  far(q, c) {
    // Something from everywhere you have been, put away. All of it hangs from up there.
    string(q, c, 150, 420);
    bobbin(q, c, 150, 740, 170, 320, mix(c.body, c.tint, 0.3));
    string(q, c, 868, 560);
    hank(q, c, 868, 560, 110, 300, mix(c.body, c.lit, 0.3));
  },
  mid(q, c, r) {
    string(q, c, 120, 150);
    button(q, r, c, 120, 220, 96, 0.4, 0.8);
    string(q, c, 905, 600);
    setSquare(q, r, c, 990, 600, -230, 330, 0.36);
  },
  near(q, c, r) {
    string(q, c, 60, 760);
    strata(q, r, c, 760, 200, 40, (u) => [-90 + u * 40, 160 - u * 50]);
    string(q, c, 950, 100);
    parcel(q, r, c, 850, 280, 240, 180, c.body, 0.05);
  },
  front(q, c) {
    // The corner of the box on either side, and a line of light all the way down it.
    const glow = mix(c.th.haze, BONE, 0.2);
    for (const way of [1, -1]) {
      const x = way > 0 ? 0 : SIZE;
      q.fillStyle = css(c.body);
      q.fillRect(way > 0 ? -60 : x - 56, -1, 116, SIZE + 2);
      q.fillStyle = css(glow, 0.5);
      q.fillRect(x + way * 50 - 1, 0, 2, SIZE);
    }
  },
  close(q, c) {
    darkCorner(q, c, 0, 0, 120, 200);
    darkCorner(q, c, 1000, 0, -120, 200);
  },
  hanging: () => [hung("mid", 330, 0, 90, end(40, 110), 2, 700), hung("near", 690, 0, 60, end(46, 120), 2, 700)],
};
