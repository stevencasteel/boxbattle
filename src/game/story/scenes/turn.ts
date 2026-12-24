import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { LISTENS, readingTime } from "@/game/story/words";
import { FIGHTS } from "@/game/world/fights";
import { rack } from "@/game/world/wards";

/** Between two fights at one corner: he hears the phrase, does something worse to himself, and it starts again. */

/** The phrase lands, and he has to stop and hear it ring. */
export function* reel(g: Game): Script {
  const { king } = g;
  audio.band.still();
  // Where he fell, for long enough to see what you have done.
  king.face.dizzy = 1.4;
  yield* wait(1.4);
  king.toX = 500;
  king.toY = 400;
  king.face.dizzy = 0.5;
  king.body.sizeTo = 0.8;
  yield* wait(0.5);
  king.face.awe = 1.3;
  const line = LISTENS[g.fight - 1];
  g.speech.say(line, readingTime(line, 1.9), 56, 215);
  yield* wait(1.6);
}

/** Same corner, another room entirely, and somebody worse in it. */
export function* nextFight(g: Game): Script {
  const { king, fx, arena, transformation } = g;
  const act = FIGHTS[g.fight];
  yield* reel(g);
  yield* REMAKING[g.fight]!(g);
  g.backdrop.change(act.theme, king.x, king.y);
  arena.morph(act.layout, false);
  arena.hang(rack(act.wards[0], act.mood), false, 0.7);
  king.setFight(g.fight, 1);
  king.body.size = 0.7;
  king.body.flare();
  if (transformation.skin) transformation.skin.fade = 0.01;
  transformation.dimTo = 0;
  fx.ring(king.x, king.y, king.r, 520, g.backdrop.theme.text, 14, 0.7);
  fx.shake(12);
  g.instruments.quake(500, 1);
  audio.king.slam();
  audio.band.enter(act.mood);
  g.melody.start(act.wards[0], act.mood);
  yield* wait(1);
  g.duel.engage(1.8);
}

/** What he does to himself in between, by which fight it is for. Each is darker than the last, and none takes long. */
const REMAKING: Partial<Record<number, (g: Game) => Script>> = { 2: stapled, 4: glazed, 5: shut };

/** Anything that will hold him together. */
function* stapled(g: Game): Script {
  const { king, fx, transformation } = g;
  const skin = (transformation.skin = { kind: "staples" as const, t: 0, fade: 0 });
  king.face.awe = 0;
  king.body.sizeTo = 0.85;
  yield* wait(0.1);
  for (const [i, gap] of [0.2, 0.17, 0.12, 0.1, 0.08, 0.08, 0.07].entries()) {
    skin.t = (i + 1) / 7;
    king.body.sizeV -= 2.2;
    king.body.stretchAxis = i * 2.4;
    fx.shake(4, Math.cos(i * 2.4), Math.sin(i * 2.4));
    audio.workshop.staple(king.x);
    yield* wait(gap);
  }
}

/** Something dark, coming in over the steel from outside. He lets it. */
function* glazed(g: Game): Script {
  const { king, transformation } = g;
  const skin = (transformation.skin = { kind: "glass" as const, t: 0, fade: 0 });
  transformation.dimTo = 0.42;
  king.face.awe = 1.4;
  king.body.spinSpeed = 0.12;
  let cracks = 0;
  for (let t = 0; t < 1; t += DT / 1.15) {
    // It comes in jumps, the way cracks do.
    const to = Math.floor(t * 9 + 1) / 9;
    skin.t += (to - skin.t) * 0.34;
    if (Math.floor(t * 9) >= cracks) {
      audio.workshop.growGlass(t);
      king.body.sizeV += 0.7;
      cracks++;
    }
    king.x += (Math.random() - 0.5) * 5 * t;
    yield;
  }
  skin.t = 1;
}

/** The last of the steel, and the last of the light. */
function* shut(g: Game): Script {
  const { king, fx, transformation } = g;
  const skin = (transformation.skin = { kind: "obsidian" as const, t: 0, fade: 0 });
  transformation.dimTo = 0.72;
  king.face.awe = 0;
  king.body.spinSpeed = 0.05;
  yield* wait(0.35);
  for (let i = 0; i < 8; i++) {
    const s = 0.17 - i * 0.012;
    for (let t = 0; t < 1; t += DT / s) {
      skin.t = (i + t) / 8;
      yield;
    }
    skin.t = (i + 1) / 8;
    king.body.sizeV -= 1.3;
    fx.shake(5 + i, 0, 1);
    audio.workshop.shutPlate(i / 7);
  }
  // Nothing at all, for as long as you can stand it.
  yield* wait(0.62);
}
