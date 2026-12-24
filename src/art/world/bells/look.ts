import type { Ctx } from "@/art/paper/pen";
import { easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { mix, type RGB, type Theme } from "@/game/palette";
import type { Bell } from "@/game/world/bells/bell";
import type { View } from "../view";

/** What there is to know about a bell before drawing it, and what anything it wears has to be able to draw. */

export interface Look {
  /** Where it is, on its way down from the ceiling. */
  y: number;
  /** What the pieces light up in here. */
  hue: RGB;
  /** Layers of petals still round it. */
  layers: number;
  /** How much of its spring it has got back, 0 to 1. */
  full: number;
  /** It has a piece of its own, and that still matters. */
  counts: boolean;
  /** That piece is lit; or it is waiting to be. */
  rung: boolean;
  due: boolean;
  /** Standing about lets the light run out of it, from the top down: how much has. */
  ebb: number;
  /** He is open, so it is no use to anybody, and it knows. */
  idle: boolean;
  /** 0 to 1 and back, while it is waiting. */
  beat: number;
  /** Its turn, and it has begun to wonder whether you know. */
  asks: number;
}

/** Something about a bell besides the bell. Each looks at the bell to see whether it has any business there. */
export interface Dressing {
  /** Under every bell there is. */
  under?(ctx: Ctx, g: Game, b: Bell, v: View): void;
  /** Hanging with the bell, behind it, with the middle of the bell at (0, 0). */
  behind?(ctx: Ctx, g: Game, b: Bell, look: Look): void;
  /** The same, in front. */
  front?(ctx: Ctx, g: Game, b: Bell, look: Look): void;
  /** In front, but not hanging with it: where it is in the world. */
  beside?(ctx: Ctx, g: Game, b: Bell, look: Look): void;
}

/** Anything there is no use for while he is open. A bell goes this colour, and so does whatever it is wearing. */
export const dull = (th: Theme): RGB => mix(th.field, th.text, 0.26);

export function lookAt(g: Game, b: Bell): Look {
  const { melody, shield, road } = g;
  // Once it is open, or he is, a bell is only something to bounce on.
  const counts = !shield.exposed && !road?.unlocked && b.marks.length > 0;
  const rung = counts && b.marks.every((i) => melody.alight(i));
  const due = counts && !rung && !b.held;
  return {
    y: lerp(b.hook, b.y, easeOut(b.born)),
    hue: melody.ward.hue,
    layers: b.beads > 1 ? b.beads - 1 : 0,
    full: b.rest > 0 ? 1 - b.rest / b.restFull : 1,
    counts,
    rung,
    due,
    ebb: rung && b.marks.includes(melody.waning) ? melody.drain : 0,
    idle: shield.exposed && b.of === "here",
    beat: due ? 0.5 + 0.5 * Math.sin(g.time * 3.4 - b.x * 0.01) : 0,
    asks: rung ? 0 : b.tag,
  };
}
