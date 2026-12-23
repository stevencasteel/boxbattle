/**
 * What two voices draw, on the way home. A point goes left and right with yours and up and down with his, each the
 * same plain swing there and back. In step they draw a slanted line. A quarter of a swing apart they draw a square.
 */

import type { Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import { css } from "@/game/palette";
import type { Line } from "./engraving";
import { RADIUS } from "./shape";

/** From one end to the other and back, evenly: 1 at 0, and -1 at a half. */
const swing = (t: number): number => 4 * Math.abs(t - Math.floor(t) - 0.5) - 1;

/** How far apart the two of them are, in swings, when you have come this much of the way. */
function apart(along: number): number {
  const t = clamp((along - 0.06) / 0.72);
  return 0.25 * t * t * (3 - 2 * t);
}

/** The line it leaves lasts a little less than once round, fading in this many steps. */
const FADES = 10;
const EACH = 6;
const LASTS = 0.94;

/** Round the middle of the dial. `cycle` is where the music is, and `alpha` how plain any of it is. */
export function duet(ctx: Ctx, l: Line, cycle: number, along: number, alpha: number): void {
  const off = apart(along);
  const at = (t: number) => [swing(t - off) * RADIUS, -swing(t) * RADIUS] as const;
  ctx.strokeStyle = css(l.color);
  ctx.fillStyle = css(l.color);
  ctx.lineWidth = 2.2;
  ctx.lineCap = "butt";
  ctx.lineJoin = "round";
  const a = ctx.globalAlpha;
  for (let k = 0; k < FADES; k++) {
    ctx.globalAlpha = a * alpha * l.bold * (1 - k / FADES) ** 0.8;
    ctx.beginPath();
    for (let i = 0; i <= EACH; i++) ctx.lineTo(...at(cycle - ((k + i / EACH) / FADES) * LASTS));
    ctx.stroke();
  }
  const [x, y] = at(cycle);
  ctx.globalAlpha = a * Math.min(1, alpha * l.bold * 1.6);
  ctx.beginPath();
  ctx.arc(x, y, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = a;
}
