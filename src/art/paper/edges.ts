/**
 * Shapes with edges that waver, as if cut with a knife. Each adds to the current path. Nothing on screen is meant
 * to look like a clean shape.
 */

import type { Ctx, Pt } from "./pen";
import { TAU } from "@/engine/math";
import { wander } from "@/engine/noise";

/** Drawn again seven times a second, the way a pencil test is, so nothing is ever quite still. */
export const boil = (time: number): number => (Math.floor(time * 7) % 4) * 37;

/** Along these points with a knife: straight enough, and never quite. Adds to the current path. */
export function cut(ctx: Ctx | Path2D, pts: readonly Pt[], amp: number, seed: number, step = 26): void {
  const n = pts.length;
  let d = seed * 13.7;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % n];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const k = Math.max(1, Math.round(len / step));
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (let j = 0; j < k; j++) {
      const t = j / k;
      const o = wander(d + (t * len) / step) * amp;
      const x = ax + (bx - ax) * t + nx * o;
      const y = ay + (by - ay) * t + ny * o;
      if (i || j) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    d += len / step + 5.3;
  }
  ctx.closePath();
}

/** The corners of a rectangle, for `cut`. */
export const box = (x: number, y: number, w: number, h: number): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** Round, by hand. */
export function blob(ctx: Ctx | Path2D, x: number, y: number, r: number, amp: number, seed: number, squash = 1): void {
  const n = Math.max(30, Math.min(96, Math.round(r / 2.2)));
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    // Comes back to where it began.
    const q = r + wander(seed * 9.1 + 4 + Math.cos(a) * 2.2 + 40) * amp + wander(seed * 5.3 + Math.sin(a) * 2.9 + 90) * amp;
    if (i) ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * squash);
    else ctx.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q * squash);
  }
  ctx.closePath();
}

/** One stroke of the gouge: in, along, and out again. */
export function gouge(ctx: Ctx | Path2D, x: number, y: number, a: number, len: number, w: number, bend = 0): void {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [bx, by] = [x + c * len, y + s * len];
  const [mx, my] = [x + c * len * 0.55 - s * bend, y + s * len * 0.55 + c * bend];
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx - s * w, my + c * w, bx, by);
  ctx.quadraticCurveTo(mx + s * w, my - c * w, x, y);
}
