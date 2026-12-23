import type { Move } from "./attacks/list";
import type { Look } from "./face";

/** How an effort came to an end, */
export type Ending = "swung" | "fell" | "bounced" | "rolled" | "struck" | "stopped" | "sawed";
/** and how it can go wrong when it does. What each of these looks like is in recover.ts. */
export type Stumble = "tangled" | "planted" | "toppled" | "flattened" | "delighted" | "jammed";

/**
 * How the king goes about it, fight by fight. What he does to you is in attacks/, and hardly changes; this is how well
 * he does it, and what it costs him, from the first fight, where every effort ends in a muddle, to the last, where he
 * only stops. How much of him there is to beat, and what he picks from, is in world/fights.ts.
 */
export interface Manner {
  /** Seconds he waits before the first thing he ever does here. */
  opening: number;
  /** Seconds he is good for nothing after an effort. Longer for anyone who keeps falling. */
  spent: number;
  /** Seconds he then drifts about within reach. */
  rest: number;
  /** How much he fidgets while he is winding up, and how far his heavy side pulls him round. */
  wobble: number;
  lurch: number;
  /** Winding up, he keeps perfectly still until it has clicked. */
  still: boolean;
  /** How far a knock moves him. */
  flinch: number;
  /** His face, with nothing on his mind, and with you on it. */
  idle: Look;
  plan: Look;
  /** Hits in a row that he puts up with before he is off across the room. */
  patience: number;
  /** Down, or with his shield gone, he hangs there like something with the air let out. */
  sags: boolean;
  /** He lands on a flat side of himself, and rocks. When he has too many to lie on, he only stops. */
  liesFlat: boolean;
  /** Falling, that crooked point is what goes first. Farther on he knows which way up he will be. */
  noseFirst: boolean;
  /** Thrown points coming back are news to him. */
  surprised: boolean;
  /** How many times "lunges" is. */
  lunges: number;
  /** How much of his speed he bounces back off a wall with, */
  rebound: number;
  /** and how far each point he throws up through the ceiling pushes him down. */
  recoil: number;
  /** How much of a performance he makes of playing the organ. */
  flair: number;
  /** The one or two things he is remembered here for getting wrong. After anything else he is only out of breath. */
  stumbles: Partial<Record<Ending, Stumble>>;
  /** Moves he goes straight on from, into another. */
  chains: Partial<Record<Move, Move>>;
}

export const MANNERS: readonly Manner[] = [
  // He has seen this done.
  {
    opening: 2.4,
    spent: 1.2,
    rest: 2,
    wobble: 1,
    lurch: 0,
    still: false,
    flinch: 1.6,
    idle: { lid: 0.06, pupil: 1.06 },
    plan: { lid: 0.42, tilt: 0.12, pupil: 0.8 },
    patience: 4,
    sags: true,
    liesFlat: true,
    noseFirst: true,
    surprised: true,
    lunges: 2,
    rebound: 0.16,
    recoil: 90,
    flair: 1,
    stumbles: { swung: "tangled", fell: "planted" },
    chains: {},
  },
  // More of him on one side than on the other.
  {
    opening: 0.8,
    spent: 1.1,
    rest: 1.3,
    wobble: 0.5,
    lurch: 1,
    still: false,
    flinch: 1.35,
    idle: { lid: 0.1 },
    plan: { lid: 0.3, tilt: 0.2, pupil: 0.84 },
    patience: 4,
    sags: false,
    liesFlat: true,
    noseFirst: false,
    surprised: true,
    lunges: 2,
    rebound: 0.16,
    recoil: 90,
    flair: 1.7,
    stumbles: { bounced: "toppled", struck: "flattened" },
    chains: {},
  },
  // It is beginning to work.
  {
    opening: 0.8,
    spent: 0.95,
    rest: 1.45,
    wobble: 0.2,
    lurch: 0.35,
    still: false,
    flinch: 1.1,
    idle: { lid: 0.14 },
    plan: { lid: 0.34, tilt: 0.34, pupil: 0.86 },
    patience: 3,
    sags: false,
    liesFlat: true,
    noseFirst: false,
    surprised: false,
    lunges: 2,
    rebound: 0.16,
    recoil: 90,
    flair: 1,
    stumbles: { swung: "tangled", rolled: "delighted" },
    chains: {},
  },
  // He wants it now.
  {
    opening: 0.8,
    spent: 0.8,
    rest: 1.15,
    wobble: 0,
    lurch: 0,
    still: false,
    flinch: 1,
    idle: { lid: 0.2, tilt: 0.12 },
    plan: { lid: 0.38, tilt: 0.42, pupil: 0.74 },
    patience: 3,
    sags: false,
    liesFlat: false,
    noseFirst: false,
    surprised: false,
    lunges: 2,
    rebound: 0.16,
    recoil: 90,
    flair: 0.8,
    stumbles: { sawed: "jammed", rolled: "jammed" },
    chains: {},
  },
  // And doesn't enjoy it.
  {
    opening: 0.8,
    spent: 0.65,
    rest: 1.5,
    wobble: 0,
    lurch: 0,
    still: false,
    flinch: 0.85,
    idle: { lid: 0.32, pupil: 0.9 },
    plan: { lid: 0.44, tilt: 0.1, pupil: 0.8 },
    patience: 3,
    sags: false,
    liesFlat: false,
    noseFirst: false,
    surprised: false,
    lunges: 2,
    rebound: 0,
    recoil: 0,
    flair: 0.15,
    stumbles: {},
    chains: {},
  },
  {
    opening: 0.8,
    spent: 0.5,
    rest: 1.8,
    wobble: 0,
    lurch: 0,
    still: true,
    flinch: 0.75,
    idle: { lid: 0.36, pupil: 0.86 },
    plan: { lid: 0.36, tilt: 0, pupil: 0.7 },
    patience: 2,
    sags: false,
    liesFlat: false,
    noseFirst: false,
    surprised: false,
    lunges: 3,
    rebound: 0,
    recoil: 0,
    flair: 0.15,
    stumbles: {},
    chains: { skip: "swing", swing: "lunge" },
  },
];
