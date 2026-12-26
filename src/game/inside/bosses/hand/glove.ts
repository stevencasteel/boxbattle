import { wait, type Script } from "@/engine/script";
import type { Side, Where } from "../../side";
import { FIGURE } from "../boss";
import { over, smooth } from "../moves";
import type { Part } from "../parts";
import type { HandPose } from "../poses";

/** One hand of the two. It goes about over the page, or lies flat on it, and it hangs from its wrist whichever way it is turned. */

/** What it can be made into: each finger from the thumb, how far apart they are, and what of it there is to meet. */
export const GRIPS = {
  open: { fingers: [0, 0, 0, 0, 0], spread: 0.6 },
  flat: { fingers: [0.35, 0, 0, 0, 0], spread: 0.06 },
  fist: { fingers: [1, 1, 1, 1, 1], spread: 0 },
  point: { fingers: [1, 0, 1, 1, 1], spread: 0 },
  pinch: { fingers: [0.55, 0.55, 0.3, 0.24, 0.2], spread: 0.3 },
  limp: { fingers: [0.4, 0.5, 0.56, 0.6, 0.66], spread: 0.2 },
} as const;
export type Grip = keyof typeof GRIPS;

/** From the middle of the palm to the tips of the fingers when they are straight. */
export const REACH = 282;
/** Half as wide as all four fingers side by side. */
export const HALF = 104;
/** How far to one side of the middle the first finger is, and how long. */
const FIRST = { aside: 82, tip: 270 } as const;
/** Fingers down. */
export const DOWN = Math.PI;

export class Glove {
  readonly pose: HandPose;
  grip: Grip = "open";
  /** The red of it is out, and it is coming. */
  sharp = false;
  /** How far up off the page it is: 0 is flat on it. */
  lift = 1;
  liftTo = 1;
  /** Somewhere it drifts about when it has nothing to do. */
  home = { x: 500, y: 250 };
  here = true;

  constructor(
    which: 1 | -1,
    public x: number,
    public y: number
  ) {
    this.pose = { ...FIGURE, which, fingers: [0, 0, 0, 0, 0], spread: 0.6, palm: 0, lift: 1, sharp: 0, tilt: DOWN, x, y };
  }

  get side(): Where {
    return this.pose.side;
  }

  /** Which way the fingers go. */
  get way(): readonly [number, number] {
    return [Math.sin(this.pose.tilt), -Math.cos(this.pose.tilt)];
  }

  /** So far along the fingers from the middle of the palm, and so far to the side of that where the thumb is. */
  at(along: number, aside = 0): [number, number] {
    const [u, v] = this.way;
    const k = -aside * this.pose.which;
    return [this.x + u * along - v * k, this.y + v * along + u * k];
  }

  /** The end of the first finger. */
  get tip(): [number, number] {
    return this.at(FIRST.tip, FIRST.aside);
  }

  body(): Part[] {
    if (!this.here || this.lift > 0.7) return [];
    const { x, y, grip } = this;
    const palm = { x, y, r: 108 };
    if (grip === "fist" || grip === "limp") return [palm, this.capsule(80, 110, 0, 88)];
    if (grip === "point") return [palm, this.capsule(100, FIRST.tip - 10, FIRST.aside, 30)];
    if (grip === "pinch") return [palm, this.capsule(100, 190, 0, 70)];
    return [palm, this.capsule(100, REACH - 70, 0, 74)];
  }

  /** The fingers are what hurts, and never the palm. */
  edges(): Part[] {
    if (!this.here || !this.sharp) return [];
    if (this.grip === "point") return [this.capsule(150, FIRST.tip + 8, FIRST.aside, 24)];
    if (this.grip === "fist") return [this.capsule(100, 120, 0, 80)];
    return [this.capsule(60, REACH - 60, 0, 82)];
  }

  private capsule(from: number, to: number, aside: number, r: number): Part {
    const [[x, y], [x2, y2]] = [this.at(from, aside), this.at(to, aside)];
    return { x, y, x2, y2, r };
  }

  /** Every tick: into whatever it is being made into, and looking where it is looking. */
  hold(dt: number, look: readonly [number, number]): void {
    const { pose } = this;
    const { fingers, spread } = GRIPS[this.grip];
    const k = 1 - Math.exp(-13 * dt);
    pose.fingers = pose.fingers.map((f, i) => f + (fingers[i] - f) * k) as unknown as HandPose["fingers"];
    pose.spread += (spread - pose.spread) * k;
    this.lift += (this.liftTo - this.lift) * (1 - Math.exp(-(this.liftTo ? 9 : 30) * dt));
    const [dx, dy] = [look[0] - this.x, look[1] - this.y];
    const d = Math.hypot(dx, dy) || 1;
    // It is turned over with the rest of it, so what it looks at has to be turned back.
    const [c, s] = [Math.cos(-pose.tilt), Math.sin(-pose.tilt)];
    pose.lookX += ((dx * c - dy * s) / d - pose.lookX) * k;
    pose.lookY += ((dx * s + dy * c) / d - pose.lookY) * k;
    pose.hurt = Math.max(0, pose.hurt - dt / 0.14);
    pose.sx += (1 - pose.sx) * k * 0.6;
    pose.sy += (1 - pose.sy) * k * 0.6;
    pose.lift = this.lift;
    pose.sharp = (pose.sharp ?? 0) + ((this.sharp || pose.wind ? 1 : 0) - (pose.sharp ?? 0)) * k;
    [pose.x, pose.y] = [this.x, this.y];
  }

  /** Over there, setting off and stopping gently, and turned that way when it gets there. */
  *to(x: number, y: number, tilt: number, s: number, each: (u: number) => void = () => {}): Script {
    const [x0, y0, a0] = [this.x, this.y, this.pose.tilt];
    yield* over(s, (u) => {
      const k = smooth(u);
      this.x = x0 + (x - x0) * k;
      this.y = y0 + (y - y0) * k;
      this.pose.tilt = a0 + (tilt - a0) * k;
      each(u);
    });
  }

  /** Down on the page. */
  *press(s: number): Script {
    this.liftTo = 0;
    yield* wait(s);
    this.lift = 0;
  }

  on(side: Side | "both"): void {
    this.pose.side = side;
  }
}
