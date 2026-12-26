/** What a place is made of. Each one is a file in places/, and places.ts lists them. */

import type { Ctx, Pt } from "@/art/paper/pen";
import type { Depth } from "./depths";
import type { Corners } from "./dial/shape";
import type { Breeze } from "@/engine/rope";
import type { RGB, Theme } from "@/game/palette";

/** The colours one sheet is printed in. */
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
  /** What the light is that falls on it. */
  sun: RGB;
}

/** Dice, from 0 to 1, that fall the same way every time a sheet is printed. */
export type Rand = () => number;

/** Puts something on a sheet, a thousand units square. */
export type Paint = (q: Ctx, c: Tones, r: Rand) => void;

/** What a sheet that rocks turns about, and where the light is coming from in it. */
export const MIDDLE = { x: 500, y: 440 } as const;

/** Where the light is on a road that goes across: low, in front of you, and a long way off. */
export const AHEAD = { x: 770, y: 560 } as const;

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

/** The sheets that things hang from. */
export type Layer = "far" | "mid" | "near" | "front";

/** The wind where a thing is, and what moves it. */
export interface Wind extends Breeze {
  time: number;
  /** How far the window has moved since the last tick. */
  dx: number;
  dy: number;
}

/** Something that hangs in the scenery and moves by itself, tied to the sheet it belongs to. */
export interface Hanging {
  depth: Layer;
  /** Where it is tied. Nothing reaches more than half a window from there. */
  at: readonly [number, number];
  step(w: Wind): void;
  draw(ctx: Ctx, c: Tones): void;
  /** In the window, and not on the sheet. */
  loose?: boolean;
}

/** Which way a sheet goes by, and comes round again: across, up and down, both, or not at all. */
export type Wrap = "x" | "y" | "xy" | null;

/** Where the light comes from in a place that has no sun in its sky. */
export interface Light {
  /** It may be a long way outside the window: then it falls nearly straight. */
  at: Pt;
  /** Every shaft of it: which way, in radians, and half of how wide. */
  shafts: readonly (readonly [way: number, half: number])[];
  /** How plain they are, next to the sun's. */
  strength: number;
}

/** The dial round the sun in a place: see dial/dial.ts. */
export interface DialPlan {
  /** How many corners he has here. */
  corners: Corners;
  /** What it is cut into. On a road that has to be the sky, because everything else goes by. */
  on: "sky" | Depth;
  /** The ring doesn't meet. */
  broken?: boolean;
}

/**
 * What is on each sheet. The middle of the window belongs to the bells, so from the middle distance forward
 * things keep to the edges and the foot of it, and in the far distance they keep quiet.
 */
export interface Place extends Record<Depth, Paint> {
  /** Which way it goes by. */
  wrap: Wrap;
  /** Any sheet that goes by some other way: the edges of what you are looking through can stay where they are. */
  ways?: Partial<Record<Depth, Wrap>>;
  /** What is behind all of it, if that isn't a sky with the sun in it. It never moves. */
  sky?: Paint;
  /** Where the light is, if it isn't the sun. */
  light?: Light;
  /** Anything the wind is taking along by itself, in units a second. */
  drift?: Partial<Record<Depth, number>>;
  /** Turned to and fro about the middle (`MIDDLE`), by this much. */
  rock?: Partial<Record<Depth, number>>;
  marks?: readonly Mark[];
  /** None, where he has never been. */
  dial: DialPlan | null;
  /** Where it is lighter, along a road: that is the way you are going. `ahead` is low down at the right (see `AHEAD`). */
  brighter?: "above" | "below" | "ahead";
  /** How much paler a sheet is towards its foot, if that isn't what it says in depths.ts. */
  mist?: Partial<Record<Depth, number>>;
  /** How far over everything that was built here is leaning, in radians. What hangs still hangs straight. */
  leans?: number;
  /** How much light there still is in the air: 1, unless it says. Less at every corner, and it comes back on the way down. */
  air?: number;
  /** What you stand on here is made of this, and not of card. */
  facing?: Facing;
  /** What hangs here and moves by itself, made afresh each time you arrive. A handful, none of it where a bell hangs. */
  hanging?: () => Hanging[];
}

/** What the ground of a place is faced with: see world/facing.ts. */
export type Facing = "stone" | "timber" | "tiles" | "tin" | "card" | "flutes" | "cloth" | "graph" | "wet" | "manila";

/** Which way this sheet of it goes by. */
export const wayOf = (place: Place, depth: Depth): Wrap => (place.ways && depth in place.ways ? place.ways[depth]! : place.wrap);

/** A sheet with nothing on it, which costs nothing. */
export const blank: Paint = () => {};
