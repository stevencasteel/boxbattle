/**
 * Every place is a pop-up book: sheets of card standing one behind another, going by at different speeds. This works
 * out where each of them is, from where you are looking, and lays it down.
 */

import type { Ctx } from "@/art/paper/pen";
import { clamp, overshoot } from "@/engine/math";
import type { Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { DEPTHS, type Depth } from "./depths";
import { MIDDLE, blank, wayOf, type Place } from "./place";
import { PLACES } from "./places";
import { BLEED, wraps } from "./printing";
import { isExact, printOf, snap, type Print } from "./prints";
import { isDay } from "./tones";

/** Where you are looking at the scenery from. */
export interface Viewpoint {
  /** The corner of the window, in the world. */
  x: number;
  y: number;
  /** And how far we had come before that. */
  pastX: number;
  pastY: number;
  time: number;
  /** The frame is being shaken: what is far away hardly notices. */
  shakeX: number;
  shakeY: number;
  /** Which side of the room you are on, from -1 to 1 each way. */
  leanX: number;
  leanY: number;
  /** Seconds since the page was turned to this place, or, if it is the one being left, away from it. */
  since: number;
  leaving: boolean;
  /** How long the road is, if this is one: less than nothing, if it goes up or back. */
  road: number;
}

/** Seconds a sheet takes to stand up. */
const UNFOLD = 0.6;
/** How far a sheet has got with standing up: 0 flat on the page, 1 upright, and a little over on the way. */
function upright(th: Theme, depth: Depth, v: Viewpoint): number {
  // At home there is nothing left to show anybody.
  if (isDay(th) && !v.leaving && PLACES.get(th)!.wrap === "x") return 1;
  const { rises } = DEPTHS[depth];
  if (v.leaving) return 1 - clamp((v.since - 0.1 + rises * 0.5) / 0.9) ** 2;
  const t = (v.since - rises) / UNFOLD;
  // Slow to leave the page, and then all at once.
  return t >= 1 ? 1 : t <= 0 ? 0 : overshoot(t ** 1.7);
}

/** Go to where this sheet is: whatever belongs to it is drawn in its own place on it. False while it is still flat. */
export function moveToSheet(ctx: Ctx, th: Theme, depth: Depth, v: Viewpoint): boolean {
  const s = upright(th, depth, v);
  if (s <= 0.01) return false;
  const { speed, sway, lean } = DEPTHS[depth];
  const place = PLACES.get(th)!;
  if (s !== 1) {
    // Hinged along the bottom of the page, or the top if it is what you are looking through; and nearer to you
    // the flatter it lies.
    const hinge = speed > 1 ? 0 : SIZE;
    ctx.translate(500, hinge);
    ctx.scale(1 + (1 - s) * 0.22, s);
    ctx.translate(-500, -hinge);
  }
  const rock = place.rock?.[depth];
  if (rock) {
    ctx.translate(MIDDLE.x, MIDDLE.y);
    ctx.rotate(Math.sin(v.time * 0.31 + speed * 4) * rock);
    ctx.translate(-MIDDLE.x, -MIDDLE.y);
  }
  const still = 1 - Math.min(1, speed);
  const swaying = wraps(place, depth)[0] ? 0 : Math.sin(v.time * 0.37 + speed * 9) * sway;
  ctx.translate(snap(swaying - v.shakeX * still - v.leanX * lean), snap(-v.shakeY * still - v.leanY * lean * 0.4));
  return true;
}

/** Only the parts of it that have anything on them, and are in the window. */
function lay(ctx: Ctx, print: Print, x: number, y: number, bent: boolean): void {
  const { img, width, left, top } = print;
  const k = SIZE / width;
  for (const [px, py, w, h] of bent || !isExact(print) ? print.islands : print.tiles) {
    const [dx, dy] = [x + px * k, y + py * k];
    if (dx < SIZE + BLEED && dx + w * k > -BLEED && dy < SIZE + BLEED && dy + h * k > -BLEED)
      ctx.drawImage(img, px - left, py - top, w, h, dx, dy, w * k, h * k);
  }
}

/** One that turns. A pixel of each part lies over the next, so that no join shows. */
function layTurned(ctx: Ctx, { img, width, left, top, tiles }: Print): void {
  const k = SIZE / width;
  for (const [x, y, w, h] of tiles) {
    const [x0, y0] = [Math.max(0, x - left - 1), Math.max(0, y - top - 1)];
    const [x1, y1] = [Math.min(img.width, x - left + w + 1), Math.min(img.height, y - top + h + 1)];
    ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, (x0 + left) * k, (y0 + top) * k, (x1 - x0) * k, (y1 - y0) * k);
  }
}

/** Where in its thousand units a sheet has got to, as a place at or just before the edge of the window. */
const wrapped = (o: number): number => -(snap(((-o % SIZE) + SIZE) % SIZE) % SIZE);
/** How far it has gone by. */
export function scrolled(th: Theme, depth: Depth, v: Viewpoint): [x: number, y: number] {
  const way = wayOf(PLACES.get(th)!, depth);
  const { speed } = DEPTHS[depth];
  return [way?.includes("x") ? wrapped(-(v.x + v.pastX) * speed) : 0, way?.includes("y") ? wrapped(-(v.y + v.pastY) * speed) : 0];
}

/** One sheet of a place, wherever it has got to. */
export function drawSheet(ctx: Ctx, th: Theme, depth: Depth, v: Viewpoint): void {
  const place = PLACES.get(th)!;
  if (place[depth] === blank && !place.marks) return;
  ctx.save();
  if (moveToSheet(ctx, th, depth, v)) {
    const s = upright(th, depth, v);
    if (s < 1 && DEPTHS[depth].speed < 1) {
      // Its shadow, on whatever is already standing behind it.
      const g = ctx.createLinearGradient(0, SIZE, 0, -200);
      g.addColorStop(0, `rgb(0 0 0 / ${(1 - s) * (isDay(th) ? 0.24 : 0.6)})`);
      g.addColorStop(1, "rgb(0 0 0 / 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-100, -200, SIZE + 200, SIZE + 240);
    }
    const print = printOf(th, depth);
    const [across, down] = wraps(place, depth);
    const [sx, sy] = scrolled(th, depth, v);
    const x = across ? wrapped(sx - (place.drift?.[depth] ?? 0) * v.time) : 0;
    const y = down ? wrapped(sy) : 0;
    if (place.rock && s === 1) layTurned(ctx, print);
    else for (let i = 0; i <= +across; i++) for (let j = 0; j <= +down; j++) lay(ctx, print, x + i * SIZE, y + j * SIZE, s !== 1);
    if (v.road) marks(ctx, th, place, depth, v);
  }
  ctx.restore();
}

/** What there is only one of, all the way along. */
function marks(ctx: Ctx, th: Theme, place: Place, depth: Depth, v: Viewpoint): void {
  place.marks?.forEach((m, i) => {
    if (m.depth !== depth) return;
    const gone = snap((m.at * v.road - (place.wrap === "x" ? v.x : v.y)) * DEPTHS[depth].speed);
    const [x, y] = place.wrap === "x" ? [m.x + gone, m.y] : [m.x, m.y + gone];
    if (x > SIZE || y > SIZE || x + m.w < 0 || y + m.h < 0) return;
    ctx.drawImage(printOf(th, i).img, x, y, m.w, m.h);
  });
}
