import type { Game } from "@/game/game";
import type { RGB } from "@/game/palette";
import { audio } from "@/audio/audio";
import { FLOOR, PLAYER } from "@/game/tuning";

/**
 * Six squares, laid out as a cross and folded up. This is only how far along that is, and who is in it: the
 * order of things is in scenes/afterwards.ts.
 */

/** One of the six, on its way to its place, and then opening out flat. */
export interface Sheet {
  from: [number, number];
  /** Seconds since it set off; less than nothing until then. */
  t: number;
}

/** Somebody in it. */
export interface Guest {
  in: boolean;
  /** Along from the middle, and how far their head is above the rim: 0 not at all, 1 enough to see out. */
  x: number;
  to: number;
  up: number;
  want: number;
  v: number;
  lookX: number;
  lookY: number;
  blink: number;
}

/** Seconds in the air, and then seconds opening out. */
export const FLIGHT = 0.6;
export const OPENING = 0.5;
/** Bottom, left, right, back, front, lid. */
export const SIDES = 6;

const guest = (x: number): Guest => ({ in: false, x, to: x, up: 0, want: 0, v: 0, lookX: 0, lookY: 0, blink: 1 });

export class Carton {
  here = false;
  x = 330;
  size = 94;
  sheets: Sheet[] = [];
  /** How far up each side is, 0 to 1, where it is going, and its spring. */
  readonly up = [1, 1, 1, 1, 1, 1];
  readonly to = [1, 1, 1, 1, 1, 1];
  private readonly v = [0, 0, 0, 0, 0, 0];
  /** How shut the lid would be, with nobody in the way of it. */
  cover = 1;
  /** How far down it goes: 0 is as far as it looks, and 1 is a good deal farther than that. */
  deep = 0;
  /** Made of you, and not of paper; and how wide awake it is. */
  yours = false;
  awake = 0;
  /** Or of something else, if it isn't the usual. */
  card: RGB | null = null;
  /** Squashed by whoever has just landed in it, or on the floor beside it. */
  sq = 0;
  sqV = 0;
  /** Was somebody standing on the floor, last tick? */
  private stood = true;
  him = guest(-21);
  you = guest(21);

  constructor(private readonly g: Game) {}

  /** Off the thread, one after another, to wherever each of them belongs. */
  lay(from: readonly [number, number][]): void {
    this.here = true;
    this.x = 330;
    this.size = 94;
    this.sheets = from.map(([x, y], i) => ({ from: [x, y], t: -i * 0.16 }));
    this.up.fill(0);
    this.to.fill(0);
    this.cover = 0;
    this.v.fill(0);
    this.him = guest(0);
    this.you = guest(21);
  }

  /** Already made. On the title, with nobody in it that you can see; or after everything, with both of you. */
  stand(x: number, size: number, guests: boolean): void {
    this.here = true;
    this.x = x;
    this.size = size;
    this.sheets = [];
    for (const a of [this.up, this.to]) a.fill(1);
    this.v.fill(0);
    this.him = guest(-21);
    this.you = guest(21);
    if (guests) for (const q of [this.him, this.you]) Object.assign(q, { in: true, up: 1, want: 1 });
    this.cover = 1;
    this.deep = 0;
  }

  /** Every sheet flat on the ground. */
  get laid(): boolean {
    return this.sheets.every((s) => s.t > FLIGHT + OPENING);
  }

  /** Somebody has dropped in. */
  receive(q: Guest): void {
    q.in = true;
    q.up = 1.4;
    q.v = -9;
    this.jog(5);
  }

  jog(v: number): void {
    this.sqV += v;
    this.v[5] -= v * 0.5;
  }

  /** Where somebody has to get to, to be in it. */
  get mouth(): [number, number] {
    return [this.x, FLOOR - this.size * 1.1];
  }

  update(dt: number): void {
    if (!this.here) return;
    const { g } = this;
    // The lid isn't stuck down.
    const down = !!g.player.ground;
    if (g.scene === "title" && down && !this.stood && Math.abs(g.player.x - this.x) < 300) this.jog(3);
    this.stood = down;
    for (const [i, s] of this.sheets.entries()) {
      const was = s.t;
      s.t += dt;
      if (was < FLIGHT && s.t >= FLIGHT) {
        audio.paper.unfold(i, this.x);
        g.wind.push(this.x, FLOOR - 30, 160, -60, 160);
      }
    }
    for (let i = 0; i < SIDES; i++) {
      this.v[i] += ((this.to[i] - this.up[i]) * 240 - this.v[i] * 17) * dt;
      this.up[i] += this.v[i] * dt;
      // Card doesn't go through card.
      if (this.up[i] > 1.04) [this.up[i], this.v[i]] = [1.04, this.v[i] * -0.3];
    }
    this.sqV += (-300 * this.sq - 13 * this.sqV) * dt;
    this.sq += this.sqV * dt;
    // The lid is only resting on whoever has their head up.
    const heads = [this.him, this.you].map((q) => (q.in ? q.up : 0));
    this.to[5] = Math.min(this.cover, 1 - 0.4 * Math.max(0, ...heads));
    if (g.scene === "done" && !this.you.in) {
      // He watches what you get up to.
      const [dx, dy] = [g.player.x - this.x, g.player.y - this.mouth[1]];
      const d = Math.hypot(dx, dy) || 1;
      this.him.lookX += (dx / d - this.him.lookX) * 0.15;
      this.him.lookY += (dy / d - this.him.lookY) * 0.15;
    }
    for (const q of [this.him, this.you]) {
      q.v += ((q.want - q.up) * 190 - q.v * 15) * dt;
      q.up += q.v * dt;
      q.x += (q.to - q.x) * (1 - Math.exp(-9 * dt));
      q.blink -= dt;
      if (q.blink < -0.12) q.blink = 1.6 + Math.random() * 3;
    }
  }
}

/** You have thought of something else to do. He will keep your place. */
export function climbOut(g: Game): void {
  const { player: p } = g;
  const { carton } = g.companions;
  carton.you.in = false;
  carton.him.to = 0;
  carton.jog(-3);
  p.place(...carton.mouth);
  p.vy = -PLAYER.jump * 0.8;
  p.vx = 260 * (p.face = g.input.x || 1);
  p.pose.squash(0.75, 1.3);
  audio.player.jump(false);
  g.dust(carton.x, FLOOR - 90, 4);
}
