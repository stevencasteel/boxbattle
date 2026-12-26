import type { Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import type { View } from "@/art/world/view";
import type { Room } from "@/game/inside/room";
import type { Theme } from "@/game/palette";
import { CELL } from "@/game/tuning";

/** How many bodies in from the open it goes on getting darker, and how dark it is by then. */
const DEEP = 5;

/** Worked out once for each room, a dot to a body, and laid over it soft. */
const made = new WeakMap<Room, HTMLCanvasElement>();

/** How far each body's width of card is from the open air, in the picture of the room. */
function depths(map: readonly string[]): number[][] {
  const far = map.map((row) => [...row].map((c) => (c === "#" ? DEEP + 1 : 0)));
  for (let pass = 1; pass <= DEEP; pass++)
    for (const [j, row] of far.entries())
      for (const [i, d] of row.entries()) {
        if (d <= pass) continue;
        const near = [far[j - 1]?.[i], far[j + 1]?.[i], row[i - 1], row[i + 1]].some((q) => q === pass - 1);
        if (near) row[i] = pass;
      }
  return far;
}

function make(room: Room): HTMLCanvasElement {
  const { map } = room.plan;
  const it = document.createElement("canvas");
  [it.width, it.height] = [map[0].length, map.length];
  const c = it.getContext("2d")!;
  for (const [j, row] of depths(map).entries())
    for (const [i, d] of row.entries()) {
      if (d < 2) continue;
      c.fillStyle = `rgb(0 0 0 / ${((d - 1) / DEEP) ** 0.8})`;
      c.fillRect(i, j, 1, 1);
    }
  return it;
}

/** Card gets darker the farther in it goes, so that what you see first is the shape of the open air. */
export function deepen(ctx: Ctx, th: Theme, room: Room, v: View): void {
  let it = made.get(room);
  if (!it) made.set(room, (it = make(room)));
  const [i0, j0] = [Math.max(0, Math.floor(v.x0 / CELL) - 1), Math.max(0, Math.floor(v.y0 / CELL) - 1)];
  const [i1, j1] = [Math.min(it.width, Math.ceil(v.x1 / CELL) + 1), Math.min(it.height, Math.ceil(v.y1 / CELL) + 1)];
  if (i1 <= i0 || j1 <= j0) return;
  ctx.save();
  ctx.globalAlpha = isDay(th) ? 0.4 : 0.66;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(it, i0, j0, i1 - i0, j1 - j0, i0 * CELL, j0 * CELL, (i1 - i0) * CELL, (j1 - j0) * CELL);
  ctx.restore();
}
