import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import type { Game } from "@/game/game";
import type { FaceId } from "../faces";
import { progress } from "../progress";
import type { Spot } from "../room";
import type { Side } from "../side";
import { wear } from "../worn";
import type { Met, Thing } from "./thing";

/** One of the faces you have won, up on the wall where it goes in the cross. Strike it and it is on you, on the side that struck it; and again, and it is back up here. */
export class Pinned implements Thing {
  readonly kind = "pinned";
  readonly side = "both" as const;
  readonly x: number;
  readonly y: number;
  /** Swinging, from having been struck. */
  a = 0;
  av = 0;
  /** You have only just taken it off, to put something else on: how far it has got on its way back up here. */
  back = 1;

  constructor(
    readonly g: Game,
    readonly face: FaceId,
    at: Spot
  ) {
    [this.x, this.y] = [at.x, at.y];
    if (g.inside.shed !== face) return;
    g.inside.shed = null;
    this.back = 0;
  }

  /** Which side of you it is on, if it is on you and not up here. */
  get on(): Side | null {
    const { front, back } = progress.worn;
    return front === this.face ? "front" : back === this.face ? "back" : null;
  }

  update(dt: number): void {
    // Not until you are down here to see it go.
    if (this.back < 1 && (this.back || (this.g.player.ground && !this.g.falls.shutter))) {
      if (!this.back) audio.paper.turnPage(this.g.player.x);
      this.back = Math.min(1, this.back + dt / 0.7);
      if (this.back === 1) {
        this.av = 9;
        audio.paper.stitch(this.x);
      }
    }
    this.av += (-60 * this.a - 5 * this.av) * dt;
    this.a += this.av * dt;
  }

  inReach(b: Box): boolean {
    return inBox(this.x, this.y, 34, b);
  }

  strike(b: Box, dir: Dir, side: Side): Met | null {
    if (!this.inReach(b)) return null;
    this.av += (this.g.player.face || 1) * (dir === "side" ? 7 : 4);
    const off = this.on === side;
    wear(this.face, side);
    if (off) audio.paper.turnPage(this.x);
    else {
      this.g.fx.ring(this.x, this.y, 20, 90, this.g.backdrop.theme.player, 6, 0.3);
      audio.paper.stitch(this.x);
      this.g.player.pose.cheer();
    }
    return { x: this.x, y: this.y, give: 1, sound: "mote" };
  }

  bounds(): Box {
    return { x0: this.x - 60, x1: this.x + 60, y0: this.y - 60, y1: this.y + 60 };
  }
}
