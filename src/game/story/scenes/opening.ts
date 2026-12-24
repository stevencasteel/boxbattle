import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { LAYER } from "@/game/king/transformation";
import { RED } from "@/game/palette";
import { persist, save } from "@/game/save";
import { NAME, greeting, readingTime } from "@/game/story/words";
import { FLOOR, T } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { rack } from "@/game/world/wards";

/** How he arrives: up into the ceiling, down out of it as a folded strip of card, and one more corner stuck on. */

/** `x` and `y` are where he has been asleep: in the O the first time, and after that wherever he had got to. */
export function* intro(g: Game, x: number, y: number): Script {
  const { king, arena, fx, transformation } = g;
  const [act] = FIGHTS;
  // The first time, he takes his time over it.
  const met = save.wins > 0 || !!save.said.met;
  save.said.met = 1;
  persist();
  audio.story.tollTitle();
  audio.band.still();
  fx.shake(12);
  g.clock.freeze(0.2);
  for (const b of arena.bells) {
    if (b.letter)
      b.falling = { vx: (b.x - 500) * 0.9 + (Math.random() - 0.5) * 120, vy: -240 - Math.random() * 260, va: (Math.random() - 0.5) * 7 };
  }
  g.backdrop.change(act.theme, x, y);
  // Up into the roof, to put something on.
  fx.streaks.push({ x0: x, y0: y, x1: x, y1: T - 60, life: 1.6, color: RED });
  fx.burst(x, y, 7, RED, 260, -Math.PI / 2, 0.6);
  audio.king.rush();
  g.gaze = { x: 500, y: T };
  yield* wait(met ? 0.35 : 0.6);
  yield* unfold(g, met ? 0.17 : 0.3);
  king.face.gloat = 0;
  if (!met) yield* countCorners(g);
  g.gaze = null;
  stickPointOn(g);
  yield* wait(met ? 0.35 : 0.75);
  king.toX = 500;
  king.toY = 390;
  king.drifting = true;
  g.melody.start(g.shield.ward, act.mood);
  arena.morph(act.layout, false);
  // The bells come down once he has finished talking.
  arena.hang(rack(g.shield.ward, act.mood), false, met ? 1.2 : 1.9);
  g.speech.say(NAME, 2.1, 104, 205, true);
  yield* wait(met ? 0.9 : 1.35);
  king.face.gloat = 0.9;
  transformation.clear();
  const line = greeting(0);
  g.speech.say(line, readingTime(line, 1.9));
  yield* wait(1.1);
  g.run.notes = 0;
  g.duel.engage(4);
}

/** A strip of card comes down out of the ceiling and falls open, a leaf at a time, and it is him. */
function* unfold(g: Game, gap: number): Script {
  const { king, fx, transformation, player: p } = g;
  king.setFight(0, 1);
  const crooked = king.body.limbs.length - 1;
  Object.assign(king.body.limbs[crooked], { out: false, len: 0 });
  const side = king.r * 1.7;
  // Beside you, so that you can see how much of him there is.
  const x = p.x < 500 ? Math.max(500, p.x + 190) : Math.min(500, p.x - 190);
  const floor = FLOOR - side / 2;
  const strip = (transformation.strip = { x, y: T - side, side, open: 0 });
  for (let v = 500; strip.y < floor; v += 5200 * DT) {
    strip.y = Math.min(floor, strip.y + v * DT);
    yield;
  }
  thump(g, x - side * 0.37, 0);
  yield* wait(gap * 1.25);
  for (let i = 1; i <= 3; i++) {
    for (let t = 0; t < 1; t += DT / 0.15) {
      strip.open = i - 1 + t * t;
      yield;
    }
    strip.open = i;
    thump(g, x + side * (i / 4 - 0.25), i);
    yield* wait(gap);
  }
  transformation.strip = null;
  king.here = true;
  king.drifting = false;
  king.x = king.px = king.toX = x;
  king.y = king.py = king.toY = floor;
  king.vx = king.vy = 0;
  king.body.spin = 0;
  king.body.size = king.body.sizeTo = 1;
  king.body.sizeV = 1.2;
  fx.burst(x, FLOOR, 5, g.backdrop.theme.slab, 200, -Math.PI / 2, 1.3);
}

function thump(g: Game, x: number, i: number): void {
  g.fx.shake(6 + i * 2, 0, 1);
  g.dust(x, FLOOR, 5);
  g.instruments.quake(x, 0.4 + i * 0.15);
  audio.workshop.openFlap(i);
}

/** Four corners. He looks at every one of them, and then at how many you have. Only the first time. */
function* countCorners(g: Game): Script {
  const { king, player: p } = g;
  const look = function* (x: number, y: number, s: number): Script {
    for (let t = 0; t < s; t += DT) {
      [king.face.lookX, king.face.lookY] = [x, y];
      yield;
    }
  };
  yield* wait(0.3);
  for (const [x, y] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [0.9, 0.9],
    [-0.9, 0.9],
  ])
    yield* look(x, y, 0.15);
  yield* look(Math.sign(p.x - king.x), 0.2, 0.42);
  king.body.sizeV -= 1.6;
  yield* look(0.1, -1, 0.2);
  audio.workshop.tape(king.x);
  yield* look(0.3, -1, 0.34);
}

/** A fifth. On it goes, with the flat of his hand, not quite straight, and it doesn't stay up. */
function stickPointOn(g: Game): void {
  const { king, fx } = g;
  const l = king.body.limbs[king.body.limbs.length - 1];
  l.out = true;
  l.len = 0.7;
  l.v = 9;
  l.bv = 11;
  king.body.stretchAxis = Math.PI / 2;
  king.body.sizeV += 2.6;
  fx.shake(7, 0, 1);
  const a = king.body.limbAngle(king.body.limbs.length - 1);
  for (let i = 0; i < 5; i++) fx.scrap(king.x + Math.cos(a) * king.r, king.y + Math.sin(a) * king.r, a + (i - 2) * 0.4, 260, 9, LAYER.card);
  audio.workshop.slap(king.x, 1);
  audio.workshop.wrongNote();
}
