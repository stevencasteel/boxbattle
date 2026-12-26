/** What is behind everything, where there is no sky: a sheet of paper, a light on it, and the dark round the edges. */

import { blob } from "@/art/paper/edges";
import { inkOver } from "@/art/paper/ink";
import type { Ctx, Pt } from "@/art/paper/pen";
import { gougeMarks, scale } from "./card";
import type { Rand } from "@/art/scenery/place";
import { css, mix, type RGB } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** One plain sheet, to the edges of the window. */
export function plain(q: Ctx, color: RGB): void {
  q.fillStyle = css(color);
  q.fillRect(0, 0, SIZE, SIZE);
}

/** Light, as it is everywhere else: rings of card, each smaller and paler than the last. `size` is of the biggest and the smallest. */
export function pool(q: Ctx, r: Rand, [x, y]: Pt, size: Pt, n: number, from: RGB, to: RGB, squash = 1): void {
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const R = size[0] + (size[1] - size[0]) * u ** 0.8;
    const tone = mix(from, to, ((i + 1) / n) ** 1.25);
    q.save();
    q.shadowColor = "rgb(0 0 0 / 0.16)";
    q.shadowBlur = 20 * scale;
    q.beginPath();
    blob(q, x, y, R, R * 0.03, i * 3 + x, squash);
    q.fillStyle = css(tone);
    q.fill();
    q.clip();
    const round = (px: number, py: number) => Math.atan2(py - y, px - x) + Math.PI / 2;
    gougeMarks(q, r, [x - R, y - R * squash, R * 2, R * 2 * squash], R / 9, mix(tone, to, 0.5), 0.3, round, 40, 2);
    q.restore();
  }
}

/** How the whole of it printed. Last. */
export function printed(q: Ctx, dark = 0.3, pale = 0.06): void {
  q.beginPath();
  q.rect(0, 0, SIZE, SIZE);
  inkOver(q, "worn", dark);
  inkOver(q, "bare", pale);
}
