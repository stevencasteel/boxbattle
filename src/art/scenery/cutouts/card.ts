import { gouge } from "@/art/paper/edges";
import { over } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import type { Rand, Tones } from "@/art/scenery/place";
import { css, type RGB } from "@/game/palette";

/** A piece of card, and the marks of the tools on it. Everything else that is cut out for the scenery is made with these. */

/** How finely this sheet is being printed. Shadows don't scale by themselves. */
export let scale = 1;

export const setPrintScale = (k: number): void => void (scale = k);

/** A piece of card, laid on whatever is already there: its shadow, its colour, and how it printed. */
export function card(q: Ctx, trace: () => void, color: RGB, lift = 14, wear = 0.34): void {
  q.save();
  if (lift) {
    q.shadowColor = `rgb(0 0 0 / ${Math.min(0.5, 0.22 + lift * 0.012)})`;
    q.shadowBlur = lift * scale;
    q.shadowOffsetX = lift * 0.45 * scale;
    q.shadowOffsetY = lift * 0.7 * scale;
  }
  q.beginPath();
  trace();
  q.fillStyle = css(color);
  q.fill("evenodd");
  q.restore();
  q.beginPath();
  trace();
  q.save();
  q.clip("evenodd");
  q.globalAlpha *= wear;
  q.fillStyle = "#000";
  over(q, "worn", 1);
  over(q, "bare", 0.3);
  q.restore();
}

/** Work only inside this. */
export function inside(q: Ctx, trace: () => void, work: () => void): void {
  q.save();
  q.beginPath();
  trace();
  q.clip("evenodd");
  work();
  q.restore();
}

/** Gouge marks scattered over an area, all going the way they are told. */
export function marks(
  q: Ctx,
  r: Rand,
  [x, y, w, h]: readonly [number, number, number, number],
  n: number,
  color: RGB,
  alpha: number,
  way: (x: number, y: number) => number,
  len = 34,
  wide = 2.4
): void {
  q.fillStyle = css(color, alpha);
  q.beginPath();
  for (let i = 0; i < n; i++) {
    const [gx, gy] = [x + r() * w, y + r() * h];
    gouge(q, gx, gy, way(gx, gy) + (r() - 0.5) * 0.12, len * (0.5 + r() * 0.9), wide * (0.5 + r() * 0.8), (r() - 0.5) * 5);
  }
  q.fill();
}

export const LEVEL = () => 0;

export const DROP = () => Math.PI / 2;

/** A shape with one side to the light: gouged away on the left, hatched on the right. */
export function round(q: Ctx, r: Rand, c: Tones, x: number, y: number, w: number, h: number): void {
  marks(q, r, [x, y, w * 0.32, h], Math.max(3, (w * h) / 1500), c.lit, 0.5, DROP, 46, 2.2);
  marks(q, r, [x + w * 0.62, y, w * 0.4, h], Math.max(3, (w * h) / 1100), c.dim, 0.5, DROP, 54, 3);
}
