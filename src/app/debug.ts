import type { Game } from "@/game/game";
import { progress } from "@/game/inside/progress";
import { enterFight, enterRoad } from "@/game/kept";

/** Ways to begin in the middle, for testing. qa.ts hangs them on the game. */

/** Into a room of the box, by its name. */
export function debugInside(g: Game, room: string, won?: string[], worn?: [string | null, string | null]): void {
  g.reset();
  if (won) progress.now.won = [...won];
  if (worn) Object.assign(progress.worn, { front: worn[0], back: worn[1] });
  g.inside.arrive(room);
}

export { enterFight as debugFight, enterRoad as debugRoad };
