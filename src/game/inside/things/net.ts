import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import { clock } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { Carton } from "@/game/story/carton";
import { everyRoom } from "../faces";
import { progress } from "../progress";
import type { Spot } from "../room";
import type { Side } from "../side";
import type { Met, Thing } from "./thing";

/** Two halves to a side, and two to a face: there are never more than this. */
const CUTS = 12;
/** Where each side goes, in the cross, and how large they are on the wall. */
export const LAID = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [0, -2],
] as const;
export const CELL = 46;
/** How large each side of it is once it is up. */
const SIZE = 84;

/**
 * What the small red square is making, out of whatever offcuts you bring him: six sides, each of two halves, laid out on the wall
 * in a cross. When he has all of them he folds it up. It has no bottom to it either.
 */
export class Net implements Thing {
  readonly kind = "net";
  readonly side = "both" as const;
  /** How many halves there are to be had, how many you have, and how many of those he has put up. */
  readonly of: number;
  readonly owed: number;
  n: number;
  /** And then it is one of these. */
  readonly box: Carton;
  /** The quickest you have been up through it, for him to write on the wall. */
  readonly time = progress.now.seam === null ? "" : clock(progress.now.seam);
  private going = false;

  constructor(
    readonly g: Game,
    /** In the middle of it on the floor, when it is made. */
    readonly at: Spot
  ) {
    const there = everyRoom().reduce((n, { map }) => n + map.join("").split("c").length - 1, 0);
    this.of = Math.min(CUTS, there);
    this.owed = Math.min(CUTS, progress.now.cuts.length);
    this.n = Math.min(this.owed, progress.now.hung);
    this.box = new Carton(g);
    this.box.stand(at.x, SIZE, false);
    this.box.deep = 1;
    this.box.cover = -0.3;
  }

  get made(): boolean {
    return this.of > 0 && this.n >= this.of;
  }

  /** The middle of one of the halves, up on the wall. */
  spot(i: number): [number, number] {
    const [cx, cy] = LAID[i >> 1];
    return [this.at.x + cx * CELL, this.at.y - 116 + cy * CELL];
  }

  /** One more of them is up. And if that is all of them, he folds it. */
  put(): void {
    const { g, at } = this;
    progress.now.hung = ++this.n;
    progress.write();
    audio.paper.stitch(at.x);
    if (!this.made) return;
    this.box.jog(6);
    audio.story.raiseSide(5);
    g.fx.shake(4, 0, 1);
    g.dust(at.x, at.y, 8);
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
