/** Boxes and circles, and whether they meet. */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** Is any of this circle in the box? */
export const inBox = (x: number, y: number, r: number, b: Box): boolean => {
  const cx = Math.max(b.x0, Math.min(b.x1, x));
  const cy = Math.max(b.y0, Math.min(b.y1, y));
  return (cx - x) ** 2 + (cy - y) ** 2 <= r * r;
};

export const overlap = (a: Box, b: Box): boolean => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1;
