import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, L, R, SIDE, SIZE, T } from "./tuning";
import { ward, type Ward } from "./ward";

/**
 * The four sides of the world: up, right, down, left. Coordinates are those of the corner the side
 * leaves from; the corner it arrives at is one SIDE away.
 *
 * A side is a few stretches with a ledge to breathe on between them, and a stretch is about ten seconds.
 * Every stretch is shut, and bells are what open it: ring them all, and the ledge is there, or the door is
 * not. How many is on the thing itself, as plates, the same as his shield, and there is a piece of the scene
 * for every one of them. Then each road has something of its own that answers to being struck:
 *
 *   up     a bell with beads on it has to be struck that many times
 *   right  a bell that runs on ahead of you, a step to a strike
 *   down   floors that break, and then what is left of him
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
  /** One for each stretch. */
  locks: readonly Lock[];
  /** Pieces of him, on the way down. */
  shed?: readonly { x: number; y: number }[];
  streams?: readonly Stream[];
  rests: readonly Rest[];
  /** Where he waits, looking back: the last one you haven't nearly caught up with. */
  perches: readonly { x: number; y: number }[];
  /** Said as you reach each ledge. */
  lines: readonly (string | null)[];
}

/** Bounce, and what is shut opens. */
const UP: Path = {
  dx: 0,
  dy: -1,
  mood: "up",
  from: { x: 500, y: 755 },
  step: { x: 385, y: 775, w: 230 },
  themes: [THEMES.up, THEMES.up, THEMES.upB, THEMES.upB, THEMES.upC],
  bells: [
    // A ladder over solid ground. There is nothing at the top of it until you have rung every rung.
    { x: 500, y: 650 },
    { x: 640, y: 540 },
    { x: 500, y: 430 },
    { x: 360, y: 320 },
    { x: 480, y: 210 },
    { x: 620, y: 110 },
    // The same ladder, between thorns, to a door. It is higher than a bounce, so nobody hits their head on it.
    { x: 640, y: -70 },
    { x: 770, y: -170 },
    { x: 780, y: -280 },
    { x: 740, y: -390 },
    { x: 590, y: -455 },
    { x: 430, y: -510 },
    { x: 260, y: -560 },
    { x: 200, y: -665, needs: "up1" },
    { x: 220, y: -775, needs: "up1" },
    { x: 220, y: -880, needs: "up1" },
    { x: 310, y: -980, needs: "up1" },
    // Every other rung is a saw, right and then left. A saw is only a bell that moves.
    { x: 620, y: -1170 },
    { x: 620, y: -1380 },
    { x: 620, y: -1590 },
    // One bell, that won't wait for you.
    { x: 640, y: -1790, rail: [[640, -1790], [780, -1880], [800, -1985], [700, -2080], [590, -2180], [450, -2270]] },
    // Beads: once, twice, once, three times. Each brings the next, and all of them the sky.
    { x: 440, y: -2460, hits: 1, gives: "a" },
    { x: 590, y: -2550, hits: 2, needs: "a", gives: "b" },
    { x: 700, y: -2645, hits: 1, needs: "b", gives: "c" },
    { x: 580, y: -2745, hits: 3, needs: "c", gives: "d" },
    { x: 440, y: -2835, needs: "up4" },
    { x: 330, y: -2925, needs: "up4" },
    { x: 440, y: -3010, needs: "up4" },
    { x: 570, y: -3080, needs: "up4" },
  ],
  blocks: [
    { x: L, y: -890, w: 394, h: 60, door: { when: "up1", dx: -400, dy: 0 } },
    { x: L, y: -290, w: 500, h: 60, thorns: "udr" },
    { x: 460, y: -890, w: 500, h: 60, thorns: "udl" },
    { x: L, y: -2130, w: 440, h: 60, thorns: "udr" },
    { x: 212, y: -2894, w: 288, h: 30, door: { when: "up4", dx: -290, dy: 0 } },
    { x: 500, y: -2894, w: 288, h: 30, door: { when: "up4", dx: 290, dy: 0 } },
  ],
  wheels: [
    { x: 780, y: -1275, r: 32, ax: 26, w: 1.1, ph: 0 },
    { x: 450, y: -1485, r: 32, ax: 44, w: 1.1, ph: 2 },
  ],
  locks: [
    { ward: ward("moons", 6, "moon"), opens: "up0", at: { x: 420, y: 20 } },
    { ward: ward("windows", 7, "ice"), opens: "up1", at: { x: 236, y: -860 } },
    { ward: ward("chimes", 3, "sky"), opens: "up2", at: { x: 440, y: -1690 } },
    { ward: ward("moons", 6, "lilac"), opens: "up3", at: { x: 290, y: -2370 } },
    { ward: ward("stars", 7, "moon"), opens: "up4", at: { x: 500, y: -2879 } },
  ],
  rests: [
    { x: 420, y: 20, w: 260, needs: "up0" },
    { x: 480, y: -1080, w: 250 },
    { x: 440, y: -1690, w: 250, needs: "up2" },
    { x: 290, y: -2370, w: 250, needs: "up3" },
  ],
  perches: [
    { x: 300, y: -480 },
    { x: 240, y: -1420 },
    { x: 200, y: -1700 },
    { x: 300, y: -2060 },
    { x: 760, y: -2900 },
    { x: 500, y: -3660 },
  ],
  lines: ["You can't follow me up here.", null, "I said you can't.", null],
};

