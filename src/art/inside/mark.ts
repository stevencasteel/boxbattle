import { disc, type Ctx } from "@/art/paper/pen";
import type { FaceId } from "@/game/inside/faces";
import { css, type RGB } from "@/game/palette";

/** The mark of each face, as cut out of card with one tool: about `r` from the middle to the edge of it. */
export function mark(ctx: Ctx, face: FaceId, x: number, y: number, r: number, color: RGB, alpha = 1): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  ctx.fillStyle = ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = 0.34;
  ctx.lineCap = "butt";
  ctx.lineJoin = "miter";
  MARKS[face](ctx);
  ctx.restore();
}

const line = (ctx: Ctx, ...pts: readonly (readonly [number, number])[]): void => {
  ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.stroke();
};

const MARKS: Readonly<Record<FaceId, (ctx: Ctx) => void>> = {
  /** Two round holes. */
  corrugate: (ctx) => {
    for (const x of [-0.52, 0.52]) {
      disc(ctx, x, 0, 0.42);
      ctx.fill();
    }
  },
  /** Open blades. */
  workbasket: (ctx) => {
    line(ctx, [-0.62, -0.95], [0.5, 0.85]);
    line(ctx, [0.62, -0.95], [-0.5, 0.85]);
  },
  /** An arc, and what it was swung round. */
  board: (ctx) => {
    ctx.beginPath();
    ctx.arc(0, 0.62, 1.25, -2.5, -0.64);
    ctx.stroke();
    disc(ctx, 0, 0.62, 0.26);
    ctx.fill();
  },
  /** The same on both sides of a fold. */
  spill: (ctx) => {
    for (const k of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(k * 0.12, -0.8);
      ctx.bezierCurveTo(k * 1.3, -1, k * 1.2, 0.3, k * 0.5, 0.15);
      ctx.bezierCurveTo(k * 0.95, 0.9, k * 0.3, 1, k * 0.12, 0.8);
      ctx.closePath();
      ctx.fill();
    }
  },
  /** A frame, not quite square. */
  post: (ctx) => {
    ctx.save();
    ctx.rotate(-0.12);
    ctx.strokeRect(-0.74, -0.74, 1.48, 1.48);
    ctx.fillRect(-0.28, -0.28, 0.56, 0.56);
    ctx.restore();
  },
  /** Four fingers and a thumb. */
  lid: (ctx) => {
    for (const [x, y, h] of [
      [-0.95, 0.05, 0.6],
      [-0.5, -0.75, 1.1],
      [-0.12, -1, 1.3],
      [0.26, -0.9, 1.2],
      [0.64, -0.62, 1],
    ])
      ctx.fillRect(x, y, 0.27, h);
    ctx.fillRect(-0.62, 0.22, 1.53, 0.76);
  },
};
