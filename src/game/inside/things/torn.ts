import type { Box } from "@/engine/shapes";
import type { Thing } from "./thing";

/** The top corner of a wall that is only on the front, where some of it has come away: and there is light behind that, and the edge of it. */
export class Torn implements Thing {
  readonly kind = "torn";
  readonly side = "front" as const;

  constructor(readonly at: { x: number; y: number; w: number; h: number }) {}

  update(): void {}

  bounds(): Box {
    const { x, y, w, h } = this.at;
    return { x0: x - 40, x1: x + w + 400, y0: y - 40, y1: y + h };
  }
}
