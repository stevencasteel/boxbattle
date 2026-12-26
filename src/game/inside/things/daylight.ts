import type { Box } from "@/engine/shapes";
import type { Exit } from "../room";
import type { Thing } from "./thing";

/** It is lighter that way: what comes in round a way out, from wherever it goes to. */
export class Daylight implements Thing {
  readonly kind = "daylight";
  readonly side = "both" as const;
  readonly behind = true as const;
  readonly x: number;
  readonly y: number;
  /** Which way it comes in, and how high the gap is. */
  readonly way: number;
  readonly high: number;

  constructor(exits: readonly Exit[], key: string, over = 0) {
    const e = exits.find((q) => q.key === key)!;
    this.way = e.x0 < 200 ? 1 : -1;
    this.x = (this.way > 0 ? e.x0 : e.x1) + this.way * over;
    this.y = (e.y0 + e.y1) / 2;
    this.high = e.y1 - e.y0;
  }

  update(): void {}

  bounds(): Box {
    return { x0: this.x - 420, x1: this.x + 420, y0: this.y - 420, y1: this.y + 420 };
  }
}
