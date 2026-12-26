import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import { on, type Side, type Where } from "../side";
import type { Met, Thing } from "./thing";

export interface DripPlan {
  /** Where it comes out, and where it comes to. That may be above it: round the back, they go up. */
  x: number;
  y: number;
  to: number;
  side?: Where;
  /** How wide the wet of it is where it lands. With nothing here, it only splashes. */
  w?: number;
  /** Seconds from one to the next, and how far through that it begins. */
  lap?: number;
  from?: number;
  /** Units a second. */
  speed?: number;
  /** Seconds that it stays wet enough to stand on. */
  stay?: number;
}

export interface Drop {
  /** Which of them it is, counting from when the room began. */
  n: number;
  y: number;
  /** How large it has grown before it lets go, 0 to 1. */
  grown: number;
  /** Seconds since it landed, or less than nothing. */
  down: number;
}

/** How large they are; how long one hangs there first; how long it takes to have its proper speed; and to dry. */
export const DROP_R = 25;
const HANGS = 0.75;
const SLOW = 0.16;
const DRY = 0.6;
const SPREADS = 0.1;

/**
 * Somewhere that ink drips from, in time. A drop is as good as a brad, once: strike it and it bursts. Leave it alone, and
 * where it lands there is something to stand on until it is dry.
 */
export class Drip implements Thing {
  readonly kind = "drip";
  readonly side: Where;
  readonly leaves: Leaf[];
  drops: Drop[] = [];
  /** The ones that somebody has burst. */
  private burst: number[] = [];
  private readonly falls: number;
  readonly way: number;
  private heard = -1;

  constructor(
    private readonly g: Game,
    readonly plan: DripPlan
  ) {
    this.side = plan.side ?? "both";
    this.way = Math.sign(plan.to - plan.y);
    this.falls = HANGS + SLOW + Math.abs(plan.to - plan.y) / (plan.speed ?? 260);
    this.leaves = [{ ...slab("wet", "here", false, plan.x, plan.to, 0, LEDGE_H), side: this.side, bare: true }];
    this.update(0, 0);
  }

  get stage(): string {
    return this.drops.map((d) => (d.down < 0 ? Math.round(d.y / 70) : "-")).join();
  }

  update(_: number, t: number): void {
    const { lap = 3.4, from = 0, speed = 260, stay = 2, y, w = 0 } = this.plan;
    // It has been doing this for a long time.
    const now = t + lap * (40 + from);
    const last = Math.floor(now / lap);
    this.drops = [];
    for (let n = last; n * lap + this.falls + stay + DRY > now && n >= 0; n--) {
      if (this.burst.includes(n)) continue;
      const age = now - n * lap;
      const s = Math.max(0, age - HANGS);
      const gone = speed * (s - SLOW * (1 - Math.exp(-s / SLOW)));
      const down = age - this.falls;
      if (down >= 0 && !w && down > 0.3) continue;
      const far = Math.min(Math.abs(this.plan.to - y), gone);
      this.drops.push({ n, y: y + this.way * far, grown: Math.min(1, age / HANGS), down });
      if (down >= 0 && n > this.heard) this.land(n, down);
    }
    if (this.burst.length > 8) this.burst = this.burst.filter((n) => n > last - 9);
    this.spread(w, stay);
  }

  private land(n: number, down: number): void {
    this.heard = n;
    const { g, plan } = this;
    const near = Math.abs(plan.x - g.cam.x - 500) < 560 && Math.abs(plan.to - g.cam.y - 500) < 560;
    if (down < 0.05 && near && on(this.side, g.inside.page.side)) audio.inside.ink(plan.x - g.cam.x);
  }

  /** The wet of the last one that landed. */
  private spread(w: number, stay: number): void {
    const [leaf] = this.leaves;
    const it = this.drops.find((d) => d.down >= 0);
    const k = it ? Math.min(1, it.down / SPREADS) * (it.down > stay ? Math.max(0, 1 - (it.down - stay) / DRY) : 1) : 0;
    leaf.w = leaf.tw = w * k;
    leaf.x = leaf.tx = this.plan.x - leaf.w / 2;
  }

  private at(b: Box, side: Side): Drop | undefined {
    if (!on(this.side, side)) return undefined;
    return this.drops.find((d) => d.down < 0 && d.grown > 0.6 && inBox(this.plan.x, d.y, DROP_R + 6, b));
  }

  inReach(b: Box, side: Side): boolean {
    return !!this.at(b, side);
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    const d = this.at(b, side);
    if (!d) return null;
    const { g, plan } = this;
    this.burst.push(d.n);
    g.fx.burst(plan.x, d.y, 14, g.backdrop.theme.wall, 460, null);
    g.fx.ring(plan.x, d.y, 16, 66, g.backdrop.theme.wall, 10, 0.26);
    audio.inside.ink(plan.x - g.cam.x);
    return { x: plan.x, y: d.y, give: 1, sound: "mote" };
  }

  rewind(): void {
    this.burst = [];
  }

  bounds(): Box {
    const { x, y, to, w = 60 } = this.plan;
    const h = Math.max(40, w / 2 + 10);
    return { x0: x - h, x1: x + h, y0: Math.min(y, to) - 50, y1: Math.max(y, to) + 50 };
  }
}
