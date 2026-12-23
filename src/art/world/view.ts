/** What part of the world the window is showing, for leaving out whatever isn't in it. */

/** What part of the world the window is showing. */
export interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const seen = (v: View, x: number, y: number, w: number, h: number): boolean => x < v.x1 && x + w > v.x0 && y < v.y1 && y + h > v.y0;
