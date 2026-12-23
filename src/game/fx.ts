import { TAU } from "@/engine/math";
import { save } from "./save";
import type { RGB } from "./palette";

/** Debris is always slivers and shards. Nothing but the player is ever a square. */
export interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  len: number;
  wide: number;
  g: number;
  life: number;
  max: number;
  color: RGB;
}

export interface Ring {
  x: number;
  y: number;
  r: number;
  to: number;
  width: number;
  life: number;
  max: number;
  color: RGB;
}

/** A solid smear between where a dash began and where the body is now. */
export interface Streak {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  life: number;
  color: RGB;
}

/** A note in the air: from what was struck to the pipe it lights, or from a pipe to the king. */
export interface Flyer {
  x: number;
  y: number;
  sx: number;
  sy: number;
  t: number;
  delay: number;
  bend: number;
  /** The pipe it is going to, or null for the king. */
  lane: number | null;
  /** It is going to his plate instead, to knock it off. */
  hits?: boolean;
}

/** Where the body was, a moment ago, mid-dash. */
export interface Ghost {
  x: number;
  y: number;
  sx: number;
  sy: number;
  life: number;
}

/** A torn bit of paper, which falls the way paper does. */
export interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  size: number;
  /** Which side of it you can see, and how quickly that is changing. */
  turn: number;
  turnV: number;
  life: number;
  color: RGB;
}

/** A ring of it, torn, going outwards. */
export interface Shock {
  x: number;
  y: number;
  from: number;
  to: number;
  t: number;
  seed: number;
}

const MAX_SHARDS = 260;

export class Fx {
  shards: Shard[] = [];
  rings: Ring[] = [];
  streaks: Streak[] = [];
  flyers: Flyer[] = [];
  ghosts: Ghost[] = [];
  scraps: Scrap[] = [];
  shocks: Shock[] = [];
  flash = 0;
  shakeX = 0;
  shakeY = 0;
  private amp = 0;
  private dirX = 0;
  private dirY = 0;
  private phase = 0;

  clear(): void {
    this.shards.length =
      this.rings.length =
      this.streaks.length =
      this.flyers.length =
      this.ghosts.length =
      this.scraps.length =
      this.shocks.length =
        0;
    this.amp = this.flash = this.shakeX = this.shakeY = 0;
  }

  /** `dir` null scatters evenly; otherwise shards spray in a cone around it. */
  burst(x: number, y: number, n: number, color: RGB, speed: number, dir: number | null = null, spread = 0.7, g = 900): void {
    for (let i = 0; i < n && this.shards.length < MAX_SHARDS; i++) {
      const a = dir === null ? (i / n) * TAU + Math.random() * 0.6 : dir + (Math.random() - 0.5) * 2 * spread;
      const v = speed * (0.35 + Math.random() * 0.75);
      const max = 0.25 + Math.random() * 0.35;
      this.shards.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        a,
        va: (Math.random() - 0.5) * 14,
        len: 8 + Math.random() * 14,
        wide: 3 + Math.random() * 5,
        g,
        life: max,
        max,
        color,
      });
    }
  }

  ring(x: number, y: number, from: number, to: number, color: RGB, width = 6, max = 0.35): void {
    if (this.rings.length < 24) this.rings.push({ x, y, r: from, to, width, life: max, max, color });
  }

  /** Directional when given a direction: the frame lurches along the blow instead of wobbling. */
  /** One large piece of something, tumbling away. */
  chunk(x: number, y: number, a: number, v: number, len: number, wide: number, color: RGB): void {
    this.shards.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 160,
      a,
      va: (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 7),
      len,
      wide,
      g: 1100,
      life: 0.8,
      max: 0.8,
      color,
    });
  }

  scrap(x: number, y: number, a: number, v: number, size: number, color: RGB): void {
    if (this.scraps.length > 90) return;
    const r = () => Math.random() - 0.5;
    this.scraps.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      a: r() * 6,
      va: r() * 9,
      size,
      turn: r() * 6,
      turnV: 6 + r() * 8,
      life: 1.1 + Math.random() * 0.6,
      color,
    });
  }

  shock(x: number, y: number, from: number, to: number): void {
    this.shocks.push({ x, y, from, to, t: 0, seed: Math.random() * 90 });
  }

  shake(amp: number, dx = 0, dy = 0): void {
    if (!save.shake || amp < this.amp) return;
    this.amp = Math.min(16, amp);
    this.dirX = dx;
    this.dirY = dy;
    this.phase = 0;
  }

  update(dt: number): void {
    for (const s of this.shards) {
      s.vy += s.g * dt;
      s.vx *= 1 - 1.6 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += s.va * dt;
      s.life -= dt;
    }
    this.shards = this.shards.filter((s) => s.life > 0);
    for (const s of this.scraps) {
      // Thrown, and then it is only paper.
      const k = Math.exp(-4.2 * dt);
      s.vx = s.vx * k + Math.cos(s.turn) * 260 * dt;
      s.vy = s.vy * k + 520 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.a += s.va * dt;
      s.turn += s.turnV * dt;
      s.life -= dt;
    }
    this.scraps = this.scraps.filter((s) => s.life > 0);
    for (const s of this.shocks) s.t += dt / 0.5;
    this.shocks = this.shocks.filter((s) => s.t < 1);
    for (const r of this.rings) {
      r.r += (r.to - r.r) * (1 - Math.exp(-9 * dt));
      r.life -= dt;
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const s of this.streaks) s.life -= dt / 0.14;
    this.streaks = this.streaks.filter((s) => s.life > 0);
    for (const s of this.ghosts) s.life -= dt / 0.2;
    this.ghosts = this.ghosts.filter((s) => s.life > 0);
    this.flash = Math.max(0, this.flash - dt * 6);
  }

  /** Shake settles in real time, so it is still moving while hit-stop holds the world. */
  settle(dt: number): void {
    this.phase += dt * 60;
    this.amp *= Math.exp(-11 * dt);
    if (this.amp < 0.3) {
      this.amp = this.shakeX = this.shakeY = 0;
      return;
    }
    if (this.dirX || this.dirY) {
      const k = Math.cos(this.phase * 0.9) * this.amp;
      this.shakeX = this.dirX * k;
      this.shakeY = this.dirY * k;
    } else {
      this.shakeX = Math.sin(this.phase * 1.9) * this.amp;
      this.shakeY = Math.cos(this.phase * 2.3) * this.amp;
    }
  }
}
