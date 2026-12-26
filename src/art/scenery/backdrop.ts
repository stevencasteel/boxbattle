/** Everything behind the fight, and everything hanging in front of it, in order. */

import type { Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { THEMES, type Theme } from "@/game/palette";
import { FAR } from "@/game/tuning";
import type { Depth } from "./depths";
import { drawDial } from "./dial/dial";
import { drawHanging } from "./hanging/hanging";
import { drawInstrument } from "./instruments/instruments";
import { motes, shafts } from "./light";
import { drawSheet, type Viewpoint } from "./parallax";
import { PLACES } from "./places";
import { snap } from "./prints";
import { drawSky } from "./sun";

/** Where you are in the room, a little behind where you really are. */
let leanX = 0;
let leanY = 0;
let last = 0;
/** Where the scenery is seen from, this frame. */
export function viewpoint(g: Game, x: number, y: number, shakeX: number, shakeY: number): Viewpoint {
  const { player: p, road, time } = g;
  const k = 1 - Math.exp(-4 * clamp(time - last));
  last = time;
  // By where you are in the window, and not in the room: some of them are a good deal longer than that.
  leanX += ((road ? 0 : clamp((p.x - g.cam.x - 500) / 460, -1, 1)) - leanX) * k;
  leanY += ((road ? 0 : clamp((p.y - g.cam.y - 600) / 460, -1, 1)) - leanY) * k;
  const long = road ? road.plan.long * (road.plan.dx + road.plan.dy) : 0;
  return {
    x,
    y,
    pastX: g.cam.gone.x,
    pastY: g.cam.gone.y,
    time,
    shakeX,
    shakeY,
    leanX,
    leanY,
    since: g.backdrop.age,
    leaving: false,
    road: long,
  };
}
/** The place being left folds away again. Not at the end: there the light only changes. */
const viewOf = (g: Game, th: Theme, v: Viewpoint): Viewpoint =>
  g.backdrop.wipe?.from !== th ? v : g.backdrop.theme === THEMES.light ? { ...v, since: 99 } : { ...v, leaving: true };

/** From the sky forward, as far as the fight. */
export function behind(ctx: Ctx, g: Game, th: Theme, from: Viewpoint): void {
  const v = viewOf(g, th, from);
  ctx.save();
  // The sky is too far away to be shaken.
  ctx.translate(-v.shakeX, -v.shakeY);
  drawSky(ctx, th, g.backdrop.sun);
  ctx.restore();
  const { dial, brighter } = PLACES.get(th)!;
  // Light that is in the picture comes from behind everything that was built, and not from in front of it.
  const beyond = brighter === "ahead";
  const sheet = (depth: Depth) => {
    drawSheet(ctx, th, depth, v);
    if (dial?.on === depth) drawDial(ctx, g, th, dial, v);
  };
  if (dial?.on === "sky") drawDial(ctx, g, th, dial, v);
  sheet("deep");
  if (beyond) shafts(ctx, g, th);
  sheet("far");
  drawHanging(ctx, g, th, "far", v);
  instruments(ctx, g, th, v, true);
  if (!beyond) shafts(ctx, g, th);
  sheet("mid");
  drawHanging(ctx, g, th, "mid", v);
  motes(ctx, g, v, false);
  instruments(ctx, g, th, v, false);
  drawSheet(ctx, th, "near", v);
  drawHanging(ctx, g, th, "near", v);
}

/** What you are looking through. */
export function inFront(ctx: Ctx, g: Game, th: Theme, from: Viewpoint): void {
  const v = viewOf(g, th, from);
  drawSheet(ctx, th, "front", v);
  drawHanging(ctx, g, th, "front", v);
  drawSheet(ctx, th, "close", v);
}

/** What fills up as you play. On the road it is a part of the distance, and goes by as slowly as that does. */
function instruments(ctx: Ctx, g: Game, th: Theme, v: Viewpoint, far: boolean): void {
  // Not where he has never been: there are no bells there to fill it.
  if (!PLACES.get(th)!.dial) return;
  for (const o of [g.instruments.old, g.instruments.now]) {
    if (!o || o.far !== far) continue;
    const [x, y] = [snap((o.home.x - v.x) * FAR), snap((o.home.y - v.y) * FAR)];
    ctx.save();
    ctx.translate(x - v.shakeX * 0.45, y - v.shakeY * 0.45);
    if (o === g.instruments.now) drawInstrument(ctx, o, th, g.time, g.instruments.pulse, g.instruments.jolt, x, y);
    else drawInstrument(ctx, o, th, g.time, STILL, STILL, x, y);
    ctx.restore();
  }
}
/** Nobody is ringing the last one any more. */
const STILL = new Array<number>(16).fill(0);
