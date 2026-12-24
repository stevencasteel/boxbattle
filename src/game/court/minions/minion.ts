import { audio } from "@/audio/audio";
import type { Rope } from "@/engine/rope";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import type { Bell } from "@/game/world/bells/bell";
import type { Slab } from "@/game/world/ground";
import type { MinionKind } from "./minions";
import type { Sheet } from "./sheet";

/** One minion, what a kind of them has to say for itself, and what several kinds have in common. The list of them is minions.ts. */

export type At = [number, number];

/** `perched` is only for a crane, with its wings round a bell. */
export type Mode = "idle" | "aiming" | "going" | "dazed" | "perched";

/** One of a chain of them. */
export interface Doll {
  x: number;
  y: number;
  px: number;
  py: number;
}

export interface Minion {
  kind: MinionKind;
  x: number;
  y: number;
  /** Where it was last tick. */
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
  /** How it is banking, which way a pinwheel blows, or how high a crane's wings are. */
  roll: number;
  /** Seconds since he let go of it. */
  age: number;
  /** Seconds left of being white from a blow. */
  flash: number;
  alive: boolean;
  /** Where he let go of it, and where it is to live. */
  fromX: number;
  fromY: number;
  homeX: number;
  homeY: number;
  /** What it is doing, and for how long it has been. */
  mode: Mode;
  t: number;
  /** Squash (positive is flat and wide), on a spring, and what it is trying to be. */
  sq: number;
  sqV: number;
  sqTo: number;
  /** Which way it is going: 1 or -1. */
  way: number;
  /** All of where it is about to go, how wide that is, and how near it is to going: 0 to 1. */
  path: At[];
  wide: number;
  tell: number;
  /** What a frog is sitting on. */
  seat: Slab | null;
  /** What a crane is. */
  bell: Bell | null;
  /** Seconds left of whatever face it is pulling. */
  gag: number;
  /** Seconds left of being pleased, because you have been hurt; and of being worried, because he is open. Only to look at. */
  glee: number;
  worry: number;
  /** How much it is looking at him and not at you, 0 to 1. */
  glance: number;
  dolls: Doll[];
  /** How far apart dolls are, or how fast a pinwheel is going round. */
  arm: number;
  /** What it trails, if it trails anything. */
  tail: Rope | null;
}

/** Where one of them is to live, and what on. */
export type Home = Pick<Minion, "x" | "y"> & Partial<Pick<Minion, "seat" | "bell">>;

/** Everything there is to know about one kind. */
export interface Species {
  /** How many blows it takes, and how big it is to the touch. */
  hp: number;
  r: number;
  /** What it is folded from, and so what it becomes again. */
  sheet: Sheet;
  /** Where it lives, if it is sent to about here. One that nobody sends has no answer. */
  home?(g: Game, x: number): Home | null;
  /** Whatever it starts out with that the rest don't. He is at `from`. */
  start?(from: { x: number; y: number }): Partial<Minion>;
  /** A tick of its life, once it is folded. */
  update(g: Game, f: Minion, dt: number): void;
  /** It has been struck. True if that was the last of it. Without this it is knocked back and dazed. */
  struck?(g: Game, f: Minion, dir: Dir, out: number, box: Box): boolean;
  /** Safe to touch just now. Dazed, they all are. */
  harmless?(f: Minion): boolean;
  /** How much of a bounce there is in it, if it is more than most. */
  spring?(f: Minion, dir: Dir): number;
}

/** So far through showing you, it stops choosing. */
export const LOCK = 0.62;

export function go(f: Minion, mode: Mode): void {
  f.mode = mode;
  f.t = 0;
  f.tell = 0;
  // Whatever it thought about that, it has something else to do now.
  f.glee = f.worry = 0;
}

/** Not in the middle of anything, and so at leisure to have opinions. */
export const atEase = (f: Minion): boolean => f.mode === "idle" || f.mode === "perched";

/** What it makes of how things are going. Nothing here changes where it is or what it does next. */
export function feel(f: Minion, dt: number): void {
  const was = f.glee;
  f.glee = Math.max(0, f.glee - dt);
  f.worry = Math.max(0, f.worry - dt);
  // Up and down on the spot, twice.
  if (was > 0.6 && f.glee <= 0.6) f.sqV -= 5;
  // Every so often, and always before it starts anything, it looks to him to see if it should.
  const asks = atEase(f) && (f.worry > 0 || (f.glee <= 0 && f.t % 3 > 0.55 && f.t % 3 < 1.05));
  f.glance = ease(f.glance, asks ? 1 : 0, 16, dt);
}

/** Knocked back, and dazed if there is anything left of it. */
export function knock(f: Minion, out: number): boolean {
  f.vx += Math.cos(out) * 260;
  f.vy += Math.sin(out) * 260;
  if (--f.hp <= 0) return true;
  go(f, "dazed");
  return false;
}

/** One thing at a time: nothing starts while he is winding up, or another of them is. */
export const mayStart = (g: Game): boolean =>
  g.scene === "fight" && !g.player.dead && !g.king.pipes.length && !g.king.warning && !g.court.minions.some((f) => f.tell > 0);

/** Show them. `where` is asked again until it is fixed. True once, when it goes. */
export function aim(f: Minion, s: number, wide: number, where: () => At[]): boolean {
  const was = f.tell;
  f.tell = f.t / s;
  f.wide = wide;
  if (was < LOCK || !f.path.length) f.path = where();
  if (was < LOCK && f.tell >= LOCK) {
    audio.king.lock();
    f.sqV += 5;
  }
  if (f.tell < 1) return false;
  f.mode = "going";
  f.t = 0;
  return true;
}

/** Somewhere along a path, and which way it is going there. */
export function along(path: readonly At[], u: number): [number, number, number] {
  const n = path.length - 1;
  const i = Math.min(n - 1, Math.floor(u * n));
  const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
  const t = u * n - i;
  return [ax + (bx - ax) * t, ay + (by - ay) * t, Math.atan2(by - ay, bx - ax)];
}

export const ease = (v: number, to: number, rate: number, dt: number): number => v + (to - v) * Math.min(1, rate * dt);
