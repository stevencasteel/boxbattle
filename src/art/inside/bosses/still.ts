/**
 * Whoever is large, and holding still, is drawn once and kept: a pose that is the same as it was a moment ago is only a
 * picture, moved about. Anything that is changing is drawn as it goes, the way it is for everybody else.
 */

import { beneath, lay, puppet, stand, together, type Piece } from "./puppet";
import { newCanvas, type Ctx } from "@/art/paper/pen";
import type { Figure } from "@/game/inside/bosses/poses";
import type { Theme } from "@/game/palette";

interface Slot {
  key: string;
  /** The whole of its outside, once it has been drawn; before that, somebody has only asked for it once. */
  all: Path2D | null;
  c: HTMLCanvasElement;
  q: Ctx;
  /** What part of him is on it: left, top, and how large. */
  box: readonly [number, number, number, number];
}

/** Enough for one of them in all four of his cuts, and two more. The one that was wanted longest ago goes first. */
const SLOTS = 6;
const slots: Slot[] = [];
/** How far he can lean before the light on him has to be looked at again. */
const LEAN = 0.06;

export interface Still {
  /** Everything about how he looks, except for where he is, which way up, and how squashed. */
  key: string;
  make(): Piece[];
  /** Whatever is alive on him even so. */
  over: readonly Piece[];
}

export function stillPuppet(ctx: Ctx, p: Figure, th: Theme, { key, make, over }: Still): void {
  // Half faded, you see through one piece to the next, which a picture of them all would not show.
  if (p.hurt > 0 || p.gone > 0 || ctx.globalAlpha < 1) {
    puppet(ctx, p, th, make(), over);
    return;
  }
  const m = ctx.getTransform();
  const size = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  const full = [key, th.field, p.wind > 0, p.face, Math.round(p.tilt / LEAN), size.toFixed(3)].join("/");
  const at = slots.findIndex((s) => s.key === full);
  const slot = at < 0 ? null : slots.splice(at, 1)[0];
  if (!slot) {
    // The first time might be the only time.
    const old = slots.length < SLOTS ? null : slots.pop()!;
    const [c, q] = old ? [old.c, old.q] : newCanvas(1, 1);
    slots.unshift({ key: full, all: null, c, q, box: [0, 0, 1, 1] });
    puppet(ctx, p, th, make(), over);
    return;
  }
  slots.unshift(slot);
  if (!slot.all) bake(ctx, slot, p, th, make(), size);
  ctx.save();
  beneath(ctx, p, th, slot.all!, p.wind > 0);
  const [x, y, w, h] = slot.box;
  ctx.drawImage(slot.c, 0, 0, w * size, h * size, x, y, w, h);
  for (const o of over) lay(ctx, ctx.getTransform(), p, o, size);
  ctx.restore();
}

function bake(ctx: Ctx, slot: Slot, p: Figure, th: Theme, pieces: readonly Piece[], size: number): void {
  const { c, q } = slot;
  // As he stands in the room, for the light; and as he is by himself, for the picture.
  ctx.save();
  stand(ctx, p);
  const real = ctx.getTransform();
  ctx.restore();
  const [x, y, w, h] = (slot.box = roundAbout(pieces, size));
  const [wide, high] = [Math.round(w * size), Math.round(h * size)];
  if (c.width < wide || c.height < high) [c.width, c.height] = [Math.max(c.width, wide), Math.max(c.height, high)];
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, c.width, c.height);
  q.setTransform(size, 0, 0, size, -x * size, -y * size);
  q.lineJoin = "round";
  slot.all = together(pieces);
  if (p.wind <= 0) {
    q.save();
    beneath(q, null, th, slot.all, true);
    q.restore();
  }
  for (const o of pieces) lay(q, real, p, o, size);
}

/** For the gap all round, and for how thick he is. */
const MARGIN = 14;
/** The box that all of it is in, in whole dots of the screen. */
function roundAbout(pieces: readonly Piece[], size: number): [number, number, number, number] {
  let [x0, y0, x1, y1] = [0, 0, 0, 0];
  for (const { rim, at } of pieces)
    for (const ring of rim.rings)
      for (const [u, v] of ring) {
        const [x, y] = [at.a * u + at.c * v + at.e, at.b * u + at.d * v + at.f];
        [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
      }
  const [x, y] = [Math.floor((x0 - MARGIN) * size) / size, Math.floor((y0 - MARGIN) * size) / size];
  return [x, y, Math.ceil((x1 + MARGIN - x) * size) / size, Math.ceil((y1 + MARGIN - y) * size) / size];
}
