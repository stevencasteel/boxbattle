import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import { carry, type Thing } from "./thing";

/**
 * Walls that come to you: down out of the ceiling at one end, along, and up into it again at the other, one after another for as
 * long as you like. Each is only on one side, so none of them need be anything to do with you.
 */
export interface ParadePlan {
  /** Where they come down, and where they go up: the left of them, at each. */
  from: number;
  to: number;
  /** The top of them when they are down, and how high they are. There has to be that much card over them to be put away in. */
  y: number;
  h: number;
  /** Which side each of them is on, in order, F or B; and then those again. */
  sides: string;
  /** How far they are behind one another, and how far they go in a second. */
  gap: number;
  pace?: number;
}

const WIDE = 40;
/** How quickly they come down. */
const DOWN = 420;

export class Parade implements Thing {
  readonly kind = "parade";
  readonly side = "both" as const;
  readonly behind = true as const;
  readonly leaves: Leaf[];
  private readonly pace: number;
  /** Seconds from one of them to the next; and for one of them to go all the way. */
  private readonly each: number;
  private readonly n: number;
  private readonly lap: number;

  constructor(
    private readonly g: Game,
    readonly plan: ParadePlan
  ) {
    this.pace = plan.pace ?? 190;
    this.each = plan.gap / this.pace;
    const whole = (2 * plan.h) / DOWN + Math.abs(plan.to - plan.from) / this.pace;
    this.n = Math.ceil(whole / this.each / plan.sides.length) * plan.sides.length;
    this.lap = this.n * this.each;
    this.leaves = Array.from({ length: this.n }, (_, i) => ({
      ...slab("parade", "here", true, plan.from, plan.y - plan.h, WIDE, plan.h),
      side: plan.sides[i % plan.sides.length] === "F" ? "front" : "back",
      bare: true,
    }));
    this.update(0, 0);
    for (const s of this.leaves) s.dx = 0;
  }

  update(dt: number, t: number): void {
    const { from, to, y, h } = this.plan;
    const fall = h / DOWN;
    const along = Math.abs(to - from) / this.pace;
    this.leaves.forEach((s, i) => {
      const u = (t + this.lap - i * this.each) % this.lap;
      const up = u < fall ? 1 - (u / fall) ** 2 : u < fall + along ? 0 : Math.min(1, (u - fall - along) / fall);
      const x = u < fall ? from : u < fall + along ? from + (to - from) * ((u - fall) / along) : up < 1 ? to : from;
      carry(s, x, y - h * up);
      if (dt && u >= fall && u - dt < fall && s.side === this.g.inside.page.side) {
        const far = x - this.g.cam.x;
        if (far < -100 || far > 1100) return;
        audio.inside.land(far, 0.16);
        this.g.dust(x + WIDE / 2, y + h, 3);
      }
    });
  }

  bounds(): Box {
    const { from, to, y, h } = this.plan;
    return { x0: Math.min(from, to) - 20, x1: Math.max(from, to) + 60, y0: y - h, y1: y + h };
  }
}
