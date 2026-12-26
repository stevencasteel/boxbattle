/** The small red square that is left of him at the end, and the same eye asleep in the title. */

import { eyes } from "@/art/characters/player";
import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import type { Core } from "@/game/story/core";
import { BLOOD, BONE, INK, RED, css, mix, type RGB } from "@/game/palette";

/** The eye in the O, before there is anyone around it. */
export function sleeper(ctx: Ctx, size: number, open: number, lookX: number, lookY: number, met: boolean): void {
  if (open < 0.03) return;
  const d = Math.hypot(lookX, lookY) || 1;
  const p = size * 0.44;
  const w = p * (1 + (1 - open) * 0.5);
  const h = p * open;
  const x = (lookX / d) * size * 0.16;
  const y = (lookY / d) * size * 0.16;
  ctx.fillStyle = css(RED);
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  // Once you have met him, you know what this is.
  if (met) eyes(ctx, x, y, p / 40, lookX / d, lookY / d, open, BONE);
}

/** What is left of him: the same size as you, with the same eyes. */
export const core = (ctx: Ctx, g: Game, alpha: number): void => square(ctx, g.core!, g.backdrop.theme.field, alpha);

type Him = Pick<Core, "px" | "py" | "x" | "y" | "sq" | "size" | "calm" | "lookX" | "lookY" | "open">;

export function square(ctx: Ctx, c: Him, field: RGB, alpha: number): void {
  const w = c.size * (1 + (1 - c.sq) * 0.8);
  const h = c.size * c.sq;
  ctx.save();
  ctx.translate(lerp(c.px, c.x, alpha), lerp(c.py, c.y, alpha) + 20);
  ctx.fillStyle = "rgb(0 0 0 / 0.16)";
  ctx.fillRect(-w / 2 + 6, -h + 9, w, h);
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h);
  ink(ctx, mix(RED, INK, c.calm * 0.12), 0.34);
  // Folded the way you are.
  ctx.beginPath();
  ctx.moveTo(w / 2, -h);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(-w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = css(BLOOD, 0.3);
  ctx.fill();
  eyes(ctx, 0, -h / 2, (c.sq * c.size) / 40, c.lookX, c.lookY, c.open, field);
  ctx.restore();
}
