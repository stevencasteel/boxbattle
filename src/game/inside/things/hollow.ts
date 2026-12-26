import type { Box } from "@/engine/shapes";
import { CELL } from "@/game/tuning";
import type { Thing } from "./thing";

/**
 * A place where the card has been torn away and you can see farther in. Nobody can get there. In the picture of the room it is a
 * space with card all round it, and this is only the ragged edge of that; or, where there is no card, it is a hole in whatever is
 * at the back.
 */
export interface HollowPlan {
  /** In letters, as the room is. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** In the wall at the back, and not in the card. */
  back?: true;
}

export class Hollow implements Thing {
  readonly kind = "hollow";
  readonly side = "both" as const;
  readonly behind?: true;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;

  constructor(readonly plan: HollowPlan) {
    [this.x, this.y, this.w, this.h] = [plan.x * CELL, plan.y * CELL, plan.w * CELL, plan.h * CELL];
    if (plan.back) this.behind = true;
  }

  update(): void {}

  bounds(): Box {
    const { x, y, w, h } = this;
    return { x0: x - 30, x1: x + w + 30, y0: y - 30, y1: y + h + 30 };
  }
}
