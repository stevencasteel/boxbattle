import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import type { Boss } from "@/game/inside/bosses/boss";
import type { Figure } from "@/game/inside/bosses/poses";
import { BONE, INK, RED, css, mix, type Theme } from "@/game/palette";
import { cutline } from "../cutline";

/** Who draws whom. */
type Drawn = (ctx: Ctx, pose: Figure, time: number, th: Theme) => void;

/** Somebody nobody has drawn yet. */
const standIn: Drawn = (ctx, p) => {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  ctx.scale(p.sx, p.sy);
  ctx.globalAlpha = 1 - p.gone;
  disc(ctx, 0, 0, 78);
  ink(ctx, mix([130, 140, 150], BONE, p.hurt), 0.4);
  ctx.fillStyle = css(RED);
  ctx.fillRect(-20, 60, 40, 40);
  disc(ctx, p.lookX * 20, -20 + p.lookY * 16, 20);
  ink(ctx, BONE, 0.1);
  disc(ctx, p.lookX * 28, -20 + p.lookY * 22, 9);
  ctx.fillStyle = css(INK);
  ctx.fill();
  ctx.restore();
};

export function boss(ctx: Ctx, b: Boss, time: number, th: Theme, here: boolean, x: number, y: number): void {
  const pose = { ...b.pose, x, y };
  if (here) standIn(ctx, pose, time, th);
  else cutline(ctx, () => disc(ctx, x, y, 78), th, th.text, 0.6);
}
