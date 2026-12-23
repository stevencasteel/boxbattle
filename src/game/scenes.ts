import type { Core, Game } from "./game";
import { DOWNWARD, EIGHT } from "./game";
import { ACTS } from "./acts";
import { OPEN_FLOOR } from "./arena";
import { audio } from "./audio";
import { BLOOD, RED, THEMES } from "./palette";
import { PATHS } from "./path";
import { Player } from "./player";
import { WORDMARK } from "./render/wordmark";
import { save } from "./save";
import { wait, type Script } from "./script";
import { DT, FLOOR, PHRASE, R, SPIKE_Y, T } from "./tuning";
import { rack } from "./ward";
import { FOUR, HAD_FOUR, HUSH, LISTENS, RULE, SO_IT_ENDS, WALK } from "./words";

/** Everything that happens when nobody is fighting: how he arrives, how he leaves, and how it ends. */

export function* intro(g: Game, x: number, y: number): Script {
  const { king, arena, fx } = g;
  const [act] = ACTS;
  audio.bell();
  audio.still();
  fx.shake(12);
  g.freeze(0.2);
  for (const b of arena.bells) {
    if (b.letter) b.falling = { vx: (b.x - 500) * 0.9 + (Math.random() - 0.5) * 120, vy: -240 - Math.random() * 260, va: (Math.random() - 0.5) * 7 };
  }
  g.setTheme(act.theme, x, y);
  king.setAct(0, 1, false);
  king.here = true;
  king.x = king.px = x;
  king.y = king.py = y;
  king.vx = king.vy = 0;
  king.tx = 500;
  king.ty = 390;
  king.s = 0.2;
  king.sTo = 0.72;
  king.awe = 0.7;
  yield* wait(0.62);
  // One point at a time, up to five; then all of them together.
  king.sTo = 1;
  yield* king.unfurl(0.13);
  fx.shake(9);
  fx.ring(king.x, king.y, king.r, 330, g.theme.text, 10, 0.5);
  g.quake(500, 0.8);
  audio.slam();
  g.raise(act.wards[0], act.mood);
  arena.morph(act.layout, false);
  // The bells come down once he has finished talking.
  arena.hang(rack(act.wards[0], act.mood), false, 2.6);
  g.say("APHELION", 2.1, 104, 205, true);
  yield* wait(1.35);
  king.gloat = 0.9;
  g.say(g.line(0), 1.9);
  yield* wait(1.1);
  g.notes = 0;
  g.engage(4);
  yield* wait(1.1);
  if (g.scene !== "fight" || g.exposed) return;
  g.told = 1;
  g.say(RULE, 4.6, 38, 425);
}

/** The phrase lands, and he has to stop and hear it ring. */
export function* reel(g: Game): Script {
  const { king } = g;
  audio.still();
  king.tx = 500;
  king.ty = 400;
  king.dizzy = 0.5;
  king.sTo = 0.8;
  yield* wait(0.5);
  king.awe = 1.3;
  g.say(LISTENS[g.act - 1], 1.9, 56, 215);
  yield* wait(1);
}

/** Same corner, another room entirely. */
export function* change(g: Game): Script {
  const { king, fx, arena } = g;
  const act = ACTS[g.act];
  yield* reel(g);
  g.setTheme(act.theme, king.x, king.y);
  arena.morph(act.layout, false);
  arena.hang(rack(act.wards[0], act.mood), false, 0.7);
  king.setAct(g.act, 1);
  king.s = 0.6;
  king.flourish();
  fx.ring(king.x, king.y, king.r, 520, g.theme.text, 14, 0.7);
  fx.shake(12);
  g.quake(500, 1);
  audio.slam();
  audio.enter(act.mood);
  g.raise(act.wards[0], act.mood);
  yield* wait(1);
  g.engage(1.8);
}

