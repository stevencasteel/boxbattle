import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, L, R, SIDE, SIZE, T } from "./tuning";

/**
 * The four sides of the world: up, right, down, left. Coordinates are those of the corner the side
 * leaves from; the corner it arrives at is one SIDE away.
 *
 * A side is a few stretches with a ledge to breathe on between them, and a stretch is about ten seconds.
 * Each road has one thing to teach, and goes about it the same way every time: here it is, with nothing to
 * be afraid of; here it is again, with thorns beside it; here is something you didn't know about it; now
 * all of that at once.
 *
 * The spacing comes from REACH in tuning.ts. From one bell to the next is about half of what a bounce can
 * do and never more than three quarters, so the second jump and the dash are always spare. And nothing
 * sharp hangs where a bounce would throw you if you did nothing: danger is beside the way, not across it.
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
}

export interface Path {
  dx: -1 | 0 | 1;
  dy: -1 | 0 | 1;
  mood: Mood;
  /** Where you start again if you haven't reached the first ledge. */
  from: { x: number; y: number };
  /** One for each stretch. */
  themes: readonly Theme[];
  blocks: readonly Block[];
  strips?: readonly Strip[];
  wheels: readonly WheelDef[];
  bells: readonly { x: number; y: number }[];
  /** Pieces of him, on the way down. */
  shed?: readonly { x: number; y: number }[];
  streams?: readonly Stream[];
  rests: readonly Rest[];
  /** Where he waits, looking back: the last one you haven't nearly caught up with. */
  perches: readonly { x: number; y: number }[];
  /** Said as you reach each ledge. */
  lines: readonly (string | null)[];
}

