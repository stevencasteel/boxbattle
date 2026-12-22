import { THEMES, type Theme } from "./palette";
import type { Mood } from "./score";
import { FLOOR, L, R, SIDE, SIZE, T } from "./tuning";

/**
 * The four sides of the world: up, right, down, left. Coordinates are those of the corner the side
 * leaves from; the corner it arrives at is one SIDE away.
 *
 * Three stretches to a side, a ledge to breathe on between them. Each stretch has one idea in it, and
 * the ideas are all the same idea: the thing that would hurt you is the thing you stand on.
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

/** He is up ahead, dropping things. */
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

const UP: Path = {
  dx: 0,
  dy: -1,
  mood: "up",
  from: { x: 212, y: FLOOR - 20 },
  themes: [THEMES.up, THEMES.upB, THEMES.upC, THEMES.up],
  bells: [
    // A ladder, and nothing on it bites.
    { x: 610, y: 560 },
    { x: 440, y: 370 },
    { x: 600, y: 180 },
    { x: 400, y: -10 },
    { x: 560, y: -180 },
    // Switchbacks.
    { x: 740, y: -500 },
    { x: 580, y: -760 },
    { x: 270, y: -790 },
    { x: 420, y: -1040 },
    { x: 730, y: -1070 },
    // Through the middle of the clockwork.
    { x: 500, y: -1650 },
    { x: 500, y: -1840 },
    { x: 500, y: -2020 },
    // The way in.
    { x: 500, y: -3060 },
  ],
  blocks: [
    { x: L, y: -660, w: 600, h: 60, thorns: "udr" },
    { x: 360, y: -930, w: 600, h: 60, thorns: "udl" },
    { x: L, y: -1200, w: 600, h: 60, thorns: "udr" },
    // The clock case.
    { x: L, y: -2190, w: 190, h: 730, thorns: "r" },
    { x: R - 190, y: -2190, w: 190, h: 730, thorns: "l" },
    // Two lanes. Pick one.
    { x: 465, y: -2900, w: 70, h: 330, thorns: "udlr" },
    { x: L, y: -2880, w: 150, h: 330, thorns: "ur" },
    { x: R - 150, y: -2880, w: 150, h: 330, thorns: "ul" },
  ],
  wheels: [
    { x: 810, y: -630, r: 32, ax: 95, w: 2, ph: 0 },
    { x: 190, y: -900, r: 32, ax: 95, w: 2, ph: 1.6 },
    { x: 810, y: -1170, r: 32, ax: 95, w: 2, ph: 3.2 },
    ...[0, 1, 2].map((i) => ({ x: 500, y: -1650, r: 30, orbit: 160, w: 1.15, ph: (i / 3) * Math.PI * 2 })),
    ...[0, 1, 2].map((i) => ({ x: 500, y: -2020, r: 30, orbit: 160, w: -1.15, ph: (i / 3) * Math.PI * 2 + 0.5 })),
  ],
  streams: [
    { x: 330, y: -3010, vx: 0, vy: 175, every: 1.15, ph: 0, leg: 3 },
    { x: 670, y: -3010, vx: 0, vy: 175, every: 1.15, ph: 0.57, leg: 3 },
  ],
  rests: [
    { x: 500, y: -340, w: 230 },
    { x: 500, y: -1350, w: 230 },
    { x: 500, y: -2300, w: 230 },
  ],
  perches: [
    { x: 700, y: -60 },
    { x: 500, y: -1240 },
    { x: 500, y: -2200 },
    { x: 500, y: -3100 },
    { x: 500, y: -3660 },
  ],
  lines: ["You can't follow me up here.", null, "I said you can't."],
};

/** A pair of teeth with a gap between them, from `top` to `bottom`. */
const gate = (x: number, top: number, bottom: number): Block[] => [
  { x, y: T, w: 56, h: top - T, thorns: "dlr" },
  { x, y: bottom, w: 56, h: SIZE + 60 - bottom, thorns: "ulr" },
];

