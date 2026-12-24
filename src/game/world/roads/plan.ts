import type { Mood } from "@/audio/score";
import type { Theme } from "@/game/palette";
import type { HazardDef } from "../hazards/hazards";
import type { SawDef } from "../saws";
import type { Thorns } from "../thorns";
import type { Ward } from "../wards";

/**
 * How a road is written down. There are four, one for each side of the world, each in a file of its own: up, right, down
 * and home. Coordinates are those of the corner it leaves from; the corner it arrives at is `long` away.
 *
 * A road is a few stretches with a ledge to breathe on between them, and a stretch is about ten seconds.
 * Every stretch is shut, and bells are what open it: ring them all, and the ledge is there, or the door is
 * not. How many is on the thing itself, as plates, the same as his shield, and there is a piece of the scene
 * for every one of them. Then each road has something of its own that answers to being struck:
 *
 *   up     a string that throws you, pages that turn, and a bell that has to be struck as often as it has beads
 *   right  a bell that runs on ahead of you, strings that lean, and shears
 *   down   floors that break, and floors that something else has to break, and then what is left of him
 *
 * Where things are is in the road; how often they come round is in timing.ts. The spacing comes from REACH in
 * tuning.ts. From one bell to the next is about half of what a bounce can do and never more than three quarters, so the
 * second jump and the dash are always spare. Nothing sharp hangs where a bounce would throw you if you did nothing, and
 * wherever you may have to stay and bounce, nothing sharp comes at all.
 */

/** A lump of the wall, solid all the way through. */
export interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Which of its faces are covered. */
  thorns?: string;
  /** Slides up into place from here when the road opens. */
  from?: number;
  /** It is a door: what opens it, and which way it goes. */
  door?: { when: string; dx: number; dy: number };
}

/** A floor that gives way, after so many strikes from above. */
export interface Drum {
  x: number;
  y: number;
  w: number;
  h: number;
  hits: number;
  /** It is only paper, but you would need a press to get through it. There is one, and it follows you. */
  paper?: boolean;
}

/** Something to bounce on. */
export interface BellDef {
  x: number;
  y: number;
  /** Isn't there until this opens. */
  needs?: string;
  /** Has to be struck this many times, and then this opens. */
  hits?: number;
  gives?: string;
  /** Goes on to the next of these every time it is struck. */
  rail?: readonly (readonly [number, number])[];
}

/** What is shut on each stretch, and what it takes. */
export interface Lock {
  ward: Ward;
  opens?: string;
  /** Where its plates hang. */
  at?: { x: number; y: number };
}

/** He is up ahead, dropping things: one to a bounce, so if you keep going there is always another. */
export interface Stream {
  x: number;
  y: number;
  vx: number;
  vy: number;
  every: number;
  /** Offset into the cycle. */
  phase: number;
  /** Which stretch it belongs to. */
  leg: number;
}

/** A ledge between two stretches. */
export interface Rest {
  x: number;
  y: number;
  w: number;
  /** Isn't there until this opens. */
  needs?: string;
}

/** One road, all of it. */
export interface RoadPlan {
  /** From the middle of the corner it leaves to the middle of the corner it arrives at. */
  long: number;
  /** Which way that is. */
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
  mood: Mood;
  /** Where you start again if you haven't reached the first ledge. */
  from: { x: number; y: number };
  /** Something to start from, up out of the floor of the place before, if the first bell is out of reach. */
  step?: { x: number; y: number; w: number };
  /** One for each stretch. */
  themes: readonly Theme[];
  blocks: readonly Block[];
  strips?: readonly Thorns[];
  saws: readonly SawDef[];
  bells: readonly BellDef[];
  drums?: readonly Drum[];
  hazards?: readonly HazardDef[];
  /** One for each stretch. */
  locks: readonly Lock[];
  /** Pieces of him, on the way down. */
  shed?: readonly { x: number; y: number }[];
  streams?: readonly Stream[];
  rests: readonly Rest[];
  /** His, but they will hold you too. Measured from the left. */
  planks?: readonly { x: number; y: number; w: number }[];
}
