import type { Game } from "@/game/game";
import { enterFight, enterRoad } from "@/game/kept";

/** Ways to begin in the middle, for testing. qa.ts hangs them on the game. */

/** Into a room of the box, by its name. */
export function debugInside(g: Game, room: string): void {
  g.reset();
  g.inside.arrive(room);
}

export { enterFight as debugFight, enterRoad as debugRoad };
