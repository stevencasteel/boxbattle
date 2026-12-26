import { TAU } from "@/engine/math";
import { inBox, type Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import { on, type Side, type Where } from "../side";
import type { Met, Thing } from "./thing";

/** A coat button on the end of a tape, swinging. You can bounce on it as you would on a brad, if it is there when you are. */
export interface ButtonPlan {
  /** Where it is hung from. */
  x: number;
  y: number;
  long: number;
  /** How far over it goes, in radians. */
  far: number;
  lap: number;
  from?: number;
  side?: Where;
}

export class Button implements Thing {
  readonly kind = "button";
  readonly side: Where;
  readonly r = 34;
  x = 0;
  y = 0;
  px = 0;
  py = 0;
  /** How far over it is, and how it has been set spinning. */
  a = 0;
  spin = 0;
  kick = 0;

  constructor(readonly plan: ButtonPlan) {
    this.side = plan.side ?? "both";
    this.update(0, 0);
    [this.px, this.py] = [this.x, this.y];
  }

  update(dt: number, t: number): void {
    const { plan } = this;
    [this.px, this.py] = [this.x, this.y];
    this.a = plan.far * Math.sin(TAU * ((plan.from ?? 0) + t / plan.lap));
    this.x = plan.x + Math.sin(this.a) * plan.long;
    this.y = plan.y + Math.cos(this.a) * plan.long;
    this.kick *= Math.exp(-4 * dt);
    this.spin += this.kick * 16 * dt;
  }

  inReach(b: Box, side: Side): boolean {
    return on(this.side, side) && inBox(this.x, this.y, this.r, b);
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    if (!this.inReach(b, side)) return null;
    this.kick = 1;
    return { x: this.x, y: this.y, give: 1, sound: "mote" };
  }

  bounds(): Box {
    const { x, y, long, far } = this.plan;
    const w = Math.sin(far) * long + this.r + 20;
    return { x0: x - w, x1: x + w, y0: y - 20, y1: y + long + this.r + 20 };
  }
}
