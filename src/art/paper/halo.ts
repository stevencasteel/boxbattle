/** Soft light round things. */

import { rng } from "@/engine/noise";
import { css, type RGB } from "@/game/palette";
import { newCanvas, type Ctx } from "./pen";

/** From the middle of a printed one to its edge, in pixels. */
const HALF = 64;
/** How quickly it dies away towards the edge, and how strong it can be anywhere. */
const FALL = 2.1;
const MOST = 1.1;
const halos = new Map<string, HTMLCanvasElement>();

/** Soft, but with a grain to it, like chalk rubbed in with a thumb. */
function printed(color: RGB): HTMLCanvasElement {
  const [c, q] = newCanvas(HALF * 2, HALF * 2);
  const g = q.createRadialGradient(HALF, HALF, 0, HALF, HALF, HALF);
  for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, css(color, (1 - i / 8) ** FALL * 0.96));
  q.fillStyle = g;
  q.fillRect(0, 0, HALF * 2, HALF * 2);
  const img = q.getImageData(0, 0, HALF * 2, HALF * 2);
  const n = rng(21);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] *= 0.72 + n() * 0.42;
  q.putImageData(img, 0, 0);
  return c;
}

/** Light coming off something at (x, y), as far as `r`. */
export function halo(ctx: Ctx, x: number, y: number, r: number, color: RGB, alpha: number): void {
  if (alpha <= 0.004) return;
  const key = color.map((v) => v >> 3).join();
  let c = halos.get(key);
  if (!c) {
    if (halos.size > 40) halos.clear();
    halos.set(key, (c = printed(color)));
  }
  const a = ctx.globalAlpha;
  const strength = a * Math.min(1, alpha);
  // The rim of a faint one is too faint for a screen to show, and there is a lot of rim.
  const h = Math.ceil(HALF * (1 - Math.min(1, 0.4 / (255 * MOST * strength)) ** (1 / FALL)));
  if (h <= 0) return;
  const k = r / HALF;
  ctx.globalAlpha = strength;
  ctx.drawImage(c, HALF - h, HALF - h, h * 2, h * 2, x - h * k, y - h * k, h * 2 * k, h * 2 * k);
  ctx.globalAlpha = a;
}
