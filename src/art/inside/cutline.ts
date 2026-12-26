/** Where something would be cut out, if it were on this side of the page: a dashed knife line, and nothing in it. */

import { newCanvas, type Ctx } from "@/art/paper/pen";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";

/** Along the line, and then not; no two the same, because they were done by hand. */
const DASHES = [11, 6, 8, 7, 13, 6, 7, 8];
const WIDE = 2.4;
const FAINT = 0.5;

/** Either a path, or something that draws one. */
export type Trace = Path2D | ((ctx: Ctx) => void);

/** What it is ruled in: bone, or ink where the page is pale. */
const ruled = (th: Theme): RGB => (th.edge === INK ? mix(INK, th.slab, 0.25) : BONE);

export function cutline(ctx: Ctx, trace: Trace, th: Theme, color: RGB = ruled(th), alpha = FAINT): void {
  ctx.save();
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = WIDE;
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  ctx.setLineDash(DASHES);
  if (trace instanceof Path2D) ctx.stroke(trace);
  else {
    ctx.beginPath();
    trace(ctx);
    ctx.stroke();
  }
  ctx.restore();
}

let spare: [HTMLCanvasElement, Ctx] | null = null;

/**
 * The same, for something made of several pieces that overlap: only the outside of all of them together. `reach` is as far
 * as it goes from (0, 0).
 */
export function cutlineRound(ctx: Ctx, all: Path2D, reach: number, th: Theme, color?: RGB): void {
  const m = ctx.getTransform();
  const grow = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  const half = Math.min(1600, Math.ceil(reach * grow));
  if (half < 1) return;
  spare ??= newCanvas(half * 2, half * 2);
  const [c, q] = spare;
  if (c.width < half * 2) c.width = c.height = half * 2;
  q.setTransform(1, 0, 0, 1, 0, 0);
  q.clearRect(0, 0, half * 2, half * 2);
  q.setTransform(m.a, m.b, m.c, m.d, half, half);
  // Twice as thick, and then everything inside it taken away again.
  q.save();
  q.scale(1, 1);
  q.lineJoin = "round";
  q.setLineDash(DASHES);
  q.lineWidth = WIDE * 2;
  q.strokeStyle = css(color ?? ruled(th));
  q.stroke(all);
  q.globalCompositeOperation = "destination-out";
  q.fillStyle = "#000";
  q.fill(all);
  q.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha *= FAINT;
  ctx.drawImage(c, 0, 0, half * 2, half * 2, m.e - half, m.f - half, half * 2, half * 2);
  ctx.restore();
}
