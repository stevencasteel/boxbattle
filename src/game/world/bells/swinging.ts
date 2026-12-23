import { TAU } from "@/engine/math";
import type { Kind } from "../wards";
import type { Bell } from "./bell";

/** Bells that swing on their thread, or go round and round. */

export interface Swing {
  /** How far each way, along; and up and down, if it goes round. */
  rx: number;
  ry: number;
  /** Seconds there and back, or round. */
  lap: number;
  /** How far through that it is, in laps. */
  phase: number;
  /** How much wider than `rx` it is swinging: -1 is not at all. */
  wide: number;
  /** And how much of that is still on its way, from having been struck. */
  push: number;
}

/** It gets going once it is there. */
export const swingOf = ([rx, ry, lap, phase]: NonNullable<Kind["sway"]>): Swing => ({ rx, ry, lap, phase, wide: -1, push: 0 });

export function moveSwinging(b: Bell, s: Swing, dt: number): void {
  if (b.to || b.born < 1) s.wide = -1;
  else {
    s.wide += (s.push - s.wide) * (1 - Math.exp(-2.2 * dt));
    s.push *= Math.exp(-0.5 * dt);
    s.phase += dt / s.lap;
  }
  const a = s.phase * TAU;
  const far = 1 + s.wide;
  b.x = b.home.x + Math.sin(a) * s.rx * far;
  // Going round, or only up a little at either end, as anything on a thread does.
  b.y = b.home.y + (s.ry ? Math.cos(a) * s.ry * far : -((Math.sin(a) * s.rx * far) ** 2) / (2 * (b.home.y - b.hook)));
}
