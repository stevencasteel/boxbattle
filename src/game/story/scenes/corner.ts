import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { lay } from "@/game/road";
import { greeting, readingTime } from "@/game/story/words";
import { R, T } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { ROADS } from "@/game/world/roads/roads";
import { reel } from "./turn";

/** Between one corner and the next: he leaves through the wall, and is there first when you arrive. */

/** He goes through the wall. What he leaves is a way out. */
export function* flee(g: Game): Script {
  const { king, fx } = g;
  const { corner: side } = FIGHTS[g.fight - 1];
  const { dx, dy, themes } = ROADS[side];
  yield* reel(g);
  king.drifting = false;
  king.face.awe = 0;
  for (let t = 0; t < 0.42; t += DT) {
    king.vx = -dx * 260 * t;
    king.vy = -dy * 260 * t;
    king.body.sizeTo = 0.8 - t * 0.3;
    yield;
  }
  king.body.sizeTo = 1;
  king.vx = dx * 1900;
  king.vy = dy * 1900;
  king.body.spinSpeed = 12;
  audio.king.rush();
  while (king.x < R - 30 && king.y > T + 30) yield;
  fx.shake(16);
  g.clock.freeze(0.09);
  audio.king.slam();
  g.instruments.quake(king.x, 1.2);
  fx.burst(king.x, king.y, 26, g.backdrop.theme.slab, 620, Math.atan2(-dy, -dx), 1.3);
  for (let i = 0; i < 7; i++)
    fx.chunk(
      king.x + (Math.random() - 0.5) * 160 * Math.abs(dy),
      king.y + (Math.random() - 0.5) * 160 * Math.abs(dx),
      Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 2,
      420,
      46,
      34,
      g.backdrop.theme.slab
    );
  fx.ring(king.x, king.y, 30, 380, g.backdrop.theme.text, 14, 0.6);
  lay(g, side);
  g.backdrop.change(themes[0], king.x, king.y);
  g.player.invuln = 0.6;
  king.drifting = true;
  king.body.spinSpeed = 0.35;
  g.go("road");
}

/** Another corner, and he has been busy on the way. */
export function* nextCorner(g: Game): Script {
  const { king, player: p } = g;
  const act = FIGHTS[g.fight];
  audio.band.still();
  p.invuln = 9;
  while (p.heal());
  g.melody.start(act.wards[0], act.mood);
  king.setFight(g.fight, 1);
  king.drifting = true;
  king.toX = 500;
  king.toY = 380;
  yield* act.corner === 1 ? presents(g) : waits(g);
  g.duel.engage(2.5);
}

/** Look at him now. */
function* presents(g: Game): Script {
  const { king, fx } = g;
  yield* wait(0.5);
  g.backdrop.change(FIGHTS[g.fight].theme, king.x, king.y);
  audio.king.slam();
  fx.shake(10);
  g.instruments.quake(500, 1);
  king.body.sizeTo = 1.18;
  for (let i = 0; i < king.body.limbs.length; i++) {
    king.body.limbs[i].v += 9;
    audio.king.growPoint(i);
    yield* wait(0.06);
  }
  king.body.flare();
  king.face.gloat = 0.5;
  yield* wait(0.62);
  // One of them has never been stuck on properly, and he hopes you didn't see.
  const n = king.body.limbs.length - 2;
  const l = king.body.limbs[n];
  l.slack = 1;
  audio.workshop.tape(king.x);
  for (let t = 0; t < 0.62; t += DT) {
    if (t > 0.26) [king.face.lookX, king.face.lookY] = [Math.cos(king.body.limbAngle(n)), Math.sin(king.body.limbAngle(n))];
    yield;
  }
  l.slack = 0;
  l.v = 12;
  l.bv = 0;
  king.body.sizeTo = 1;
  king.body.sizeV -= 2;
  fx.shake(4);
  audio.workshop.slap(king.x, 1);
  yield* wait(0.3);
  const line = greeting(1);
  g.speech.say(line, readingTime(line, 1.8), 60);
  yield* wait(0.9);
}

/** Nothing to say, and nothing to show you. The lights go down, and he is there. */
function* waits(g: Game): Script {
  const { king, transformation } = g;
  g.speech.word = null;
  king.x = king.px = king.toX;
  king.y = king.py = king.toY;
  king.vx = king.vy = 0;
  king.body.spinSpeed = 13;
  g.backdrop.change(FIGHTS[g.fight].theme, king.x, king.y);
  transformation.dimTo = 0.62;
  for (let t = 0; t < 2.1; t += DT) {
    king.body.spinSpeed += (4 - king.body.spinSpeed) * 0.012;
    yield;
  }
  transformation.dimTo = 0;
}
