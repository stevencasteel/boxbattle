import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import { carry, type Thing } from "./thing";

/**
 * A lump of the ceiling that comes down behind you, on both sides of the page, and then comes after you as far as it can. And there
 * it is, and it is something to stand on. It goes home once you have gone a good way back.
 */
export interface PressPlan {
  x: number;
  y: number;
  w: number;
  h: number;
  /** How far down the floor is from there, and how far along it goes. */
  drop: number;
  far: number;
  /** It begins when you are past here. */
  past: number;
  pace?: number;
}

/** Seconds that it hangs there for with dust coming out of the crack; coming down; and having come down. */
const LOOSE = 0.35;
const FALLS = 0.3;
const RESTS = 0.35;

export class Press implements Thing {
  readonly kind = "press";
  readonly side = "both" as const;
  readonly leaves: Leaf[];
  /** Seconds since you went past, or less than nothing. */
  t = -1;
  shake = 0;

  constructor(
    private readonly g: Game,
    readonly plan: PressPlan
  ) {
    const { x, y, w, h } = plan;
    this.leaves = [{ ...slab("press", "here", true, x, y, w, h), side: "both" }];
  }

  update(dt: number): void {
    const { plan, g } = this;
    const { player: p } = g;
    if (this.t < 0) {
      if (p.dead || p.x < plan.past || p.x > plan.past + 90 || p.y < plan.y + plan.h) return;
      this.t = 0;
      audio.inside.land(plan.x - g.cam.x, 0.3);
    }
    const was = this.t;
    this.t += dt;
    const { t } = this;
    const slide = Math.max(0.01, plan.far / (plan.pace ?? 250));
    const falls = FALLS * Math.max(1, Math.sqrt(plan.drop / 240));
    const lands = LOOSE + falls;
    this.shake = t < LOOSE ? 2.5 : plan.far && t > lands + RESTS && t < lands + RESTS + slide ? 1.2 : 0;
    const [s] = this.leaves;
    if (was < lands && t >= lands) {
      g.fx.shake(12, 0, 1);
      audio.inside.land(plan.x - g.cam.x, 1);
      for (const k of [0, 1]) g.dust(plan.x + plan.w * k, plan.y + plan.h + plan.drop, 7);
    }
    const down = Math.min(1, Math.max(0, (t - LOOSE) / falls)) ** 2;
    let along = Math.min(1, Math.max(0, (t - lands - RESTS) / slide));
    // Setting off is the hard part.
    along = along < 0.1 ? along * along * 5 + along * 0.5 : along;
    carry(s, plan.x + plan.far * along, plan.y + plan.drop * down);
    if (plan.far && was < lands + RESTS + slide && t >= lands + RESTS + slide) {
      g.fx.shake(8, 1, 0);
      audio.inside.land(s.x - g.cam.x, 0.7);
    }
    if (along >= 1 && p.x < plan.x - 300) this.rewind();
  }

  get stage(): string {
    return this.t < 0 ? "-" : `${Math.min(9, Math.floor(this.t))}`;
  }

  rewind(): void {
    this.t = -1;
    this.shake = 0;
    carry(this.leaves[0], this.plan.x, this.plan.y);
  }

  bounds(): Box {
    const { x, y, w, h, drop, far } = this.plan;
    return { x0: x - 10, x1: x + w + far + 10, y0: y - 10, y1: y + h + drop + 10 };
  }
}
