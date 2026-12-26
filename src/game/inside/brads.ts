import { DT } from "@/engine/time";
import { BRAD } from "@/game/tuning";
import type { Where } from "./side";

/**
 * Brads: the round-headed pins that hold a paper puppet together at its joints. They are what you strike in here to stay up.
 * They are only pins. None of them opens anything, and there is always another strike in them a moment later.
 */
export interface Brad {
  x: number;
  y: number;
  side: Where;
  r: number;
  /** How far round it has been knocked, and how fast it is going. */
  a: number;
  av: number;
  /** Pushed this far, and springing back. */
  dx: number;
  dy: number;
  vx: number;
  vy: number;
  /** Seconds before it has any spring in it again. */
  rest: number;
  /** Just struck: 1, and then less. */
  struck: number;
  /** Which note of the way up it was last given. */
  tone: number;
}

export const makeBrad = (x: number, y: number, side: Where): Brad => ({
  x,
  y,
  side,
  r: BRAD.radius,
  a: (x * 0.7 + y * 1.3) % 6,
  av: 0,
  dx: 0,
  dy: 0,
  vx: 0,
  vy: 0,
  rest: 0,
  struck: 0,
  tone: -1,
});

export function moveBrad(b: Brad): void {
  b.rest = Math.max(0, b.rest - DT);
  b.struck = Math.max(0, b.struck - DT / 0.12);
  b.a += b.av * DT;
  b.av *= Math.exp(-2.4 * DT);
  for (const [d, v] of [
    ["dx", "vx"],
    ["dy", "vy"],
  ] as const) {
    b[v] += (-520 * b[d] - 15 * b[v]) * DT;
    b[d] += b[v] * DT;
  }
}

/** Struck, from this way. How much spring there was in it. */
export function knockBrad(b: Brad, ox: number, oy: number): number {
  const give = b.rest > 0 ? BRAD.tired : 1;
  b.rest = BRAD.rest;
  b.struck = 1;
  b.av = (ox || 0.6) * 26;
  b.vx += ox * 330;
  b.vy += oy * 330;
  return give;
}
