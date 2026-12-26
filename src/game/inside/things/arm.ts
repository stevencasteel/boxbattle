import { TAU, clamp } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import { LEDGE_H, slab } from "@/game/world/ground";
import { makeBrad, type Brad } from "../brads";
import type { Leaf, Spot } from "../room";
import type { Where } from "../side";
import { carry, type Thing } from "./thing";

/** One turn of something: how far out it is, how long once round takes, and where it is when you come in. */
export interface Turn {
  r: number;
  /** Seconds to go right round, the way a clock does; less than nothing is the other way. */
  lap: number;
  /** In turns, clockwise from the right: 0.25 is straight down. */
  from?: number;
}

/**
 * A ruler that goes round on a pin, with something at the end of it. It never hurries. What you stand on stays level all the
 * way, and where it is going to go is always drawn.
 */
export interface ArmPlan extends Turn, Spot {
  side?: Where;
  /** How many of them there are, evenly round it. From three up it is a wheel. */
  ends?: number;
  /** How wide what you stand on is; or, at 0, there is a brad there instead. */
  w?: number;
  /** It goes a step at a time, this many to a lap, and is still for so much of each. */
  steps?: number;
  still?: number;
  /** It only goes while you are on it, and only for this many seconds. Without you it goes back to where it was. */
  waits?: number;
  /** The pin itself is on the end of another one, that is pinned to the page. */
  on?: Turn;
  /** For that kind, how long until all of it is where it was, if it doesn't wait: that is how much there is of its path to draw. */
  round?: number;
}

/** Seconds it takes one that waits to get going, or to stop. */
const HEAVE = 0.3;
/** And how long it goes on by itself once you are off it. That is long enough to hop over something and come down on it again. */
const COASTS = 0.9;

export class Arm implements Thing {
  readonly kind = "arm";
  readonly side: Where;
  readonly behind = true;
  readonly leaves: Leaf[] = [];
  readonly pins: Brad[] = [];
  readonly ends: number;
  /** Which way the first of its ends is, and where the pin is. */
  a = 0;
  cx = 0;
  cy = 0;
  /** For one that waits: how many seconds of its way it has gone, and how fast it is going, as a part of what it can. */
  gone = 0;
  going = 0;
  /** Seconds since anybody was on it. */
  empty = COASTS;

  /** `brads` is where the room keeps its own, for an arm that has them. */
  constructor(
    readonly plan: ArmPlan,
    brads: Brad[] = []
  ) {
    this.side = plan.side ?? "both";
    this.ends = plan.ends ?? 2;
    const w = plan.w ?? 120;
    for (let i = 0; i < this.ends; i++)
      if (w) this.leaves.push({ ...slab("arm", "here", false, 0, 0, w, LEDGE_H), side: this.side });
      else this.pins.push(makeBrad(0, 0, this.side));
    brads.push(...this.pins);
    this.put(0);
    for (const s of this.leaves) s.dx = 0;
  }

  /** Where it is, `t` seconds in: which way it points, in turns, and where its pin is. */
  private at(t: number): { u: number; x: number; y: number } {
    const { x, y, lap, from = 0, steps = 0, still = 0.4, on } = this.plan;
    let u = Math.abs(t / lap);
    if (steps) {
      const k = Math.floor(u * steps);
      const v = clamp((u * steps - k - still) / (1 - still));
      u = (k + v * v * (3 - 2 * v)) / steps;
    }
    u = from + u * Math.sign(lap);
    if (!on) return { u, x, y };
    const b = TAU * ((on.from ?? 0) + t / on.lap);
    return { u, x: x + Math.cos(b) * on.r, y: y + Math.sin(b) * on.r };
  }

  /** The end of it, that long in. */
  tip(t: number): Spot {
    const { u, x, y } = this.at(t);
    return { x: x + Math.cos(u * TAU) * this.plan.r, y: y + Math.sin(u * TAU) * this.plan.r };
  }

  private put(t: number): void {
    const { u, x, y } = this.at(t);
    [this.a, this.cx, this.cy] = [u * TAU, x, y];
    const { r } = this.plan;
    const end = (i: number) => {
      const a = this.a + (i / this.ends) * TAU;
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    };
    for (const [i, s] of this.leaves.entries()) {
      const [ex, ey] = end(i);
      carry(s, ex - s.w / 2, ey);
    }
    for (const [i, b] of this.pins.entries()) [b.x, b.y] = end(i);
  }

  update(dt: number, t: number): void {
    const { waits } = this.plan;
    if (waits) {
      this.empty = this.leaves.some((s) => s.loaded) ? 0 : this.empty + dt;
      this.going += clamp((this.empty < COASTS ? 1 : -0.35) - this.going, -dt / HEAVE, dt / HEAVE);
      const to = this.gone + this.going * dt;
      this.gone = clamp(to, 0, waits);
      if (this.gone !== to) this.going = 0;
    }
    this.put(waits ? this.gone : t);
  }

  rewind(): void {
    this.gone = this.going = 0;
    this.empty = COASTS;
  }

  bounds(): Box {
    const { x, y, r, on, w = 120 } = this.plan;
    const far = r + (on?.r ?? 0) + w / 2 + 20;
    return { x0: x - far, x1: x + far, y0: y - far, y1: y + far };
  }
}
