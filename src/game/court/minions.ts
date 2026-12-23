import { TAU } from "@/engine/math";
import type { Bell, Slab } from "@/game/world/arena";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { BONE, mix } from "@/game/palette";
import type { SolidKind } from "./nets";
import type { Box, Dir } from "@/game/player/player";
import { clampX } from "./shots";
import type { Track } from "./solids";
import { Rope } from "@/engine/rope";
import { FLOOR, L, LANES, R, SPIKE_Y, T, laneMid } from "@/game/tuning";

/**
 * His court. Each was a little square, and he has folded it into something with more points than that. Knock one
 * back into shape and it undoes itself, and is on your side: see kin.ts.
 *
 * frog      squats, and hops at you. Land on it while it is squashed flat and it throws you to the ceiling.
 * dart      glides about, lines you up, and swoops. Its back is as good as a bell.
 * crane     has its wings round a bell, and won't let you have it.
 * pinwheel  winds itself up, and blows. It can't hurt you with that, and it can be ridden.
 * dolls     cut from one sheet, holding hands. Each you let go looks for the others.
 *
 * Everything that is going to come at you is laid down in amber first, all the way to where it ends.
 */
export type Kind = "dart" | "frog" | "pinwheel" | "crane" | "dolls";
type At = [number, number];

/** One of a chain of them. */
export interface Doll {
  x: number;
  y: number;
  px: number;
  py: number;
}

export interface Minion {
  kind: Kind;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  hp: number;
  r: number;
  /** Nose up or down, or for something that goes round, how far round it is. */
  a: number;
  pa: number;
  /** 1 facing right, -1 left, and in between it is turning round. */
  yaw: number;
  /** How it is banking, or for a crane how high its wings are. */
  roll: number;
  age: number;
  flash: number;
  alive: boolean;
  /** Where he let go of it. */
  fromX: number;
  fromY: number;
  homeX: number;
  homeY: number;
  /** What it is doing, and for how long it has been. */
  mode: number;
  t: number;
  /** Squash (positive is flat and wide), on a spring, and what it is trying to be. */
  sq: number;
  sqV: number;
  sqTo: number;
  way: number;
  /** All of where it is about to go, how wide that is, and how near it is to going: 0 to 1. */
  path: At[];
  wide: number;
  tell: number;
  /** What it is sitting on. */
  seat: Slab | null;
  bell: Bell | null;
  /** Seconds left of whatever face it is pulling. */
  gag: number;
  dolls: Doll[];
  /** How far apart they are. */
  arm: number;
  tail: Rope | null;
}

/** He throws a square of paper, and it is folded before it gets there. */
export const BIRTH = 1.15;
/** So far through showing you, it stops choosing. */
export const LOCK = 0.62;
/** How far a pinwheel blows, and half of how wide. */
export const GUST = { long: 640, half: 66 } as const;

const RADIUS: Record<Kind, number> = { dart: 22, frog: 27, pinwheel: 32, crane: 28, dolls: 20 };
const HP: Record<Kind, number> = { dart: 1, frog: 2, pinwheel: 2, crane: 2, dolls: 3 };
/** How far below the middle of a frog the ground is. */
const FEET = 24;

export type Call = readonly [Kind | SolidKind, number];
const FOLDS: Record<SolidKind, true> = { cube: true, pyramid: true, gem: true };
const isSolid = (kind: Kind | SolidKind): kind is SolidKind => kind in FOLDS;

/** One of his court, or one of the things he folds when he has run out of them. */
export function invite(g: Game, court: Court, [kind, lane]: Call): void {
  if (!isSolid(kind)) summon(g, [kind, lane]);
  else if (court.track) g.solids.flick(kind, lane, court.track);
}

function summon(g: Game, [kind, wanted]: readonly [Kind, number]): void {
  // Never on top of the player.
  const lane = Math.abs(laneMid(wanted) - g.player.x) < 150 ? LANES - 1 - wanted : wanted;
  const x = laneMid(lane);
  if (kind === "frog") {
    const seat = ledges(g).sort((a, b) => Math.abs(a.x + a.w / 2 - x) - Math.abs(b.x + b.w / 2 - x))[0];
    if (seat) make(g, kind, seat.x + seat.w / 2, seat.y - FEET).seat = seat;
  } else make(g, kind, x, { dart: 440, pinwheel: 800, dolls: 570, crane: 0 }[kind]);
}

