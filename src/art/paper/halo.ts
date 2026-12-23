import { sheet, type Ctx } from "./pen";
import { rng } from "@/engine/noise";
import { css, type RGB } from "@/game/palette";

/** Soft light round things. */

const halos = new Map<string, HTMLCanvasElement>();

/** Light coming off something. Soft, but with a grain to it, like chalk rubbed in with a thumb. */
export function halo(ctx: Ctx, x: number, y: number, r: number, color: RGB, alpha: number): void {
  if (alpha <= 0.004) return;
  const key = color.map((v) => v >> 3).join();
  let c = halos.get(key);
  if (!c) {
    const [made, q] = sheet(128, 128);
    const g = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, css(color, (1 - i / 8) ** 2.1 * 0.96));
    q.fillStyle = g;
    q.fillRect(0, 0, 128, 128);
    const img = q.getImageData(0, 0, 128, 128);
    const n = rng(21);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] *= 0.72 + n() * 0.42;
    q.putImageData(img, 0, 0);
    if (halos.size > 40) halos.clear();
    halos.set(key, (c = made));
  }
  const a = ctx.globalAlpha;
  ctx.globalAlpha = a * Math.min(1, alpha);
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = a;
}
