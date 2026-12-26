import type { Game } from "@/game/game";
import { FACES, SEAM, everyRoom } from "@/game/inside/faces";
import { progress } from "@/game/inside/progress";
import { ACTIONS, type Action } from "@/game/save";
import { debugFight, debugInside, debugRoad } from "./debug";

/**
 * With `?qa=1` (or in development) the game is reachable as `window.__BOX__`: stop the clock, press
 * buttons, step the simulation a tick at a time and look. Nothing here runs otherwise.
 */
export function exposeForTests(game: Game): void {
  if (!import.meta.env.DEV && !new URLSearchParams(location.search).has("qa")) return;
  const box = {
    game: Object.assign(game, {
      debugFight: (i: number) => debugFight(game, i),
      debugInside: (room: string, won?: string[], worn?: [string | null, string | null]) => debugInside(game, room, won, worn),
      debugRoad: (side: number, leg?: number) => debugRoad(game, side, leg),
    }),
    /** Everything there is in the box. */
    faces: FACES,
    rooms: everyRoom,
    seam: SEAM,
    progress,
    /** Run `ticks` steps with exactly these buttons held, honouring hit-stop, then draw. */
    step(ticks: number, held: readonly Action[] = [], paint = true): void {
      game.manual = true;
      for (const a of ACTIONS) game.input.script(a, held.includes(a));
      for (let i = 0; i < ticks; i++) game.advance(1 / 60);
      if (paint) game.redraw();
    },
    live(): void {
      for (const a of ACTIONS) game.input.script(a, false);
      game.manual = false;
    },
  };
  (window as unknown as { __BOX__: typeof box }).__BOX__ = box;
}