/** Somebody to sit on this bell. */
export function perch(g: Game, b: Bell): void {
  make(g, "crane", b.x, b.y - PERCH).bell = b;
}
const PERCH = 32;

function make(g: Game, kind: Kind, homeX: number, homeY: number): Minion {
  const { x, y } = g.king;
  const f: Minion = {
    kind,
    x,
    y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    hp: HP[kind],
    r: RADIUS[kind],
    a: 0,
    pa: 0,
    yaw: homeX < 500 ? 1 : -1,
    roll: kind === "pinwheel" ? -Math.PI / 2 : 0,
    age: 0,
    flash: 0,
    alive: true,
    fromX: x,
    fromY: y,
    homeX,
    homeY,
    mode: 0,
    t: 0,
    sq: 0,
    sqV: 0,
    sqTo: 0,
    way: homeX < 500 ? 1 : -1,
    path: [],
    wide: 0,
    tell: 0,
    seat: null,
    bell: null,
    gag: 0,
    dolls: [],
    arm: 58,
    tail: kind === "dart" || kind === "pinwheel" ? new Rope(x, y, 6, kind === "dart" ? 9 : 8, 0.93) : null,
  };
  if (kind === "dolls") f.dolls = [0, 1, 2].map(() => ({ x, y, px: x, py: y }));
  g.minions.push(f);
  audio.paper.fold(x);
  return f;
}

/** Everything flat enough to sit on. */
const ledges = (g: Game): Slab[] => g.arena.slabs.filter((s) => s.of === "here" && !s.leaving && s.w > 80 && s.y < 940);

/** Every circle of it that can be struck. */
export const bodies = (f: Minion): At[] => (f.kind === "dolls" ? f.dolls.map((d): At => [d.x, d.y]) : [[f.x, f.y]]);

/** Whether touching this point would hurt. Not while it is giddy, or squashed flat, or has its wings round a bell. */
export function stings(f: Minion, x: number, y: number, pad: number): boolean {
  if (f.age < BIRTH || f.kind === "crane" || f.mode === 3 || (f.kind === "frog" && flat(f))) return false;
  return bodies(f).some(([bx, by]) => Math.hypot(bx - x, by - y) < f.r * 0.7 + pad);
}

/** How much of a bounce there is in it. A frog that has been squashed flat has been waiting for this. */
export const springIn = (f: Minion, dir: Dir): number => (dir === "down" && f.kind === "frog" && flat(f) ? 1.42 : 1);
const flat = (f: Minion): boolean => f.mode === 1 || f.mode === 3;

/** Struck, by whatever is in this box. Whether that was the last of it. */
export function struck(g: Game, f: Minion, dir: Dir, out: number, box: Box): boolean {
  f.flash = 0.09;
  f.sqV += dir === "side" ? -7 : 9;
  f.tell = 0;
  if (f.kind === "dolls") return part(g, f, box);
  if (f.kind === "frog") {
    if (springIn(f, dir) > 1) {
      audio.minions.fling(f.x);
      g.fx.ring(f.x, f.y, 20, 150, BONE, 8, 0.4);
      g.wind.push(f.x, f.y - 60, 0, -900, 200);
      return true;
    }
    // In the air there is nothing to be squashed against.
    if (f.mode === 2) return true;
    go(f, 3);
    return --f.hp <= 0;
  }
  f.vx += Math.cos(out) * 260;
  f.vy += Math.sin(out) * 260;
  if (--f.hp <= 0) return true;
  if (f.kind === "crane") {
    drop(f);
    audio.minions.flutter(f.x);
    g.fx.burst(f.x, f.y, 6, g.red, 260, -Math.PI / 2, 1.2, 300);
  }
  go(f, f.kind === "crane" ? 2 : 3);
  return false;
}

/** One of them has been let go of. The rest close up. */
function part(g: Game, f: Minion, box: Box): boolean {
  const mid = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  const far = (d: Doll) => Math.hypot(d.x - mid[0], d.y - mid[1]);
  const d = f.dolls.reduce((a, b) => (far(b) < far(a) ? b : a));
  go(f, 3);
  if (--f.hp <= 0) return true;
  f.dolls = f.dolls.filter((q) => q !== d);
  g.freed.free({ ...f, dolls: [d] });
  return false;
}

