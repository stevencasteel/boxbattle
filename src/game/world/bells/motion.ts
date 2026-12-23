import { clamp } from "@/engine/math";
import type { Bell } from "./bell";
import { moveHat } from "./hat";
import { moveAlongRail } from "./road";
import { moveSwinging } from "./swinging";

/** One tick of a bell: coming and going, settling down after being struck, and hanging the way a bell hangs. */

/** `awake`: whatever it was waiting for has opened. `t` is the time by the clock everything in the world keeps. */
export function moveBell(b: Bell, awake: boolean, t: number, dt: number): void {
  const wasX = b.x;
  fade(b, dt);
  if (b.going) b.born -= dt * 2.6;
  else if (awake) b.born = Math.min(1, b.born + dt * (b.needs ? 3.4 : 1.8));
  if (b.rail) moveAlongRail(b, b.rail, dt);
  if (b.to) slide(b, b.to, dt);
  if (!b.to && b.raise !== b.raised) draw(b, dt);
  if (b.swing) moveSwinging(b, b.swing, t, dt);
  if (b.hat) moveHat(b, b.hat, dt);
  b.av += (b.letter ? -260 * b.a - 11 * b.av : -26 * b.a - 1.5 * b.av) * dt;
  b.a += b.av * dt;
  if (!b.letter) dangle(b, (b.x - wasX) / dt, dt);
  b.sqV += (-520 * b.sq - 16 * b.sqV) * dt;
  b.sq += b.sqV * dt;
}

/** Everything about having been struck wears off. */
function fade(b: Bell, dt: number): void {
  // It gives a little jump when it is ready again.
  if (b.rest > 0 && b.rest <= dt && b.restFull > 0.5) b.sqV -= 2.4;
  b.rest = Math.max(0, b.rest - dt);
  b.ring = Math.max(0, b.ring - dt * 1.8);
  b.refusing = Math.max(0, b.refusing - dt);
  b.glint = Math.max(0, b.glint - dt * 1.5);
}

/** Along to where it is wanted now. It swings behind its thread as it goes. */
function slide(b: Bell, to: [number, number], dt: number): void {
  const k = 1 - Math.exp(-6 * dt);
  const [dx, dy] = [to[0] - b.home.x, to[1] - b.home.y];
  b.home.x += dx * k;
  b.home.y += dy * k;
  [b.x, b.y] = [b.home.x, b.home.y];
  b.av += dx * k * 0.012;
  if (Math.abs(dx) + Math.abs(dy) >= 0.5) return;
  [b.x, b.y] = to;
  b.home = { x: b.x, y: b.y };
  b.to = null;
}

/** Up out of the way, or down again. */
function draw(b: Bell, dt: number): void {
  const left = b.raise - b.raised;
  const d = Math.abs(left) < 0.2 ? left : left * (1 - Math.exp(-7 * dt));
  b.raised += d;
  b.y -= d;
  b.home.y -= d;
}

/** Taken along at this speed, the thread goes, and then the bell, and then what is inside it. */
function dangle(b: Bell, speed: number, dt: number): void {
  const jerk = speed - b.pull;
  b.pull += jerk;
  b.tipV += (-64 * (b.tip - b.a * 2.2) - 4.2 * b.tipV) * dt - jerk * 0.011;
  b.tip = clamp(b.tip + b.tipV * dt, -0.7, 0.7);
  b.clapV += (-105 * (b.clap - b.tip) - 2.4 * b.clapV) * dt - b.tipV * 3 * dt;
  b.clap = clamp(b.clap + b.clapV * dt, b.tip - 0.75, b.tip + 0.75);
}