/** He goes through the wall. What he leaves is a way out. */
export function* flee(g: Game): Script {
  const { king, fx } = g;
  const { corner: side } = ACTS[g.act - 1];
  const { dx, dy, themes } = PATHS[side];
  yield* reel(g);
  king.free = false;
  king.awe = 0;
  for (let t = 0; t < 0.42; t += DT) {
    king.vx = -dx * 260 * t;
    king.vy = -dy * 260 * t;
    king.sTo = 0.8 - t * 0.3;
    yield;
  }
  king.sTo = 1;
  king.vx = dx * 1900;
  king.vy = dy * 1900;
  king.spinV = 12;
  audio.rush();
  while (king.x < R - 30 && king.y > T + 30) yield;
  fx.shake(16);
  g.freeze(0.09);
  audio.slam();
  g.quake(king.x, 1.2);
  fx.burst(king.x, king.y, 26, g.theme.slab, 620, Math.atan2(-dy, -dx), 1.3);
  for (let i = 0; i < 7; i++) fx.chunk(king.x + (Math.random() - 0.5) * 160 * Math.abs(dy), king.y + (Math.random() - 0.5) * 160 * Math.abs(dx), Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 2, 420, 46, 34, g.theme.slab);
  fx.ring(king.x, king.y, 30, 380, g.theme.text, 14, 0.6);
  g.lay(side);
  g.setTheme(themes[0], king.x, king.y);
  g.player.invuln = 0.6;
  king.free = true;
  king.spinV = 0.35;
  g.go("path");
}

/** Another corner, two more points or four. */
export function* corner(g: Game): Script {
  const { king, fx, player: p } = g;
  const act = ACTS[g.act];
  audio.still();
  p.invuln = 9;
  while (p.heal());
  king.free = true;
  king.tx = 500;
  king.ty = 380;
  king.awe = 0.5;
  yield* wait(0.55);
  // He holds his breath.
  king.sTo = 0.6;
  for (let t = 0; t < 0.4; t += DT) {
    king.x += (Math.random() - 0.5) * 7 * (t / 0.4);
    yield;
  }
  g.setTheme(act.theme, king.x, king.y);
  g.raise(act.wards[0], act.mood);
  king.setAct(g.act, 1, false);
  king.awe = 0.35;
  king.s = 0.6;
  audio.slam();
  fx.shake(10);
  g.quake(500, 1);
  yield* king.unfurl(act.corner === 1 ? 0.075 : 0.055);
  king.gloat = 1;
  g.say(g.line(act.corner), 2, 60);
  yield* wait(1.1);
  g.engage(2.5);
  if (act.corner !== 1) return;
  // The rules have changed, and it is only fair to say so.
  yield* wait(1.2);
  if (!g.exposed) g.say(HUSH, 3.6, 38, 425);
}

/** The last phrase. He lets go, and so does the floor. */
export function* collapse(g: Game): Script {
  const { king, fx, arena, player: p } = g;
  audio.still();
  audio.break();
  king.tx = 500;
  king.ty = 400;
  king.spinV = 0.12;
  king.awe = 99;
  arena.morph({ slabs: [], start: OPEN_FLOOR.start }, false);
  arena.hang([], false);
  yield* wait(0.9);
  g.say(LISTENS[g.act - 1], 1.7, 60, 215);
  for (let t = 0; t < 1; t += DT) {
    king.sTo = 1 - t * 0.2;
    king.x += (Math.random() - 0.5) * 8 * t;
    yield;
  }
  const { x, y, a } = king.lose(0);
  fx.chunk(x, y, a, 420, 44, 30, king.bit(0));
  audio.shed(0);
  yield* wait(0.45);
  king.free = false;
  king.vx = 0;
  king.vy = -260;
  while (king.y < SPIKE_Y) {
    king.vy += 2600 * DT;
    yield;
  }
  audio.slam();
  fx.shake(16, 0, 1);
  g.quake(king.x, 1.4);
  fx.burst(king.x, SPIKE_Y, 26, BLOOD, 700, -Math.PI / 2, 1.1);
  // And there is nothing under you either.
  g.lay(2);
  g.setTheme(DOWNWARD, king.x, SPIKE_Y);
  p.invuln = 0.8;
  g.go("path");
}

