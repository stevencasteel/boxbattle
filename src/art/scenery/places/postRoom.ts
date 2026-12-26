/** The fifth face: the post room, in the afternoon. The wall of it goes on for ever, and there is a place in it for everything. */

import { box, cut } from "@/art/paper/edges";
import type { Ctx } from "@/art/paper/pen";
import { plain, printed } from "@/art/scenery/cutouts/backing";
import { card, inside } from "@/art/scenery/cutouts/card";
import { label, parcel, pigeonholes } from "@/art/scenery/cutouts/post";
import { hung } from "@/art/scenery/hanging/onStrings";
import { type Body } from "@/art/scenery/hanging/shapes";
import { blank, type Place, type Tones } from "@/art/scenery/place";
import { BONE, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** The shape of a window, thrown across the wall: four panes, leaning over. */
const SUNLIT = { x: 250, y: 60, pane: 270, tall: 330, bar: 26, lean: 0.42 } as const;

const tag =
  (s: number): Body =>
  (ctx, c) =>
    label(ctx, c, s, mix(c.body, c.lit, 0.6));

/** A plank, on two cords from the ceiling. */
function shelf(q: Ctx, c: Tones, x: number, y: number, w: number): void {
  q.strokeStyle = css(mix(c.dim, c.body, 0.3));
  q.lineWidth = 3;
  q.beginPath();
  for (const px of [x + 14, x + w - 14]) {
    q.moveTo(px, y + 10);
    q.lineTo(px, y - SIZE);
  }
  q.stroke();
  card(q, () => cut(q, box(x, y, w, 16), 1.2, x), mix(c.body, c.dim, 0.3), 10);
}

export const postRoom: Place = {
  dial: null,
  facing: "manila",
  wrap: "xy",
  ways: { front: "y", close: null },
  light: {
    at: [-700, -900],
    shafts: [
      [0.86, 0.05],
      [0.97, 0.035],
      [1.07, 0.05],
    ],
    strength: 1.5,
  },
  sky(q, c) {
    plain(q, c.th.field);
    printed(q, 0.1, 0.3);
  },
  deep: blank,
  far(q, c, r) {
    pigeonholes(q, r, c, 0, 0, 8, 8, SIZE / 8, 0.62);
    const { x, y, pane, tall, bar, lean } = SUNLIT;
    q.fillStyle = css(mix(c.th.haze, BONE, 0.1), 0.52);
    q.beginPath();
    for (const i of [0, 1])
      for (const j of [0, 1]) {
        const [px, py] = [x + i * (pane + bar) - 60, y + j * (tall + bar) + i * 40];
        cut(
          q,
          [
            [px + j * tall * lean, py],
            [px + pane + j * tall * lean, py + 36],
            [px + pane + (j + 1) * tall * lean, py + tall + 36],
            [px + (j + 1) * tall * lean, py + tall],
          ],
          2,
          i * 3 + j,
          40
        );
      }
    q.fill();
  },
  mid(q, c, r) {
    const paper = mix(c.body, c.lit, 0.2);
    // What wouldn't go in.
    shelf(q, c, -30, 962, 340);
    parcel(q, r, c, 20, 962, 250, 170, paper);
    parcel(q, r, c, 60, 792, 170, 130, mix(paper, c.lit, 0.24), -0.03);
    parcel(q, r, c, 104, 660, 96, 74, mix(paper, c.dim, 0.14), 0.05);
    shelf(q, c, 740, 330, 300);
    parcel(q, r, c, 790, 330, 190, 120, paper, 0.02);
  },
  near(q, c, r) {
    shelf(q, c, 660, 996, 420);
    parcel(q, r, c, 700, 996, 330, 230, c.body);
    parcel(q, r, c, 760, 766, 200, 150, mix(c.body, c.lit, 0.14), 0.03);
  },
  front(q, c) {
    // A door post on each side, with a rail along it.
    for (const way of [1, -1]) {
      const x = way > 0 ? -1 : SIZE + 1;
      const post = () => q.rect(Math.min(x, x + way * 58), -1, 58, SIZE + 2);
      card(q, post, c.body, 0);
      inside(q, post, () => {
        q.fillStyle = css(mix(c.body, c.lit, 0.5));
        q.fillRect(x + way * 56 - 2, 0, 4, SIZE);
        q.fillStyle = css(c.dim, 0.6);
        q.fillRect(x + way * 46, 0, 3, SIZE);
      });
    }
  },
  close: blank,
  hanging: () => [
    hung("mid", 430, 0, 130, tag(40), 2.4, 900),
    hung("mid", 560, 480, 100, tag(30), 2.4, 900),
    hung("near", 300, 0, 250, tag(54), 3, 900),
  ],
};
