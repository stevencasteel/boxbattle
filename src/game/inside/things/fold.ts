import { SIZE } from "@/game/tuning";
import type { Box } from "@/engine/shapes";
import type { Bite, Thing } from "./thing";

/**
 * Half of the page, folded over on to itself: from one edge of the window as far as the middle. Where it was there is nothing,
 * and where it has come down there is no room for anybody. It is the same on both sides, because it is the same page.
 */
export class Fold implements Thing {
  readonly kind = "fold";
  readonly side = "both" as const;
  /** From the left, or from the right. */
  way: 1 | -1 = 1;
  /** How far over it has gone: 0 is flat, 1 is all the way. */
  u = 0;

  update(): void {}

  /** Where the edge of it has got to. */
  get edge(): number {
    const x = (SIZE / 4) * (1 - Math.cos(this.u * Math.PI));
    return this.way > 0 ? x : SIZE - x;
  }
  /** And where it is folded. */
  get crease(): number {
    return this.way > 0 ? SIZE / 4 : (SIZE * 3) / 4;
  }

  touch(b: Box): Bite | null {
    if (this.u < 0.42) return null;
    const x = (b.x0 + b.x1) / 2;
    const in_ = this.way > 0 ? b.x0 < SIZE / 2 - 12 : b.x1 > SIZE / 2 + 12;
    return in_ ? { x: x - this.way * 40, y: (b.y0 + b.y1) / 2 } : null;
  }

  bounds(): Box {
    return { x0: 0, x1: SIZE, y0: 0, y1: SIZE };
  }
}