/** A pair of teeth with a gap between them, from `top` to `bottom`. */
const gate = (x: number, top: number, bottom: number): Block[] => [
  { x, y: T, w: 56, h: top - T, thorns: "dlr" },
  { x, y: bottom, w: 56, h: SIZE + 60 - bottom, thorns: "ulr" },
];

/** The same bounce, sideways, after a bell that runs. Then: what he throws at you is a bell that comes to meet you. */
const RIGHT: Path = {
  dx: 1,
  dy: 0,
  mood: "right",
  from: { x: 900, y: FLOOR - 20 },
  themes: [THEMES.right, THEMES.rightB, THEMES.right],
  bells: [
    // The first few steps of it have the ground still under them.
    { x: 1060, y: 780, rail: [[1060, 780], [1220, 760], [1385, 780], [1550, 760], [1710, 780]] },
    // Through three gates, and the second is shut.
    { x: 2050, y: 710 },
    { x: 2240, y: 690 },
    { x: 2390, y: 590 },
    { x: 2790, y: 720, needs: "right1" },
    // Out over nothing, and then in under the ceiling. What he throws goes by underneath, and will hold you too.
    { x: 3190, y: 760 },
    { x: 3400, y: 780 },
    { x: 3610, y: 770 },
    { x: 3830, y: 740, needs: "right2" },
    { x: 4040, y: 760, needs: "right2" },
  ],
  locks: [
    { ward: ward("harp", 5, "rose"), opens: "right0", at: { x: 1850, y: 800 } },
    { ward: ward("windows", 3, "moon"), opens: "right1", at: { x: 2498, y: 465 } },
    { ward: ward("lanterns", 3, "lilac"), opens: "right2", at: { x: 3830, y: 740 } },
  ],
  blocks: [{ x: R, y: FLOOR, w: 480, h: 200, from: FLOOR + 140 }, { x: 2482, y: 226, w: 32, h: 480, door: { when: "right1", dx: 0, dy: -486 } }, ...gate(2130, 330, 800), ...gate(2470, 230, 700), ...gate(2690, 230, 840), { x: 3300, y: T, w: 340, h: 320, thorns: "dlr" }],
  wheels: [{ x: 2600, y: 640, r: 32, ay: 40, w: 1.2, ph: 0 }],
  streams: [{ x: 3860, y: 860, vx: -170, vy: 0, every: 0.8, ph: 0, leg: 2 }],
  rests: [
    { x: 1850, y: 800, w: 240, needs: "right0" },
    { x: 2980, y: 800, w: 230 },
  ],
  perches: [
    { x: 1850, y: 430 },
    { x: 2990, y: 460 },
    { x: 3950, y: 520 },
    { x: 4500, y: 420 },
  ],
  lines: ["There is always farther.", "Why are you still in tune?"],
};

