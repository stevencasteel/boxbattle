/** The shop that sells crowns. There is a branch of it on the way up, and one on the way across, and a lamp on in both. */

import { box, cut } from "@/art/paper/edges";
import type { Paint } from "@/art/scenery/place";
import { css, mix } from "@/game/palette";
import { beam } from "./buildings";
import { ALONG, DOWN, card, gougeMarks, inside } from "./card";
import { crown } from "./signs";

/** How much room it wants, across and down. */
export const SHOP = [560, 640] as const;

/** Standing on the ground, which has to be in front of its feet; or, a long way up, on a shelf of its own. */
export const crownShop =
  (aloft: boolean): Paint =>
  (q, c, r) => {
    const dark = mix(c.body, c.th.wall, 0.8);
    const [x, w, y] = [70, 400, 210];
    const wall = () => cut(q, box(x, y, w, aloft ? 300 : 520), 2.4, 3);
    if (aloft) {
      const wood = { ...c, body: mix(dark, c.lit, 0.12) };
      beam(q, r, wood, x + 90, y + 306, x - 30, y + 424, 16);
      beam(q, r, wood, x + 330, y + 306, x + 200, y + 424, 16);
    }
    card(q, wall, dark, 18);
    inside(q, wall, () => gougeMarks(q, r, [x, y, w, 420], 60, c.dim, 0.6, DOWN, 60, 3));
    const roof = () =>
      cut(
        q,
        [
          [x - 40, y + 6],
          [x + 40, y - 92],
          [x + 128, y - 104],
          [x + 200, y - 176],
          [x + 272, y - 104],
          [x + w - 40, y - 92],
          [x + w + 40, y + 6],
        ],
        2.4,
        6
      );
    card(q, roof, mix(dark, c.dim, 0.5), 10);
    inside(q, roof, () => gougeMarks(q, r, [x - 40, y - 110, w + 80, 110], 60, c.lit, 0.34, ALONG, 40, 2.4));
    // The only light in the street.
    const pane = box(x + 34, y + 84, 236, 150);
    q.fillStyle = css(mix(c.body, c.glow, 0.62));
    q.beginPath();
    cut(q, pane, 1.6, 4);
    q.fill();
    inside(
      q,
      () => cut(q, pane, 1.6, 4),
      () => gougeMarks(q, r, [x + 34, y + 84, 236, 150], 26, c.th.haze, 0.4, ALONG, 50, 3)
    );
    // They come with as many points as you like.
    q.fillStyle = css(dark);
    for (const [i, n] of [4, 7, 11].entries()) {
      const at = x + 78 + i * 76;
      q.beginPath();
      crown(q, at, y + 212 - i * 7, 50 + i * 7, n);
      q.fill();
      q.fillRect(at - 5, y + 206 - i * 7, 10, 40);
    }
    q.fillRect(x + 30, y + 226, 244, 12);
    q.fillRect(x + 300, y + 96, 72, aloft ? 200 : 330);
    q.strokeStyle = css(c.lit, 0.5);
    q.lineWidth = 2.4;
    q.strokeRect(x + 300, y + 96, 72, aloft ? 200 : 330);
    for (let i = 0; i < 11; i++)
      card(
        q,
        () =>
          cut(
            q,
            [
              [x - 8 + i * 38, y + 28],
              [x + 30 + i * 38, y + 28],
              [x + 30 + i * 38, y + 60],
              [x + 11 + i * 38, y + 76],
              [x - 8 + i * 38, y + 60],
            ],
            0.8,
            i
          ),
        mix(dark, c.lit, i % 2 ? 0.6 : 0.16),
        5
      );
    if (!aloft) return;
    const shelf = () => cut(q, box(x - 46, y + 292, w + 92, 24), 2, 12);
    card(q, shelf, mix(dark, c.lit, 0.3), 12);
  };
