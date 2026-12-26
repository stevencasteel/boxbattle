import type { Box } from "@/engine/shapes";
import type { PunchPose } from "../bosses/poses";
import type { Spot } from "../room";
import { guest } from "./guest";
import type { Thing } from "./thing";

/**
 * Somebody a long way in, seen through a hole in the card. He hops along a strip of it, and at the end of every hop he has a piece
 * out of what he has come down on. Then he turns round and has what is left.
 */
export interface FarawayPlan {
  /** Where the strip begins, what he stands on, and how many hops it is long. */
  x: number;
  y: number;
  hops: number;
  /** How large he is, that far away. */
  size: number;
  /** Half of him is behind the edge of whatever this is a hole in. */
  within?: Box;
}

/** Seconds for a hop, and for having a look at what is next. */
const HOP = 0.42;
export const EACH = 1.15;
export const STEP = 150;

export class Faraway implements Thing {
  readonly kind = "faraway";
  readonly side = "both" as const;
  readonly behind = true as const;
  readonly him: PunchPose = guest();
  /** How many he has had. */
  had = 0;

  constructor(readonly plan: FarawayPlan) {
    this.update(0, 0);
  }

  /** The middle of each piece. */
  at(i: number): Spot {
    const { x, y, size } = this.plan;
    return { x: x + (i + 0.5) * STEP * size, y };
  }

  update(_: number, t: number): void {
    const { hops, size } = this.plan;
    const { him } = this;
    // Along, eating it; a rest; and somebody has put another one there.
    const lap = (hops + 2.4) * EACH;
    const u = (t % lap) / EACH;
    const n = Math.min(hops, Math.floor(u));
    const k = Math.min(1, ((u - n) * EACH) / HOP);
    this.had = n + (k >= 1 && n < hops ? 1 : 0);
    const [a, b] = [this.at(n - 1), this.at(Math.min(hops, n))];
    him.face = 1;
    him.x = a.x + (b.x - a.x) * k - 44 * size;
    const bites = k >= 1 && n < hops && u - n < 0.72;
    him.y = a.y - (bites ? 14 : 92) * size - Math.sin(k * Math.PI) * 120 * size;
    const down = k > 0.3 && u - n < 0.72 ? 1 : 0;
    him.jaw = down;
    him.foot = down * 2.7;
    him.tilt = down * 0.78;
    him.sy = bites ? 1 - 0.2 * Math.exp(-(u - n - HOP / EACH) * 14) : 1;
    him.sx = 2 - him.sy;
    if (n >= hops) Object.assign(him, { x: a.x + 260 * size * Math.min(1.6, u - n), jaw: 0, foot: 0, tilt: 0 });
  }

  bounds(): Box {
    const { x, y, hops, size } = this.plan;
    return { x0: x - 200, x1: x + (hops + 2) * STEP * size + 200, y0: y - 340 * size, y1: y + 80 };
  }
}
