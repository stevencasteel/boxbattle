/** What is in the air: shafts of light from the sun, and dust. */

import { halo } from "@/art/paper/halo";
import { disc, type Ctx } from "@/art/paper/pen";
import type { Viewpoint } from "./parallax";
import { isDay } from "./tones";
import { clamp } from "@/engine/math";
import { wander } from "@/engine/noise";
import type { Game } from "@/game/game";
import { BONE, css, mix, type RGB, type Theme } from "@/game/palette";
import { SUN } from "@/game/tuning";

const SUNLIT: RGB = [255, 251, 242];

/** Light from it, falling across everything that isn't close. */
export function shafts(ctx: Ctx, g: Game, th: Theme): void {
  const day = isDay(th);
  const strength = (day ? 0.2 : 0.085) * clamp(g.backdrop.sun / 120 + 0.25);
  ctx.save();
  ctx.translate(SUN.x, SUN.y);
  const color = day ? SUNLIT : mix(th.haze, BONE, 0.3);
  for (let i = 0; i < 5; i++) {
    const a = 0.34 + i * 0.27 + Math.sin(g.time * 0.11 + i * 2.2) * 0.04;
    const w = 0.035 + 0.03 * ((i * 7) % 3);
    ctx.fillStyle = css(color, strength * (0.7 + 0.3 * Math.sin(g.time * 0.5 + i * 1.9)));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - w) * 1500, Math.sin(a - w) * 1500);
    ctx.lineTo(Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
    ctx.fill();
  }
  ctx.restore();
}

/** Dust, near and far. The near ones are out of focus and go by faster. */
export function motes(ctx: Ctx, g: Game, v: Viewpoint, front: boolean): void {
  const { theme: th } = g.backdrop;
  const wrap = (o: number) => (((o % 1080) + 1080) % 1080) - 40;
  const color = isDay(th) ? mix(th.slab, BONE, 0.3) : mix(th.haze, BONE, 0.5);
  const n = front ? 9 : 30;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(Math.sin(i * 12.9 + (front ? 4 : 1)) * 9973) % 1;
    const b = Math.abs(Math.sin(i * 78.2 + (front ? 9 : 2)) * 6151) % 1;
    const p = front ? 1.2 + a * 0.35 : 0.35 + b * 0.5;
    const x = wrap(a * 1080 + g.time * (6 + b * 12) + wander(g.time * 0.23 + i * 7) * 34 - (v.x + v.pastX) * p);
    const y = wrap(b * 1080 - g.time * (5 + a * 9) + wander(g.time * 0.19 + i * 5) * 26 - (v.y + v.pastY) * p);
    const s = front ? 15 + a * 17 : 1.3 + a * 2.1;
    const alpha = front ? 0.13 : 0.24 + 0.24 * Math.sin(g.time * 1.3 + i);
    if (front) halo(ctx, x, y, s, color, alpha);
    else {
      ctx.fillStyle = css(color, Math.max(0.03, alpha));
      disc(ctx, x, y, s);
      ctx.fill();
    }
  }
}
