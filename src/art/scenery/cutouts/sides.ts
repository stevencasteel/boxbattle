/**
 * What frames a climb: something down either side of the window that goes by only up and down, and comes round again
 * without a join. The middle belongs to whoever is climbing, and these are never allowed far into it.
 */

import type { Ctx } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import { SIZE } from "@/game/tuning";

/** How far into the window anything dark may come. */
export const REACH_IN = 190;

/** From -1 to 1, once round, with `n` hills and hollows in it, and back to where it began. `u` is how far round. */
export function comingRound(u: number, n: number, seed: number): number {
  const at = (((u % 1) + 1) % 1) * n;
  const i = Math.floor(at);
  const f = at - i;
  const [a, b] = [i, i + 1].map((k) => wander(seed * 31 + n * 7 + (k % n)));
  return a + (b - a) * f * f * (3 - 2 * f);
}

/** How far in something comes, from 0 at the top of a sheet to 1 at the foot of it, where it has to be the same again. */
export type Inward = (u: number) => number;

/** Everything from the side of the window as far in as `inward`: the left side of it if `way` is 1, and the right if it is -1. */
export function down(q: Ctx, way: number, inward: Inward, step = 5): void {
  const x = way > 0 ? 0 : SIZE;
  const over = 80;
  q.moveTo(x - way * 90, -over);
  for (let y = -over; y <= SIZE + over; y += step) q.lineTo(x + way * inward(y / SIZE), y);
  q.lineTo(x - way * 90, SIZE + over);
  q.closePath();
}

/** Only on this sheet. The one above and the one below are the same one, and bring their own shadows. */
export function thisSheet(q: Ctx, work: () => void): void {
  q.save();
  q.beginPath();
  q.rect(-200, -0.5, SIZE + 400, SIZE + 1);
  q.clip();
  work();
  q.restore();
}

/** The same on both sides. */
export function bothSides(q: Ctx, work: (way: 1 | -1) => void): void {
  thisSheet(q, () => {
    work(1);
    work(-1);
  });
}
