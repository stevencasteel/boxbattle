import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import type { Slab } from "@/game/world/ground";
import type { Net } from "./nets";
import type { SolidKind } from "./solids";

/** One solid, what a kind of them has to say for itself, and what several kinds have in common. The list of them is solids.ts. */

export type At = [number, number];
export type Mode = "flicked" | "flat" | "folding" | "resting" | "telling" | "moving" | "falling open" | "open" | "undone" | "leaving";

export interface Solid {
  kind: SolidKind;
  /** The middle of what it is standing on, and where that was last tick. */
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  /** What it is doing, and for how long it has been. */
  mode: Mode;
  t: number;
  /** How far each crease has turned, and had when it began to. */
  bends: number[];
  from: number[];
  /** Head over heels, round and round, and over on its side: and which way that is, 0 being to the right. */
  tip: number;
  spin: number;
  roll: number;
  pRoll: number;
  heading: number;
  /** How far behind its thread it is. Things with an odd number of edges go from side to side. */
  z: number;
  pz: number;
  way: 1 | -1;
  /** All of where it is about to go, and how near it is to going: 0 to 1. */
  path: At[];
  tell: number;
  /** How much of his dark has gone out of it. */
  calm: number;
  /** Squash (positive is flat and wide), on a spring. */
  sq: number;
  sqV: number;
  /** Seconds left of being white from a blow. */
  flash: number;
  /** Journeys it has made. */
  trips: number;
  /** For one that rolls: how many faces it means to go over, each of them and which way, how many it has, and when the next is. */
  steps: number;
  clumps: number[];
  gone: number;
  wait: number;
  /** Seconds since it was struck, if it has been. */
  spent: number;
  /** Where he let go of it; and after that, where its middle was when it was struck. */
  fromX: number;
  fromY: number;
  /** What there is to stand on, once it is open. */
  slab: Slab | null;
  alive: boolean;
}

/** Where a fight has room for them: between here and there, on a thread at this height. */
export interface Track {
  x0: number;
  x1: number;
  y: number;
}

/** Everything there is to know about one kind. */
export interface Shape {
  net: Net;
  /** How big it is to the touch. */
  r: number;
  /** How many journeys before it is put away, and how much longer it rests between two of them. */
  trips: number;
  rest: number;
  /** A top nobody was ever hurt by coming down on. */
  cleanTop: boolean;
  /** How much of a bounce there is in it, from above. */
  give: number;
  /** Where its middle is, once it is folded, from the middle of what it stands on. */
  middle(s: Solid): At;
  /** Where he flicks it to. Without this it is wherever he was asked to, as near as there is room. */
  start?(track: Track, left: boolean): { x: number; spin: number };
  /** Not going anywhere, but not quite still. */
  idle?(s: Solid, dt: number): void;
  /** Where it goes next. */
  plan(g: Game, s: Solid, track: Track): At[];
  /** The moment it goes. */
  setOff?(s: Solid): void;
  /** A tick of going there. */
  move(g: Game, s: Solid, dt: number): void;
  /** Struck, and whether it falls open or comes undone. */
  struck(g: Game, s: Solid, dir: Dir): "falling open" | "undone";
  /** Once it has fallen open: how much of either end of it won't hold you, and how fast it goes down. */
  inset?: number;
  sinks?: number;
}

/** So far through showing you, it is not going to change its mind. */
export const LOCK = 0.62;

export const smooth = (u: number): number => u * u * (3 - 2 * u);

export function go(s: Solid, mode: Mode): void {
  s.mode = mode;
  s.t = 0;
  s.from = [...s.bends];
}

/** Turn every crease as far as `to`, one after another from the middle out. However many there are it is no longer than seven would take. */
export function bend(s: Solid, to: number, each: number, lasts: number, { clicks = false, late = 0 } = {}): boolean {
  const gap = each * Math.min(1, 6 / (s.bends.length - 1));
  const was = s.t - DT;
  const u = (t: number, i: number) => clamp((t - late - i * gap) / lasts);
  s.bends.forEach((_, i) => {
    s.bends[i] = s.from[i] + (to - s.from[i]) * smooth(u(s.t, i));
    if (!clicks || u(s.t, i) < 1 || u(was, i) >= 1) return;
    audio.solids.crease(i, s.x, s.bends.length);
    s.sqV += ((i % 2 ? 1 : -1) * 5) / Math.max(5, s.bends.length);
  });
  return u(s.t, s.bends.length - 1) >= 1;
}
