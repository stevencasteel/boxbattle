import { wait, type Script } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import { clock } from "@/engine/time";
import { SIZE } from "@/game/tuning";
import { slab } from "@/game/world/ground";
import type { Game } from "@/game/game";
import type { Leaf } from "../room";
import type { Rider } from "./rider";
import type { Thing } from "./thing";

/** What there is to do at the top of the seam, which is to sit down next to somebody. He has something to tell you. */
export class Summit implements Thing {
  readonly kind = "summit";
  readonly side = "both" as const;
  /** It is what you are looking at, and not anything that is in the way of it. */
  readonly behind = true;
  /** The torn top edge of the box, which is all there is to sit on. */
  readonly leaves: Leaf[];
  private readonly doing: Script;

  constructor(
    private readonly g: Game,
    private readonly him: Rider,
    rim: number
  ) {
    this.leaves = [{ ...slab("rim", "here", true, 70, rim, 860, 34), side: "both", bare: true }];
    this.doing = this.sit();
  }

  update(): void {
    this.doing.next();
  }

  private *sit(): Script {
    const { g, him } = this;
    const near = () => Math.abs(g.player.x - him.x) < 110;
    while (!near()) yield;
    him.sqV = 3;
    yield* wait(1.1);
    g.speech.say("I came round the outside.", 2.8, 44, 300);
    // He looks where you look, and it is a while before anybody says anything.
    yield* wait(7);
    while (!near()) yield;
    const { climbed } = g.inside;
    // Not if you began in the middle of it.
    if (!climbed) return;
    g.speech.say(`${clock(climbed)}. I counted.`, 2.8, 44, 300);
    him.sqV = 3;
  }

  bounds(): Box {
    return { x0: 0, x1: SIZE, y0: 0, y1: SIZE };
  }
}
