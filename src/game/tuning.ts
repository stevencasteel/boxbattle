/** Every number that shapes the game lives here. World units are pixels in a fixed 1000 x 1000 square. */

export const SIZE = 1000;

/** Interior of the arena. Everything outside it is wall, and the wall continues into the page. */
export const L = 40;
export const R = 960;
export const T = 40;
export const FLOOR = 900;
/** Feet below this line are in the spikes. */
export const SPIKE_Y = 946;

/** The arena is measured out in eight lanes, one for each degree of the scale. His pipes sound in them. */
export const LANES = 8;
export const LANE_W = (R - L) / LANES;
export const laneX = (i: number) => L + i * LANE_W;
export const laneMid = (i: number) => L + (i + 0.5) * LANE_W;
/** How much of the window's own movement the farthest scenery makes. */
export const FAR = 0.25;

/** Notes in a riff. A shield can take fewer than this, or more; the tune goes round. */
export const PHRASE = 8;
/** The most any shield or lock ever asks for. He has eleven points. */
export const MAX_NOTES = 11;

/**
 * The fight, in numbers. Bells take his shield apart, a plate to a bell. Then he is only a king, and
 * anything hurts him: from the ground a little, from the air twice as much. How much he can take, and how
 * long a bell stays rung, are in fights.ts.
 */
export const FIGHT = {
  ground: 1,
  air: 2,
  /** One of his own points, sent home. */
  point: 4,
  /** Seconds he is on his heels when a shield goes. How much longer before it has grown back is in fights.ts. */
  reel: 1.15,
  /** How much quicker he gets with every bar he loses. */
  haste: 0.05,
  /** The one plate he starts with: how much of him it is worth, how long it takes to come back, and how long he waits for you to hit him first. */
  lesson: { most: 3, open: 5, patience: 14 },
} as const;

/**
 * How the square moves. Measured in bodies (40 units) and set beside Celeste's released numbers, because
 * hands already know them: a full jump hangs for 0.76 s and crosses 7.5 bodies (theirs: 0.68 s, 7.7), and
 * running reaches full speed in a tenth of a second.
 */
export const PLAYER = {
  half: 20,
  /** Forgiving hurtbox: grazes don't count. */
  hurtHalf: 13,
  speed: 400,
  accel: 22,
  decel: 26,
  /** How much say you have in it while you are being thrown. */
  steer: 1300,
  jump: 860,
  double: 790,
  jumpCut: 0.4,
  gravity: 2600,
  /** Half weight at the top of an arc, where the aiming is done. */
  apexGravity: 0.5,
  apexSpeed: 130,
  maxFall: 860,
  coyote: 0.1,
  buffer: 0.13,
  /** Catch the edge of something overhead by this much and you go round it. */
  corner: 14,
  wallSlide: 110,
  wallKick: 560,
  wallCoyote: 0.1,
  dashSpeed: 1120,
  dashTime: 0.15,
  dashCooldown: 0.28,
  swingTime: 0.12,
  swingCooldown: 0.2,
  invulnerable: 1.3,
} as const;

/**
 * Air strikes hold you up, but each side strike in a row holds a little less.
 * Bouncing off something (a downward strike) resets the count.
 */
export const FLOAT = [430, 330, 215, 100, 0] as const;
/** Up and back to where you struck in 0.8 s: with the hit-stop, two beats of the road. */
export const BOUNCE = 910;
/**
 * A bell in a fight wants a moment to itself after each strike. Strike it before then and it holds you up,
 * but not so high, and it wants longer: `least` of a bounce, when it has had no rest at all.
 */
export const REST = { fight: 1.1, road: 0.3, letter: 0.2, most: 1.9, least: 0.45 } as const;

/**
 * What that adds up to. Every gap in the game is written against these, never by eye.
 * A bounce alone has to be enough. The second jump and the dash are for putting mistakes right,
 * except where a stretch says it is about one of them.
 */
export const REACH = {
  /** How far up a full jump, a second jump, and a bounce carry the middle of you. */
  jump: 138,
  double: 128,
  bounce: 155,
  /** How far along a level bounce carries you. */
  along: 308,
} as const;

/** Bowstrings. How far one throws you is its own business, in path.ts; the rest is the same for all of them. */
export const STRING = {
  /** Leaving speed with nothing drawn, and with all of it: 135 up, and 330. */
  least: 830,
  power: 1300,
  /** Seconds to draw it by standing there; by touching one that is strung tight; and how much quicker, pressing down. */
  slow: 0.6,
  quick: 0.09,
  press: 2.4,
  /** How much of that a hard landing does by itself. */
  landing: 0.42,
  /** Seconds it trembles there before it lets go by itself. */
  brim: 0.1,
  /** How far down it goes. */
  deep: 74,
  /** How near the middle of you has to be. */
  touch: 26,
  /** How fast it stops shivering. */
  fade: 2.6,
} as const;

export interface PhaseTuning {
  points: number;
  radius: number;
  /** Radius of the sun behind the arena. It gets farther away. */
  sun: number;
}

/** The king grows more sides at every corner. */
export const PHASES: readonly PhaseTuning[] = [
  { points: 5, radius: 70, sun: 132 },
  { points: 7, radius: 74, sun: 70 },
  { points: 11, radius: 80, sun: 22 },
];

/** Where the sun hangs: the empty corner above the low pipes. `near` is how big it is when he is home. */
export const SUN = { x: 236, y: 232, near: 176 } as const;

/** Each fall quietly slows the king a little, down to this floor. */
export const MERCY_STEP = 0.08;
export const MERCY_FLOOR = 0.6;
/** And leaves one bell already rung on every shield, up to this many. Never more than half. */
export const MERCY_NOTES = 4;
/** And after this many, bells stay rung. */
export const MERCY_HUSH = 2;
/** And after this many, breaking a shield mends all of you, and a bar he has lost stays lost. */
export const MERCY_WHOLE = 2;

/** Inside the box. How a room is written down is in inside/room.ts: a letter of it is this wide and this high, which is one body. */
export const CELL = 40;

/** Going through the page, which every dash does in there. */
export const THROUGH = {
  /** You are moved over by this much, at the most, rather than told you can't. */
  nudge: 14,
  /** Units a second that the picture turns over at, outwards from you. Only to look at: what counts is at once. */
  ripple: 3400,
  /** Seconds after you have gone that a blow can still come down where you were, and be one that you got away from. */
  ago: 0.42,
} as const;

/** What you strike in there to stay up. */
export const BRAD = {
  radius: 17,
  /** Seconds before it has all of its spring back, and how much there is until then. */
  rest: 0.3,
  tired: 0.62,
} as const;

/** A fight in there, against anybody. */
export const BOUT = {
  /** Seconds they are on their knees after losing a section of what they have. */
  reel: 1.7,
  /** Seconds you can't be hurt after that, and when it begins. */
  grace: 1,
} as const;
