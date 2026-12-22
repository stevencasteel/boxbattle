import type { Game } from "./game";
import { audio } from "./audio";
import { FLOOR, L, R, SPIKE_Y, T, laneX } from "./tuning";
import { clampX } from "./arena";

export interface Shot {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  r: number;
  /** Waves run along the ground; orbs fly. */
  wave: boolean;
  age: number;
  alive: boolean;
}

export const orb = (x: number, y: number, a: number, v: number, r = 10): Shot => ({
  x,
  y,
  px: x,
  py: y,
  vx: Math.cos(a) * v,
  vy: Math.sin(a) * v,
  r,
  wave: false,
  age: 0,
  alive: true,
});

export function stepShot(g: Game, s: Shot, dt: number): void {
  s.px = s.x;
  s.py = s.y;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.age += dt;
  if (s.wave) {
    // A ripple ends where the ground does.
    if (g.arena.groundAt(s.x) === null) s.alive = false;
    else s.y = FLOOR - s.r;
  }
  if (s.x < L + s.r || s.x > R - s.r || s.y < T + s.r || s.y > SPIKE_Y) {
    s.alive = false;
    if (!s.wave) g.fx.burst(s.x, s.y, 3, g.red, 160);
  } else if (!s.wave && s.vy > 0) {
    const top = g.arena.groundAt(s.x);
    if (top !== null && s.y + s.r > top) {
      s.alive = false;
      g.fx.burst(s.x, top, 3, g.red, 160);
    }
  }
}

/**
 * The court. Motes (three sides) drift after you and break in one hit: they are stepping stones with
 * bad intentions. Spitters (six sides) keep their distance and shoot.
 */
export interface Foe {
  kind: "mote" | "spitter";
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  hp: number;
  r: number;
  a: number;
  age: number;
  flash: number;
  /** Spitter: seconds until it fires. */
  aim: number;
  homeX: number;
  homeY: number;
  alive: boolean;
}

const SPAWNS = [
  { x: laneX(1.5), y: 300 },
  { x: laneX(6.5), y: 300 },
  { x: laneX(3), y: 200 },
  { x: laneX(5), y: 200 },
  { x: laneX(0.8), y: 440 },
  { x: laneX(7.2), y: 440 },
];

export const SPAWN_TIME = 0.8;

export function spawnFoe(g: Game, kind: Foe["kind"]): void {
  const p = g.player;
  const far = SPAWNS.filter((s) => Math.hypot(s.x - p.x, s.y - p.y) > 240 && Math.hypot(s.x - g.king.x, s.y - g.king.y) > 170);
  const s = far[Math.floor(g.rand() * far.length)] ?? SPAWNS[0];
  g.foes.push({
    kind,
    x: s.x,
    y: s.y,
    px: s.x,
    py: s.y,
    vx: 0,
    vy: 0,
    hp: kind === "mote" ? 1 : 3,
    r: kind === "mote" ? 21 : 25,
    a: g.rand() * 6,
    age: 0,
    flash: 0,
    aim: 2.2,
    homeX: s.x,
    homeY: s.y,
    alive: true,
  });
}

export function stepFoe(g: Game, f: Foe, dt: number): void {
  f.px = f.x;
  f.py = f.y;
  f.age += dt;
  f.flash = Math.max(0, f.flash - dt);
  if (f.age < SPAWN_TIME) return;
  const p = g.player;
  const dx = p.x - f.x;
  const dy = p.y - f.y;
  const d = Math.hypot(dx, dy) || 1;
  if (f.kind === "mote") {
    // Lazy enough to dance around, stubborn enough to come to you. Motes keep out of each other's way.
    let ax = (dx / d) * 95;
    let ay = (dy / d) * 95 + Math.sin(f.age * 2.6) * 60;
    for (const o of g.foes) {
      if (o === f) continue;
      const ox = f.x - o.x;
      const oy = f.y - o.y;
      const od = Math.hypot(ox, oy) || 1;
      if (od < 90) {
        ax += (ox / od) * 120;
        ay += (oy / od) * 120;
      }
    }
    f.vx += (ax - f.vx) * 1.6 * dt;
    f.vy += (ay - f.vy) * 1.6 * dt;
    f.a += (Math.atan2(f.vy, f.vx) - f.a) * 3 * dt;
  } else {
    const hx = f.homeX + Math.sin(f.age * 0.9) * 50;
    const hy = f.homeY + Math.cos(f.age * 1.3) * 26;
    f.vx += ((hx - f.x) * 4 - f.vx * 3) * dt;
    f.vy += ((hy - f.y) * 4 - f.vy * 3) * dt;
    f.a = Math.atan2(dy, dx);
    f.aim -= dt;
    if (f.aim <= 0) {
      f.aim = 2.8;
      g.shots.push(orb(f.x + Math.cos(f.a) * f.r, f.y + Math.sin(f.a) * f.r, f.a, 300));
      f.vx -= Math.cos(f.a) * 220;
      f.vy -= Math.sin(f.a) * 220;
      audio.shot();
    }
  }
  f.x = clampX(f.x + f.vx * dt, f.r);
  f.y = Math.max(T + f.r, Math.min(FLOOR - 40, f.y + f.vy * dt));
}

/** How far into its warning a spitter is, 0 to 1. */
export const spitWarning = (f: Foe): number => (f.kind === "spitter" && f.age > SPAWN_TIME ? Math.max(0, 1 - f.aim / 0.6) : 0);
