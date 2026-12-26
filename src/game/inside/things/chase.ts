import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import type { Game } from "@/game/game";
import { CELL } from "@/game/tuning";
import { slab } from "@/game/world/ground";
import type { PunchPose } from "../bosses/poses";
import type { Leaf } from "../room";
import type { Side } from "../side";
import { smooth } from "../bosses/moves";
import { guest, settle } from "./guest";
import type { Bite, Met, Thing } from "./thing";

/**
 * He is behind you, and he is eating the floor: all of it, on whichever side you are on, as far as where he is. He keeps up, but
 * only just, and if he is nearly there he has something in his teeth. At the end there is nowhere to go; so he jumps, and that is both
 * sides of it, and you are both on your way down.
 */
export interface ChasePlan {
  /** The floor: how far it goes, the top of it, and how high the way along it is. */
  x0: number;
  x1: number;
  y: number;
  high: number;
  /** Where the last of it begins: that much of it goes all at once. */
  last: number;
  /** He comes when you are past here. */
  past: number;
  /** Where he has been already: from here to there, on that side. */
  eaten?: readonly (readonly [number, number, Side])[];
}

const TILE = CELL * 2;
/** How much of him there is in front of the middle of him. */
const SNOUT = 96;
const [SLOW, FAST] = [185, 385];
/** He would like to be about this far behind: nearer, and he has trodden on his own foot; farther, and he puts his back into it. */
const [NEAR, FAR] = [150, 270];
/** How far behind you he comes down. */
const DROPS = 260;
/** Seconds that it takes him to see where you have gone. */
const LATE = 0.55;

export class Chase implements Thing {
  readonly kind = "chase";
  readonly side = "both" as const;
  readonly leaves: Leaf[];
  readonly him: PunchPose = guest();
  /** 0 is nobody; then he drops in, runs, jumps, and has gone. */
  part = 0;
  /** Seconds of that. */
  t = 0;
  x: number;
  y: number;
  /** Which side he is on, and how long you have been on the other. */
  on: Side = "front";
  lost = 0;
  /** Where he jumped from, at the end. */
  private sprang = 0;
  /** How far along his hop. */
  hop = 0;

  constructor(
    private readonly g: Game,
    readonly plan: ChasePlan
  ) {
    const { x0, x1, y, last, eaten = [] } = plan;
    this.x = x0 - 60;
    this.y = y - plan.high - 200;
    this.leaves = [];
    for (let x = x0; x < x1; ) {
      const w = x >= last ? x1 - last : TILE;
      for (const side of ["front", "back"] as const) {
        if (eaten.some(([a, b, s]) => s === side && x >= a && x < b)) continue;
        this.leaves.push({ ...slab("floor", "here", true, x, y, w, CELL), side });
      }
      x += w;
    }
  }

  update(dt: number): void {
    const { plan, g, him } = this;
    const { player: p, inside } = g;
    this.t += dt;
    if (this.part === 0) {
      him.gone = 1;
      if (p.dead || p.x < plan.past || p.x > plan.past + 300 || p.y < plan.y - plan.high) return;
      this.to(1);
      him.gone = 0;
      this.on = inside.page.side;
      this.x = Math.max(plan.x0 - 40, p.x - DROPS);
      audio.inside.punchChomp(this.x - g.cam.x, 0.5);
    }
    const stands = plan.y - 92;
    him.face = 1;
    if (this.part === 1) {
      // Down behind you, tooth first.
      const k = Math.min(1, this.t / 0.34);
      this.y = plan.y - plan.high - 120 + (plan.high + 28) * k * k;
      settle(him, dt, 1.2, 0, 0.1);
      if (k === 1 && this.t - dt < 0.34) this.stamp(1);
      if (this.t > 0.6) this.to(2);
    } else if (this.part === 2) this.run(dt, stands);
    else if (this.part === 3) this.last(dt, stands);
    else if (this.part === 4) {
      this.y += 900 * dt * Math.min(1, this.t * 3);
      settle(him, dt, 0.3, 0.6, -0.3);
      if (this.t > 1.2) him.gone = 1;
    }
    him.side = this.part >= 3 ? "both" : this.on;
    [him.x, him.y] = [this.x, this.y];
    const d = Math.hypot(p.x - this.x, p.y - this.y) || 1;
    [him.lookX, him.lookY] = [(p.x - this.x) / d, (p.y - this.y) / d];
  }

  private to(part: number): void {
    this.part = part;
    this.t = 0;
  }

