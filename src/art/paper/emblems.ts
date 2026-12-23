import { TAU } from "@/engine/math";
import { type Ctx } from "./pen";
import { gouge } from "./ink";
import type { Shape } from "@/game/world/wards";

/** What part of the world the window is showing. */
export interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export const seen = (v: View, x: number, y: number, w: number, h: number): boolean => x < v.x1 && x + w > v.x0 && y < v.y1 && y + h > v.y0;
export const hash = (i: number): number => Math.abs(Math.sin(i * 91.7 + 3.1) * 43758.5453) % 1;

/** One plate, in the shape of whatever is being filled up behind it. Its outside is towards -y. */
export function emblem(ctx: Ctx, shape: Shape, s: number): void {
  ctx.beginPath();
  if (shape === "moons") {
    ctx.arc(0, 0, s * 0.5, 0.1, Math.PI - 0.1, true);
    ctx.quadraticCurveTo(0, -s * 0.36, s * 0.5, s * 0.05);
  } else if (shape === "lanterns") ctx.ellipse(0, 0, s * 0.4, s * 0.5, 0, 0, TAU);
  else if (shape === "windows") {
    ctx.moveTo(-s * 0.34, s * 0.46);
    ctx.lineTo(-s * 0.34, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.32, -s * 0.44, 0, -s * 0.6);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.44, s * 0.34, -s * 0.1);
    ctx.lineTo(s * 0.34, s * 0.46);
  } else if (shape === "harp") gouge(ctx, 0, s * 0.62, -Math.PI / 2, s * 1.24, s * 0.26);
  else if (shape === "blooms" || shape === "rose") {
    ctx.moveTo(0, s * 0.5);
    ctx.quadraticCurveTo(-s * 0.62, -s * 0.05, -s * 0.24, -s * 0.5);
    ctx.quadraticCurveTo(0, -s * 0.3, s * 0.24, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.05, 0, s * 0.5);
  } else if (shape === "stars") {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2;
      const d = i % 2 ? s * 0.2 : s * 0.62;
      ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
  } else if (shape === "square") {
    ctx.moveTo(-s * 0.6, -s * 0.2);
    ctx.lineTo(s * 0.6, -s * 0.2);
    ctx.lineTo(s * 0.4, s * 0.2);
    ctx.lineTo(-s * 0.4, s * 0.2);
  } else {
    const w = shape === "pipes" ? 0.24 : 0.17;
    ctx.moveTo(-s * w, s * 0.5);
    ctx.lineTo(-s * w, -s * 0.44);
    ctx.lineTo(0, -s * 0.58);
    ctx.lineTo(s * w, -s * 0.44);
    ctx.lineTo(s * w, s * 0.5);
  }
  ctx.closePath();
}
