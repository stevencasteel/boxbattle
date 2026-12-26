import type { Box } from "@/engine/shapes";
import { SIZE } from "@/game/tuning";
import type { Thing } from "../../things/thing";

/** Seconds that a cut in the page stays open. */
export const SHUTS = 2.6;

/** Where they have been along the page with their blades going. Nothing to fall into: only to see. */
export class Slit implements Thing {
  readonly kind = "slit";
  readonly side = "both" as const;
  since = 0;
  /** They have got as far as they are going. */
  done = false;

  constructor(
    readonly y: number,
    readonly x0: number,
    public x1: number
  ) {}

  update(dt: number): void {
    if (this.done) this.since += dt;
  }

  bounds(): Box {
    return { x0: 0, x1: SIZE, y0: this.y - 40, y1: this.y + 40 };
  }
}
