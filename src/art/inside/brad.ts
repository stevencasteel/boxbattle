import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import type { Brad } from "@/game/inside/brads";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";

/** A split pin with a round head. */
export function brad(ctx: Ctx, th: Theme, b: Brad): void {
  ctx.save();
  ctx.translate(b.x + b.dx, b.y + b.dy);
  disc(ctx, 5, 8, b.r);
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.rotate(b.a);
  disc(ctx, 0, 0, b.r + 3);
  ctx.fillStyle = css(mix(th.wall, INK, 0.5));
  ctx.fill();
  disc(ctx, 0, 0, b.r);
  ink(ctx, mix(BONE, th.slab, b.rest > 0 ? 0.4 : 0), 0.3);
  ctx.fillStyle = css(mix(th.slab, INK, 0.5));
  ctx.fillRect(-b.r * 0.62, -2, b.r * 1.24, 4);
  ctx.restore();
}
