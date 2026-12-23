import type { Ctx } from "@/art/paper/pen";
import { SPEED } from "./depths";
import type { Breeze } from "@/engine/rope";
import type { RGB, Theme } from "@/game/palette";

/** What a place is made of. Each one is a file in places/, and places.ts lists them. */

export type Depth = keyof typeof SPEED;

export interface Tones {
  th: Theme;
  day: boolean;
  /** What this sheet is cut from, what catches the light on it, and what doesn't. */
  body: RGB;
  lit: RGB;
  dim: RGB;
  /** The second ink. */
  tint: RGB;
  /** A window with somebody in. */
  glow: RGB;
}

/** Things cut out of card, for the scenery to be made of. */
export type Rand = () => number;

export type Paint = (q: Ctx, c: Tones, r: Rand) => void;

/** Something there is only one of, somewhere along a road. */
export interface Mark {
  depth: "far" | "mid";
  /** How far along, from 0 to 1, you have come when it is where it says it is. */
  at: number;
  x: number;
  y: number;
  w: number;
  h: number;
  paint: Paint;
}

/**
 * Whatever hangs in the scenery and moves by itself. It is tied to the sheet it belongs to, so it goes by with
 * it and stands up with it, and it leans in the same draught as everything else: less, and later, the farther
 * away it is. A handful to a place, each with a reason to be there, and none of it where a bell hangs.
 */
export type Layer = "far" | "mid" | "near" | "front";

/** The wind where a thing is, and what moves it. */
export interface Wind extends Breeze {
  time: number;
  /** How far the window has moved since the last tick. */
  dx: number;
  dy: number;
}

export interface Hanging {
  depth: Layer;
  /** Where it is tied. Nothing reaches more than half a window from there. */
  at: readonly [number, number];
  step(w: Wind): void;
  draw(ctx: Ctx, c: Tones): void;
  /** In the window, and not on the sheet. */
  loose?: boolean;
}

/**
 * What is on each sheet. The middle of the window belongs to the bells, so from the middle distance forward
 * things keep to the edges and the foot of it, and in the far distance they keep quiet.
 */
export interface Place extends Record<Depth, Paint> {
  /** Which way it goes by. */
  wrap: "x" | "y" | null;
  /** Anything the wind is taking along by itself, in units a second. */
  drift?: Partial<Record<Depth, number>>;
  /** Turned to and fro about the middle, by this much. */
  rock?: Partial<Record<Depth, number>>;
  marks?: readonly Mark[];
  /** How much light there still is in the air: 1, unless it says. Less at every corner, and it comes back on the way down. */
  air?: number;
  /** What hangs here and moves by itself, made afresh each time you arrive. A handful, none of it where a bell hangs. */
  hanging?: () => Hanging[];
}

export const nothing: Paint = () => {};
