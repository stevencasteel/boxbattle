/** The points he cuts out and sticks on himself, while he still has to. The crooked one stays on to the end. */

import { fillPoints, keptPath, nearer, fillRed, serrate } from "./cutting";
import { pin, tape } from "./fastenings";
import type { Figure } from "./figure";
import { KRAFT, PLUM, TAPE, lit, type Stuff } from "./materials";
import { cut } from "@/art/paper/edges";
import { inkPattern } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { css, hex, mix } from "@/game/palette";

/** One of the points he has stuck on, in its own space: `x` is outwards, from where it is fixed. */
export interface StuckPoint {
  i: number;
  long: number;
  wide: number;
  stuff: Stuff;
  crooked: boolean;
}

/** The outline of one. */
export const stuckRim = (f: Figure, q: StuckPoint): Path2D =>
  keptPath(`stuck/${f.form.index}/${q.i}`, f.time, (p, seed) =>
    cut(
      p as unknown as Ctx,
      [
        [-12, -q.wide / 2],
        [q.long, q.wide * 0.04],
        [-12, q.wide / 2],
      ],
      1.5,
      seed + q.i,
      15
    )
  );

/** Cut out with safety scissors, and one side of it painted. */
export function stuckPoint(ctx: Ctx, f: Figure, q: StuckPoint, lean: number): void {
  const { long, wide, stuff } = q;
  const path = stuckRim(f, q);
  ctx.save();
  ctx.translate(2, 4);
  ctx.fillStyle = css(mix(stuff.hi, KRAFT.base, 0.5));
  ctx.fill(path);
  ctx.restore();
  ctx.fillStyle = css(lit(stuff, lean - 1));
  ctx.fill(path);
  // Folded down the middle once, to make it stand up.
  fillPoints(
    ctx,
    [
      [-12, 0],
      [long, wide * 0.04],
      [-12, wide / 2],
    ],
    css(lit(stuff, lean + 1.1), 0.85)
  );
  ctx.save();
  if (stuff === PLUM) {
    ctx.strokeStyle = css(TAPE, 0.7);
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let x = 4; x < long - 8; x += 17) {
      const half = (w: number) => (wide / 2) * (1 - (x + w + 12) / (long + 12));
      ctx.moveTo(x - 5, -half(-5));
      ctx.lineTo(x + 5, half(5));
    }
    ctx.stroke();
  }
  ctx.fillStyle = inkPattern(ctx, "drag");
  ctx.globalAlpha *= 0.42;
  ctx.fill(path);
  ctx.fillStyle = inkPattern(ctx, "worn");
  ctx.fill(path);
  ctx.restore();
  // The first one he painted properly. He has been in more of a hurry since.
  const dull = 1 - f.form.sharp * (q.crooked && f.form.sharp === 1 ? 0.5 : 1);
  const edge = q.crooked ? { teeth: 3, deep: 8, rough: 0.45 } : { teeth: 4, deep: 8, rough: 0.95 };
  const p = keptPath(`edge/${f.form.index}/${q.i}`, f.time, (e, seed) =>
    serrate(e, nearer([-4, -wide * 0.46], [long, wide * 0.04], dull), [long, wide * 0.04], edge, q.i * 9 + seed * 0.01, 7)
  );
  fillRed(ctx, p, f.hot);
  if (!q.crooked) serrateOther(ctx, f, q);
}

function serrateOther(ctx: Ctx, f: Figure, { i, long, wide }: StuckPoint): void {
  const p = keptPath(`edge2/${f.form.index}/${i}`, f.time, (e, seed) =>
    serrate(e, [long, wide * 0.04], [long * 0.72, wide * 0.17], { teeth: 2, deep: 6.5, rough: 1 }, i * 5 + seed * 0.01, 5)
  );
  fillRed(ctx, p, f.hot);
}

/** What holds one on. It goes over both, so it is drawn when they have been. */
export function stuckPointFastening(ctx: Ctx, q: StuckPoint): void {
  if (q.crooked) {
    // The same two bits of tape, all the way through.
    tape(ctx, -5, 1, Math.PI / 2 + 0.2, q.wide * 1.24, 11, 2);
    tape(ctx, -8, q.wide * 0.3, 0.62, 32, 10, 7);
    return;
  }
  if (q.wide > 80) tape(ctx, 10, q.wide * 0.02, Math.PI / 2 - 0.16, q.wide * 0.78, 12, q.i);
  else pin(ctx, 6, -q.wide * 0.2, 2.8, hex("#e9c9b0"));
  pin(ctx, 6, q.wide * 0.3, 3.5, hex("#e7b9bf"));
}
