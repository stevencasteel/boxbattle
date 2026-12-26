/**
 * What a fight is going to want all at once, printed before it does: the plates of his shield, the strips that fly out when it
 * goes, the lamp that finds him, and you in pieces. One of them a frame, or the frame they were first seen in would be a long one.
 */

import { tornAhead } from "@/art/characters/torn";
import { stripAhead } from "@/art/world/rays";
import type { Game } from "@/game/game";
import type { Theme } from "@/game/palette";
import { PHASES } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import type { Ward } from "@/game/world/wards";
import { plateAhead } from "./plate";
import { shapeOf } from "./shield";
import { lampAhead } from "./spot";

/** What the last of it was for: a shield, and a place. Nothing more is looked for until one of them changes. */
let doneFor: Ward | null = null;
let doneIn: Theme | null = null;

/** Called in any frame with nothing else to print. On a road it is for the fight at the end of it. */
export function partsAhead(g: Game): void {
  const fight = FIGHTS[g.fight];
  if (g.inside.on || !fight) return;
  const { ward, lesson, nth } = g.shield;
  const { theme: here } = g.backdrop;
  if (doneFor === ward && doneIn === here) return;
  const { theme, wards, corner } = fight;
  const next = wards[lesson ? 0 : (nth + 1) % wards.length];
  const { radius } = PHASES[corner];
  if (
    plateAhead(shapeOf(ward, radius, theme)) ||
    stripAhead(ward.hue, theme) ||
    lampAhead(here) ||
    tornAhead(here) ||
    plateAhead(shapeOf(next, radius, theme))
  )
    return;
  [doneFor, doneIn] = [ward, here];
}
