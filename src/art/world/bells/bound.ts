import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";
import { dome } from "./body";
import type { Dressing } from "./look";

/** What a bell looks like while one of his court has hold of it. */
export const bound: Dressing = {
  front(ctx, g, b) {
    if (b.held) binding(ctx, g.backdrop.theme);
  },
};

/** Somebody has hold of it: bound round and round with a strip of paper, and it can hardly breathe. */
function binding(ctx: Ctx, th: Theme): void {
  dome(ctx, 1.08);
  ctx.save();
  ctx.clip();
  for (const [y, a] of [
    [-15, 0.42],
    [6, 0.36],
    [-5, -0.4],
    [15, -0.34],
  ]) {
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.rect(-34, -5, 68, 10);
    ink(ctx, mix(th.slab, BONE, a < 0 ? 0.4 : 0.22), 0.4);
    ctx.fillStyle = css(INK, 0.45);
    ctx.fillRect(-34, 4, 68, 1.8);
    ctx.restore();
  }
  ctx.restore();
}
