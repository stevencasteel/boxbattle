import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { Player } from "@/game/player/player";
import { Core } from "@/game/story/core";
import { WORDMARK } from "@/game/story/wordmark";
import { FLOOR } from "@/game/tuning";

/** After the last word: six squares, folded into a carton, with both of you in it. */

/** And then there is this. Once you have seen it you needn't again: `seen` is from before this run was written down. */
export function* afterwards(g: Game, seen: boolean): Script {
  const { companions, player: p, input } = g;
  const scene = foldCarton(g);
  for (const a of ["jump", "slash", "dash"] as const) input.take(a);
  while (!scene.next().done && !(seen && (input.take("jump") || input.take("slash") || input.take("dash")))) yield;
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

/** What the six squares were for. */
function* foldCarton(g: Game): Script {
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

/** From here to there, in a curve, taking exactly this long about it. */
function* hop(q: Core | Player, x: number, y: number, s: number, up: number, size?: number): Script {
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
