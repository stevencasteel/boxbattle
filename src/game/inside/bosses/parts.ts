import { inBox, type Box } from "@/engine/shapes";

/** A piece of somebody: a circle, or everything within `r` of the line from one place to another. */
export interface Part {
  x: number;
  y: number;
  r: number;
  x2?: number;
  y2?: number;
}

/** The nearest place on it to this one. */
export function nearest(p: Part, x: number, y: number): { x: number; y: number } {
  const { x2 = p.x, y2 = p.y } = p;
  const [dx, dy] = [x2 - p.x, y2 - p.y];
  const long = dx * dx + dy * dy;
  const u = long ? Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / long)) : 0;
  return { x: p.x + dx * u, y: p.y + dy * u };
}

/** Is any of it in the box? */
export function partIn(p: Part, b: Box): boolean {
  if (p.x2 === undefined) return inBox(p.x, p.y, p.r, b);
  // From the middle of the box is near enough: the box is a small one, or the piece is.
  const n = nearest(p, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
  return inBox(n.x, n.y, p.r, b);
}
