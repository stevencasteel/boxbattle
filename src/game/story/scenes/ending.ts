import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { RED, THEMES } from "@/game/palette";
import { lay } from "@/game/road";
import { save } from "@/game/save";
import { uncover } from "@/game/story/core";
import { WORDMARK } from "@/game/story/wordmark";
import { FOUR, HAD_FOUR, SO_IT_ENDS, WALK } from "@/game/story/words";
import { PHRASE } from "@/game/tuning";
import { EIGHT } from "@/game/world/wards";
import { afterwards } from "./afterwards";

/** The two of you at the bottom, the walk home, and him going back to sleep in the O. */

/** Four of them, and four of you. */
export function* ending(g: Game): Script {
  const { player: p, king, arena } = g;
  if (!g.core) uncover(g, king.x, Math.min(king.y, 700));
  const c = g.core!;
  g.backdrop.change(THEMES.light, p.x, p.y);
  audio.band.still();
  p.invuln = 99;
  while (p.heal());
  while (!c.landed) yield;
  yield* wait(0.9);
  // The first thing he sees is himself.
  c.openTo = 1;
  yield* wait(0.75);
  g.speech.say(FOUR, 1.7, 60, 330);
  yield* wait(1.1);
  c.lookX = Math.sign(p.x - c.x) || 1;
  c.lookY = 0;
  yield* wait(0.9);
  g.speech.say(HAD_FOUR, 3, 60, 330);
  // Walk over to him. Or don't; he will understand.
  for (let t = 0; t < 12 && Math.abs(p.x - c.x) > 66; t += DT) {
    c.lookX = Math.sign(p.x - c.x);
    yield;
  }
  c.sqV = -7;
  c.calm = 0.01;
  yield* wait(0.5);
  // The last side of the square. It goes the way he came from.
  while (Math.abs(g.cam.y) > 0) yield;
  if (arena.saws.length) arena.sweep();
  yield* homeward(g);
}

/** The road home, and what he says on the way. */
export function* homeward(g: Game): Script {
  const { player: p } = g;
  g.gaze = { x: 40, y: 700 };
  lay(g, 3);
  g.go("home");
  yield* wait(0.9);
  g.gaze = null;
  for (const [i, line] of WALK.entries()) {
    while (500 - p.x < 560 + i * 900) yield;
    g.speech.say(line, 2.8, 54, 330);
  }
  for (;;) yield;
}

/** The room is just as it was, except for the hole in the O. */
export function* asleep(g: Game): Script {
  const c = g.core!;
  const { player: p, fx } = g;
  c.to = 500;
  for (let t = 0; t < 6 && Math.abs(c.x - 500) > 6; t += DT) yield;
  g.gaze = { x: 500, y: WORDMARK.eyeY };
  yield* wait(0.8);
  g.speech.say(SO_IT_ENDS, 2.4, 54, 250);
  yield* wait(1.9);
  // Those were the last words. Write it down now, in case the page is shut on what comes after.
  const seen = save.wins > 0;
  g.won = g.run.finish();
  audio.band.still();
  c.sq = 0.6;
  yield* wait(0.18);
  audio.player.jump(true);
  const [x0, y0] = [c.x, c.y];
  for (let t = 0; t < 1; t += DT / 0.62) {
    c.landed = true;
    c.x = x0 + (500 - x0) * t;
    c.y = y0 + (WORDMARK.eyeY - y0) * t - Math.sin(t * Math.PI) * 120;
    c.size = 40 - 14 * t;
    c.sq = 1 + Math.sin(t * Math.PI) * 0.3;
    yield;
  }
  g.core = null;
  g.sleeper.eye = 1;
  fx.ring(500, WORDMARK.eyeY, 20, 180, RED, 6, 0.5);
  fx.shake(4, 0, 1);
  for (const b of g.arena.bells) if (b.letter) b.sqV = 3.5;
  g.melody.start(EIGHT, "home");
  g.melody.blaze = 99;
  yield* wait(0.5);
  for (let i = 0; i < PHRASE; i++) {
    g.melody.lit = Array.from({ length: i + 1 }, (_, k) => k);
    g.melody.blaze = 99;
    g.instruments.play(i, 260);
    audio.story.finalNote(i);
    // You both look up as it climbs.
    const [x, y] = g.instruments.now.spots[i];
    g.gaze = { x, y };
    yield* wait(i === PHRASE - 1 ? 1.2 : 0.24);
  }
  g.gaze = null;
  p.invuln = 0;
  yield* afterwards(g, seen);
  g.finish();
}