/** Lets go of whatever it had hold of. For good, if it has been beaten. */
export function drop(f: Minion, forGood = false): void {
  if (!f.bell) return;
  f.bell.held = false;
  if (forGood) f.bell.guard = false;
}

function go(f: Minion, mode: number): void {
  f.mode = mode;
  f.t = 0;
  f.tell = 0;
}

export function stepMinion(g: Game, f: Minion, dt: number): void {
  f.px = f.x;
  f.py = f.y;
  f.pa = f.a;
  for (const d of f.dolls) [d.px, d.py] = [d.x, d.y];
  f.flash = Math.max(0, f.flash - dt);
  f.gag = Math.max(0, f.gag - dt);
  f.sqV += (300 * (f.sqTo - f.sq) - 13 * f.sqV) * dt;
  f.sq += f.sqV * dt;
  f.age += dt;
  if (f.age < BIRTH) {
    // Tossed up, and coming down where he wants it.
    const u = Math.min(1, f.age / (BIRTH * 0.86));
    const e = 1 - (1 - u) ** 2;
    f.x = f.fromX + (f.homeX - f.fromX) * e;
    f.y = f.fromY + (f.homeY - f.fromY) * e - Math.sin(e * Math.PI) * 90;
    for (const d of f.dolls) [d.x, d.y] = [f.x, f.y];
    if (f.age + dt >= BIRTH) {
      f.sqV = 7;
      g.fx.ring(f.x, f.y, f.r, f.r * 2.2, g.red, 4, 0.25);
      audio.story.pop();
    }
    return;
  }
  f.t += dt;
  MINDS[f.kind](g, f, dt);
}

/** One thing at a time: nothing starts while he is winding up, or another of them is. */
const clear = (g: Game): boolean =>
  g.scene === "fight" && !g.player.dead && !g.king.pipes.length && !g.king.warning && !g.minions.some((f) => f.tell > 0);

/** Show them. `where` is asked again until it is fixed. True once, when it is time to go. */
function telling(f: Minion, s: number, wide: number, where: () => At[]): boolean {
  const was = f.tell;
  f.tell = f.t / s;
  f.wide = wide;
  if (was < LOCK || !f.path.length) f.path = where();
  if (was < LOCK && f.tell >= LOCK) {
    audio.king.lock();
    f.sqV += 5;
  }
  return f.tell >= 1;
}

/** Somewhere along a path, and which way it is going there. */
function along(path: readonly At[], u: number): [number, number, number] {
  const n = path.length - 1;
  const i = Math.min(n - 1, Math.floor(u * n));
  const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
  const t = u * n - i;
  return [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)];
}

const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);

