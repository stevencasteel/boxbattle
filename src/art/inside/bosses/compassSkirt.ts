/** COMPASS, spinning. The pencil goes round her so fast that it is everywhere at once, and all there is to see is what it cuts. */

import { cutline } from "../cutline";
import { fillPoints } from "@/art/king/cutting";
import type { Ctx, Pt } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import { SKIRT } from "@/game/inside/bosses/compass/legs";
import type { CompassPose } from "@/game/inside/bosses/poses";
import { BLOOD, INK, RED, css, mix, type Theme } from "@/game/palette";

/** How wide a pleat is. */
const PLEAT = 25;

type Tier = (typeof SKIRT)[number];

/** One tier of it, pleat by pleat: gathered at the top, and every one of them comes to a point. */
function pleats(p: CompassPose, { down, out, r }: Tier): Pt[][] {
  const [w, y] = [(out + r) * p.skirt, p.y + down];
  const n = Math.max(4, Math.round((w * 2) / PLEAT));
  // They go round as she goes along.
  const on = (((p.x * 0.05) % 1) + 1) % 1;
  const all: Pt[][] = [];
  for (let i = -1; i < n; i++) {
    const [a, b] = [i + on, i + 1 + on].map((k) => Math.max(-1, Math.min(1, -1 + (2 * k) / n)));
    if (b - a < 0.01) continue;
    // Shorter towards the sides, the way the end of anything round is.
    const deep = (x: number) => Math.sqrt(Math.max(0, 1 - x * x * 0.82));
    const mid = (a + b) / 2;
    const tip = y + r * (0.3 + 0.78 * deep(mid)) + wander(i * 3.7) * 2;
    all.push([
      [p.x + a * w * 0.72, y - r * 0.9 * deep(a)],
      [p.x + b * w * 0.72, y - r * 0.9 * deep(b)],
      [p.x + b * w, y + r * 0.34 * deep(b)],
      [p.x + mid * w, tip],
      [p.x + a * w, y + r * 0.34 * deep(a)],
    ]);
  }
  return all;
}

export function skirt(ctx: Ctx, p: CompassPose): void {
  if (p.skirt <= 0) return;
  for (const tier of SKIRT) {
    const all = pleats(p, tier);
    for (const it of all)
      fillPoints(
        ctx,
        it.map(([x, y]): Pt => [x + 6, y + 9]),
        "rgb(0 0 0 / 0.28)"
      );
    all.forEach((it, i) => {
      const [a, b, c, tip, d] = it;
      fillPoints(ctx, it, css(RED));
      // Each is folded down the middle, and one half of it is out of the light.
      const top: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      fillPoints(ctx, [top, b, c, tip], css(mix(RED, BLOOD, 0.45 + (i % 2) * 0.2)));
      fillPoints(ctx, [a, top, [tip[0], tip[1] - 30], d], css(mix(RED, INK, 0.05), 0.4));
    });
  }
}

/** The same, from the other side of the page. */
export function skirtOutline(ctx: Ctx, p: CompassPose, th: Theme): void {
  if (p.skirt <= 0) return;
  for (const tier of SKIRT) {
    const all = pleats(p, tier);
    cutline(
      ctx,
      (c) => {
        for (const [a] of all) c.lineTo(...a);
        for (const [, , e, tip, d] of [...all].reverse()) {
          c.lineTo(...e);
          c.lineTo(...tip);
          c.lineTo(...d);
        }
        c.closePath();
      },
      th,
      RED,
      0.7
    );
  }
}
