import type { Box } from "@/engine/shapes";
import type { Dir } from "@/game/player/blade";

/** What every kind of hazard has to be able to do. The kinds are listed in hazards.ts, and what each looks like is in art/world/hazards/. */

export type Pt = { x: number; y: number };

/** A box is somebody, or somebody's blade. */
export interface Hazard {
  /** Roughly where it is, to know whether to bother. */
  readonly span: Box;
  /**
   * Something to use, and not to be afraid of. It is kept going out of sight as well, tempts a blade only from above,
   * and does its own holding up; and if a blade is in two of them, only one answers.
   */
  readonly soft?: boolean;
  update(dt: number): void;
  /** Is it biting this? From where, if so. */
  touch(b: Box): Pt | null;
  /** Is there anything for a blade to meet? Where. */
  meets(b: Box, dir: Dir): Pt | null;
  /** And it has. */
  struck(at: Pt, dir: Dir): void;
  shift(dx: number, dy: number): void;
  /** A bell has been rung somewhere. */
  rung?(): void;
  /** Back on the last ledge, to try that again. */
  rewind?(): void;
  /** It is being taken away. */
  dispose?(): void;
}

export const middle = (b: Box): Pt => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });

export const slide = (b: Box, dx: number, dy: number): void => {
  b.x0 += dx;
  b.x1 += dx;
  b.y0 += dy;
  b.y1 += dy;
};
