/** Four sides. That is all it ever was. */

import { cut } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { paint, part, type Kit, type Piece } from "./kit";
import { clamp } from "@/engine/math";

export function square(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  const w = 40;
  for (const p of ps) {
    ctx.save();
    ctx.globalAlpha = clamp(p.t);
    ctx.translate(500, 480);
    ctx.rotate((p.i * Math.PI) / 2);
    const s = 232 + p.hit * 10 - p.jolt * 0.4 + (1 - p.t) * 80;
    halo(ctx, 0, -s, 190, k.hue, p.on * 0.3 + p.hit * 0.3);
    part(
      k,
      () =>
        cut(
          ctx,
          [
            [-s, -s],
            [s, -s],
            [s - w, -s + w],
            [-s + w, -s + w],
          ],
          2.4,
          p.i * 9 + 4
        ),
      paint(k, p)
    );
    ctx.restore();
  }
}
