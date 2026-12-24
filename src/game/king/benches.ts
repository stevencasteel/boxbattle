/** Everything that is at the king's benches along the roads, for workshop.ts to go through and art/king to draw. */

/** What he does at a bench, with whatever `with` says he has there. */
export type Job =
  /** One thing after another held up, slapped on, looked at, and thrown away. */
  | "try"
  /** And one that stays on. */
  | "keep"
  /** The tin comes off him a strip at a time. */
  | "peel"
  /** A tooth to a beat. */
  | "cut"
  | "polish"
  /** On an old picture of himself. */
  | "test"
  /** Whatever is left on the stone, thrown down the road at you. */
  | "fling";

export interface Bench {
  /** Where the middle of him is. */
  readonly x: number;
  readonly y: number;
  readonly job: Job;
  /** Which way his tools are from him. */
  readonly way: -1 | 1;
  /** Something to look at besides: a ladder with the ones he didn't like on its rungs. */
  readonly ladder?: number;
  /** How far down his rejects fall before something stops them, if anything does. */
  readonly catches?: number;
}

/** The things he tries. They get less like points, and then more like them. */
export type Oddment = "picket" | "pennant" | "slate" | "cone" | "vane";
export const TRIES: readonly Oddment[] = ["pennant", "cone", "slate", "picket", "vane"];

const UP: readonly Bench[] = [
  { x: 836, y: 262, job: "try", way: -1 },
  { x: 176, y: -500, job: "try", way: 1 },
  { x: 176, y: -1448, job: "keep", way: 1, catches: -1326 },
  { x: 186, y: -2380, job: "try", way: 1, ladder: 3 },
  { x: 200, y: -2935, job: "try", way: 1 },
  { x: 182, y: -4130, job: "keep", way: 1, ladder: 5 },
  { x: 850, y: -4660, job: "try", way: -1 },
];

const RIGHT: readonly Bench[] = [
  // The first is in sight as you set off, as it is going up: somewhere to be going.
  { x: 860, y: 372, job: "peel", way: -1 },
  { x: 2330, y: 372, job: "peel", way: -1 },
  { x: 3440, y: 372, job: "cut", way: -1 },
  { x: 4196, y: 384, job: "cut", way: -1 },
  { x: 5330, y: 372, job: "cut", way: -1 },
  { x: 5700, y: 372, job: "cut", way: -1 },
  { x: 6240, y: 372, job: "polish", way: -1 },
  { x: 6590, y: 350, job: "test", way: -1 },
  { x: 7440, y: 470, job: "fling", way: -1 },
];

/** By which side of the way round it is. There are none after the second. */
export const BENCHES: readonly (readonly Bench[])[] = [UP, RIGHT, [], []];
/** Teeth he has by the time he leaves each of the benches on the way across. */
export const TEETH = [0, 0, 3, 5, 8, 10, 10, 10, 10];

/** Lodged in things, along the way up, from all the other times he has done this. */
export const LODGED: readonly { x: number; y: number; a: number; what: Oddment }[] = [
  { x: 48, y: -262, a: 0.5, what: "slate" },
  { x: 118, y: -1330, a: 2.6, what: "cone" },
  { x: 372, y: -1332, a: 3.5, what: "picket" },
  { x: 952, y: -1010, a: 3.4, what: "pennant" },
  { x: 560, y: -1926, a: 3.0, what: "vane" },
  { x: 846, y: -1928, a: 3.7, what: "slate" },
  { x: 50, y: -2130, a: -0.3, what: "picket" },
  { x: 330, y: -3166, a: 2.8, what: "pennant" },
  { x: 950, y: -3330, a: 2.7, what: "cone" },
  { x: 48, y: -4640, a: 0.4, what: "vane" },
];

/** How far the plank he stands on is below the middle of him. */
export const DECK = 70;
/** And where it starts, and how wide it is: most of it is on the side his tools are. */
export const plank = (b: Bench): { x: number; w: number } => ({ x: b.way > 0 ? -92 : -160, w: 252 });

/** They are real planks. Once he has gone, or before he comes, anybody can stand on them. */
export const planks = (side: number): { x: number; y: number; w: number }[] =>
  BENCHES[side].map((b) => ({ x: b.x + plank(b).x, y: b.y + DECK, w: plank(b).w }));

/** Where the picture stands that he tries himself out on. */
export const picture = (b: Bench): { x: number; y: number } => ({ x: b.x + b.way * 124, y: b.y + 6 });
