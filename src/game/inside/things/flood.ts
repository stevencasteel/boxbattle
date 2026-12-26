import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { smooth } from "../bosses/moves";
import { Ink, type Hollow } from "./ink";

/** One stretch of the way up: to there, and how fast when it sets off and when it gets there. */
export interface Rise {
  to: number;
  slow: number;
  fast: number;
}

export interface FloodPlan extends Hollow {
  from: number;
  /** It stops at the end of each, until you have been somewhere else and come back. */
  rises: readonly Rise[];
  /** How much higher it stands on the side of the page that you aren't on, while it is on its way. */
  swell: number;
  /** At the top of the last it throws you out, this hard. */
  spout: number;
}

/** Units a second, when it is you that is waiting for it. */
const HURRY = 620;
/** Seconds it takes to change over, once you have been through. */
const OVER = 0.75;

/**
 * So much ink that it is on both sides at once. It waits for you, and once you are on it, it is going up; and it has a high side
 * and a low side. The low one is always yours, so whoever goes through comes out under it, and is thrown out of the top.
 */
export class Flood extends Ink {
  private y: number;
  /** Which stretch of it this is, */
  private n = 0;
  private going = false;
  /** and whether you have been off it since the last. */
  private off = true;
  private heard = 0;
  /** How far each side is up on the least of them: 0 is level, and 1 is all of it. */
  private lean = { front: 0, back: 0 };

  constructor(
    g: Game,
    readonly plan: FloodPlan
  ) {
    super(g, plan, plan.from, plan.from);
    this.y = plan.from;
  }

  get stage(): number {
    return Math.round(this.y / 60) * 2 + (this.off ? 1 : 0);
  }

  /** How much farther up it has to go. For the bots, who would sooner jump up and down. */
  get left(): number {
    return this.y - this.foot(this.plan.rises.length);
  }

  /** Where stretch `n` of it begins. */
  private foot(n: number): number {
    return n ? this.plan.rises[n - 1].to : this.plan.from;
  }

  protected flow(dt: number): void {
    this.rise(dt);
    const { lean, going } = this;
    for (const s of ["front", "back"] as const) {
      const to = going && s !== this.g.inside.page.side ? 1 : 0;
      lean[s] += Math.max(-dt / OVER, Math.min(dt / OVER, to - lean[s]));
    }
    this.lay();
  }

  /** Never out over the top of where it is going. */
  private lay(): void {
    const { lean, plan, y } = this;
    const top = plan.rises[plan.rises.length - 1].to;
    this.stand(Math.max(top, y - plan.swell * smooth(lean.front)), Math.max(top, y - plan.swell * smooth(lean.back)));
  }

  private rise(dt: number): void {
    const { g, plan } = this;
    const { player: p } = g;
    const riding = this.leaves.some((s) => s === p.ground);
    if (!riding && p.ground) this.off = true;
    const rise = plan.rises[this.n];
    if (!rise) return;
    // If you have got there without it, it hurries.
    const late = this.where() > this.n;
    if (!this.going) {
      if (!late && (!riding || !this.off)) return;
      this.going = true;
    }
    const [from, { to, slow, fast }] = [this.foot(this.n), rise];
    const u = (from - this.y) / (from - to);
    // It takes a moment to get hold of you.
    const v = late && !riding ? HURRY : (slow + (fast - slow) * u) * Math.min(1, 0.3 + (from - this.y) / 40);
    this.y = Math.max(to, this.y - v * dt);
    this.heard -= dt;
    if (this.heard <= 0) {
      audio.inside.ink(p.x - g.cam.x);
      this.heard = 90 / v;
    }
    if (this.y > to) return;
    this.n++;
    this.going = false;
    this.off = !riding;
    if (this.n < plan.rises.length || !riding) return;
    this.splash(p.x, this.y, 1);
    audio.inside.land(p.x - g.cam.x, 0.6);
    g.fx.shake(8, 0, -1);
    p.fling(0, -plan.spout);
  }

  /** Which stretch of it you would have to do, from where you were last put back to. */
  private where(): number {
    const { y } = this.g.inside.home;
    let n = 0;
    while (n < this.plan.rises.length && this.foot(n + 1) > y) n++;
    return n;
  }

  /** Back to the foot of whichever stretch it is that you have to do again. */
  rewind(): void {
    this.n = this.where();
    this.going = false;
    this.off = true;
    this.y = this.foot(this.n);
    this.lean = { front: 0, back: 0 };
    this.lay();
    this.wet = { front: this.y, back: this.y };
  }
}
