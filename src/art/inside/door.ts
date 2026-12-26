import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import type { Game } from "@/game/game";
import { css, mix, type RGB } from "@/game/palette";

/** Light coming up out of the carton, before the carton itself is drawn over the foot of it. */

const WARM: RGB = [255, 226, 158];

export function doorLight(ctx: Ctx, g: Game): void {
  const { door } = g.inside;
  if (!door.here || door.light < 0.02) return;
  const { carton } = g.companions;
  const [x, y] = carton.mouth;
  const k = door.light * (0.92 + wander(g.time * 1.7) * 0.08);
  const half = carton.size * 0.46;
  const up = 330 * (0.4 + 0.6 * k);
  const beam = ctx.createLinearGradient(0, y + 10, 0, y - up);
  const pale = mix(WARM, g.backdrop.theme.field, 0.1);
  beam.addColorStop(0, css(pale, 0.85 * k));
  beam.addColorStop(0.4, css(pale, 0.34 * k));
  beam.addColorStop(1, css(pale, 0));
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x - half, y + 16);
  ctx.lineTo(x - half * 1.9, y - up);
  ctx.lineTo(x + half * 2.1, y - up);
  ctx.lineTo(x + half, y + 16);
  ctx.closePath();
  ctx.fill();
  halo(ctx, x, y + 6, 150, WARM, 0.55 * k);
}