/** Falling, slowly enough to look around, and breaking whatever is in the way. */
const DOWN: Path = {
  dx: 0,
  dy: 1,
  mood: "down",
  from: { x: 780, y: 720 },
  themes: [THEMES.down, THEMES.downB, THEMES.morning],
  bells: [],
  blocks: [
    // Shelves you can stand on, with something to jump before the way down. The last way down is a door.
    { x: 340, y: 1340, w: 620, h: 60 },
    { x: L, y: 1760, w: 620, h: 60 },
    { x: L, y: 2192, w: 306, h: 36, door: { when: "down0", dx: -310, dy: 0 } },
    { x: 340, y: 2180, w: 620, h: 60 },
    // The chute.
    { x: L, y: 2800, w: 230, h: 720, thorns: "u" },
    { x: R - 230, y: 2800, w: 230, h: 720, thorns: "u" },
  ],
  drums: [
    { x: L, y: 1352, w: 300, h: 34, hits: 2 },
    { x: 660, y: 1772, w: 300, h: 34, hits: 3 },
    { x: 270, y: 2960, w: 460, h: 34, hits: 2 },
    { x: 270, y: 3220, w: 460, h: 34, hits: 3 },
    { x: 270, y: 3480, w: 460, h: 34, hits: 2 },
  ],
  strips: [
    { x: 450, y: 1340 - THORN, w: 110, h: THORN, way: "u" },
    { x: 440, y: 1760 - THORN, w: 110, h: THORN, way: "u" },
  ],
  wheels: [
    { x: 600, y: 2150, r: 32, ax: 110, w: 1.3, ph: 0 },
    { x: 610, y: 3190, r: 32, ax: 84, w: 1.4, ph: 0 },
    { x: 390, y: 3450, r: 32, ax: 84, w: 1.4, ph: 2 },
  ],
  locks: [
    { ward: ward("lanterns", 5, "lilac"), opens: "down0", at: { x: 190, y: 2210 } },
    { ward: ward("rose", 7, "rose"), opens: "down1", at: { x: 500, y: 3640 } },
    { ward: ward("blooms", 8, "sky"), opens: "down2" },
  ],
  shed: [
    { x: 260, y: 1600 },
    { x: 740, y: 2020 },
    // All the rest of him: eight, which is a phrase. There is a way straight down between them.
    { x: 610, y: 3950 },
    { x: 390, y: 4050 },
    { x: 610, y: 4150 },
    { x: 390, y: 4250 },
    { x: 610, y: 4350 },
    { x: 390, y: 4450 },
    { x: 610, y: 4550 },
    { x: 390, y: 4650 },
  ],
  rests: [
    { x: 190, y: 2480, w: 270 },
    { x: 500, y: 3640, w: 240 },
  ],
  perches: [],
  lines: ["I thought more would be warmer.", "It wasn't."],
};

const HOME: Path = {
  dx: -1,
  dy: 0,
  mood: "home",
  from: { x: 500, y: FLOOR - 20 },
  themes: [THEMES.light],
  bells: Array.from({ length: 13 }, (_, i) => ({ x: 560 - i * 250, y: 770 - (i % 4) * 28 })),
  blocks: [{ x: R - SIDE, y: FLOOR, w: SIDE - R + L, h: 200 }],
  wheels: [],
  rests: [],
  locks: [{ ward: ward("square", 4, "sky") }],
  perches: [],
  lines: [],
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
  const bells = p.bells.map((b) => (b.needs && p.locks.some((l) => l.opens === b.needs) ? [] : take(b, b.rail?.length ?? b.hits ?? 1)));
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
  const between = [...stones, ...p.wheels].filter((q) => along(p, q) > along(p, from) + 20 && (!to || along(p, q) < along(p, to) + 10));
  return [from, ...between.sort((a, b) => along(p, a) - along(p, b)), ...(to ? [to] : [])];
}

/** Where a wheel is, `t` seconds in. */
export function wheelAt(w: WheelDef, t: number): [number, number] {
  const a = w.ph + w.w * t;
  if (w.orbit) return [w.x + Math.cos(a) * w.orbit, w.y + Math.sin(a) * w.orbit];
  return [w.x + Math.sin(a) * (w.ax ?? 0), w.y + Math.sin(a) * (w.ay ?? 0)];
}