/** Bounce, and keep going. Then: a saw is only a bell that moves. */
const UP: Path = {
  dx: 0,
  dy: -1,
  mood: "up",
  from: { x: 500, y: 755 },
  themes: [THEMES.up, THEMES.up, THEMES.upB, THEMES.upB, THEMES.upC],
  bells: [
    // A ladder over solid ground.
    { x: 500, y: 650 },
    { x: 640, y: 540 },
    { x: 500, y: 430 },
    { x: 360, y: 320 },
    { x: 480, y: 210 },
    { x: 620, y: 110 },
    // The same ladder, between thorns. Up through the first gap, across, and up through the second.
    { x: 640, y: -70 },
    { x: 770, y: -170 },
    { x: 780, y: -280 },
    { x: 740, y: -390 },
    { x: 590, y: -480 },
    { x: 430, y: -570 },
    { x: 280, y: -660 },
    { x: 220, y: -770 },
    { x: 220, y: -880 },
    { x: 310, y: -980 },
    // Every other rung is a saw, right and then left.
    { x: 620, y: -1170 },
    { x: 620, y: -1380 },
    { x: 620, y: -1590 },
    // Both.
    { x: 640, y: -1790 },
    { x: 800, y: -1890 },
    { x: 800, y: -1995 },
    { x: 580, y: -2180 },
    { x: 430, y: -2270 },
    // Eight in a row, and nothing in the way. A phrase, for getting this far.
    { x: 440, y: -2460 },
    { x: 590, y: -2550 },
    { x: 700, y: -2645 },
    { x: 590, y: -2740 },
    { x: 440, y: -2830 },
    { x: 330, y: -2920 },
    { x: 440, y: -3010 },
    { x: 570, y: -3080 },
  ],
  blocks: [
    // Nothing to fall into yet.
    { x: 385, y: FLOOR, w: 230, h: 200, from: FLOOR + 140 },
    { x: L, y: -290, w: 500, h: 60, thorns: "udr" },
    { x: 460, y: -890, w: 500, h: 60, thorns: "udl" },
    { x: L, y: -2130, w: 440, h: 60, thorns: "udr" },
  ],
  wheels: [
    { x: 780, y: -1275, r: 32, ax: 26, w: 1.1, ph: 0 },
    { x: 450, y: -1485, r: 32, ax: 44, w: 1.1, ph: 2 },
    { x: 620, y: -2080, r: 32, ax: 34, w: 1.2, ph: 0 },
  ],
  rests: [
    { x: 420, y: 20, w: 260 },
    { x: 480, y: -1080, w: 250 },
    { x: 440, y: -1690, w: 250 },
    { x: 290, y: -2370, w: 250 },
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

/** The same bounce, sideways. Then: what he throws at you is a bell that comes to meet you. */
const RIGHT: Path = {
  dx: 1,
  dy: 0,
  mood: "right",
  from: { x: 900, y: FLOOR - 20 },
  themes: [THEMES.right, THEMES.rightB, THEMES.right],
  bells: [
    // Stepping stones. The first few have the ground still under them.
    { x: 1060, y: 780 },
    { x: 1220, y: 760 },
    { x: 1385, y: 780 },
    { x: 1550, y: 760 },
    { x: 1710, y: 780 },
    // Through three gates.
    { x: 2050, y: 710 },
    { x: 2240, y: 690 },
    { x: 2390, y: 590 },
    { x: 2790, y: 720 },
    // Out over nothing, and then in under the ceiling.
    { x: 3200, y: 760 },
    { x: 3700, y: 770 },
    { x: 3880, y: 740 },
    { x: 4060, y: 760 },
  ],
  blocks: [{ x: R, y: FLOOR, w: 480, h: 200, from: FLOOR + 140 }, ...gate(2130, 330, 800), ...gate(2470, 230, 700), ...gate(2690, 230, 840), { x: 3300, y: T, w: 340, h: 320, thorns: "dlr" }],
  wheels: [{ x: 2600, y: 640, r: 32, ay: 40, w: 1.2, ph: 0 }],
  streams: [{ x: 3780, y: 750, vx: -170, vy: 0, every: 0.8, ph: 0, leg: 2 }],
  rests: [
    { x: 1850, y: 800, w: 240 },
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

/** Falling, slowly enough to look around. The ground is not what hurts any more. */
const DOWN: Path = {
  dx: 0,
  dy: 1,
  mood: "down",
  from: { x: 780, y: 720 },
  themes: [THEMES.down, THEMES.downB, THEMES.morning],
  bells: [],
  blocks: [
    // Shelves you can stand on, with something to jump before the way down.
    { x: 340, y: 1340, w: 620, h: 60 },
    { x: L, y: 1760, w: 620, h: 60 },
    { x: 340, y: 2180, w: 620, h: 60 },
    // The chute.
    { x: L, y: 2800, w: 230, h: 680, thorns: "u" },
    { x: R - 230, y: 2800, w: 230, h: 680, thorns: "u" },
  ],
  strips: [
    { x: 450, y: 1340 - THORN, w: 110, h: THORN, way: "u" },
    { x: 440, y: 1760 - THORN, w: 110, h: THORN, way: "u" },
  ],
  wheels: [
    { x: 600, y: 2150, r: 32, ax: 110, w: 1.3, ph: 0 },
    { x: 390, y: 2900, r: 32, ax: 96, w: 1.5, ph: 0 },
    { x: 610, y: 3130, r: 32, ax: 96, w: 1.5, ph: 2 },
    { x: 390, y: 3360, r: 32, ax: 96, w: 1.5, ph: 4 },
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

/** What there is to stand on or bounce off on one stretch of a road, in the order you come to it. */
export function way(p: Path, leg: number): { x: number; y: number }[] {
  const along = (q: { x: number; y: number }) => q.x * p.dx + q.y * p.dy;
  const from = leg ? p.rests[leg - 1] : p.from;
  const to = p.rests[leg];
  const between = [...p.bells, ...p.wheels].filter((q) => along(q) > along(from) + 20 && (!to || along(q) < along(to) + 10));
  return [from, ...between.sort((a, b) => along(a) - along(b)), ...(to ? [to] : [])];
}

/** Where a wheel is, `t` seconds in. */
export function wheelAt(w: WheelDef, t: number): [number, number] {
  const a = w.ph + w.w * t;
  if (w.orbit) return [w.x + Math.cos(a) * w.orbit, w.y + Math.sin(a) * w.orbit];
  return [w.x + Math.sin(a) * (w.ax ?? 0), w.y + Math.sin(a) * (w.ay ?? 0)];
}
