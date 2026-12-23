import { clamp } from "@/engine/math";
import type { V3 } from "@/game/court/solids/nets";
import { SOLIDS, type SolidKind } from "@/game/court/solids/solids";

/** What is different about how each kind of solid looks. Everything else about them comes from their nets. */
interface Look {
  /**
   * How much red there is on this edge once it is shut and standing, 0 to 1: the edges that come at you, and never the
   * ones you might land on. It has the middle of the edge, how tall the whole of it is, and how steep the edge is.
   */
  bite(mid: V3, tall: number, slope: number): number;
  /** The teeth it isn't going towards are smaller. */
  leading?: boolean;
  /** How far up from the thread the middle of its way is drawn, and how wide that is. */
  lane: { up: number; wide: number };
  /** It keeps to its own bit of the thread: so far either side of it. */
  web?: number;
  /** A top is never quite upright, and goes round about that as well. */
  nods?: boolean;
}

const { cube, gem } = SOLIDS;

export const LOOKS: Record<SolidKind, Look> = {
  // Nothing along the top of it, whichever side the top is by now.
  cube: {
    bite: ([, y], tall) => clamp((y + tall * 0.86) / (tall * 0.3)),
    leading: true,
    lane: { up: cube.net.side / 2, wide: cube.net.side + 8 },
  },
  // Up the three edges to the point.
  pyramid: { bite: (_, __, slope) => clamp((slope - 0.35) * 6), lane: { up: 0, wide: 74 }, web: 96 },
  // Round its waist.
  gem: {
    bite: ([, y], tall, slope) => (Math.abs(y + tall / 2) < tall * 0.17 && slope < 0.4 ? 1 : 0),
    lane: { up: gem.net.tall / 2, wide: 74 },
    nods: true,
  },
};
