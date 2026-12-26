import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import type { Spot } from "../room";
import type { Side } from "../side";
import type { Met, Thing } from "./thing";

/** Six cards in a pile on the floor, once you have all of them. Strike it, and it is dealt. */
export class Pile implements Thing {
  readonly kind = "pile";
  readonly side = "both" as const;
  readonly x: number;
  readonly y: number;
  /** Knocked, and settling again. */
  a = 0;
  av = 0;
  private dealt = false;

  constructor(
    private readonly g: Game,
    at: Spot
  ) {
    [this.x, this.y] = [at.x, at.y];
  }

  update(dt: number): void {
    this.av += (-120 * this.a - 7 * this.av) * dt;
    this.a += this.av * dt;
  }

  inReach(b: Box): boolean {
    return !this.dealt && inBox(this.x, this.y - 24, 34, b);
  }

  strike(b: Box, dir: Dir, _: Side): Met | null {
    if (!this.inReach(b)) return null;
    const { g } = this;
    this.av += (g.player.face || 1) * (dir === "side" ? 8 : 4);
    this.dealt = true;
    for (let i = 0; i < 6; i++) g.fx.scrap(this.x, this.y - 30, -Math.PI / 2 + (Math.random() - 0.5) * 1.8, 700, 30, g.backdrop.theme.text);
    audio.paper.turnPage(this.x - g.cam.x);
    g.inside.stack.begin();
    return { x: this.x, y: this.y - 24, give: 1, sound: "mote" };
  }

  bounds(): Box {
    return { x0: this.x - 60, x1: this.x + 60, y0: this.y - 90, y1: this.y + 20 };
  }
}
