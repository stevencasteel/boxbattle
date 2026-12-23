import { wander } from "@/engine/noise";

/**
 * The draught. There is always a little, and anything big that goes by, lands or is struck pushes some of it
 * about. Everything that hangs asks here, so that it all leans the same way at the same time.
 */
interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  t: number;
}

/** Seconds one takes to die away. */
const LIFE = 0.9;
/** How fast one gets about, so that whatever is farther off hears of it later. */
const SPREAD = 2600;

export class Wind {
  private puffs: Puff[] = [];
  private time = 0;

  /** Something went by at (x, y), going this way. World units; a dash is about 1100. */
  push(x: number, y: number, vx: number, vy: number, r = 220): void {
    if (this.puffs.length > 24) this.puffs.shift();
    this.puffs.push({ x, y, vx, vy, r, t: 0 });
  }

  update(dt: number): void {
    this.time += dt;
    for (const p of this.puffs) {
      p.t += dt;
      p.x += p.vx * 0.25 * dt;
      p.y += p.vy * 0.25 * dt;
    }
    this.puffs = this.puffs.filter((p) => p.t < LIFE + p.r / SPREAD);
  }

  /** Which way it is blowing here, as an acceleration. Still air is within about 60 of nothing. */
  at(x: number, y: number): [number, number] {
    let ax = (wander(this.time * 0.5 + x * 0.0016) + wander(this.time * 1.3 + y * 0.002 + 40) * 0.4) * 60;
    let ay = wander(this.time * 0.7 + x * 0.002 + 90) * 16;
    for (const p of this.puffs) {
      const d = Math.hypot(x - p.x, y - p.y) / p.r;
      const t = p.t - (d * p.r) / SPREAD;
      if (d > 1 || t < 0 || t > LIFE) continue;
      const k = (1 - d) * (1 - t / LIFE) * 2.2;
      ax += p.vx * k;
      ay += p.vy * k;
    }
    return [ax, ay];
  }

  shift(dx: number, dy: number): void {
    for (const p of this.puffs) {
      p.x += dx;
      p.y += dy;
    }
  }

  clear(): void {
    this.puffs.length = 0;
  }
}
