import { T } from "@/game/tuning";
import type { Bell } from "./bell";

/** A folded paper hat. Down on its bell, or off it and on its way up its own thread. What knocks it off is in bells/bell.ts. */
export interface Hat {
  on: boolean;
  /** How much of the way down on to the bell it has come. */
  down: number;
  sq: number;
  sqV: number;
  a: number;
  av: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since it came off. */
  t: number;
}

export const hatOn = (): Hat => ({ on: true, down: 0, sq: 0, sqV: 0, a: 0, av: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0 });

export function moveHat(b: Bell, h: Hat, dt: number): void {
  h.sqV += (-330 * h.sq - 13 * h.sqV) * dt;
  h.sq += h.sqV * dt;
  if (h.on) {
    if (b.born > 0.5) h.down = Math.min(1, h.down + dt * 2.2);
    h.av += (-170 * h.a - 9 * h.av) * dt;
  } else {
    // Its thread takes it up, once it has had its moment.
    h.t += dt;
    h.vy += (h.t < 0.28 ? 900 : -3400) * dt;
    h.vx *= Math.exp(-1.6 * dt);
    h.x += h.vx * dt;
    h.y += h.vy * dt;
    if (h.y < T - 60) b.hat = null;
  }
  h.a += h.av * dt;
}
