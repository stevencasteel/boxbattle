import type { Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { INK, css } from "@/game/palette";
import { carton, leaf } from "./carton";
import { scraps } from "@/art/overlay/scraps";

/** The six: on a thread behind you, on their way to it, and what they were for. Drawn just behind you. */
export function companions(ctx: Ctx, g: Game): void {
  const { companions: f } = g;
  const { theme: th } = g.backdrop;
  scraps(ctx, g);
  carton(ctx, g, f.carton);
  carton(ctx, g, g.inside.out.box);
  const { tail } = f;
  if (f.n && f.slack < 2) {
    ctx.save();
    ctx.globalAlpha = clamp((2 - f.slack) * 2);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(tail.x[0], tail.y[0]);
    const end = f.slack ? 7 : f.on + 1;
    for (let i = 1; i <= end; i++) ctx.lineTo(tail.x[i], tail.y[i]);
    for (const [w, c] of [
      [4, css(th.wall, 0.45)],
      [1.4, css(th.text, 0.85)],
    ] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    for (let i = f.on + 1; i > 1; i--) {
      const [dx, dy] = [tail.x[i] - tail.x[i - 1], tail.y[i] - tail.y[i - 1]];
      // A little shadow, so that they are in front of whatever is behind them.
      ctx.fillStyle = css(INK, 0.35);
      ctx.fillRect(tail.x[i] - 4, tail.y[i] - 2, 11, 11);
      leaf(ctx, tail.x[i], tail.y[i], 12, Math.atan2(dy, dx) + 0.785, dx * 0.05 + i, 0);
    }
    ctx.restore();
  }
  for (const q of f.leaves) if (q.t > 0) leaf(ctx, q.x, q.y, q.size, q.a, q.turn, q.red);
}
