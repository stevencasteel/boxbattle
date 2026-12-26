import { TAU } from "@/engine/math";
import { inBox, type Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import { on, type Side, type Where } from "../side";
import type { Bite, Met, Thing } from "./thing";

/** A cutting wheel, running to and fro along a slot, or round and round. You can bounce on it, but you can't touch it. */
export interface WheelPlan {
  x: number;
  y: number;
  r?: number;
  side?: Where;
  /** Half of how far it goes, along and down. */
  ax?: number;
  ay?: number;
  /** Or it goes round this far from there. */
  round?: number;
  /** Somebody has drawn where it goes, in white pencil. Otherwise it is a slot. */
  drawn?: boolean;
  /** Seconds there and back, and how far through that it begins. */
  lap?: number;
  from?: number;
}

export class Wheel implements Thing {
  readonly kind = "wheel";
  readonly side: Where;
  readonly r: number;
  x: number;
  y: number;
  px: number;
  py: number;
  a = 0;
  kick = 0;

  constructor(readonly plan: WheelPlan) {
    this.side = plan.side ?? "both";
    this.r = plan.r ?? 26;
    [this.x, this.y] = [this.px, this.py] = this.at(0);
  }

  private at(t: number): [number, number] {
    const { x, y, ax = 0, ay = 0, round = 0, lap = 3, from = 0 } = this.plan;
    const u = TAU * (from + t / lap);
    if (round) return [x + Math.cos(u) * round, y + Math.sin(u) * round];
    return [x + Math.sin(u) * ax, y + Math.sin(u) * ay];
  }

  update(dt: number, t: number): void {
    [this.px, this.py] = [this.x, this.y];
    [this.x, this.y] = this.at(t);
    this.kick *= Math.exp(-3 * dt);
    this.a += (7 + this.kick * 22) * dt;
  }

  touch(b: Box, side: Side): Bite | null {
    return on(this.side, side) && inBox(this.x, this.y, this.r * 0.84, b) ? this : null;
  }

  inReach(b: Box, side: Side): boolean {
    return on(this.side, side) && inBox(this.x, this.y, this.r + 4, b);
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    if (!this.inReach(b, side)) return null;
    this.kick = 1;
    return { x: this.x, y: this.y, give: 1, sound: "steel" };
  }

  bounds(): Box {
    const { x, y, ax = 0, ay = 0, round = 0 } = this.plan;
    const [w, h] = [Math.max(ax, round) + this.r + 20, Math.max(ay, round) + this.r + 20];
    return { x0: x - w, x1: x + w, y0: y - h, y1: y + h };
  }
}
