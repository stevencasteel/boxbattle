/**
 * Whatever hangs in the scenery and moves by itself. It is tied to the sheet it belongs to, so it goes by with it and
 * stands up with it, and it leans in the same draught as everything else: less, and later, the farther away it is.
 */

import type { Ctx } from "@/art/paper/pen";
import { DEPTHS } from "@/art/scenery/depths";
import { moveToSheet, scrolled, type Viewpoint } from "@/art/scenery/parallax";
import { wayOf, type Hanging, type Layer, type Wind } from "@/art/scenery/place";
import { PLACES } from "@/art/scenery/places";
import { tones } from "@/art/scenery/tones";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** How much of the draught gets as far as each sheet. */
const FEELS: Record<Layer, number> = { far: 0.45, mid: 0.7, near: 1, front: 1.1 };

/** The places that are up, and what is hanging in each. */
const rigs = new Map<Theme, { things: Hanging[]; time: number; x: number; y: number }>();

function step(g: Game, th: Theme, v: Viewpoint): Hanging[] {
  let rig = rigs.get(th);
  if (!rig) {
    // As if it had been hanging there for a while.
    for (const old of rigs.keys()) if (old !== g.backdrop.theme && old !== g.backdrop.wipe?.from) rigs.delete(old);
    rig = { things: PLACES.get(th)!.hanging?.() ?? [], time: g.time - 3, x: v.x, y: v.y };
    rigs.set(th, rig);
  }
  const ticks = Math.min(180, Math.round((g.time - rig.time) / DT));
  if (ticks <= 0) return rig.things;
  const [dx, dy] = [(v.x - rig.x) / ticks, (v.y - rig.y) / ticks];
  [rig.time, rig.x, rig.y] = [g.time, v.x, v.y];
  // Not when the whole road has just been folded away.
  const jump = Math.hypot(dx, dy) > 200 ? 0 : 1;
  for (const t of rig.things) {
    const k = FEELS[t.depth];
    const [ox, oy] = t.loose ? [0, 0] : scrolled(th, t.depth, v);
    const wind: Wind = {
      time: g.time,
      dx: dx * DEPTHS[t.depth].speed * jump,
      dy: dy * DEPTHS[t.depth].speed * jump,
      at(x, y) {
        // Whichever of them is in the window.
        const wx = x + ox + (x + ox < 0 && ox ? SIZE : 0);
        const wy = y + oy + (y + oy < 0 && oy ? SIZE : 0);
        const [ax, ay] = g.wind.at(wx + v.x, wy + v.y);
        return [ax * k, ay * k];
      },
    };
    for (let i = 0; i < ticks; i++) t.step(wind);
  }
  return rig.things;
}

/** Nothing reaches this far from where it is tied. */
const out = (v: number): boolean => v < -450 || v > SIZE + 450;

/** What hangs from one sheet. Called straight after that sheet is laid. */
export function drawHanging(ctx: Ctx, g: Game, th: Theme, depth: Layer, v: Viewpoint): void {
  const things = step(g, th, v);
  if (!things.some((t) => t.depth === depth)) return;
  const c = tones(th, depth);
  const way = wayOf(PLACES.get(th)!, depth);
  const [x, y] = scrolled(th, depth, v);
  ctx.save();
  ctx.lineCap = "round";
  if (moveToSheet(ctx, th, depth, v)) {
    for (const t of things) {
      if (t.depth !== depth) continue;
      if (t.loose || !way) {
        t.draw(ctx, c);
        continue;
      }
      // Wherever it comes round again, if that is near enough to the window to be seen in it.
      for (const dx of way.includes("x") ? [x - SIZE, x, x + SIZE] : [0]) {
        if (dx && out(t.at[0] + dx)) continue;
        for (const dy of way.includes("y") ? [y - SIZE, y, y + SIZE] : [0]) {
          if (dy && out(t.at[1] + dy)) continue;
          ctx.save();
          ctx.translate(dx, dy);
          t.draw(ctx, c);
          ctx.restore();
        }
      }
    }
  }
  ctx.restore();
}
