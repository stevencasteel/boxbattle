/** Folded paper: how anything made of it catches the light. */

import type { Ctx } from "./pen";
import { BLOOD, BONE, mix, type RGB } from "@/game/palette";

/** The light is up and to the left, wherever the sun has got to. */
export const LIGHT = -2.36;

/** A face of folded paper: brighter towards the light, darker away from it. */
export const face = (color: RGB, a: number): RGB => {
  const k = Math.cos(a - LIGHT);
  return k > 0 ? mix(color, BONE, k * 0.24) : mix(color, BLOOD, -k * 0.62);
};

/** Its shadow on the scene behind. */
export function cast(ctx: Ctx, trace: () => void, x: number, y: number, dx = 9, dy = 14): void {
  ctx.save();
  ctx.translate(x + dx, y + dy);
  trace();
  ctx.fillStyle = "rgb(0 0 0 / 0.3)";
  ctx.fill();
  ctx.restore();
}
