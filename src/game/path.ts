import type { HazardDef } from "./hazards";
import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, L, R, SIZE, T } from "./tuning";
import { ward, type Ward } from "./ward";

/**
 * The four sides of the world: up, right, down, left. Coordinates are those of the corner the side
 * leaves from; the corner it arrives at is `long` away.
 *
 * A side is a few stretches with a ledge to breathe on between them, and a stretch is about ten seconds.
 * Every stretch is shut, and bells are what open it: ring them all, and the ledge is there, or the door is
 * not. How many is on the thing itself, as plates, the same as his shield, and there is a piece of the scene
 * for every one of them. Then each road has something of its own that answers to being struck:
 *
 *   up     a string that throws you, pages that turn, and a bell that has to be struck as often as it has beads
 *   right  a bell that runs on ahead of you, strings that lean, and shears
 *   down   floors that break, and floors that something else has to break, and then what is left of him
 *
 * The spacing comes from REACH in tuning.ts. From one bell to the next is about half of what a bounce can
 * do and never more than three quarters, so the second jump and the dash are always spare. Nothing sharp
 * hangs where a bounce would throw you if you did nothing, and wherever you may have to stay and bounce,
 * nothing sharp comes at all.
 */

/** A face with thorns on it: which way they point. */
export type Way = "u" | "d" | "l" | "r";
export const THORN = 26;

