import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { BONE, css } from "@/game/palette";
import type { Dressing } from "./look";

/** Somebody has hit the thing this bell would have opened, so it catches the light. */
export const glint: Dressing = {
  front(ctx, _g, b) {
    if (b.glint > 0) star(ctx, b.glint);
  },
};

/** The light catching the shoulder of it, for a moment. */
function star(ctx: Ctx, t: number): void {
  const r = 52 * Math.sin(t * Math.PI);
  ctx.save();
  ctx.translate(-9, -13);
  halo(ctx, 0, 0, r * 2, BONE, 0.6);
  ctx.rotate((1 - t) * 0.9);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const [a, d] = [(i / 8) * TAU, i % 2 ? r * 0.17 : r * (i % 4 ? 0.7 : 1)];
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.fillStyle = css(BONE);
  ctx.fill();
  ctx.restore();
}
