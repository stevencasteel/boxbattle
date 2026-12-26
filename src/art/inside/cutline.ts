import { wander } from "@/engine/noise";
import type { Ctx } from "@/art/paper/pen";
import { css, mix, type RGB, type Theme } from "@/game/palette";

/** Where something would be cut out: a line of dashes, done with a knife and a rule, for whatever is on the other side of the page. */
export function cutline(ctx: Ctx, trace: () => void, th: Theme, color: RGB = th.text, alpha = 0.5): void {
  ctx.beginPath();
  trace();
  ctx.save();
  ctx.setLineDash([11, 7, 8, 9, 13, 8]);
  ctx.lineCap = "butt";
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = css(mix(color, th.field, 0.1), alpha);
  ctx.stroke();
  ctx.restore();
}

/** A rectangle that somebody has drawn round, for `cutline`. */
export function ruled(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  const e = (k: number) => wander(x * 0.013 + y * 0.017 + k * 9.1) * 1.6;
  ctx.moveTo(x + e(1), y + e(2));
  ctx.lineTo(x + w + e(3), y + e(4));
  ctx.lineTo(x + w + e(5), y + h + e(6));
  ctx.lineTo(x + e(7), y + h + e(8));
  ctx.closePath();
}
