import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";

/** Ways of getting from here to there, for anybody who is written down as a script. */

/** Anything with a place. */
interface Moved {
  x: number;
  y: number;
}

/** For `s` seconds, `each` tick of it, from 0 to 1. The last is always 1. */
export function* over(s: number, each: (u: number) => void): Script {
  for (let t = DT / s; t < 1; t += DT / s) {
    each(t);
    yield;
  }
  each(1);
}

export const smooth = (u: number): number => u * u * (3 - 2 * u);

/** Over there, by way of a curve that goes this far up. */
export function* leap(it: Moved, x: number, y: number, s: number, up: number): Script {
  const [x0, y0] = [it.x, it.y];
  yield* over(s, (u) => {
    it.x = x0 + (x - x0) * u;
    it.y = y0 + (y - y0) * u - Math.sin(u * Math.PI) * up;
  });
}

/** Over there, setting off gently and stopping gently. */
export function* glide(it: Moved, x: number, y: number, s: number): Script {
  const [x0, y0] = [it.x, it.y];
  yield* over(s, (u) => {
    it.x = x0 + (x - x0) * smooth(u);
    it.y = y0 + (y - y0) * smooth(u);
  });
}

/** Down there, faster and faster. */
export function* drop(it: Moved, y: number, s: number): Script {
  const y0 = it.y;
  yield* over(s, (u) => {
    it.y = y0 + (y - y0) * u * u;
  });
}

/** Several things at once, for as long as the longest of them takes. */
export function* together(...all: Script[]): Script {
  let left = all;
  while (left.length) {
    left = left.filter((s) => !s.next().done);
    if (left.length) yield;
  }
}
