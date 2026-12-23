import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { LAYER } from "@/game/king/transformation";
import { BLOOD } from "@/game/palette";
import { lay } from "@/game/road";
import { LISTENS } from "@/game/story/words";
import { SPIKE_Y } from "@/game/tuning";
import { OPEN_FLOOR } from "@/game/world/ground";
import { ROADS } from "@/game/world/roads/roads";

/** The last fight is over: he comes apart, and the floor goes with him. */

/** The last phrase. He lets go, and so does the floor. */
export function* collapse(g: Game): Script {
  const { king, fx, arena, player: p } = g;
  audio.band.still();
  audio.king.fallApart();
  king.toX = 500;
  king.toY = 400;
  king.body.spinSpeed = 0.12;
  king.face.awe = 99;
  arena.morph({ slabs: [], start: OPEN_FLOOR.start }, false);
  arena.hang([], false);
  yield* wait(0.9);
  g.speech.say(LISTENS[g.fight - 1], 1.7, 60, 215);
  for (let t = 0; t < 1; t += DT) {
    king.body.sizeTo = 1 - t * 0.2;
    king.x += (Math.random() - 0.5) * 8 * t;
    yield;
  }
  const { x, y, a } = g.transformation.peel(king, 0);
  fx.chunk(x, y, a, 420, 44, 30, LAYER.obsidian);
  audio.king.losePoint(0);
  audio.workshop.loseGlass(0);
  yield* wait(0.45);
  king.drifting = false;
  king.vx = 0;
  king.vy = -260;
  while (king.y < SPIKE_Y) {
    king.vy += 2600 * DT;
    yield;
  }
  audio.king.slam();
  fx.shake(16, 0, 1);
  g.instruments.quake(king.x, 1.4);
  fx.burst(king.x, SPIKE_Y, 26, BLOOD, 700, -Math.PI / 2, 1.1);
  // And there is nothing under you either.
  lay(g, 2);
  g.backdrop.change(ROADS[2].themes[0], king.x, SPIKE_Y);
  p.invuln = 0.8;
  g.go("road");
}
