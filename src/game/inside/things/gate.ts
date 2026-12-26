import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { slab } from "@/game/world/ground";
import type { FaceId } from "../faces";
import type { Exit, Leaf } from "../room";
import type { Thing } from "./thing";

/** Seconds before one that has only just been earned folds back, so that somebody is there to see it. */
const PAUSE = 1.5;

/** A flap across the way to one of the faces. It is card like everything else until it is time for it to open. */
export class Gate implements Thing {
  readonly kind = "gate";
  readonly side = "both" as const;
  readonly leaves: Leaf[] = [];
  /** How far folded back, 0 to 1. */
  open: number;
  private t = 0;
  private readonly leaf: Leaf;

  constructor(
    private readonly g: Game,
    readonly exit: Exit,
    readonly face: FaceId,
    /** Is it one you can go through, and are you only just being shown that? */
    readonly lets: boolean,
    private readonly news: boolean
  ) {
    const { x0, y0, x1, y1 } = exit;
    this.leaf = { ...slab("gate", "here", true, x0, y0, x1 - x0, y1 - y0), side: "both" };
    this.open = lets && !news ? 1 : 0;
    if (this.open < 1) this.leaves.push(this.leaf);
  }

  update(dt: number): void {
    if (!this.lets || this.open >= 1) return;
    this.t += dt;
    if (this.news && this.t < PAUSE) return;
    if (!this.open) {
      this.g.inside.page.drop(this.leaf);
      audio.inside.heavy((this.exit.x0 + this.exit.x1) / 2 - this.g.cam.x, 0.6);
      this.g.fx.shake(5);
    }
    this.open = Math.min(1, this.open + dt / 0.5);
  }

  bounds(): Box {
    return this.exit;
  }
}
