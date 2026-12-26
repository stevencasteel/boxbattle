import type { Ctx } from "@/art/paper/pen";
import type { Side } from "@/game/inside/side";
import type { Thing } from "@/game/inside/things/thing";
import type { Theme } from "@/game/palette";

/**
 * How each kind of thing in a room is drawn. `here` is whether it is on your side of the page: if it isn't, only the line round
 * it is wanted. Whatever can be stood on is drawn with the rest of the card, so a thing that is only that needs nothing here.
 */
export interface Look {
  ctx: Ctx;
  th: Theme;
  time: number;
  /** How far between ticks this is. */
  alpha: number;
  here: boolean;
  /** Which side is being drawn, for something that has parts on both. */
  side: Side;
}
export type Draw<T extends Thing = Thing> = (thing: T, look: Look) => void;

const DRAWN: Record<string, Draw> = {};
/** Say how one is drawn. */
export const draws = <T extends Thing>(kind: string, how: Draw<T>): void => void (DRAWN[kind] = how as unknown as Draw);
export const drawThing = (t: Thing, look: Look): void => DRAWN[t.kind]?.(t, look);