const MINDS: Record<Kind, (g: Game, f: Minion, dt: number) => void> = {
  /** Long lazy crossings, and it turns round at each end. Then it stalls, picks a line, and drops down it. */
  dart(g, f, dt) {
    const p = g.player;
    if (f.mode === 0) {
      // Under him, never across him.
      const low = Math.abs(f.x - g.king.x) < 220 ? Math.max(f.homeY, g.king.y + 175) : f.homeY;
      if (f.x < L + 130) f.way = 1;
      if (f.x > R - 130) f.way = -1;
      f.vx = ease(f.vx, f.way * 170, 2.2, dt);
      f.vy = ease(f.vy, (low + Math.sin(f.t * 2.1) * 34 - f.y) * 2.4, 3, dt);
      if (f.t > 2.8 && clear(g)) {
        go(f, 1);
        audio.minions.sight(f.x);
      }
    } else if (f.mode === 1) {
      // Hangs there with its nose up, sliding back a little, like anything about to be let go of.
      const back = f.tell > LOCK ? 60 : 24;
      f.way = Math.abs(p.x - f.x) > 60 && f.tell < LOCK ? Math.sign(p.x - f.x) : f.way;
      f.vx = ease(f.vx, -f.way * back, 5, dt);
      f.vy = ease(f.vy, -back, 5, dt);
      const ready = telling(f, 1.25, 50, () =>
        swoop(f.x, f.y, Math.max(L + 60, Math.min(R - 60, p.x)), Math.min(850, Math.max(f.y + 120, p.y)), f.way)
      );
      if (f.path.length) f.path[0] = [f.x, f.y];
      if (ready) {
        f.mode = 2;
        f.t = 0;
        audio.minions.dive(f.x, 0.95);
      }
    } else if (f.mode === 2) {
      const u = Math.min(1, (f.t / 0.95) ** 1.25);
      const [x, y, a] = along(f.path, u);
      f.vx = (x - f.x) / dt;
      f.vy = (y - f.y) / dt;
      f.way = Math.cos(a) > 0 ? 1 : -1;
      f.tell = 0;
      if (Math.floor(f.t * 20) !== Math.floor((f.t - dt) * 20)) g.wind.push(f.x, f.y, f.vx * 0.7, f.vy * 0.7, 150);
      if (u >= 1) {
        // What is left of it carries it up and along.
        f.vx *= 0.4;
        f.vy *= 0.4;
        go(f, 0);
      }
    }
    f.x += f.vx * dt;
    f.y = Math.max(T + 60, f.y + f.vy * dt);
    if (f.mode !== 2) f.x = clampX(g, f.x, 40);
    const v = Math.hypot(f.vx, f.vy);
    const nose = f.mode === 1 ? 0.35 + f.tell * 0.35 : Math.asin(Math.max(-1, Math.min(1, -f.vy / Math.max(120, v))));
    f.a = ease(f.a, nose, f.mode === 2 ? 22 : 6, dt);
    f.yaw = ease(f.yaw, f.way, 5.5, dt);
    // Leans into it: over on one wing in a turn, and flat out in a dive.
    f.roll = ease(f.roll, (f.way - f.yaw) * 0.7 + (f.mode === 2 ? 0.55 : Math.sin(f.t * 1.7) * 0.16), 7, dt);
    f.tail!.step(f.x - Math.cos(f.a) * f.yaw * 30, f.y + Math.sin(f.a) * 30, dt, g.wind, 700);
  },

  /** Squat, look, gather, hop. It is flat for a moment every time it comes down. */
  frog(g, f, dt) {
    const p = g.player;
    if (f.mode !== 2) {
      // Whatever it was on has gone.
      if (!f.seat || !ledges(g).includes(f.seat)) {
        f.vy += 1900 * dt;
        f.y += f.vy * dt;
        settle(g, f);
        if (f.y > SPIKE_Y) g.slay(f, -Math.PI / 2);
        return;
      }
      f.x = Math.max(f.seat.x + 20, Math.min(f.seat.x + f.seat.w - 20, f.x + f.seat.dx));
      f.y = f.seat.y + f.seat.dip - FEET;
      f.vx = f.vy = 0;
    }
    if (f.mode === 0) {
      f.sqTo = Math.sin(f.t * 3) * 0.05;
      if (Math.abs(p.x - f.x) > 30) f.way = Math.sign(p.x - f.x);
      if (f.t > 1.5 && clear(g)) {
        go(f, 1);
        audio.minions.squat(f.x);
      }
    } else if (f.mode === 1) {
      f.sqTo = 0.3 + f.tell * 0.2;
      if (telling(f, 1.05, 54, () => hop(g, f))) {
        f.mode = 2;
        f.t = 0;
        f.sqTo = -0.12;
        f.sqV = -9;
        g.dust(f.x, f.y + FEET, 5);
        audio.minions.hop(f.x);
      }
    } else if (f.mode === 2) {
      f.tell = 0;
      const u = Math.min(1, f.t / 0.66);
      const [x, y] = along(f.path, u);
      [f.vx, f.vy] = [(x - f.x) / dt, (y - f.y) / dt];
      [f.x, f.y] = [x, y];
      if (u >= 1) {
        f.vy = 500;
        settle(g, f, 60);
      }
    } else {
      f.sqTo = 0.46;
      if (f.t > (f.hp < HP.frog ? 1.7 : 1)) {
        go(f, 0);
        f.sqV = -5;
      }
    }
  },

  /**
   * Winds itself up, and blows. The wind is as wide as it was drawn, it is strongest close to, and it only moves
   * you: up, if you are over it.
   */
  pinwheel(g, f, dt) {
    const p = g.player;
    // It has its foot in the ground, and can only lean so far.
    const want = Math.max(-2.45, Math.min(-0.69, Math.atan2(Math.min(-1, p.y - f.y), p.x - f.x)));
    f.vx += ((f.homeX - f.x) * 60 - f.vx * 7) * dt;
    f.vy += ((f.homeY - f.y) * 60 - f.vy * 7) * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    if (f.mode === 0) {
      f.arm = ease(f.arm, 1.6 + Math.sin(f.t * 1.3), 3, dt);
      f.roll = ease(f.roll, want, 3, dt);
      if (f.t > 2 && clear(g)) {
        go(f, 1);
      }
    } else if (f.mode === 1) {
      f.arm = ease(f.arm, 5 + f.tell * 22, 4, dt);
      if (f.tell < LOCK) f.roll = ease(f.roll, want, 5, dt);
      const [c, s] = [Math.cos(f.roll), Math.sin(f.roll)];
      if (
        telling(f, 1.35, GUST.half * 2, () => [
          [f.x + c * 40, f.y + s * 40],
          [f.x + c * GUST.long, f.y + s * GUST.long],
        ])
      ) {
        f.mode = 2;
        f.t = 0;
        f.vx -= c * 160;
        f.vy -= s * 160;
        audio.minions.gust(f.x, 1.6);
      }
    } else if (f.mode === 2) {
      f.tell = 0;
      f.arm = ease(f.arm, 30, 6, dt);
      gust(g, f, dt);
      if (f.t > 1.6) go(f, 3);
    } else {
      // Giddy.
      f.arm = ease(f.arm, -2, 2, dt);
      if (f.t > 1.5) go(f, 0);
    }
    if (f.mode === 1 && Math.floor((f.a + f.arm * dt) / 1.571) !== Math.floor(f.a / 1.571)) audio.minions.sail(f.tell, f.x);
    f.a += f.arm * dt;
    f.tail!.step(f.x + 2, f.y + 26, dt, g.wind, 900);
  },

  /** It has a bell, and it is keeping it. */
  crane(g, f, dt) {
    const p = g.player;
    const b = f.bell!;
    const near = Math.hypot(p.x - f.x, p.y - f.y);
    if (!b.guard || b.going || !g.arena.bells.includes(b)) {
      // Nothing left to sit on. Off through the roof.
      b.held = false;
      f.vy = ease(f.vy, -420, 3, dt);
      f.vx = ease(f.vx, f.way * 160, 3, dt);
      f.roll = Math.sin(f.age * 22);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.a = ease(f.a, f.roll, 15, dt);
      f.mode = 0;
      if (f.y < T - 60) f.alive = false;
      return;
    }
    if (Math.abs(p.x - f.x) > 40) f.way = Math.sign(p.x - f.x);
    f.yaw = ease(f.yaw, f.way, 9, dt);
    f.a = ease(f.a, f.roll, 15, dt);
    if (f.mode === 1) {
      // Shuffles from foot to foot, and every so often leans out and lets you know what it thinks of you.
      const step = Math.floor(f.t / 0.5) % 5;
      if (near < 260 && step % 2 && Math.floor((f.t - dt) / 0.5) % 5 !== step) audio.minions.shuffle(f.x);
      f.x = b.x + (step === 1 ? -4 : step === 3 ? 4 : 0) * Math.min(1, near / 200) + b.a * 20;
      f.y = b.y - PERCH + b.ring * 5;
      f.vx = f.vy = 0;
      b.held = true;
      if (p.swing && !p.swing.hit && p.swing.t > 0.12 && near < 200 && f.gag <= 0) {
        f.gag = 1;
        f.sqV = -7;
        audio.minions.rude(f.x);
      }
      if (f.t > 3.2) {
        f.t = 0;
        f.gag = Math.max(f.gag, 0.9);
        if (near < 260) audio.minions.rude(f.x);
      }
      f.roll = ease(f.roll, f.gag > 0 && near < 260 ? -0.35 + Math.sin(f.age * 26) * 0.5 : -1, 16, dt);
      return;
    }
    // Up and off it, all wings; and then back, because it isn't going to give in that easily.
    const up = f.mode === 2 && f.t < 1.1;
    f.vx += ((b.x + (up ? Math.sin(f.t * 9) * 26 : 0) - f.x) * 60 - f.vx * 11) * dt;
    f.vy += ((b.y - PERCH - (up ? 62 : 0) - f.y) * 60 - f.vy * 11) * dt;
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.roll = Math.sin(f.age * (up ? 34 : 20)) * 0.95;
    if (!up && Math.hypot(f.x - b.x, f.y - b.y + PERCH) < 5) {
      go(f, 1);
      f.sqV = 7;
      audio.paper.fold(f.x);
    }
  },

  /** Round they go, close together. Then they lean out, all the way round once, and are sick of it. */
  dolls(g, f, dt) {
    const p = g.player;
    if (f.mode < 2) {
      f.vx = ease(f.vx, Math.sign(p.x - f.x) * 40, 0.9, dt);
      f.vy = ease(f.vy, Math.sign(Math.max(550, Math.min(640, p.y)) - f.y) * 30, 0.9, dt);
    } else {
      f.vx = ease(f.vx, 0, 5, dt);
      f.vy = ease(f.vy, 0, 5, dt);
    }
    let [turn, arm] = [1.3, 58];
    if (f.mode === 0) {
      if (f.t > 2.6 && f.hp > 1 && clear(g)) {
        go(f, 1);
        audio.minions.grip(f.x);
      }
    } else if (f.mode === 1) {
      f.vx = ease(f.vx, 0, 8, dt);
      f.vy = ease(f.vy, 0, 8, dt);
      [turn, arm] = [0.5, 46];
      if (
        telling(f, 1.35, 52, () =>
          Array.from(
            { length: 37 },
            (_, i): At => [f.x + Math.cos((i / 36) * TAU * f.way) * SWING, f.y + Math.sin((i / 36) * TAU * f.way) * SWING]
          )
        )
      ) {
        f.mode = 2;
        f.t = 0;
        audio.minions.whirl(f.x, 1.2);
      }
    } else if (f.mode === 2) {
      f.tell = 0;
      [turn, arm] = [6.4, SWING];
      if (f.t > 1.25) go(f, 3);
    } else {
      [turn, arm] = [0.15, 50];
      // By itself it can't hold the shape.
      if (f.hp === 1 && f.t > 1.1) g.slay(f, -Math.PI / 2);
      if (f.t > 1.7) go(f, 0);
    }
    f.arm = ease(f.arm, arm, 7, dt);
    f.vy += f.hp === 1 ? 40 * dt : 0;
    f.a += f.way * turn * dt;
    f.x = clampX(g, f.x + f.vx * dt, f.arm + 24);
    f.y = Math.max(T + f.arm + 24, Math.min(FLOOR - f.arm - 10, f.y + f.vy * dt));
    const n = f.dolls.length;
    f.dolls.forEach((d, i) => {
      const o = n === 3 ? i - 1 : n === 2 ? i * 1.5 - 0.75 : 0;
      d.x = ease(d.x, f.x + Math.cos(f.a) * f.arm * o, 13, dt);
      d.y = ease(d.y, f.y + Math.sin(f.a) * f.arm * o, 13, dt);
    });
    // Whatever aims at them had better aim at one of them.
    if (n === 1) [f.x, f.y] = [f.dolls[0].x, f.dolls[0].y];
  },
};
/** How far out they swing. */
const SWING = 122;