/** Four of them, and four of you. */
export function* ending(g: Game): Script {
  const { player: p, king, arena } = g;
  if (!g.core) g.square(king.x, Math.min(king.y, 700));
  const c = g.core!;
  g.setTheme(THEMES.light, p.x, p.y);
  audio.still();
  p.invuln = 99;
  while (p.heal());
  while (!c.landed) yield;
  yield* wait(0.9);
  // The first thing he sees is himself.
  c.openTo = 1;
  yield* wait(0.75);
  g.say(FOUR, 1.7, 60, 330);
  yield* wait(1.1);
  c.lookX = Math.sign(p.x - c.x) || 1;
  c.lookY = 0;
  yield* wait(0.9);
  g.say(HAD_FOUR, 3, 60, 330);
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
  if (arena.wheels.length) arena.sweep();
  g.gaze = { x: 40, y: 700 };
  g.lay(3);
  g.go("home");
  yield* wait(0.9);
  g.gaze = null;
  for (const [i, line] of WALK.entries()) {
    while (500 - p.x < 560 + i * 900) yield;
    g.say(line, 2.8, 54, 330);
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
  g.say(SO_IT_ENDS, 2.4, 54, 250);
  yield* wait(1.9);
  audio.still();
  c.sq = 0.6;
  yield* wait(0.18);
  audio.jump(true);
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
  g.eye = 1;
  fx.ring(500, WORDMARK.eyeY, 20, 180, RED, 6, 0.5);
  fx.shake(4, 0, 1);
  for (const b of g.arena.bells) if (b.letter) b.sqV = 3.5;
  g.raise(EIGHT, "home");
  g.blaze = 99;
  yield* wait(0.5);
  for (let i = 0; i < PHRASE; i++) {
    g.rung = Array.from({ length: i + 1 }, (_, k) => k);
    g.blaze = 99;
    g.pulse[i] = 1;
    g.joltV[i] += 260;
    audio.resolve(i);
    // You both look up as it climbs.
    const [x, y] = g.organ.spots[i];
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
  const { faces, player: p, input } = g;
  const scene = six(g);
  for (const a of ["jump", "slash", "dash"] as const) input.take(a);
  while (!scene.next().done && !(save.wins && (input.take("jump") || input.take("slash") || input.take("dash")))) yield;
  g.core = g.gaze = null;
  g.eye = 0;
  if (!faces.carton.you.in) {
    faces.clear();
    faces.carton.stand(330, 94, true);
  }
  p.place(faces.carton.x, FLOOR - 20);
  p.tucked = true;
  p.invuln = 0;
}

/** What they were for. */
export function* six(g: Game): Script {
  const { faces, player: p, fx } = g;
  const { carton: box, tail } = faces;
  yield* wait(0.5);
  p.led = 690;
  faces.untie();
  g.gaze = { x: tail.x[4], y: tail.y[4] };
  yield* wait(0.5);
  g.gaze = { x: box.x, y: FLOOR - 40 };
  yield* wait(0.35);
  // That is a noise he knows.
  const c: Core = (g.core = { x: 500, y: WORDMARK.eyeY, px: 500, py: WORDMARK.eyeY, vx: 0, vy: 0, sq: 1.3, sqV: 0, calm: 0, landed: true, soft: false, open: 1, openTo: 1, blink: 2, lookX: -0.5, lookY: 0.8, size: 26, to: null });
  g.eye = 0;
  audio.pop();
  // Not quite his whole height, or he would think he was going for a walk.
  yield* hop(c, 590, FLOOR - 20, 0.6, 90, 39.9);
  audio.thud();
  g.dust(c.x, FLOOR, 5);
  c.sq = 0.6;
  while (!box.laid) yield;
  yield* wait(0.3);
  // You look at each other, and back at it.
  g.gaze = { x: p.x, y: p.y };
  p.glance(c.x - p.x, 0);
  yield* wait(0.5);
  g.gaze = { x: box.x, y: FLOOR - 60 };
  yield* wait(0.25);
  audio.box(0);
  box.jog(-2);
  yield* wait(0.2);
  for (const [k, i] of [1, 2, 3, 4].entries()) {
    box.to[i] = 1;
    yield* wait(0.17);
    audio.box(k + 1);
    fx.shake(2, 0, 1);
    yield* wait(0.13);
  }
  // The lid stays back. Somebody will want to get in.
  box.cover = -0.25;
  box.jog(2);
  yield* wait(0.55);
  c.sq = 0.6;
  yield* wait(0.16);
  audio.jump(true);
  yield* hop(c, ...box.mouth, 0.55, 130, 39.9);
  g.core = null;
  box.receive(box.him);
  audio.thud();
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
  p.squash(1.25, 0.72);
  yield* wait(0.1);
  audio.jump(true);
  p.led = null;
  yield* hop(p, ...box.mouth, 0.6, 150);
  p.tucked = true;
  box.him.want = 0;
  box.receive(box.you);
  box.cover = 1;
  audio.box(5);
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
