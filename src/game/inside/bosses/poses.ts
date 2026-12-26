/**
 * What there is to see of everybody who lives inside the box. The game moves these numbers about, and the art draws whatever
 * they say; neither needs to know anything else about the other.
 */

/** What everybody has. */
export interface Figure {
  /** The middle of the body. */
  x: number;
  y: number;
  /** Which way it is turned: 1 for right, -1 for left. */
  face: number;
  /** Leaning, in radians. */
  tilt: number;
  /** Squashed and stretched: 1 and 1 at rest. */
  sx: number;
  sy: number;
  /** Where the eye is looking, from -1 to 1 each way, and how far open it is. */
  lookX: number;
  lookY: number;
  open: number;
  /** Just struck: 1, and then less. */
  hurt: number;
  /** About to do it: 0 to 1. */
  wind: number;
  /** Beaten and coming to pieces: 0 to 1. */
  gone: number;
  /** On the front of the page, on the back, or on both. */
  side: Side | "both";
}

export type Side = "front" | "back";

/** About 170 across, and 190 high when he is shut. */
export interface PunchPose extends Figure {
  /** How far open the jaw is: 0 is shut, 1 is what he would call open, and at 2 it is straight up and he is all mouth. */
  jaw: number;
  /** How far round the hinge his foot has gone, in radians: 0 is under him, and at 2.7 it is in the air behind. */
  foot: number;
  /** How far out of the jaw the tooth has come, to go through more than one sheet: 0 to 1. */
  drill: number;
  /** How far the red is out along the top of the lever: 0 to 1. */
  buck: number;
  /** How full he is of what he has bitten out, 0 to 1. */
  fed: number;
}

/** One blade. Its edge is on the side you come to clockwise from the point, or anticlockwise if it faces left. About 250 from the ring you would put a finger through to the point. `x, y` is where the rivet was. */
export interface BladePose extends Figure {
  /** Which way the point is. */
  a: number;
  /** Which of the two it is. They are a pair and not twins. */
  which: 0 | 1;
  /** How far the red is out along the edge of him: 0 to 1, and 1 if you don't say. At 0 you can stand next to him. */
  sharp?: number;
}

/** When there is only one left it carries both. */
export interface ShearsPose {
  blades: readonly BladePose[];
  /**
   * Riveted together again, this far open in radians; or null while they are apart. Together, the first of `blades` is where
   * the rivet is and which way they both point, and is struck and beaten for the two of them.
   */
  joined: number | null;
  /** They have the page between them: each half of them is on the side that its own blade is on. */
  parted?: boolean;
}

/** `x, y` is the hinge at the top, where the head is. The legs are about 230 long. */
export interface CompassPose extends Figure {
  /** Which way each leg goes from the hinge, in radians; straight down is PI / 2. The first ends in the needle, and the second in the pencil. */
  needle: number;
  pencil: number;
  /** How much each has bent at the knee, -1 to 1. */
  kneeNeedle: number;
  kneePencil: number;
  /** The needle is in the page. */
  planted: boolean;
  /** How far the red is out on each of them. At 0 it is only steel, or lead; at 1 the point of it is red; and at 2 it is red all the way up. */
  sharpNeedle: number;
  sharpPencil: number;
  /** The pencil is going round her so fast that all there is to see is where it hurts: tiers of red, like a skirt. 0 to 1. */
  skirt: number;
}

/** `puddle` is what is left of any of them when it lets go. `reach` and `gather` are a dog again, and the two ends of its stride. */
export type BlotShape = "drop" | "puddle" | "moth" | "stag" | "skull" | "dogs" | "reach" | "gather" | "you";

/** About 260 across, and the same on both sides of its middle. */
export interface BlotPose extends Figure {
  /** What it was, what it is turning into, and how far it has got. */
  from: BlotShape;
  to: BlotShape;
  morph: number;
  /** How far the two halves are pulled apart, 0 to 1. */
  apart: number;
  /** How large it is, if it isn't as large as that. */
  size?: number;
  /** Only this half of it: 1 for the right, -1 for the left. */
  half?: 1 | -1;
}

/**
 * The page was folded, so there are two of it: this one is in front, and the other is behind, as far from the other side of the
 * window as this is from this one.
 */
export interface BlotsPose extends BlotPose {
  /** Its halves, when they have gone their own ways. Then there is nothing in the middle. */
  pack: readonly { x: number; y: number; half: 1 | -1 }[] | null;
}

/** About 200 across the block and 260 high. `x, y` is the middle of the block. */
export interface StampPose extends Figure {
  /** How far the handle has been pushed down into the block, 0 to 1. */
  pressed: number;
  /** How wet the face of him is, 0 to 1. */
  inked: number;
}

/** A glove. The palm is about 230 across. `x, y` is the middle of the palm. Which hand it is says enough: `face` is not looked at. */
export interface HandPose extends Figure {
  /** Which hand: 1 is the one with its thumb on the left when you see the back of it. */
  which: 1 | -1;
  /** How curled each finger is, from the thumb: 0 is straight, 1 is in a fist. */
  fingers: readonly [number, number, number, number, number];
  /** How far apart they are, 0 to 1. */
  spread: number;
  /** You are looking at the palm of it, not the back: 0 to 1. */
  palm: number;
  /** How far the red is out, on the ends of the fingers and on the knuckles of a fist: 0 to 1, and 1 if you don't say. At 0 it is only a hand, and you can stand on it. */
  sharp?: number;
  /** How far up off the page it is: 0 is flat on it. */
  lift: number;
}

/** The first of them, and the other one if there is one yet. */
export interface HandsPose extends HandPose {
  two: HandPose | null;
}
