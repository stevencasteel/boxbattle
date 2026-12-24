import { TAU } from "@/engine/math";
import type { Minion } from "@/game/court/minions/minion";
import type { MinionKind } from "@/game/court/minions/minions";
import type { Game } from "@/game/game";
import { L, R, SPIKE_Y } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import type { Seat } from "./seats";

/** One little square that he had folded into something, and how it gets about. What it does with itself is in freed.ts. */

/** What one of them is up to. */
export type Doing = "opening" | "dazed" | "off" | "sitting" | "leaving" | "walking";

/** One leap, from there to here: how high, how far through it is, and how many seconds it takes. */
interface Leap {
  x: number;
  y: number;
  tx: number;
  ty: number;
  up: number;
  t: number;
  long: number;
}

export interface Little {
  /** What he had made of it, and exactly how it was when it was struck. */
  kind: MinionKind;
  was: Minion | null;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  /** And for how many seconds it has been. */
  doing: Doing;
  t: number;
  /** Squash (positive is flat and wide), on a spring. */
  sq: number;
  sqV: number;
  /** How far over it is, and how much farther for joy. */
  a: number;
  turn: number;
  /** Where its eyes are, and how open. */
  lookX: number;
  lookY: number;
  open: number;
  leap: Leap | null;
  /** The bell it is on its way to, and where it means to watch from after that. */
  bell: Bell | null;
  seat: Seat | null;
  /** Seconds until it jumps for joy, and how many more times it will. */
  wait: number;
  joy: number;
  /** Which of those walking home it is, and for the last of them how far it has dropped back. */
  place: number;
}

/** Half of how big it is, once it is flat. */
export const HALF = 12.5;

export const little = (kind: MinionKind, was: Minion | null, x: number, y: number): Little => ({
  kind,
  was,
  x,
  y,
  px: x,
  py: y,
  vx: 0,
  vy: 0,
  doing: "opening",
  t: 0,
  sq: 0,
  sqV: 0,
  a: 0,
  turn: 0,
  lookX: 0,
  lookY: 0,
  open: 1,
  leap: null,
  bell: null,
  seat: null,
  wait: 0,
  joy: 0,
  place: 0,
});

/** Down a little, and away. */
export function spring(k: Little, tx: number, ty: number, up = 70, long = 0): void {
  const d = Math.hypot(tx - k.x, ty - k.y);
  k.leap = { x: k.x, y: k.y, tx, ty, up: up + Math.max(0, k.y - ty) * 0.1, t: 0, long: long || 0.3 + Math.min(0.55, d / 900) };
  k.sqV -= 5;
}

/** A tick of that, if it is in the middle of one. Whether it has come down. */
export function stepLeap(k: Little, dt: number): boolean {
  const l = k.leap;
  if (!l) return true;
  l.t = Math.min(1, l.t + dt / l.long);
  k.x = l.x + (l.tx - l.x) * l.t;
  k.y = l.y + (l.ty - l.y) * l.t - Math.sin(l.t * Math.PI) * l.up;
  const way = Math.sign(l.tx - l.x);
  // Far enough up for it, it can't resist.
  k.a = l.up > 60 ? way * TAU * l.t ** 1.4 : way * 0.16 * Math.sin(l.t * Math.PI);
  if (l.t < 1) return false;
  k.leap = null;
  k.a = 0;
  k.sqV = 7;
  return true;
}

/** Paper, coming down. From side to side, and not in any hurry, until there is something under it. */
export function float(g: Game, k: Little, dt: number): void {
  k.vy += (46 - k.vy) * Math.min(1, 3.4 * dt);
  k.vx += (Math.sin(k.t * 4.2) * 34 - k.vx) * Math.min(1, 3 * dt);
  k.x = Math.max(L + 20, Math.min(R - 20, k.x + k.vx * dt));
  k.y += k.vy * dt;
  const s = g.arena.slabs.find((q) => q.of === "here" && k.x > q.x && k.x < q.x + q.w && k.y + HALF > q.y && k.py + HALF <= q.y + 12);
  if (s) {
    if (k.vy > 20) k.sqV += 4;
    k.y = s.y - HALF;
    k.vx = k.vy = 0;
  }
  k.y = Math.min(k.y, SPIKE_Y - 60);
}
