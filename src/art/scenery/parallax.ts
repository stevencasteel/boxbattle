import type { Ctx } from "@/art/paper/pen";
import { DRIFT, LEAN, RISE, SPEED } from "./depths";
import { Place, nothing, type Depth } from "./place";
import { PLACES } from "./places";
import { BLEED, joins } from "./printing";
import { get, snap, wanted, type Print } from "./prints";
import { isDay } from "./tones";
import { clamp, overshoot } from "@/engine/math";
import type { Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** TEMP */

export interface Look {
  cx: number;
  cy: number;
  /** And how far we had come before that. */
  ox: number;
  oy: number;
  time: number;
  /** The frame is being shaken: what is far away hardly notices. */
  sx: number;
  sy: number;
  /** Which side of the room you are on, from -1 to 1 each way. */
  nx: number;
  ny: number;
  /** Seconds since the page was turned to this place, or, if it is the one being left, away from it. */
  up: number;
  leaving: boolean;
  /** How long the road is, if this is one: less than nothing, if it goes up or back. */
  long: number;
}

const UNFOLD = 0.6;

/** How far a sheet has got with standing up: 0 flat on the page, 1 upright, and a little over on the way. */
function upright(th: Theme, depth: Depth, v: Look): number {
  // At home there is nothing left to show anybody.
  if (isDay(th) && !v.leaving && PLACES.get(th)!.wrap === "x") return 1;
  if (v.leaving) return 1 - clamp((v.up - 0.1 + RISE[depth] * 0.5) / 0.9) ** 2;
  const t = (v.up - RISE[depth]) / UNFOLD;
  // Slow to leave the page, and then all at once.
  return t >= 1 ? 1 : t <= 0 ? 0 : overshoot(t ** 1.7);
}

/** Go to where this sheet is: whatever belongs to it is drawn in its own place on it. False while it is still flat. */
export function onto(ctx: Ctx, th: Theme, depth: Depth, v: Look): boolean {
  const still = 1 - Math.min(1, SPEED[depth]);
  const [across] = joins(PLACES.get(th)!, depth);
  const sway = across ? 0 : Math.sin(v.time * 0.37 + SPEED[depth] * 9) * DRIFT[depth];
  const s = upright(th, depth, v);
  if (s <= 0.01) return false;
  if (s !== 1) {
    // Hinged along the bottom of the page, or the top if it is what you are looking through; and nearer to you
    // the flatter it lies.
    const hinge = SPEED[depth] > 1 ? 0 : SIZE;
    ctx.translate(500, hinge);
    ctx.scale(1 + (1 - s) * 0.22, s);
    ctx.translate(-500, -hinge);
  }
  const rock = PLACES.get(th)!.rock?.[depth];
  if (rock) {
    ctx.translate(500, 440);
    ctx.rotate(Math.sin(v.time * 0.31 + SPEED[depth] * 4) * rock);
    ctx.translate(-500, -440);
  }
  ctx.translate(snap(sway - v.sx * still - v.nx * LEAN[depth]), snap(-v.sy * still - v.ny * LEAN[depth] * 0.4));
  return true;
}

function stamp(ctx: Ctx, { img, parts, isles }: Print, x: number, y: number, bent: boolean): void {
  const k = SIZE / img.width;
  for (const [px, py, w, h] of bent || Math.abs(img.width - SIZE * wanted) > 0.5 ? isles : parts) {
    const [dx, dy] = [x + px * k, y + py * k];
    if (dx < SIZE + BLEED && dx + w * k > -BLEED && dy < SIZE + BLEED && dy + h * k > -BLEED)
      ctx.drawImage(img, px, py, w, h, dx, dy, w * k, h * k);
  }
}

/** Where in its thousand units a sheet has got to, as a place at or just before the edge of the window. */
const round = (o: number) => -(snap(((-o % SIZE) + SIZE) % SIZE) % SIZE);

/** How far it has gone by. */
export function along(th: Theme, depth: Depth, v: Look): [number, number] {
  const { wrap } = PLACES.get(th)!;
  return [wrap === "x" ? round(-(v.cx + v.ox) * SPEED[depth]) : 0, wrap === "y" ? round(-(v.cy + v.oy) * SPEED[depth]) : 0];
}

export function drawSheet(ctx: Ctx, th: Theme, depth: Depth, v: Look): void {
  const place = PLACES.get(th)!;
  if (place[depth] === nothing && !place.marks) return;
  ctx.save();
  if (onto(ctx, th, depth, v)) {
    const s = upright(th, depth, v);
    const bent = !!place.rock || s !== 1;
    if (s < 1 && SPEED[depth] < 1) {
      // Its shadow, on whatever is already standing behind it.
      const g = ctx.createLinearGradient(0, SIZE, 0, -200);
      g.addColorStop(0, `rgb(0 0 0 / ${(1 - s) * (isDay(th) ? 0.24 : 0.6)})`);
      g.addColorStop(1, "rgb(0 0 0 / 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-100, -200, SIZE + 200, SIZE + 240);
    }
    const print = get(th, depth);
    const [across, down] = joins(place, depth);
    const [gx, gy] = along(th, depth, v);
    const x = across ? round(gx - (place.drift?.[depth] ?? 0) * v.time) : 0;
    const y = down ? round(gy) : 0;
    for (const dx of across ? [x, x + SIZE] : [x]) for (const dy of down ? [y, y + SIZE] : [y]) stamp(ctx, print, dx, dy, bent);
    if (v.long) landmarks(ctx, th, place, depth, v);
  }
  ctx.restore();
}

/** What there is only one of, all the way along. */
function landmarks(ctx: Ctx, th: Theme, place: Place, depth: Depth, v: Look): void {
  place.marks?.forEach((m, i) => {
    if (m.depth !== depth) return;
    const gone = snap((m.at * v.long - (place.wrap === "x" ? v.cx : v.cy)) * SPEED[depth]);
    const [x, y] = place.wrap === "x" ? [m.x + gone, m.y] : [m.x, m.y + gone];
    if (x > SIZE || y > SIZE || x + m.w < 0 || y + m.h < 0) return;
    ctx.drawImage(get(th, i).img, x, y, m.w, m.h);
  });
}
