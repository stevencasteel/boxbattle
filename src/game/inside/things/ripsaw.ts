import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import type { Game } from "@/game/game";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import type { Side } from "../side";
import { carry, type Bite, type Met, type Thing } from "./thing";

/**
 * A wheel as high as the way through, that goes along one side of the page, and down, and comes back along the other. What it
 * goes under is hung up by a string, and it goes through that too: so wherever it has just been there is a bridge for a while.
 */
export interface RipsawPlan {
  /** From here to there along this line, and back. */
  x0: number;
  x1: number;
  y: number;
  r: number;
  /** Where it goes when it isn't about, below that. */
  under: number;
  pace?: number;
  /** Which side it goes out along. It comes back by the other. */
  side: Side;
  /** How much of a lap it has done when you get there. */
  from?: number;
  /** The left of each plank, how wide they are, how high up they hang, and how far down they come. */
  planks: readonly number[];
  w: number;
  hung: number;
  lies: number;
  /** Seconds they stay down. */
  stays: number;
}

/** Seconds that it takes to come up, and how long it is away for. */
const RISES = 0.55;
const AWAY = 0.5;
const FALLS = 0.34;
const SINKS = 0.6;
const HOIST = 0.8;

export class Ripsaw implements Thing {
  readonly kind = "ripsaw";
  readonly behind = true as const;
  readonly leaves: Leaf[];
  readonly goes: number;
  readonly lap: number;
  side: Side;
  x: number;
  y: number;
  px: number;
  py: number;
  a = 0;
  way = 1;
  kick = 0;
  /** For each plank, seconds since its string was cut. */
  cut: number[];
  /** And how far down each of them is. */
  at: number[];

  constructor(
    private readonly g: Game,
    readonly plan: RipsawPlan
  ) {
    this.goes = Math.abs(plan.x1 - plan.x0) / (plan.pace ?? 300);
    this.lap = 2 * (this.goes + 2 * RISES + AWAY);
    this.side = plan.side;
    this.cut = plan.planks.map(() => 99);
    this.at = plan.planks.map(() => plan.hung);
    [this.x, this.y] = [this.px, this.py] = [plan.x0, plan.y + plan.under];
    this.leaves = plan.planks.map((x) => ({ ...slab("plank", "here", false, x, plan.hung, plan.w, LEDGE_H), side: "both", bare: true }));
    this.update(0, 0);
    for (const s of this.leaves) s.dx = 0;
  }

  update(dt: number, t: number): void {
    const { plan, goes, lap, g } = this;
    [this.px, this.py] = [this.x, this.y];
    const all = t + lap * (plan.from ?? 0);
    const half = lap / 2;
    const u = all % half;
    const back = Math.floor(all / half) % 2 === 1;
    const k = Math.min(1, Math.max(0, (u - RISES) / goes));
    const deep = u < RISES ? 1 - u / RISES : u < RISES + goes ? 0 : Math.min(1, (u - RISES - goes) / RISES);
    const side = back === (plan.side === "front") ? "back" : "front";
    if (side !== this.side) {
      this.side = side;
      this.px = NaN;
    }
    this.way = (back ? -1 : 1) * Math.sign(plan.x1 - plan.x0);
    this.x = plan.x0 + (plan.x1 - plan.x0) * (back ? 1 - k : k);
    this.y = plan.y + plan.under * deep * deep;
    if (Number.isNaN(this.px)) [this.px, this.py] = [this.x, this.y];
    this.a += this.way * 13 * dt;
    this.kick *= Math.exp(-5 * dt);
    const pace = Math.abs(plan.x1 - plan.x0) / goes;
    this.leaves.forEach((s, i) => {
      const at = (Math.abs(plan.planks[i] + plan.w / 2 - plan.x0) / pace) % goes;
      // When it last went by: this time, or the time before that.
      const mine = back ? goes - at : at;
      const since = u - RISES - mine;
      const c = since >= 0 ? since : u + half - RISES - (goes - mine);
      if (dt && this.cut[i] > c) this.falls(s);
      this.cut[i] = c;
      // Down; and there; and then the thorns have the best of it; and there is always another.
      const sunk = Math.max(0, c - plan.stays) / SINKS;
      const next = Math.min(1, Math.max(0, c - plan.stays - SINKS) / HOIST);
      const down = Math.min(1, c / FALLS) ** 2;
      const y = sunk < 1 ? plan.hung + (plan.lies - plan.hung) * down + 130 * sunk * sunk : plan.hung - 70 * (1 - next) ** 2;
      // The one that comes next isn't the one that you were standing on.
      if (sunk >= 1 && g.player.ground === s) g.player.ground = null;
      if (dt && c >= FALLS && c - dt < FALLS && this.near(s.x)) audio.inside.land(s.x - g.cam.x, 0.22);
      s.dipV += dt && c >= FALLS && c - dt < FALLS ? 120 : 0;
      this.at[i] = y;
      // While it is only hanging there it is no use to anybody, and nobody can get up on it.
      const there = c >= FALLS * 0.7 && sunk < 1;
      carry(s, plan.planks[i], there ? y : y - 9000);
    });
  }

  private near(x: number): boolean {
    const far = x - this.g.cam.x;
    return far > -80 && far < 1080;
  }

  private falls(s: Leaf): void {
    if (this.near(s.x)) audio.inside.snip(s.x - this.g.cam.x);
  }

  touch(b: Box, side: Side): Bite | null {
    return side === this.side && inBox(this.x, this.y, this.r * 0.88, b) ? this : null;
  }

  get r(): number {
    return this.plan.r;
  }

  inReach(b: Box, side: Side): boolean {
    return side === this.side && inBox(this.x, this.y, this.r + 4, b);
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    if (!this.inReach(b, side)) return null;
    this.kick = 1;
    return { x: this.x, y: this.y, give: 1, sound: "steel" };
  }

  /** For the bots. Which way it is going, and how many of them are down. */
  get stage(): string {
    return `${this.side[0]}${this.cut.filter((c) => c < this.plan.stays).length}`;
  }

  bounds(): Box {
    const { x0, x1, y, r, under, hung } = this.plan;
    return { x0: Math.min(x0, x1) - r - 20, x1: Math.max(x0, x1) + r + 20, y0: hung - 60, y1: y + under + r };
  }
}
