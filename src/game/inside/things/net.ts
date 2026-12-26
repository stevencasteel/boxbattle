import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { Carton } from "@/game/story/carton";
import { progress } from "../progress";
import type { Spot } from "../room";
import type { Side } from "../side";
import type { Met, Thing } from "./thing";

/** Two to a face. */
export const CUTS = 12;
/** How large each side of it is once it is up. */
const SIZE = 84;

/**
 * What the small red square is making, out of whatever offcuts you bring him: six sides, each of two halves, laid out on the wall
 * in a cross. When he has all of them he folds it up. It has no bottom to it either.
 */
export class Net implements Thing {
  readonly kind = "net";
  readonly side = "both" as const;
  /** How many halves he has. */
  readonly n: number;
  /** And then it is one of these. */
  readonly box: Carton;
  private going = false;

  constructor(
    readonly g: Game,
    /** In the middle of it on the floor, when it is made. */
    readonly at: Spot
  ) {
    this.n = Math.min(CUTS, progress.now.cuts.length);
    this.box = new Carton(g);
    this.box.stand(at.x, SIZE, false);
    this.box.deep = 1;
    this.box.cover = -0.3;
  }

  get made(): boolean {
    return this.n >= CUTS;
  }

  update(dt: number): void {
    this.box.update(dt);
    if (!this.made || this.going) return;
    // Down on top of it is in.
    const { player: p } = this.g;
    if (Math.abs(p.x - this.at.x) < SIZE * 0.5 && p.vy > 0 && p.y > this.at.y - SIZE * 1.15 && p.y < this.at.y - SIZE * 0.6) this.enter();
  }

  inReach(b: Box): boolean {
    const { x, y } = this.at;
    return this.made && b.x1 > x - SIZE / 2 && b.x0 < x + SIZE / 2 && b.y1 > y - SIZE && b.y0 < y;
  }

  strike(b: Box, _: Dir, __: Side): Met | null {
    if (!this.inReach(b)) return null;
    this.enter();
    return { x: this.at.x, y: this.at.y - SIZE / 2, give: 1, sound: "mote" };
  }

  private enter(): void {
    if (this.going) return;
    this.going = true;
    this.box.jog(5);
    audio.inside.through(true);
    this.g.inside.leave("seam-1");
  }

  bounds(): Box {
    const { x, y } = this.at;
    return { x0: x - 130, x1: x + 130, y0: y - 300, y1: y + 20 };
  }
}
