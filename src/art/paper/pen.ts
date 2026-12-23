import { TAU } from "@/engine/math";

export type Ctx = CanvasRenderingContext2D;
export function polygon(ctx: Ctx, r: number, n: number, a = 0): void {
  ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.lineTo(Math.cos(a + (i / n) * TAU) * r, Math.sin(a + (i / n) * TAU) * r);
  ctx.closePath();
}

export function disc(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, TAU);
}

/** Stretch along an axis without changing how much of it there is. */
export function stretch(ctx: Ctx, axis: number, k: number): void {
  ctx.rotate(axis);
  ctx.scale(1 + k, 1 / (1 + k * 0.85));
  ctx.rotate(-axis);
}
