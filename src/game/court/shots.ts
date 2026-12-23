import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import { FLOOR, L, R, SUN, T } from "@/game/tuning";

/**
 * orb:   flies straight.
 * wave:  runs along the ground from a slam, and ends where the ground does.
 * point: one of the king's own points. It goes out, it comes home, and it can be sent home early.
 *        Or he drops it from the ceiling and it sticks in the floor, or in the thorns. Then he has no hold on it: it has gone
 *        pale, it can't hurt, and it is a step, and a strike sends it back to him.
 *        On the way down he has let go of them, and they hang where he left them.
 */
export interface Shot {
  kind: "orb" | "wave" | "point";
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  age: number;
  alive: boolean;
  /** Which of his points this is. */
  index: number;
  mode: "out" | "orbit" | "home" | "struck" | "loose" | "hang" | "drop" | "stuck";
  /** For one that hangs, how long before it drops. */
  wait: number;
}

/** Which of his points it used to be. On the way down the first has gone before they are counted. */
export const limbOf = (s: Shot): number => (s.mode === "loose" ? s.index + 1 : Math.max(0, s.index));

/** How long one stays in the floor before he gets it back. */
export const STUCK = 3.6;

const shot = (kind: Shot["kind"], x: number, y: number, a: number, v: number, r: number): Shot => ({
  kind,
  x,
  y,
  px: x,
  py: y,
  vx: Math.cos(a) * v,
  vy: Math.sin(a) * v,
  r,
  a,
  age: 0,
  alive: true,
  index: -1,
  mode: "out",
  wait: 0,
});

export const orb = (x: number, y: number, a: number, v: number): Shot => shot("orb", x, y, a, v, 10);
export const wave = (x: number, dir: number): Shot => shot("wave", x, FLOOR - 15, dir > 0 ? 0 : Math.PI, 430, 15);
export const stake = (x: number, wait: number, index: number): Shot => ({
  ...shot("point", x, T - 30, Math.PI / 2, 0, 21),
  a: Math.PI / 6,
  index,
  mode: "hang",
  wait,
});
export const point = (x: number, y: number, a: number, v: number, index: number, mode: Shot["mode"]): Shot => ({
  ...shot("point", x, y, a, v, 21),
  index,
  mode,
});

export function stepShot(g: Game, s: Shot, dt: number): void {
  s.age += dt;
  if (s.mode === "orbit") {
    // The king carries these himself; see King.halo.
    s.a += 5 * dt;
    return;
  }
  s.px = s.x;
  s.py = s.y;
  if (s.mode === "loose") {
    s.y += Math.sin(s.age * 2.2 + s.index) * 12 * dt;
    s.a += 1.6 * dt;
    return;
  }
  if (s.mode === "hang" || s.mode === "drop" || s.mode === "stuck") return stepStake(g, s, dt);
  if (s.kind === "point") return stepPoint(g, s, dt);
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  if (s.kind === "wave") {
    if (g.arena.groundAt(s.x) === null) s.alive = false;
    else s.y = FLOOR - s.r;
  }
  const { l, r, t, bed } = g.bounds;
  if (s.x < l + s.r || s.x > r - s.r || s.y < t + s.r || s.y > bed || (g.road && g.arena.within(s.x, s.y))) {
    s.alive = false;
    if (s.kind === "orb") g.fx.burst(s.x, s.y, 3, RED, 160);
  } else if (s.kind === "orb" && s.vy > 0) {
    const top = g.arena.groundAt(s.x);
    if (top !== null && s.y + s.r > top) {
      s.alive = false;
      g.fx.burst(s.x, top, 3, RED, 160);
    }
  }
}

/** It looks out of the ceiling, and shakes, and falls, and stays there. */
function stepStake(g: Game, s: Shot, dt: number): void {
  if (s.mode === "hang") {
    const t = Math.min(1, s.age / s.wait);
    s.y = T - 30 + 62 * (1 - (1 - Math.min(1, t * 3)) ** 3) - 16 * Math.max(0, t - 0.75) * 4;
    s.a = Math.PI / 6 + (t > 0.4 ? Math.sin(s.age * 62) * 0.09 * t : 0);
    if (s.age < s.wait) return;
    s.mode = "drop";
    s.age = 0.2;
    s.vy = 420;
    s.a = Math.PI / 6;
  } else if (s.mode === "drop") {
    s.vy = Math.min(1700, s.vy + 7600 * dt);
    s.y += s.vy * dt;
    // Thorns will do as well as a floor. It makes a way across them.
    const floor = g.arena.groundAt(s.x) ?? FLOOR + 14;
    if (s.y < floor - 20) return;
    s.y = floor - 20;
    s.vy = 0;
    s.mode = "stuck";
    s.age = 0;
    g.dust(s.x, floor, 7);
    g.instruments.quake(s.x, 0.45);
    g.fx.shake(5, 0, 1);
    audio.king.stake(s.x);
  } else {
    // It goes on shivering for a while.
    s.a = Math.PI / 6 + Math.sin(s.age * 46) * 0.32 * Math.exp(-s.age * 6) + (s.age > STUCK - 0.6 ? Math.sin(s.age * 60) * 0.07 : 0);
    if (s.age > STUCK) [s.mode, s.age, s.vy] = ["home", 0.2, -420];
  }
}

function stepPoint(g: Game, s: Shot, dt: number): void {
  // With nobody left to give it back to, it goes to the sun.
  const k = g.king.live ? g.king : { x: SUN.x + g.cam.x, y: SUN.y + g.cam.y, r: 60 };
  const dx = k.x - s.x;
  const dy = k.y - s.y;
  const d = Math.hypot(dx, dy) || 1;
  if (s.mode === "out") {
    // Thrown hard, slowing, hanging for a moment at the far end of its arc.
    const drag = Math.exp(-2.9 * dt);
    s.vx *= drag;
    s.vy *= drag;
    if (s.age > 1.05) s.mode = "home";
    if (s.x < L + s.r || s.x > R - s.r) s.vx *= -0.6;
    if (s.y < T + s.r || s.y > FLOOR + 20) s.vy *= -0.6;
  } else {
    const v = s.mode === "struck" ? 1350 : 620;
    const grip = s.mode === "struck" ? 14 : 4;
    s.vx += ((dx / d) * v - s.vx) * Math.min(1, grip * dt);
    s.vy += ((dy / d) * v - s.vy) * Math.min(1, grip * dt);
    if (d < k.r * 0.75) {
      s.alive = false;
      if (g.king.live) g.king.body.catchLimb(s.index, s.mode === "struck");
      if (s.mode === "struck") g.duel.returned(s);
    }
  }
  s.x = clampX(g, s.x + s.vx * dt, s.r);
  s.y = Math.max(g.bounds.t + s.r, s.y + s.vy * dt);
  s.a += (s.mode === "struck" ? 30 : 15) * dt;
}

/** Kept inside whatever can be reached. */
export const clampX = (g: Game, x: number, pad: number) => Math.max(g.bounds.l + pad, Math.min(g.bounds.r - pad, x));
