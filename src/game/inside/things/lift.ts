import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { BOUNCE } from "@/game/tuning";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf, Spot } from "../room";
import { on, type Side, type Where } from "../side";
import { carry, type Met, type Thing } from "./thing";
import { around, both, crosses, type Thread } from "./thread";

const HEAVY = 3000;
const FASTEST = 1350;
const BACK = 260;

export interface LiftPlan {
  /** What you stand on: the left of it, the top, and how wide. */
  pan: { x: number; y: number; w: number; side?: Where };
  /** What is on the other end: the same, and how high it is. */
  weight: { x: number; y: number; w: number; h: number; side?: Where };
  /** The tape between them goes over these. */
  over: readonly [Spot, Spot];
  /** The thread that is holding the weight back, from it to where it is tied; and which side of the page that is on. */
  held: Thread;
  thread?: Where;
  /** How far up it goes, */
  rise: number;
  /** how hard it throws you off at the top, as fast as you would be leaving, */
  toss?: number;
  /** and how many seconds it stays there. */
  stays?: number;
  /** The two of them are nearly as heavy as each other, so it only ever goes this fast. */
  gently?: number;
}

/**
 * Two things on one tape, over two pulleys: something to stand on, and something a good deal heavier, which is held back by a
 * thread. Cut the thread. The weight comes down, and whatever was on the other end goes up, with you on it if you are quick.
 */
export class Lift implements Thing {
  readonly kind = "lift";
  readonly side = "both" as const;
  readonly leaves: Leaf[];
  /** 0 waiting, 1 going up, 2 there, 3 coming back. */
  stage = 0;
  since = 9;
  /** How far it has gone, now and a tick ago. */
  s = 0;
  ps = 0;
  v = 0;
  cutX = 0;
  cutY = 0;

  constructor(
    private readonly g: Game,
    readonly plan: LiftPlan
  ) {
    const { pan, weight: w } = plan;
    this.leaves = [
      { ...slab("pan", "here", false, pan.x, pan.y, pan.w, LEDGE_H), side: pan.side ?? "both" },
      { ...slab("weight", "here", true, w.x, w.y, w.w, w.h), side: w.side ?? "both" },
    ];
  }

  get whole(): boolean {
    return this.stage === 0;
  }
  get threadSide(): Where {
    return this.plan.thread ?? "both";
  }
  /** Seconds until it comes back, or null. */
  get left(): number | null {
    return this.stage === 2 ? this.stays - this.since : null;
  }
  private get stays(): number {
    return this.plan.stays ?? 3;
  }

  update(dt: number): void {
    const { rise, gently } = this.plan;
    const [pan, weight] = this.leaves;
    this.ps = this.s;
    this.since += dt;
    if (this.stage === 1) {
      this.v = Math.min(gently ?? FASTEST, this.v + (gently ? HEAVY / 4 : HEAVY) * dt);
      this.s += this.v * dt;
      if (this.s >= rise) this.arrive();
    } else if (this.stage === 2) {
      if (this.since > this.stays && !weight.loaded) this.to(3);
    } else if (this.stage === 3) {
      this.s = Math.max(0, this.s - Math.max(BACK, rise / 4) * dt);
      if (!this.s) this.to(0);
    }
    const { plan } = this;
    carry(pan, plan.pan.x, plan.pan.y - this.s);
    carry(weight, plan.weight.x, plan.weight.y + this.s);
  }

  private to(stage: number): void {
    [this.stage, this.since, this.v] = [stage, 0, 0];
  }

  private arrive(): void {
    const { g, plan } = this;
    const [pan] = this.leaves;
    const { player: p } = g;
    this.s = plan.rise;
    this.to(2);
    const x = plan.weight.x + plan.weight.w / 2;
    const foot = plan.weight.y + plan.weight.h + plan.rise;
    const hard = plan.gently ? 0.5 : 1;
    audio.inside.land(x - g.cam.x, hard);
    g.fx.shake(11 * hard, 0, 1);
    for (const d of [-1, 1]) g.dust(x + (d * plan.weight.w) / 2, foot, 6);
    pan.dipV = -260 * hard;
    // It stops, and you don't.
    if (plan.toss === 0 || p.ground !== pan || p.dead) return;
    p.ground = null;
    p.y = plan.pan.y - plan.rise - 24;
    p.recoilFrom("down", false, (plan.toss ?? 1050) / BOUNCE);
    for (const d of [-1, 1]) g.wind.push(p.x + d * 60, p.y, d * 200, -900, 220);
  }

  inReach(b: Box, side: Side): boolean {
    return this.whole && on(this.threadSide, side) && !!crosses(this.plan.held, b);
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    const at = this.whole && on(this.threadSide, side) ? crosses(this.plan.held, b) : null;
    if (!at) return null;
    const { g } = this;
    [this.cutX, this.cutY] = [at.x, at.y];
    this.to(1);
    audio.inside.thread(at.x - g.cam.x);
    for (const a of [-2.2, -0.9]) g.fx.scrap(at.x, at.y, a, 260, 9, g.backdrop.theme.text);
    return { ...at, give: 1 };
  }

  rewind(): void {
    this.to(0);
    this.since = 9;
    this.s = this.ps = 0;
    const { pan, weight } = this.plan;
    carry(this.leaves[0], pan.x, pan.y);
    carry(this.leaves[1], weight.x, weight.y);
    this.leaves[0].dx = this.leaves[1].dx = 0;
  }

  bounds(): Box {
    const { pan, weight: w, over, held, rise } = this.plan;
    return both(around([...over, ...held], 50), {
      x0: Math.min(pan.x, w.x) - 30,
      x1: Math.max(pan.x + pan.w, w.x + w.w) + 30,
      y0: Math.min(pan.y - rise, w.y) - 60,
      y1: Math.max(pan.y, w.y + w.h + rise) + 60,
    });
  }
}