/** Down through where you are, and up again on the other side. */
function swoop(x: number, y: number, px: number, py: number, way: number): At[] {
  let ex = px + (Math.abs(px - x) < 170 ? way * 260 : (px - x) * 0.8);
  let ey = Math.max(T + 160, y - 40);
  // Into a corner it can't go on through: it turns at the bottom, and comes back out low.
  if (ex < L + 70 || ex > R - 70) [ex, ey] = [px - Math.sign(ex - 500) * 330, y + (py - y) * 0.45];
  const [cx, cy] = [2 * px - (x + ex) / 2, 2 * py - (y + ey) / 2];
  return Array.from({ length: 25 }, (_, i): At => {
    const u = i / 24;
    const v = 1 - u;
    return [v * v * x + 2 * v * u * cx + u * u * ex, v * v * y + 2 * v * u * cy + u * u * ey];
  });
}

/** From where it is to whichever end or middle of a ledge is nearest you, as long as that is somewhere else. */
function hop(g: Game, f: Minion): At[] {
  const p = g.player;
  const far = ([x, y]: At) => Math.abs(x - p.x) + Math.abs(y - p.y) * 0.3;
  const [x, y] = ledges(g)
    .flatMap((s) =>
      [
        s.x + 34,
        s.x + s.w - 34,
        Math.max(s.x + 34, Math.min(s.x + s.w - 34, p.x)),
        Math.max(s.x + 34, Math.min(s.x + s.w - 34, f.x + f.way * 190)),
      ].map((at): At => [at, s.y - FEET])
    )
    .filter(([tx, ty]) => Math.abs(tx - f.x) > 100 && Math.abs(tx - f.x) < 300 && f.y - ty < 170)
    .sort((a, b) => far(a) - far(b))[0] ?? [f.x, f.y];
  const top = Math.min(f.y, y) - 120;
  // Up to that and down again, in one curve that goes through all three.
  const [a, b] = [Math.sqrt(f.y - top), Math.sqrt(y - top)];
  return Array.from({ length: 21 }, (_, i): At => {
    const u = i / 20;
    return [f.x + (x - f.x) * u, top + (u * (a + b) - a) ** 2];
  });
}

