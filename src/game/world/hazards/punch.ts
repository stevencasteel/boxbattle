import { audio } from "@/audio/audio";
import { overlap, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { SIZE } from "@/game/tuning";
import { pierce } from "../breaking";
import { PUNCH_TIME } from "../timing";
import { middle, slide, type Hazard, type Pt } from "./hazard";

/**
 * An office punch the size of a cupboard, on a rail over a floor of paper. It comes along after you, makes up
 * its mind, and stamps. You can't break that floor. It can.
 */
export interface PunchDef {
  kind: "punch";
  /** The middle of its rail, half the length of it, and the paper underneath. */
  x: number;
  y: number;
  reach: number;
  paper: number;
}

/** Half the width of the hole it makes. */
export const PUNCH_HALF = 60;

export class Punch implements Hazard {
  readonly span: Box;
  x: number;
  y: number;
  vx = 0;
  /** Looking for you; about to; down; on the way up again. */
  mode: "look" | "warn" | "down" | "up" = "look";
  t = 0;
  /** What it has cut out, on its way down. A picture only. */
  chad: { x: number; y: number; vy: number; a: number } | null = null;

  constructor(
    private readonly g: Game,
    readonly def: PunchDef,
    dx: number,
    dy: number
  ) {
    this.x = def.x + dx;
    this.y = def.y + dy;
    this.span = { x0: this.x - def.reach - 90, x1: this.x + def.reach + 90, y0: this.y, y1: def.paper + dy };
  }

  /** How far down the die is, 0 to 1. */
  get drop(): number {
    if (this.mode === "down") return Math.min(1, this.t / PUNCH_TIME.down) ** 2;
    return this.mode === "up" ? 1 - Math.min(1, this.t / PUNCH_TIME.up) ** 0.7 : 0;
  }

  update(dt: number): void {
    const { g, span } = this;
    const { player: p } = g;
    this.t += dt;
    if (this.chad) {
      this.chad.vy += 1500 * dt;
      this.chad.y += this.chad.vy * dt;
      this.chad.a += 5 * dt;
      if (this.chad.y > this.span.y1 + SIZE) this.chad = null;
    }
    // It isn't interested in anybody on another floor.
    const here = !p.dead && p.y > span.y0 && p.y < span.y1;
    if (this.mode === "look") {
      const to = here ? Math.max(span.x0 + 90, Math.min(span.x1 - 90, p.x)) : this.x;
      this.vx += ((to - this.x) * 34 - this.vx * 9) * dt;
      this.vx = Math.max(-420, Math.min(420, this.vx));
      this.x += this.vx * dt;
      // Not until they have landed.
      if (!here || (this.t < 0.1 && !p.ground)) this.t = 0;
      else if (this.t > PUNCH_TIME.look && Math.abs(to - this.x) < 46) {
        this.next("warn");
        audio.king.lock();
      }
      return;
    }
    if (this.mode === "warn") {
      this.vx = 0;
      if (this.t < PUNCH_TIME.warn) return;
      this.next("down");
      return;
    }
    if (this.mode === "down" && this.t >= PUNCH_TIME.down && this.t - dt < PUNCH_TIME.down) this.stamp();
    if (this.mode === "down" && this.t > PUNCH_TIME.stay) this.next("up");
    else if (this.mode === "up" && this.t > PUNCH_TIME.up) this.next("look");
  }

  private next(mode: Punch["mode"]): void {
    this.mode = mode;
    this.t = 0;
  }

  private stamp(): void {
    const { g, x, span } = this;
    const y = span.y1;
    audio.paper.punch(x - g.cam.x);
    g.fx.shake(11, 0, 1);
    g.clock.freeze(0.05);
    g.wind.push(x, y, 0, 900, 300);
    if (!pierce(g, x, y, PUNCH_HALF)) return;
    this.chad = { x, y: y + 14, vy: 60, a: 0 };
    for (const d of [-1, 1]) g.fx.burst(x + d * PUNCH_HALF, y, 7, g.backdrop.theme.text, 360, -Math.PI / 2 + d * 0.7, 0.5);
  }

  /** The part of it that comes down. */
  private get die(): Box {
    const y = this.span.y0 + 100 + (this.span.y1 - this.span.y0 - 100) * this.drop;
    return { x0: this.x - PUNCH_HALF + 6, x1: this.x + PUNCH_HALF - 6, y0: this.span.y0, y1: y };
  }

  touch(b: Box): Pt | null {
    if (this.mode !== "down" || !overlap(b, this.die)) return null;
    return { x: this.x, y: b.y0 - 40 };
  }

  meets(b: Box, dir: Dir): Pt | null {
    return dir === "side" && this.drop > 0.3 && overlap(b, this.die) ? { x: this.x, y: middle(b).y } : null;
  }

  struck(): void {}

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    slide(this.span, dx, dy);
  }
}
