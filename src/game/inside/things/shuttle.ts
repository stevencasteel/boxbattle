import { TAU, clamp } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import type { Where } from "../side";
import { carry, type Thing } from "./thing";

/** A ledge that goes to and fro by itself, and waits a moment at each end. */
export interface ShuttlePlan {
  x: number;
  y: number;
  /** How wide it is, */
  w: number;
  /** and where its other end is, from there. */
  dx?: number;
  dy?: number;
  side?: Where;
  /** Seconds there and back, and how far through that it begins. */
  lap?: number;
  from?: number;
}

export class Shuttle implements Thing {
  readonly kind = "shuttle";
  readonly side: Where;
  readonly leaves: Leaf[];

  constructor(readonly plan: ShuttlePlan) {
    this.side = plan.side ?? "both";
    this.leaves = [{ ...slab("shuttle", "here", false, plan.x - plan.w / 2, plan.y, plan.w, LEDGE_H), side: this.side }];
    this.update(0, 0);
    this.leaves[0].dx = 0;
  }

  update(_: number, t: number): void {
    const { x, y, w, dx = 0, dy = 0, lap = 4, from = 0 } = this.plan;
    // Flattened at both ends, which is where it waits for you.
    const u = clamp(0.5 - Math.cos(TAU * (from + t / lap)) * 0.6);
    const k = u * u * (3 - 2 * u);
    carry(this.leaves[0], x - w / 2 + dx * k, y + dy * k);
  }

  bounds(): Box {
    const { x, y, w, dx = 0, dy = 0 } = this.plan;
    return { x0: x - w / 2 + Math.min(0, dx), x1: x + w / 2 + Math.max(0, dx), y0: y + Math.min(0, dy) - 20, y1: y + Math.max(0, dy) + 40 };
  }
}