/** Down on anything there is to be down on. */
function settle(g: Game, f: Minion, give = 26): void {
  const s = ledges(g).find((q) => f.x > q.x - give && f.x < q.x + q.w + give && f.y + FEET >= q.y - 12 && f.y + FEET < q.y + 40);
  f.seat = s ?? null;
  if (!s) {
    if (f.mode === 2) go(f, 0);
    return;
  }
  go(f, 3);
  f.sqV = 9;
  if (!s.solid) s.dipV += 160;
  g.quake(f.x, 0.2);
  g.dust(f.x, s.y, 5);
  audio.minions.plop(f.x);
}

function gust(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  const [c, s] = [Math.cos(f.roll), Math.sin(f.roll)];
  const [dx, dy] = [p.x - f.x, p.y - f.y];
  const far = dx * c + dy * s;
  const power = Math.min(1, f.t * 5, (1.6 - f.t) * 4);
  if (!p.dead && !p.dashing && far > 0 && far < GUST.long && Math.abs(dy * c - dx * s) < GUST.half + 14) {
    const k = power * (1 - (far / GUST.long) * 0.5);
    p.vx += c * 7600 * k * dt;
    if (!p.ground || s < -0.6) p.vy += (s * 640 - p.vy) * Math.min(1, 9 * k * Math.abs(s) * dt);
  }
  if (Math.floor(f.t * 60) % 3) return;
  const side = (Math.random() - 0.5) * GUST.half * 1.7;
  g.fx.burst(f.x + c * 44 - s * side, f.y + s * 44 + c * side, 1, mix(BONE, g.red, Math.random() * 0.25), 950, f.roll, 0.06, 0);
  if (Math.floor(f.t * 60) % 9) return;
  const on = 100 + Math.random() * 420;
  g.wind.push(f.x + c * on, f.y + s * on, c * 800, s * 800, 190);
  g.arena.brush(f.x + c * on, f.y + s * on, 120, c * 900);
}

