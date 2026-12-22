import type { Foe } from "./foes";
import type { Game } from "./game";

/**
 * They were all squares once. He folded them into something with more points to it, and when you knock one of
 * them out of that it unfolds, and is a little square again, and helps.
 */
export class Kin {
  constructor(private readonly g: Game) {}

  /** This one has just been knocked back into shape. */
  free(_f: Foe): void {
    this.g.saved++;
  }

  /** The last side of the square, and everybody is walking home. Called once, as it is laid. */
  gather(): void {}

  update(_dt: number): void {}

  shift(_dx: number, _dy: number): void {}

  clear(): void {}
}
