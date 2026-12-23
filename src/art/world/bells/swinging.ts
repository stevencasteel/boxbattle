import type { Ctx } from "@/art/paper/pen";
import { TAU } from "@/engine/math";
import { BONE, css, mix, type Theme } from "@/game/palette";
import type { Bell } from "@/game/world/bells/bell";
import type { Swing } from "@/game/world/bells/swinging";
import { seen } from "../view";
import type { Dressing } from "./look";

/** A bell that swings, or goes round, shows you the way it is going to go. */
export const swinging: Dressing = {
  under(ctx, g, b, v) {
    if (b.swing && !b.to && !b.going && seen(v, b.x - 300, b.y - 300, 600, 600)) arc(ctx, g.backdrop.theme, b, b.swing);
  },
};

/** Where one that swings is going to go, lightly, in chalk. */
function arc(ctx: Ctx, th: Theme, b: Bell, { rx, ry, wide }: Swing): void {
  const { x, y } = b.home;
  const far = 1 + wide;
  if (far < 0.1) return;
  ctx.strokeStyle = css(mix(th.haze, BONE, 0.5), 0.55);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 9]);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (ry) ctx.ellipse(x, y, rx * far, ry * far, 0, 0, TAU);
  else {
    const long = y - b.hook;
    const a = Math.atan((rx * far) / long);
    ctx.arc(x, b.hook, long, Math.PI / 2 - a, Math.PI / 2 + a);
  }
  ctx.stroke();
  ctx.setLineDash([]);
}
