import type { Box } from "@/engine/shapes";
import type { Spot } from "../room";

/** A thread, pulled tight: from place to place, round whatever it goes over. It can be cut anywhere along it. */
export type Thread = readonly Spot[];

/** Where the blade meets it: the middle of as much of it as is in the box, or null. */
export function crosses(thread: Thread, b: Box): Spot | null {
  for (let i = 1; i < thread.length; i++) {
    const [p, q] = [thread[i - 1], thread[i]];
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    let [u0, u1] = [0, 1];
    for (const [d, from, lo, hi] of [
      [dx, p.x, b.x0, b.x1],
      [dy, p.y, b.y0, b.y1],
    ]) {
      if (!d) {
        if (from < lo || from > hi) u0 = 2;
        continue;
      }
      const [a, c] = [(lo - from) / d, (hi - from) / d];
      [u0, u1] = [Math.max(u0, Math.min(a, c)), Math.min(u1, Math.max(a, c))];
    }
    if (u0 > u1) continue;
    const u = (u0 + u1) / 2;
    return { x: p.x + dx * u, y: p.y + dy * u };
  }
  return null;
}

/** All of it, and this much round it. */
export function around(thread: Thread, pad: number): Box {
  const [xs, ys] = [thread.map((p) => p.x), thread.map((p) => p.y)];
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
}

export const both = (a: Box, b: Box): Box => ({
  x0: Math.min(a.x0, b.x0),
  x1: Math.max(a.x1, b.x1),
  y0: Math.min(a.y0, b.y0),
  y1: Math.max(a.y1, b.y1),
});
