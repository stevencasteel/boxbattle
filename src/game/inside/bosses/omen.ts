import type { Where } from "../side";

/**
 * Everything amber. Whatever is coming, all of it is shown first, exactly as large as it will be and on the side of the page
 * it will be on. It fills up, and when it is full it happens.
 */
export interface Omen {
  side: Where;
  /** How full it is, 0 to 1. */
  t: number;
  /** In front of whoever is standing there. As a rule it is behind them. */
  over?: boolean;
  shape: OmenShape;
}

export type OmenShape =
  /** Along here, this wide. */
  | {
      kind: "way";
      pts: readonly (readonly [number, number])[];
      w: number;
      /** Somebody is coming along it already, so it is plainest where they are; and this is somewhere that they will come through the page. */
      trail?: true;
      through?: boolean;
    }
  | { kind: "disc"; x: number; y: number; r: number }
  | { kind: "box"; x: number; y: number; w: number; h: number }
  /** Round a middle, from one angle to another, and from this far out to that. */
  | { kind: "arc"; x: number; y: number; r0: number; r1: number; a0: number; a1: number }
  /** Somebody, all the way round. */
  | { kind: "cut"; pts: readonly (readonly [number, number])[] };