const RIGHT: Path = {
  dx: 1,
  dy: 0,
  mood: "right",
  from: { x: 900, y: FLOOR - 20 },
  themes: [THEMES.right, THEMES.rightB, THEMES.right],
  bells: [
    { x: 1080, y: 720 },
    { x: 1290, y: 690 },
    { x: 1500, y: 660 },
    { x: 3760, y: 690 },
    { x: 3970, y: 690 },
  ],
  blocks: [
    { x: 1150, y: T, w: 90, h: 460, thorns: "dlr" },
    ...gate(1370, 330, 610),
    { x: 1600, y: T, w: 90, h: 460, thorns: "dlr" },
    ...gate(2010, 440, 690),
    ...gate(2250, 280, 530),
    ...gate(2490, 480, 730),
    ...gate(2730, 300, 550),
    // A low ceiling.
    { x: 3260, y: T, w: 460, h: 330, thorns: "dlr" },
  ],
  wheels: [
    { x: 2158, y: 560, r: 32, ay: 130, w: 1.8, ph: 0 },
    { x: 2398, y: 510, r: 32, ay: 130, w: 1.8, ph: 2.1 },
    { x: 2638, y: 520, r: 32, ay: 130, w: 1.8, ph: 4.2 },
  ],
  streams: [
    { x: 3900, y: 720, vx: -250, vy: 0, every: 1.2, ph: 0, leg: 2 },
    { x: 3900, y: 630, vx: -250, vy: 0, every: 1.2, ph: 0.6, leg: 2 },
  ],
  rests: [
    { x: 1810, y: 770, w: 170 },
    { x: 2990, y: 770, w: 170 },
  ],
  perches: [
    { x: 1820, y: 480 },
    { x: 2990, y: 500 },
    { x: 3950, y: 560 },
    { x: 4500, y: 420 },
  ],
  lines: ["There is always farther.", "Why are you still in tune?"],
};

const DOWN: Path = {
  dx: 0,
  dy: 1,
  mood: "down",
  from: { x: 780, y: 720 },
  themes: [THEMES.down, THEMES.downB, THEMES.morning],
  bells: [],
  blocks: [
    // Shelves.
    { x: L, y: 1380, w: 600, h: 60, thorns: "ud" },
    { x: 360, y: 1700, w: 600, h: 60, thorns: "ud" },
    { x: L, y: 2020, w: 600, h: 60, thorns: "ud" },
    // The chute.
    { x: L, y: 2500, w: 300, h: 640, thorns: "u" },
    { x: R - 300, y: 2500, w: 300, h: 640, thorns: "u" },
  ],
  strips: [
    { x: L + 300, y: 2600, w: THORN, h: 160, way: "r" },
    { x: R - 300 - THORN, y: 2760, w: THORN, h: 160, way: "l" },
    { x: L + 300, y: 2920, w: THORN, h: 160, way: "r" },
  ],
  wheels: [
    { x: 810, y: 2050, r: 32, ax: 95, w: 1.9, ph: 0 },
    { x: 500, y: 2590, r: 32, ax: 100, w: 2, ph: 0 },
    { x: 500, y: 2750, r: 32, ax: 100, w: 2, ph: 2.1 },
    { x: 500, y: 2910, r: 32, ax: 100, w: 2, ph: 4.2 },
    { x: 500, y: 3070, r: 32, ax: 100, w: 2, ph: 6.3 },
  ],
  shed: [
    { x: 620, y: 1570 },
    { x: 400, y: 1890 },
    // All the rest of him: eight, which is a phrase.
    { x: 610, y: 3560 },
    { x: 390, y: 3700 },
    { x: 640, y: 3850 },
    { x: 360, y: 3990 },
    { x: 600, y: 4140 },
    { x: 400, y: 4280 },
    { x: 620, y: 4430 },
    { x: 440, y: 4580 },
  ],
  rests: [
    { x: 660, y: 2280, w: 230 },
    { x: 500, y: 3320, w: 190 },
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
  bells: Array.from({ length: 13 }, (_, i) => ({ x: 560 - i * 250, y: 720 - (i % 4) * 34 })),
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

/** Where a wheel is, `t` seconds in. */
export function wheelAt(w: WheelDef, t: number): [number, number] {
  const a = w.ph + w.w * t;
  if (w.orbit) return [w.x + Math.cos(a) * w.orbit, w.y + Math.sin(a) * w.orbit];
  return [w.x + Math.sin(a) * (w.ax ?? 0), w.y + Math.sin(a) * (w.ay ?? 0)];
}
