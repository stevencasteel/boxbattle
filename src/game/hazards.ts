import type { Game } from "./game";
import type { Box, Dir } from "./player";

/**
 * Red things that move, and things that throw you: what there is besides thorns and saws. A road lists its
 * own in path.ts, and a fight can too, in acts.ts. Thorns and saws are in arena.ts.
 */
export interface HazardDef {
  kind: string;
  x: number;
  y: number;
}

export class Hazards {
  constructor(private readonly g: Game) {}

  /** What there is from now on. `dx, dy` is where their corner is. */
  set(_defs: readonly HazardDef[], _dx = 0, _dy = 0): void {}

  update(_dt: number): void {}

  /** Is any of it biting this box? From where, if so. */
  touch(_box: Box): { x: number; y: number } | null {
    return null;
  }

  /** Is there anything here for a blade to meet? */
  anythingIn(_box: Box): boolean {
    return false;
  }

  /** The blade has met one of them. What it met, or nothing: it holds you up, like a saw does. */
  strike(_box: Box, _dir: Dir): { x: number; y: number } | null {
    return null;
  }

  shift(_dx: number, _dy: number): void {}

  /** Everything a tick can change, for the search in scripts/qa/solver.js, and back again. */
  snapshot(): unknown {
    return null;
  }
  restore(_was: unknown): void {}

  clear(): void {
    void this.g;
  }
}
