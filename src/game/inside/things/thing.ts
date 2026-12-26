import type { Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";
import type { Leaf } from "../room";
import type { Side, Where } from "../side";

/** Where it hurt. */
export interface Bite {
  x: number;
  y: number;
}

/** What a stroke of the blade met: where, and how much spring there was in it. */
export interface Met extends Bite {
  give: number;
  /** What it sounds like. Something that makes its own noise says nothing. */
  sound?: "steel" | "mote" | "shot" | "king";
  /** It was somebody, but not anywhere that they would mind. It holds you up, and it does nothing to them. */
  dull?: true;
}

/**
 * Anything in a room that does something: what moves, what turns, what bites. The room makes them, the page moves them, and
 * the art looks up how to draw each by its `kind`. All of it goes by the time it is given, so that the same moment is
 * always the same.
 */
export interface Thing {
  readonly kind: string;
  /** Which side of the page it can be touched on. */
  side: Where;
  /** Drawn behind the card, and not over it: what holds something up, and not the thing itself. */
  readonly behind?: true;
  /** What of it can be stood on. It moves these itself, with `carry`. */
  readonly leaves?: Leaf[];
  /** A tick of it, `t` seconds after the room began. */
  update(dt: number, t: number): void;
  /** Does it hurt anybody in this box, on that side? */
  touch?(b: Box, side: Side): Bite | null;
  /** Is there anything here to strike? Asked before the blade goes that way. */
  inReach?(b: Box, side: Side): boolean;
  strike?(b: Box, dir: Dir, side: Side): Met | null;
  /** How high it stands here, if it is something you can be under. What is under it can't prick anybody. */
  skin?(x: number, side: Side): number;
  /** Somebody has gone through the page. */
  turned?(side: Side): void;
  /** Somebody has got to somewhere new to be put back to: what has been done for good by now stays done. */
  keep?(): void;
  /** Somebody has been put back: be as you were when they set out. */
  rewind?(): void;
  /** All of it, for leaving it out when it is off the window. */
  bounds(): Box;
}

/** Take a piece of card somewhere, with whoever is standing on it. */
export function carry(s: Leaf, x: number, y: number): void {
  s.dx = x - s.x;
  s.x = s.tx = x;
  s.y = s.ty = y;
}
