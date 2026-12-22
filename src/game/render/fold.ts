import { BLOOD, BONE, mix, css, type RGB } from "../palette";
import { over } from "./ink";
import { TAU, polygon, type Ctx } from "./pen";

/** Folded paper: how anything made of it catches the light. */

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
/** A shape with `n` sides, creased from the middle to each corner. `turn` is how it is lying. */
export function folded(ctx: Ctx, r: number, n: number, color: RGB, turn: number, a = 0): void {
  for (let i = 0; i < n; i++) {
    const [p, q] = [a + (i / n) * TAU, a + ((i + 1) / n) * TAU];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(p) * r, Math.sin(p) * r);
    ctx.lineTo(Math.cos(q) * r, Math.sin(q) * r);
    ctx.closePath();
    const c = face(color, (p + q) / 2 + turn);
    ctx.fillStyle = css(c);
    ctx.fill();
    // Closes the hairline between two faces.
    ctx.strokeStyle = css(c);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  polygon(ctx, r, n, a);
  over(ctx, "worn", 0.36);
}
