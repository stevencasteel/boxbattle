import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf, Room, Spot } from "../room";
import { on, type Side, type Where } from "../side";
import { carry, type Bite, type Met, type Thing } from "./thing";
import { around, both, crosses, type Thread } from "./thread";

/** How fast it gets to be going, and how fast it is wound up again. */
const HEAVY = 2900;
const FASTEST = 1500;
const WINDS = 230;
/** How far the pins stick out of a cushion. */
export const PIN = 34;

/** And how far over a strip the two ends of its sling come together. */
export const SLING = 62;

/** What is holding it up: where the top of it is, the thread, and which side of the page that is on. */
interface Hold {
  y: number;
  by: Thread;
  thread?: Where;
}

export interface HungPlan extends Hold {
  /** What it is: a reel of thread; a cushion with pins in the bottom of it; or only a strip to stand on. */
  as: "reel" | "cushion" | "strip";
  /** The left of it, and how big. Its thread goes from over the middle of it, up to there, and on to wherever it is tied. */
  x: number;
  w: number;
  h?: number;
  side?: Where;
  /** Seconds it lies there before it is wound up again. Without this it stays where it is. */
  mend?: number;
  /** A second thread, longer than the first, that catches it on the way down: with the top of it here. It has to be cut as well. */
  then?: Hold;
  /** It goes up again with somebody on it; or not until there is somebody on it. If this isn't said, it waits for them to get off. */
  lifts?: "all" | "you";
  /** Let down and pulled up again, over and over: how far, how often, and how far through that it begins. */
  bob?: { deep: number; lap: number; from?: number };
  /** It has been cut already. */
  down?: boolean;
  /** Where the top of it ends up, if that isn't on the first thing under it. */
  rest?: number;
}

/**
 * Something heavy, hanging by a thread. The thread goes up, over a pulley or two, and down again to where it is tied; you cut it
 * wherever it passes, and what it held falls, and stays where it lands.
 */
export class Hung implements Thing {
  readonly kind = "hung";
  readonly side: Where;
  readonly leaves: Leaf[];
  /** 0 hanging, 1 falling, 2 down, 3 being wound up again. */
  stage = 0;
  /** Seconds since that began. */
  since = 9;
  /** The top of it, now and a tick ago. */
  y: number;
  py: number;
  v = 0;
  readonly h: number;
  /** What time it is, by the page. */
  clock = 0;
  /** It is the second thread that has it. */
  caught = false;
  /** Where it was cut, and where it was hanging then. */
  cutX = 0;
  cutY = 0;
  cutFrom: Hold;
  private kept = false;
  /** Seconds that somebody has been standing on it, down there. */
  private borne = 0;
  private readonly rest: number;

  constructor(
    private readonly g: Game,
    room: Pick<Room, "leaves">,
    readonly plan: HungPlan
  ) {
    const { as, x, y, w, side = "both" } = plan;
    this.h = as === "strip" ? LEDGE_H : (plan.h ?? 120);
    this.side = side;
    this.rest = plan.rest ?? this.under(room);
    this.kept = !!plan.down;
    this.y = this.py = y;
    this.cutFrom = plan;
    this.leaves = [{ ...slab("hung", "here", as !== "strip", x, y, w, this.h), side }];
    this.rewind();
  }

  /** The first thing there is to land on. */
  private under(room: Pick<Room, "leaves">): number {
    const { x, y, w, side = "both" } = this.plan;
    const tops = room.leaves
      .filter((s) => (s.side === "both" || s.side === side) && s.x < x + w - 2 && s.x + s.w > x + 2 && s.y >= y + this.h - 1)
      .map((s) => s.y);
    return Math.min(...tops) - this.h;
  }

  get leaf(): Leaf {
    return this.leaves[0];
  }
  get x(): number {
    return this.plan.x + this.plan.w / 2;
  }
  /** Its thread is whole. */
  get whole(): boolean {
    return this.stage === 0 || this.stage === 3;
  }
  /** What has hold of it. */
  get hold(): Hold {
    return (this.caught && this.plan.then) || this.plan;
  }
  get threadSide(): Where {
    return this.hold.thread ?? this.side;
  }
  /** All of the thread, from where it is tied on: over the middle of a strip, or it would tip. */
  get line(): Spot[] {
    return [{ x: this.x, y: this.y - (this.plan.as === "strip" ? SLING : 0) }, ...this.hold.by];
  }
  /** Seconds until it is wound up again, or null if it won't be. */
  get left(): number | null {
    return this.stage === 2 && this.plan.mend ? this.plan.mend - this.since : null;
  }

  /** Where it hangs at this moment. Quicker down than up, and it waits at both ends. */
  private hangs(t: number): number {
    const { bob } = this.plan;
    const { y } = this.hold;
    // Caught, it goes on a little, and comes back.
    if (this.caught) return y + 26 * Math.sin(this.since * 17) * Math.exp(-5 * this.since);
    if (!bob) return y;
    const u = (((t / bob.lap + (bob.from ?? 0)) % 1) + 1) % 1;
    const down = u < 0.4 ? 0 : u < 0.5 ? ((u - 0.4) / 0.1) ** 2 : u < 0.62 ? 1 : 1 - ((u - 0.62) / 0.38) ** 0.8;
    return y + bob.deep * Math.max(0, down);
  }

