import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import type { Side } from "../side";
import { Ink, type Hollow } from "./ink";

export interface WellPlan extends Hollow {
  /** How high it stands on each side, drained and full. */
  front: readonly [low: number, high: number];
  back: readonly [low: number, high: number];
  /** Units a second, on the side where it has farther to go; and back again, if that isn't as fast. */
  rate?: number;
  ebb?: number;
  /** The other half of a page that was folded: it is the wrong way about, and rises on whichever side you aren't. */
  fold?: true;
}

/** Ink that soaks through. Whichever side of the page you are on, it rises there, and drains from the other. */
export class Well extends Ink {
  /** 1 is all in front, and 0 all behind. */
  private u = 1;
  private readonly far: number;
  private heard = 0;

  constructor(
    g: Game,
    readonly plan: WellPlan
  ) {
    super(g, plan, plan.front[plan.fold ? 0 : 1], plan.back[plan.fold ? 1 : 0]);
    if (plan.fold) this.u = 0;
    this.far = Math.max(Math.abs(plan.front[1] - plan.front[0]), Math.abs(plan.back[1] - plan.back[0]));
  }

  /** So that the bots can tell one moment of it from another. */
  get stage(): number {
    return Math.round(this.u * 6);
  }

  /** Which side of the page it means to be on, when this is the one you are on. */
  private wants(side: Side): number {
    return (side === "front") !== !!this.plan.fold ? 1 : 0;
  }

  protected flow(dt: number): void {
    const { u, g, plan } = this;
    const to = this.wants(g.inside.page.side);
    const pace = (to < u && plan.ebb ? plan.ebb : (plan.rate ?? 230)) / this.far;
    // Evenly, but it comes to rest gently.
    const left = Math.abs(to - u);
    this.u = u + Math.sign(to - u) * Math.min(left, dt * pace * Math.min(1, 0.18 + left * 7));
    this.lay();
    this.heard -= dt;
    if (left > 0.04 && this.heard <= 0 && Math.abs(g.player.x - this.hollow.x - this.hollow.w / 2) < 520) {
      audio.inside.ink(this.hollow.x + this.hollow.w / 2 - g.cam.x);
      this.heard = 0.42;
    }
  }

  private lay(): void {
    const at = ([low, high]: readonly [number, number], k: number) => low + (high - low) * k;
    this.stand(at(this.plan.front, this.u), at(this.plan.back, 1 - this.u));
  }

  /** As if you had been standing there for a while. */
  rewind(): void {
    this.u = this.wants(this.g.inside.home.side);
    this.lay();
    this.wet = { front: this.level("front"), back: this.level("back") };
  }
}