  private run(dt: number, stands: number): void {
    const { plan, g, him } = this;
    const { player: p, inside } = g;
    // Through after you, when he has noticed.
    this.lost = inside.page.side === this.on ? 0 : this.lost + dt;
    // Or before that, if there is nothing on his side to go along on.
    const bare = this.holed(this.x + 60, this.on);
    if (this.lost > LATE || (bare && this.lost > 0)) {
      this.on = inside.page.side;
      this.lost = 0;
      audio.inside.through(this.on === "back");
    }
    const far = p.x - this.x;
    const pace = far > FAR ? FAST + (far - FAR) * 1.6 : far < NEAR ? SLOW : SLOW + ((far - NEAR) / (FAR - NEAR)) * (FAST - SLOW);
    this.x = Math.min(plan.last - 150, this.x + pace * dt);
    const was = this.hop;
    this.hop += dt * 3.1;
    const u = this.hop % 1;
    this.y = stands - Math.sin(u * Math.PI) * 46;
    settle(him, dt, u < 0.6 ? 1.3 : 0.25, 0, u < 0.5 ? -0.12 : 0.1);
    if (Math.floor(was) !== Math.floor(this.hop)) this.stamp(0.45);
    this.eat(this.x + 20, this.on);
    // You are on the last of it. He needn't come any nearer than this.
    if (p.x > plan.last + 60 && p.ground) this.to(3);
  }

  /** The last of it. */
  private last(dt: number, stands: number): void {
    const { plan, him, g } = this;
    const mid = (plan.last + plan.x1) / 2;
    const k = Math.min(1, this.t / 0.62);
    if (this.t - dt <= 0) this.sprang = this.x;
    // From wherever he was, a little way over from you.
    this.x = this.sprang + (mid - 44 - this.sprang) * smooth(k);
    const crouch = Math.min(1, this.t / 0.25);
    this.y = this.t < 0.25 ? stands + 12 * crouch : stands - Math.sin(((this.t - 0.25) / 0.37) * Math.PI) * 60 + 50 * k;
    settle(him, dt, 1, 2.2, 0.7);
    him.drill = k;
    if (k < 1) return;
    this.stamp(1);
    for (const s of this.leaves) this.gone(s);
    g.inside.page.refresh();
    if (g.player.ground && this.leaves.includes(g.player.ground as Leaf)) g.player.ground = null;
    this.to(4);
  }

  /** Is there none of that side of it here, because he has had it? */
  private holed(x: number, side: Side): boolean {
    return !!this.plan.eaten?.some(([a, b, s]) => s === side && x > a && x < b);
  }

  /** What there was here, on that side. */
  private eat(x: number, side: Side): void {
    for (const s of this.leaves) {
      if (s.y !== this.plan.y || s.side !== side || s.x + s.w > x || s.x >= this.plan.last) continue;
      this.gone(s);
      this.him.fed = Math.min(1, this.him.fed + 0.05);
    }
  }

  private gone(s: Leaf): void {
    const { g } = this;
    if (s.y !== this.plan.y) return;
    if (s.side === g.inside.page.side)
      for (let k = 0; k < 4; k++) g.fx.scrap(s.x + s.w / 2, s.y + 10, -Math.PI / 2 + (k - 1.5) * 0.4, 460, 16, g.backdrop.theme.slab);
    s.y -= 9000;
    s.ty = s.y;
  }

  private stamp(hard: number): void {
    const { g } = this;
    [this.him.sx, this.him.sy] = [1 + 0.25 * hard, 1 - 0.22 * hard];
    g.fx.shake(10 * hard, 0, 1);
    audio.inside.land(this.x - g.cam.x, hard * 0.8);
    g.dust(this.x + 40, this.plan.y, Math.round(5 * hard));
  }

  /** All of the front of him, as he comes. */
  touch(b: Box, side: Side): Bite | null {
    if (this.part !== 2 || side !== this.on) return null;
    const x = this.x + SNOUT - 40;
    return b.x1 > this.x - 40 && b.x0 < x && b.y1 > this.y - 70 && b.y0 < this.y + 92 ? { x: this.x, y: this.y } : null;
  }

  inReach(b: Box, side: Side): boolean {
    return this.part === 2 && side === this.on && b.x1 > this.x - 80 && b.x0 < this.x + SNOUT && b.y1 > this.y - 90 && b.y0 < this.y + 92;
  }

  strike(b: Box, _: Dir, side: Side): Met | null {
    if (!this.inReach(b, side)) return null;
    this.x -= 26;
    [this.him.sx, this.him.sy] = [0.86, 1.1];
    return { x: this.x + SNOUT - 20, y: this.y, give: 1, sound: "steel" };
  }

  get stage(): string {
    return `${this.part}${this.on[0]}`;
  }

  rewind(): void {
    this.part = this.t = this.lost = this.hop = 0;
    this.on = "front";
    this.him.gone = 1;
    this.him.drill = this.him.foot = 0;
    this.him.fed = 0.3;
    this.x = this.plan.x0 - 60;
    this.y = this.plan.y - this.plan.high - 200;
    for (const s of this.leaves) if (s.y < -2000) s.ty = s.y += 9000;
  }

  bounds(): Box {
    const { x0, x1, y, high } = this.plan;
    return { x0: x0 - 260, x1: x1 + 200, y0: y - high - 260, y1: y + 900 };
  }
}