// --- who comes, and when --------------------------------------------------------------------------------------

/** What each fight sends, in order, and then round again. Whoever is to sit on a bell is sent by the bell. */
export interface Court {
  waves: readonly (readonly Call[])[];
  /** Seconds between one lot being finished with and the next. */
  lull: number;
  /** Where there is room for solids to go about. */
  track?: Track;
}

/**
 * One for each fight in acts.ts. The first has nobody in it: there is enough to learn. All the animals are in the two
 * after that, somebody new at a time. Then he has no more use for them, but for the cranes, and folds solids instead: one at
 * a time, since there is only the one thread.
 */
export const COURTS: readonly Court[] = [
  { waves: [], lull: 0 },
  { waves: [[["frog", 6]], [["pinwheel", 1]], [["frog", 1]]], lull: 4.5 },
  { waves: [[["dart", 5]], [["dolls", 5]], [["frog", 1]], [["dart", 6]], [["pinwheel", 7]]], lull: 4.5 },
  { waves: [[["cube", 2]], [["cube", 5]]], lull: 2.5, track: { x0: 306, x1: 694, y: 768 } },
  { waves: [[["pyramid", 1]], [["gem", 5]], [["pyramid", 6]], [["gem", 2]]], lull: 4.5, track: { x0: 170, x1: 830, y: 788 } },
  { waves: [[["cube", 1]], [["gem", 6]]], lull: 3, track: { x0: 84, x1: 410, y: 800 } },
];
