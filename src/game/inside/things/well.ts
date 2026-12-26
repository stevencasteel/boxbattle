import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import type { Side } from "../side";
import { Ink, type Hollow } from "./ink";

export interface WellPlan extends Hollow {
  /** How high it stands on each side, drained and full. */
  front: readonly [low: number, high: number];
  back: readonly [low: number, high: number];
  /** Units a second, on the side where it has farther to go. */
  rate?: number;
}

/** Ink that soaks through. Whichever side of the page you are on, it rises there, and drains from the other. */
export class Well extends Ink {
  /** 1 is all in front, and 0 all behind. */
  private u = 1;
  private readonly pace: number;
  private heard = 0;

  constructor(
    g: Game,
    readonly plan: WellPlan
  ) {
    super(g, plan, plan.front[1], plan.back[0]);
    const far = Math.max(Math.abs(plan.front[1] - plan.front[0]), Math.abs(plan.back[1] - plan.back[0]));
    this.pace = (plan.rate ?? 230) / far;
  }

  /** So that the bots can tell one moment of it from another. */
  get stage(): number {
    return Math.round(this.u * 6);
  }

  protected flow(dt: number): void {
    const { u, g } = this;
    const to = g.inside.page.side === "front" ? 1 : 0;
    // Evenly, but it comes to rest gently.
    const left = Math.abs(to - u);
    this.u = u + Math.sign(to - u) * Math.min(left, dt * this.pace * Math.min(1, 0.18 + left * 7));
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
    const { side }: { side: Side } = this.g.inside.home;
    this.u = side === "front" ? 1 : 0;
    this.lay();
    this.wet = { front: this.level("front"), back: this.level("back") };
  }
}