  /** About to come down by itself: 0, up to 1. */
  dread(t: number): number {
    const { bob } = this.plan;
    if (!bob || !this.whole) return 0;
    const u = (((t / bob.lap + (bob.from ?? 0)) % 1) + 1) % 1;
    return u > 0.22 && u < 0.5 ? Math.min(1, (u - 0.22) / 0.18) : 0;
  }

  update(dt: number, t: number): void {
    this.py = this.y;
    this.clock = t;
    this.since += dt;
    if (this.stage === 1) {
      this.v = Math.min(FASTEST, this.v + HEAVY * dt);
      this.y += this.v * dt;
      const { then } = this.plan;
      if (then && !this.caught && this.cutFrom === this.plan && this.y >= then.y) this.snag(then.y);
      else if (this.y >= this.rest) this.land();
    } else if (this.stage === 2) {
      const { mend, lifts } = this.plan;
      this.borne = this.leaf.loaded ? this.borne + dt : 0;
      if (mend && this.since > mend && (lifts === "you" ? this.borne > 0.7 : lifts || !this.borne)) this.to(3);
    } else if (this.stage === 3) {
      const home = this.hangs(t);
      this.y = Math.max(home, this.y - WINDS * dt);
      if (this.y <= home) this.to(0);
    } else this.y = this.hangs(t);
    carry(this.leaf, this.plan.x, this.y);
  }

  private to(stage: number): void {
    [this.stage, this.since, this.v] = [stage, 0, 0];
  }

  /** The second thread has gone tight. */
  private snag(y: number): void {
    const { g } = this;
    this.y = y;
    this.to(0);
    this.caught = true;
    audio.inside.land(this.x - g.cam.x, 0.6);
    g.fx.shake(8, 0, 1);
  }

  private land(): void {
    const { g, plan } = this;
    const hard = Math.min(1, this.v / 1100);
    this.y = this.rest;
    this.to(2);
    const [x, foot] = [this.x - g.cam.x, this.y + this.h];
    if (plan.as === "strip") {
      this.leaf.dipV = 200 * hard;
      audio.inside.land(x, 0.3 * hard);
      return;
    }
    audio.inside.land(x, hard);
    g.fx.shake(9 * hard, 0, 1);
    // Sawdust, out of a seam.
    if (plan.as === "cushion") g.fx.burst(this.x + plan.w * 0.42, foot - this.h * 0.4, 9, g.backdrop.theme.tint, 260, -0.5, 0.7, 620);
    for (const d of [-1, 1]) {
      g.dust(this.x + (d * plan.w) / 2, foot, 5);
      g.wind.push(this.x + d * (plan.w / 2 + 30), foot - 30, d * 420 * hard, -120, 170);
    }
  }

  /** Cut it, here. */
  cut(x: number, y: number): void {
    if (!this.whole) return;
    const { g } = this;
    [this.cutX, this.cutY] = [x, y];
    this.cutFrom = this.hold;
    this.to(1);
    this.caught = false;
    audio.inside.thread(x - g.cam.x);
    for (const a of [-2.2, -0.9]) g.fx.scrap(x, y, a, 260, 9, g.backdrop.theme.text);
  }

  touch(b: Box, side: Side): Bite | null {
    const { plan, y, h } = this;
    if (plan.as !== "cushion" || this.stage === 2 || !on(this.side, side)) return null;
    const under = b.x1 > plan.x + 10 && b.x0 < plan.x + plan.w - 10 && b.y0 < y + h + PIN - 6 && b.y1 > y + h - 4;
    return under ? { x: (b.x0 + b.x1) / 2, y: y + h } : null;
  }

  inReach(b: Box, side: Side): boolean {
    return this.whole && on(this.threadSide, side) && !!crosses(this.line, b);
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    const at = this.whole && on(this.threadSide, side) ? crosses(this.line, b) : null;
    if (!at) return null;
    this.cut(at.x, at.y);
    return { ...at, give: 1 };
  }

  keep(): void {
    if (!this.plan.mend && !this.whole) this.kept = true;
  }

  rewind(): void {
    this.stage = this.kept ? 2 : 0;
    [this.since, this.v] = [9, 0];
    this.caught = false;
    this.cutFrom = this.plan;
    if (this.kept) this.y = this.rest;
    else this.y = this.plan.y;
    this.py = this.y;
    carry(this.leaf, this.plan.x, this.y);
    this.leaf.dx = 0;
  }

  bounds(): Box {
    const { x, y, w } = this.plan;
    return both(around(this.line, 40), { x0: x - 30, x1: x + w + 30, y0: y - 40, y1: Math.max(this.rest, y) + this.h + 60 });
  }
}
