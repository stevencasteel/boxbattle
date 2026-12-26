/**
 * What stands still in the world: printed once, at exactly the size it is seen, and then only copied. Ledges, thorns and what is in
 * his workshops are built up out of a dozen fills each and are the same from one frame to the next, but for where the window is.
 *
 * Whoever draws a thing says how to paint it, and never has to know whether that was done just now or a minute ago. It is painted
 * straight on to the picture until it has kept still for a moment and there is a frame to spare, because no more than one is
 * printed in any frame.
 */

import { newCanvas, type Ctx } from "@/art/paper/pen";
import type { Theme } from "@/game/palette";

interface Still {
  /** What it was like when it was printed, or when it was last seen to change. */
  th: Theme;
  w: number;
  h: number;
  like: number;
  /** Where it was printed, and where it was in the last frame. */
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  /** For how many frames it has been like that, and been there. */
  same: number;
  rest: number;
  /** The last frame that it was in the window. */
  seen: number;
  img: HTMLCanvasElement | null;
  /** The pixel of the world that its first pixel is. */
  px: number;
  py: number;
}

/** Frames it has to have been the same for, before it is worth printing. */
const STEADY = 8;
/** Nearer than this to where it was is where it was. */
const NEAR = 0.02;
/** Pixels in the largest that is kept, and in all of them. Anything over that is painted every time. */
const LARGEST = 1.6e6;
const MOST = 6e6;
/** Frames out of the window before it is let go of. */
const FORGOTTEN = 150;

const stills = new Map<object, Still>();
let frame = 0;
let scale = 1;
/** Where the corner of the world is in the window, in pixels: exactly, and to the nearest. */
let [atX, atY, wholeX, wholeY] = [0, 0, 0, 0];
let pixels = 0;
/** One has been printed in this frame. */
let busy = false;

function drop(s: Still): void {
  if (s.img) pixels -= s.img.width * s.img.height;
  s.img = null;
}

/** Called every frame, before any of them: how many pixels there are to a unit, and where (0, 0) of the world is in the window, in units. */
export function stillsFrom(to: number, x: number, y: number): void {
  if (to !== scale) {
    for (const s of stills.values()) drop(s);
    stills.clear();
    scale = to;
  }
  [atX, atY] = [x * scale, y * scale];
  [wholeX, wholeY] = [Math.round(atX), Math.round(atY)];
  busy = false;
  if (++frame % 32) return;
  for (const [of, s] of stills)
    if (frame - s.seen > FORGOTTEN) {
      drop(s);
      stills.delete(of);
    }
}

const isWhole = (v: number): boolean => Math.abs(v - Math.round(v)) < 0.05;

function print(s: Still, x: number, y: number, paint: (q: Ctx) => void): void {
  drop(s);
  const [px, py] = [Math.floor(x * scale), Math.floor(y * scale)];
  const [w, h] = [Math.ceil(s.w * scale) + 1, Math.ceil(s.h * scale) + 1];
  if (w * h > LARGEST || pixels + w * h > MOST) return;
  const [img, q] = newCanvas(w, h);
  // In the same place in the world as it will be seen, so that the grain of the ink falls where it would have.
  q.setTransform(scale, 0, 0, scale, -px, -py);
  paint(q);
  Object.assign(s, { img, px, py, x, y });
  pixels += w * h;
  busy = true;
}

/**
 * One of them. `of` is whose it is; `x`, `y`, `w` and `h` are all the room it takes, with its shadow; `like` is anything else about it
 * that may change. `paint` puts it where it is in the world. It may be moved about for nothing.
 */
export function still(
  ctx: Ctx,
  th: Theme,
  of: object,
  x: number,
  y: number,
  w: number,
  h: number,
  like: number,
  paint: (q: Ctx) => void
): void {
  let s = stills.get(of);
  if (!s) {
    s = { th, w, h, like, x, y, lastX: x, lastY: y, same: 0, rest: 0, seen: frame, img: null, px: 0, py: 0 };
    stills.set(of, s);
  }
  s.seen = frame;
  if (s.th !== th || s.like !== like || Math.abs(s.w - w) > NEAR || Math.abs(s.h - h) > NEAR) {
    drop(s);
    Object.assign(s, { th, w, h, like, same: 0 });
  } else s.same++;
  if (Math.abs(x - s.lastX) > NEAR || Math.abs(y - s.lastY) > NEAR) {
    [s.lastX, s.lastY] = [x, y];
    s.rest = 0;
  } else s.rest++;
  let [dx, dy] = [(x - s.x) * scale, (y - s.y) * scale];
  // It has come to rest between two pixels, and would be a little soft there for as long as it stayed.
  const soft = s.img && s.rest > STEADY && !(isWhole(dx) && isWhole(dy));
  if (!busy && s.same > STEADY && (!s.img || soft)) {
    print(s, x, y, paint);
    dx = dy = 0;
  }
  const { img } = s;
  if (!img) {
    paint(ctx);
    return;
  }
  // On whole pixels, so that it is a copy; or wherever it is, if it is moving.
  const left = isWhole(dx) ? wholeX + s.px + Math.round(dx) : atX + s.px + dx;
  const top = isWhole(dy) ? wholeY + s.py + Math.round(dy) : atY + s.py + dy;
  ctx.drawImage(img, (left - atX) / scale, (top - atY) / scale, img.width / scale, img.height / scale);
}

/** How many pixels there are to a unit, in the window. */
export const pixelsToAUnit = (): number => scale;

/** A colour as one number, for `like`. */
export const asNumber = ([r, g, b]: readonly [number, number, number]): number => ((r | 0) << 16) | ((g | 0) << 8) | (b | 0);
