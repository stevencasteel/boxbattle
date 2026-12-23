/** The one eye in the middle of him, for `figure`. */

import { disc, type Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import { BONE, INK, RED, css, type RGB } from "@/game/palette";

/** What an eye is doing. */
export interface EyeLook {
  lid: number;
  tilt: number;
  pupil: number;
  lookX: number;
  lookY: number;
}

/** One eye with a square in it. The lid does all the acting. */
export function drawEye(ctx: Ctx, k: EyeLook, r: number, skin: RGB, hot: boolean): void {
  if (k.lid > 0.86) {
    // Shut tight.
    ctx.save();
    ctx.rotate(k.tilt);
    ctx.fillStyle = css(hot ? BONE : INK);
    ctx.fillRect(-r * 0.95, -r * 0.02, r * 1.9, r * 0.2);
    ctx.restore();
    return;
  }
  const lidded = css(hot ? RED : skin);
  ctx.save();
  disc(ctx, 0, 0, r);
  ctx.fillStyle = css(hot ? RED : BONE);
  ctx.fill();
  ctx.clip();
  const p = r * 0.92 * k.pupil;
  ctx.fillStyle = css(hot ? BONE : INK);
  ctx.fillRect(k.lookX * r * 0.36 - p / 2, k.lookY * r * 0.36 - p / 2, p, p);
  ctx.rotate(k.tilt);
  ctx.fillStyle = lidded;
  const lid = clamp(k.lid);
  ctx.fillRect(-r * 1.5, -r * 1.6, r * 3, r * 0.6 + r * 1.75 * lid);
  if (lid > 0.4) ctx.fillRect(-r * 1.5, r * (1.05 - (lid - 0.4) * 0.5), r * 3, r);
  ctx.restore();
  // Trim the hairline of white the lid would leave round its edge.
  ctx.strokeStyle = lidded;
  ctx.lineWidth = r * 0.075;
  disc(ctx, 0, 0, r);
  ctx.stroke();
}