interface Block {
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

interface Strip {
  x: number;
  y: number;
  w: number;
  h: number;
  way: Way;
}

/** A saw. It goes back and forth on a rail, or round and round. It never stops and it never breaks. */
export interface WheelDef {
  x: number;
  y: number;
  r: number;
  /** Half the length of the rail. */
  ax?: number;
  ay?: number;
  orbit?: number;
  /** Radians a second, and where in the swing it begins. */
  w: number;
  ph: number;
}

/** He is up ahead, dropping things: one to a bounce, so if you keep going there is always another. */
export interface Stream {
  x: number;
  y: number;
  vx: number;
  vy: number;
  every: number;
  /** Offset into the cycle. */
  ph: number;
  /** Which stretch it belongs to. */
  leg: number;
}

export interface Rest {
  x: number;
  y: number;
  w: number;
  needs?: string;
}

export interface Path {
  /** From the middle of the corner it leaves to the middle of the corner it arrives at. */
  long: number;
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
  strips?: readonly Strip[];
  wheels: readonly WheelDef[];
  bells: readonly BellDef[];
  drums?: readonly Drum[];
  hazards?: readonly HazardDef[];
  /** One for each stretch. */
  locks: readonly Lock[];
  /** Pieces of him, on the way down. */
  shed?: readonly { x: number; y: number }[];
  streams?: readonly Stream[];
  rests: readonly Rest[];
  /** Where he waits, looking back: the last one you haven't nearly caught up with. */
  perches: readonly { x: number; y: number }[];
}

/** Bounce, and what is shut opens. */
const UP: Path = {
  long: 6120,
  dx: 0,
  dy: -1,
  mood: "up",
  from: { x: 500, y: 755 },
  step: { x: 385, y: 775, w: 230 },
  themes: [THEMES.up, THEMES.up, THEMES.up, THEMES.upB, THEMES.upB, THEMES.upC, THEMES.upC],
  bells: [
    // A ladder over solid ground. There is nothing at the top of it until you have rung every rung.
    { x: 500, y: 650 },
    { x: 640, y: 540 },
    { x: 500, y: 430 },
    { x: 360, y: 320 },
    { x: 480, y: 210 },
    { x: 620, y: 110 },
    // The first of these is over the ledge, and higher than you can jump. There is a string under it.
    { x: 420, y: -290 },
    { x: 670, y: -610 },
    { x: 290, y: -800 },
    { x: 430, y: -895 },
    // The same ladder, between thorns, to a door. It is higher than a bounce, so nobody hits their head on it.
    { x: 640, y: -1090 },
    { x: 755, y: -1180 },
    { x: 780, y: -1290 },
    { x: 740, y: -1395 },
    { x: 590, y: -1470 },
    { x: 430, y: -1530 },
    { x: 285, y: -1575 },
    // Every other rung is a saw, right and then left. A saw is only a bell that moves.
    { x: 620, y: -2190 },
    { x: 620, y: -2400 },
    { x: 620, y: -2610 },
    // One bell, that won't wait for you.
    { x: 640, y: -2810, rail: [[640, -2810], [780, -2900], [800, -3005], [700, -3100], [590, -3200], [450, -3290]] },
    // One to a page, and each of them turns all the pages over.
    { x: 480, y: -3510 },
    { x: 620, y: -3715 },
    { x: 380, y: -3925 },
    { x: 620, y: -4135 },
    { x: 380, y: -4345 },
    // Beads: once, twice, once, three times. Each brings the next, and all of them the sky.
    { x: 440, y: -4580, hits: 1, gives: "a" },
    { x: 590, y: -4670, hits: 2, needs: "a", gives: "b" },
    { x: 700, y: -4765, hits: 1, needs: "b", gives: "c" },
    { x: 580, y: -4865, hits: 3, needs: "c", gives: "d" },
  ],
  blocks: [
    { x: L, y: -1910, w: 394, h: 60, door: { when: "up2", dx: -400, dy: 0 } },
    { x: L, y: -1310, w: 500, h: 60, thorns: "udr" },
    { x: 460, y: -1910, w: 500, h: 60, thorns: "udl" },
    { x: L, y: -3150, w: 440, h: 60, thorns: "udr" },
    { x: 212, y: -5014, w: 288, h: 30, door: { when: "up6", dx: -290, dy: 0 } },
    { x: 500, y: -5014, w: 288, h: 30, door: { when: "up6", dx: 290, dy: 0 } },
  ],
  wheels: [
    { x: 780, y: -2295, r: 32, ax: 26, w: 1.1, ph: 0 },
    { x: 450, y: -2505, r: 32, ax: 44, w: 1.1, ph: 2 },
  ],
  hazards: [
    // Straight up, over the ledge; straight up; and then one that leans, and so do you.
    { kind: "string", x: 320, y: -90, x1: 520, y1: -90 },
    { kind: "string", x: 570, y: -400, x1: 770, y1: -400 },
    { kind: "string", x: 620, y: -690, x1: 800, y1: -790 },
    // All the way up what the door has left, in one go.
    { kind: "string", x: 110, y: -1700, x1: 350, y1: -1660, power: 1750, needs: "up2" },
    { kind: "page", x: 650, y: -3590, w: 310, thorny: true },
    { kind: "page", x: L, y: -3800, w: 310 },
    { kind: "page", x: 650, y: -4010, w: 310, thorny: true },
    { kind: "page", x: L, y: -4220, w: 310 },
    // The biggest there is, and then a harp to go up through.
    { kind: "string", x: 330, y: -4910, x1: 550, y1: -4910, power: 1750, needs: "up6" },
    { kind: "string", x: 320, y: -4992, x1: 680, y1: -4992, quick: true, needs: "up6", after: 0.3 },
    { kind: "string", x: 340, y: -5031, x1: 660, y1: -5031, quick: true, needs: "up6", after: 0.42 },
    { kind: "string", x: 360, y: -5070, x1: 640, y1: -5070, quick: true, needs: "up6", after: 0.54 },
    { kind: "string", x: 380, y: -5109, x1: 620, y1: -5109, quick: true, needs: "up6", after: 0.66 },
  ],
  locks: [
    { ward: ward("moons", 6, "moon"), opens: "up0", at: { x: 420, y: 20 } },
    { ward: ward("harp", 4, "rose"), opens: "up1", at: { x: 440, y: -1000 } },
    { ward: ward("windows", 7, "ice"), opens: "up2", at: { x: 236, y: -1880 } },
    { ward: ward("chimes", 3, "sky"), opens: "up3", at: { x: 440, y: -2710 } },
    { ward: ward("moons", 6, "lilac"), opens: "up4", at: { x: 290, y: -3390 } },
    { ward: ward("lanterns", 5, "teal"), opens: "up5", at: { x: 290, y: -4490 } },
    { ward: ward("stars", 7, "moon"), opens: "up6", at: { x: 500, y: -4999 } },
  ],
  rests: [
    { x: 420, y: 20, w: 260, needs: "up0" },
    { x: 440, y: -1000, w: 260, needs: "up1" },
    { x: 480, y: -2100, w: 250 },
    { x: 440, y: -2710, w: 250, needs: "up3" },
    { x: 290, y: -3390, w: 250, needs: "up4" },
    { x: 290, y: -4490, w: 250, needs: "up5" },
  ],
  perches: [
    { x: 300, y: -480 },
    { x: 700, y: -980 },
    { x: 300, y: -1500 },
    { x: 240, y: -2440 },
    { x: 200, y: -2720 },
    { x: 300, y: -3080 },
    { x: 700, y: -3500 },
    { x: 500, y: -4080 },
    { x: 760, y: -5020 },
    { x: 500, y: -5780 },
  ],
};

/** A pair of teeth with a gap between them, from `top` to `bottom`. */
const gate = (x: number, top: number, bottom: number): Block[] => [
  { x, y: T, w: 56, h: top - T, thorns: "dlr" },
  { x, y: bottom, w: 56, h: SIZE + 60 - bottom, thorns: "ulr" },
];

/** The same bounce, sideways, after a bell that runs. Then: what he throws at you is a bell that comes to meet you. */
const RIGHT: Path = {
  long: 7430,
  dx: 1,
  dy: 0,
  mood: "right",
  from: { x: 900, y: FLOOR - 20 },
  themes: [THEMES.right, THEMES.right, THEMES.rightB, THEMES.rightB, THEMES.right],
  bells: [
    // The first few steps of it have the ground still under them.
    { x: 1060, y: 780, rail: [[1060, 780], [1220, 760], [1385, 780], [1550, 760], [1710, 780]] },
    // Over the gaps, there are strings.
    { x: 2020, y: 710 },
    { x: 2590, y: 740 },
    { x: 3690, y: 740 },
    { x: 3870, y: 760 },
    // Through three gates, and the second is shut.
    { x: 4260, y: 710 },
    { x: 4450, y: 690 },
    { x: 4600, y: 590 },
    // One this side of the shears, one that side, one in the jaws of another pair, and one to say well done.
    { x: 5360, y: 740 },
    { x: 5840, y: 700 },
    { x: 6030, y: 780 },
    { x: 6230, y: 740 },
    // Out over nothing, and then in under the ceiling. What he throws goes by underneath, and will hold you too.
    { x: 6620, y: 760 },
    { x: 6830, y: 780 },
    { x: 7040, y: 770 },
  ],
  locks: [
    { ward: ward("harp", 5, "rose"), opens: "right0", at: { x: 1850, y: 800 } },
    { ward: ward("pipes", 4, "sky"), opens: "right1", at: { x: 4060, y: 800 } },
    { ward: ward("windows", 3, "moon"), opens: "right2", at: { x: 4708, y: 465 } },
    { ward: ward("moons", 4, "teal"), opens: "right3", at: { x: 6410, y: 800 } },
    { ward: ward("lanterns", 3, "lilac"), opens: "right4", at: { x: 7280, y: 750 } },
  ],
  blocks: [
    { x: R, y: FLOOR, w: 480, h: 200, from: FLOOR + 140 },
    // Something under the first of them.
    { x: 1990, y: 890, w: 880, h: 200 },
    // And somewhere to come down.
    { x: 3590, y: 890, w: 340, h: 200 },
    { x: 4692, y: 226, w: 32, h: 480, door: { when: "right2", dx: 0, dy: -486 } },
    ...gate(4340, 330, 800),
    ...gate(4680, 230, 700),
    ...gate(4900, 230, 840),
    { x: 6730, y: T, w: 340, h: 320, thorns: "dlr" },
  ],
  wheels: [{ x: 4810, y: 640, r: 32, ay: 30, w: 1.2, ph: 0 }],
  hazards: [
    { kind: "string", x: 2120, y: 700, x1: 2280, y1: 800, power: 1200 },
    { kind: "string", x: 2690, y: 675, x1: 2850, y1: 775 },
    // From one to another.
    { kind: "string", x: 3210, y: 660, x1: 3370, y1: 760, power: 1200 },
    { kind: "shears", x: 5730, y: 770, len: 270, a: Math.PI },
    { kind: "shears", x: 6030, y: 960, len: 280, a: -Math.PI / 2, wide: 0.45, ph: 1 },
    // And out.
    { kind: "string", x: 7200, y: 700, x1: 7360, y1: 800, needs: "right4" },
  ],
  streams: [{ x: 7290, y: 860, vx: -170, vy: 0, every: 0.8, ph: 0, leg: 4 }],
  rests: [
    { x: 1850, y: 800, w: 240, needs: "right0" },
    { x: 4060, y: 800, w: 240, needs: "right1" },
    // Long enough to stand and watch the shears from.
    { x: 5210, y: 800, w: 340 },
    { x: 6410, y: 800, w: 230, needs: "right3" },
  ],
  perches: [
    { x: 1850, y: 430 },
    { x: 3000, y: 300 },
    { x: 4060, y: 430 },
    { x: 5200, y: 460 },
    { x: 6450, y: 430 },
    { x: 7380, y: 520 },
    { x: 7930, y: 420 },
  ],
};

/** Falling, slowly enough to look around, and breaking whatever is in the way. */
const DOWN: Path = {
  long: 5420,
  dx: 0,
  dy: 1,
  mood: "down",
  from: { x: 780, y: 720 },
  themes: [THEMES.down, THEMES.down, THEMES.downB, THEMES.morning],
  bells: [],
  blocks: [
    // Shelves you can stand on, with something to jump before the way down. The last way down is a door.
    { x: 340, y: 1340, w: 620, h: 60 },
    { x: L, y: 1760, w: 620, h: 60 },
    { x: L, y: 2192, w: 306, h: 36, door: { when: "down0", dx: -310, dy: 0 } },
    { x: 340, y: 2180, w: 620, h: 60 },
    // Anywhere will do for the first hole. Under the second floor it matters where.
    { x: L, y: 3450, w: 290, h: 50, thorns: "u" },
    { x: 670, y: 3450, w: 290, h: 50, thorns: "u" },
    { x: 600, y: 3760, w: 360, h: 60 },
    // The chute.
    { x: L, y: 4220, w: 230, h: 720, thorns: "u" },
    { x: R - 230, y: 4220, w: 230, h: 720, thorns: "u" },
  ],
  drums: [
    { x: L, y: 1352, w: 300, h: 34, hits: 2 },
    { x: 660, y: 1772, w: 300, h: 34, hits: 3 },
    // Paper. You will need some help with it.
    { x: L, y: 2880, w: 920, h: 22, hits: 1, paper: true },
    { x: L, y: 3290, w: 920, h: 22, hits: 1, paper: true },
    { x: L, y: 3760, w: 560, h: 22, hits: 1, paper: true },
    { x: 270, y: 4380, w: 460, h: 34, hits: 2 },
    { x: 270, y: 4640, w: 460, h: 34, hits: 3 },
    { x: 270, y: 4900, w: 460, h: 34, hits: 2 },
  ],
  strips: [
    { x: 450, y: 1340 - THORN, w: 110, h: THORN, way: "u" },
    { x: 440, y: 1760 - THORN, w: 110, h: THORN, way: "u" },
  ],
  wheels: [
    { x: 590, y: 2150, r: 32, ax: 96, w: 1.3, ph: 0 },
    { x: 610, y: 4610, r: 32, ax: 84, w: 1.4, ph: 0 },
    { x: 390, y: 4870, r: 32, ax: 84, w: 1.4, ph: 2 },
  ],
  hazards: [
    { kind: "punch", x: 500, y: 2640, reach: 380, paper: 2880 },
    { kind: "punch", x: 500, y: 3050, reach: 380, paper: 3290 },
    { kind: "punch", x: 320, y: 3520, reach: 200, paper: 3760 },
  ],
  locks: [
    { ward: ward("lanterns", 5, "lilac"), opens: "down0", at: { x: 190, y: 2210 } },
    { ward: ward("windows", 3, "ice"), opens: "down1", at: { x: 230, y: 3950 } },
    { ward: ward("rose", 7, "rose"), opens: "down2", at: { x: 500, y: 5060 } },
    { ward: ward("blooms", 8, "sky"), opens: "down3" },
  ],
  shed: [
    { x: 260, y: 1600 },
    { x: 740, y: 2020 },
    // All the rest of him: eight, which is a phrase. There is a way straight down between them.
    { x: 610, y: 5370 },
    { x: 390, y: 5470 },
    { x: 610, y: 5570 },
    { x: 390, y: 5670 },
    { x: 610, y: 5770 },
    { x: 390, y: 5870 },
    { x: 610, y: 5970 },
    { x: 390, y: 6070 },
  ],
  rests: [
    { x: 190, y: 2480, w: 270 },
    { x: 240, y: 3950, w: 380, needs: "down1" },
    { x: 500, y: 5060, w: 240 },
  ],
  perches: [],
};

const HOME_LONG = 4000;
const HOME: Path = {
  long: HOME_LONG,
  dx: -1,
  dy: 0,
  mood: "home",
  from: { x: 500, y: FLOOR - 20 },
  themes: [THEMES.light],
  bells: Array.from({ length: 13 }, (_, i) => ({ x: 560 - i * 250, y: 770 - (i % 4) * 28 })),
  blocks: [{ x: R - HOME_LONG, y: FLOOR, w: HOME_LONG - R + L, h: 200 }],
  wheels: [],
  rests: [],
  locks: [{ ward: ward("square", 4, "sky") }],
  perches: [],
};

export const PATHS: readonly Path[] = [UP, RIGHT, DOWN, HOME];

/** The thorns on a block's faces, as strips. */
export const strips = (p: Path): Strip[] => [
  ...(p.strips ?? []),
  ...p.blocks.flatMap((b) =>
    [...(b.thorns ?? "")].map((c): Strip => {
      const way = c as Way;
      if (way === "u") return { x: b.x, y: b.y - THORN, w: b.w, h: THORN, way };
      if (way === "d") return { x: b.x, y: b.y + b.h, w: b.w, h: THORN, way };
      if (way === "l") return { x: b.x - THORN, y: b.y, w: THORN, h: Math.min(b.h, SIZE * 2), way };
      return { x: b.x + b.w, y: b.y, w: THORN, h: b.h, way };
    }),
  ),
];

const along = (p: Path, q: { x: number; y: number }) => q.x * p.dx + q.y * p.dy;
/** Which stretch this is on. */
const legOf = (p: Path, q: { x: number; y: number }) => p.rests.filter((r) => along(p, r) < along(p, q)).length;

/**
 * Which pieces each thing lights. Everything that has to be struck to open a stretch has its own, and
 * something that has to be struck more than once, or in more than one place, has that many.
 */
export function tally(p: Path): { bells: number[][]; drums: number[][]; shed: number[][] } {
  const next: number[] = p.locks.map(() => 0);
  const take = (q: { x: number; y: number }, n: number): number[] => {
    const leg = Math.min(p.locks.length - 1, legOf(p, q));
    // On the way home it is only a square, over and over.
    if (p.dx < 0) return [next[leg]++ % p.locks[leg].ward.n];
    return Array.from({ length: n }, () => next[leg]++);
  };
  const bells = p.bells.map((b) => take(b, b.rail?.length ?? b.hits ?? 1));
  const drums = (p.drums ?? []).map((d) => take(d, d.hits));
  // Where there are floors to break, those are what count. After that there is only him.
  const shed = (p.shed ?? []).map((q) => (p.drums?.some((d) => legOf(p, d) === legOf(p, q)) ? [] : take(q, 1)));
  return { bells, drums, shed };
}

/** What there is to stand on or bounce off on one stretch of a road, in the order you come to it. */
export function way(p: Path, leg: number): { x: number; y: number }[] {
  const from = leg ? p.rests[leg - 1] : p.from;
  const to = p.rests[leg];
  const stones = p.bells.flatMap((b) => (b.rail ? b.rail.map(([x, y]) => ({ x, y })) : [b]));
  const strung = (p.hazards ?? []).flatMap((h) => (h.kind === "string" && !h.quick ? [{ x: (h.x + h.x1) / 2, y: (h.y + h.y1) / 2 }] : []));
  const between = [...stones, ...strung, ...p.wheels].filter((q) => along(p, q) > along(p, from) + 20 && (!to || along(p, q) < along(p, to) + 10));
  return [from, ...between.sort((a, b) => along(p, a) - along(p, b)), ...(to ? [to] : [])];
}

/** Where a wheel is, `t` seconds in. */
export function wheelAt(w: WheelDef, t: number): [number, number] {
  const a = w.ph + w.w * t;
  if (w.orbit) return [w.x + Math.cos(a) * w.orbit, w.y + Math.sin(a) * w.orbit];
  return [w.x + Math.sin(a) * (w.ax ?? 0), w.y + Math.sin(a) * (w.ay ?? 0)];
}
