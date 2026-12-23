import type { Game } from "@/game/game";
import { FIGHTS } from "@/game/world/fights";
import { OPEN_FLOOR } from "@/game/world/ground";
import { lay } from "@/game/road";
import { audio } from "@/audio/audio";
import { LAYER } from "@/game/king/transformation";
import { BLOOD, RED, THEMES } from "@/game/palette";
import { ROADS } from "@/game/world/roads/roads";
import { Player } from "@/game/player/player";
import { Core, uncover } from "./core";
import { WORDMARK } from "./wordmark";
import { persist, save } from "@/game/save";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { FLOOR, PHRASE, R, SPIKE_Y, T } from "@/game/tuning";
import { EIGHT, rack } from "@/game/world/wards";
import { FOUR, HAD_FOUR, LISTENS, SO_IT_ENDS, WALK, greeting } from "./words";

/** Everything that happens when nobody is fighting: how he arrives, how he leaves, and how it ends. */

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
  if (!met) yield* fifth(g);
  g.gaze = null;
  stickOn(g);
  yield* wait(met ? 0.35 : 0.75);
  king.toX = 500;
  king.toY = 390;
  king.drifting = true;
  g.melody.start(g.shield.ward, act.mood);
  arena.morph(act.layout, false);
  // The bells come down once he has finished talking.
  arena.hang(rack(g.shield.ward, act.mood), false, met ? 1.2 : 1.9);
  g.speech.say("APHELION", 2.1, 104, 205, true);
  yield* wait(met ? 0.9 : 1.35);
  king.face.gloat = 0.9;
  transformation.clear();
  g.speech.say(greeting(0), 1.9);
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

/** Four corners. He looks at every one of them, and then at how many you have. */
function* fifth(g: Game): Script {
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

/** On it goes, with the flat of his hand, not quite straight, and it doesn't stay up. */
function stickOn(g: Game): void {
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

/** The phrase lands, and he has to stop and hear it ring. */
export function* reel(g: Game): Script {
  const { king } = g;
  audio.band.still();
  king.toX = 500;
  king.toY = 400;
  king.face.dizzy = 0.5;
  king.body.sizeTo = 0.8;
  yield* wait(0.5);
  king.face.awe = 1.3;
  g.speech.say(LISTENS[g.fight - 1], 1.9, 56, 215);
  yield* wait(1);
}

/** Same corner, another room entirely, and somebody worse in it. */
export function* change(g: Game): Script {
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
export function* corner(g: Game): Script {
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
  g.speech.say(greeting(1), 1.8, 60);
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
  yield* afterwards(g);
  g.finish();
}

/** And then there is g. Once you have seen it you needn't again. */
export function* afterwards(g: Game): Script {
  const { companions, player: p, input } = g;
  const scene = six(g);
  for (const a of ["jump", "slash", "dash"] as const) input.take(a);
  while (!scene.next().done && !(save.wins && (input.take("jump") || input.take("slash") || input.take("dash")))) yield;
  g.core = g.gaze = null;
  g.sleeper.eye = 0;
  if (!companions.carton.you.in) {
    companions.clear();
    companions.carton.stand(330, 94, true);
  }
  p.place(companions.carton.x, FLOOR - 20);
  p.tucked = true;
  p.invuln = 0;
}

/** What they were for. */
export function* six(g: Game): Script {
  const { companions, player: p, fx } = g;
  const { carton: box, tail } = companions;
  yield* wait(0.5);
  p.led = 690;
  companions.untie();
  g.gaze = { x: tail.x[4], y: tail.y[4] };
  yield* wait(0.5);
  g.gaze = { x: box.x, y: FLOOR - 40 };
  yield* wait(0.35);
  // That is a noise he knows.
  const c = (g.core = new Core(500, WORDMARK.eyeY, {
    vy: 0,
    sq: 1.3,
    landed: true,
    open: 1,
    openTo: 1,
    blink: 2,
    lookX: -0.5,
    lookY: 0.8,
    size: 26,
  }));
  g.sleeper.eye = 0;
  audio.story.pop();
  // Not quite his whole height, or he would think he was going for a walk.
  yield* hop(c, 590, FLOOR - 20, 0.6, 90, 39.9);
  audio.story.thud();
  g.dust(c.x, FLOOR, 5);
  c.sq = 0.6;
  while (!box.laid) yield;
  yield* wait(0.3);
  // You look at each other, and back at it.
  g.gaze = { x: p.x, y: p.y };
  p.pose.glance(c.x - p.x, 0);
  yield* wait(0.5);
  g.gaze = { x: box.x, y: FLOOR - 60 };
  yield* wait(0.25);
  audio.story.raiseSide(0);
  box.jog(-2);
  yield* wait(0.2);
  for (const [k, i] of [1, 2, 3, 4].entries()) {
    box.to[i] = 1;
    yield* wait(0.17);
    audio.story.raiseSide(k + 1);
    fx.shake(2, 0, 1);
    yield* wait(0.13);
  }
  // The lid stays back. Somebody will want to get in.
  box.cover = -0.25;
  box.jog(2);
  yield* wait(0.55);
  c.sq = 0.6;
  yield* wait(0.16);
  audio.player.jump(true);
  yield* hop(c, ...box.mouth, 0.55, 130, 39.9);
  g.core = null;
  box.receive(box.him);
  audio.story.thud();
  g.dust(box.x, FLOOR, 5);
  yield* wait(0.45);
  Object.assign(box.him, { want: 1, lookX: 0, lookY: 0 });
  g.gaze = { x: box.x, y: FLOOR - 100 };
  yield* wait(0.55);
  box.him.lookX = 1;
  yield* wait(0.55);
  // Oh. He is in the middle.
  box.him.to = -21;
  box.him.blink = 0;
  box.jog(0.8);
  yield* wait(0.6);
  p.pose.squash(1.25, 0.72);
  yield* wait(0.1);
  audio.player.jump(true);
  p.led = null;
  yield* hop(p, ...box.mouth, 0.6, 150);
  p.tucked = true;
  box.him.want = 0;
  box.receive(box.you);
  box.cover = 1;
  audio.story.raiseSide(5);
  fx.shake(3, 0, 1);
  g.dust(box.x, FLOOR, 7);
  yield* wait(0.75);
  // One of them wants to see out, and then of course the other does.
  Object.assign(box.him, { want: 1, lookX: 0.2, lookY: -0.3 });
  yield* wait(0.4);
  Object.assign(box.you, { want: 1, lookX: -1, lookY: 0 });
  yield* wait(0.35);
  box.him.lookX = 1;
  box.him.lookY = 0;
  yield* wait(0.75);
  box.him.blink = 0;
  yield* wait(0.3);
  for (const q of [box.him, box.you]) q.lookX = q.lookY = 0;
  yield* wait(0.25);
  box.you.blink = 0;
  yield* wait(0.5);
}

/** From here to there, in a curve, taking exactly g long about it. */
export function* hop(q: Core | Player, x: number, y: number, s: number, up: number, size?: number): Script {
  const [x0, y0] = [q.x, q.y];
  const from = "size" in q ? q.size : 0;
  for (let t = DT / s; t < 1; t += DT / s) {
    q.x = x0 + (x - x0) * t;
    q.y = y0 + (y - y0) * t - Math.sin(t * Math.PI) * up;
    q.vy = 0;
    if ("size" in q && size) {
      q.landed = true;
      q.size = from + (size - from) * t;
      q.sq = 1 + Math.sin(t * Math.PI) * 0.25;
    } else if (q instanceof Player) q.ground = null;
    yield;
  }
  q.x = x;
  q.y = y;
}
