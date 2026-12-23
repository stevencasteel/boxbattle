import { TAU } from "@/engine/math";

/** Saws: they go back and forth on a rail for ever, and never break. You can bounce on one, but you can't touch it. */

export interface SawDef {
  /** The middle of its rail, */
  x: number;
  y: number;
  /** how big it is, */
  r: number;
  /** and half the length of the rail, along and down. */
  ax?: number;
  ay?: number;
  /** Seconds there and back, from timing.ts; and how far through that it begins, in laps. */
  lap: number;
  from?: number;
}

export interface Saw {
  def: SawDef;
  /** How far everything has been moved over since, for each corner is put back where the last one was. */
  ox: number;
  oy: number;
  x: number;
  y: number;
  px: number;
  py: number;
  r: number;
  /** How far round it has turned. */
  a: number;
  /** Kicked by being struck: 1, and dying away. */
  kick: number;
}

export function makeSaw(def: SawDef): Saw {
  const s: Saw = { def, ox: 0, oy: 0, x: 0, y: 0, px: 0, py: 0, r: def.r, a: 0, kick: 0 };
  putSaw(s, 0);
  [s.px, s.py] = [s.x, s.y];
  return s;
}

/** Where it is, `t` seconds in. */
function putSaw(s: Saw, t: number): void {
  const { x, y, ax = 0, ay = 0, lap, from = 0 } = s.def;
  const out = Math.sin(TAU * (from + t / lap));
  s.x = x + out * ax + s.ox;
  s.y = y + out * ay + s.oy;
}

export function moveSaw(s: Saw, t: number, dt: number): void {
  [s.px, s.py] = [s.x, s.y];
  putSaw(s, t);
  s.kick *= Math.exp(-3 * dt);
  s.a += (7 + s.kick * 22) * dt;
}

export function shiftSaw(s: Saw, dx: number, dy: number): void {
  s.ox += dx;
  s.oy += dy;
  s.x += dx;
  s.y += dy;
  s.px += dx;
  s.py += dy;
}
