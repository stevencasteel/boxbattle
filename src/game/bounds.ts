import { DT } from "@/engine/time";
import type { RoadPlan } from "@/game/world/roads/plan";
import type { Scene } from "./game";
import { L, R, SPIKE_Y, T } from "./tuning";

/** The edges of what can be reached, and the thorns along the bottom of it. */
export class Bounds {
  l: number = L;
  r: number = R;
  t: number = T;
  /** How deep the thorns lie, and Infinity where there are none. */
  bed: number = SPIKE_Y;
  /** How far out they are, 0 to 1. */
  rise = 0;
  /** And where, even after they have gone. */
  thorny: number = SPIKE_Y;

  /** One window's worth. */
  corner(thorns: boolean): void {
    this.set(0, 0, thorns);
  }

  /** The whole of a road, from the corner it starts at. */
  along({ dx, dy, long }: RoadPlan, thorns: boolean): void {
    this.set(dx * long, dy * long, thorns);
  }

  private set(dx: number, dy: number, thorns: boolean): void {
    this.l = L + Math.min(0, dx);
    this.r = R + Math.max(0, dx);
    this.t = T + Math.min(0, dy);
    this.bed = thorns ? SPIKE_Y : Infinity;
  }

  update(scene: Scene): void {
    const thorns = this.bed < Infinity;
    if (thorns) this.thorny = this.bed;
    const out = thorns && scene !== "title" && scene !== "done" ? 1 : 0;
    this.rise += (out - this.rise) * (1 - Math.exp(-5 * DT));
  }
}
