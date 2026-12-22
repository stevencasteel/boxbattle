export type Ctx = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** Past the mark, then back to it. */
export const overshoot = (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;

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
