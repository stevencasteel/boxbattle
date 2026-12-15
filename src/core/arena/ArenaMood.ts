/**
 * Per-phase art direction for the crucible.
 *
 * The arena stays desaturated (stone, fog, deep shadow) so the signal colours keep their meaning:
 * green = player agency, red = boss/lethal, yellow = telegraph, violet = resolve, cyan = minion logic.
 * Escalation is carried by temperature and light rather than by hue saturation on large masses:
 *   P1 cool, composed stone  ->  P2 warm, molten seams  ->  P3 ominous red heartbeat.
 * Every colour string is precomputed so render paths never build strings per frame.
 */
export type ArenaPhase = 1 | 2 | 3;

export interface ArenaMood {
  readonly phase: ArenaPhase;
  /** Backdrop vertical gradient. */
  readonly skyTop: string;
  readonly skyMid: string;
  readonly skyLow: string;
  /** Far masonry courses (very low contrast). */
  readonly farCourse: string;
  /** Distant colonnade (lighter than the arches: atmospheric perspective). */
  readonly farPillar: string;
  readonly farPillarEdge: string;
  /** Fog band drifting over the colonnade bases. */
  readonly fog: string;
  /** Near arches framing the arena (darker silhouettes). */
  readonly archFill: string;
  readonly archRim: string;
  /** The aphelion orrery behind the arena: static line colour and reactive glow channel. */
  readonly orbitLine: string;
  readonly orbitGlowRGB: readonly [number, number, number];
  /** Stone masonry. */
  readonly stoneBase: readonly [number, number, number]; // h, s, l
  readonly rimLight: string;
  readonly rimSoft: string;
  readonly undersideLight: string;
  /** Molten seam colours (null = no seams in this phase). */
  readonly seamGlow: string | null;
  readonly seamCore: string | null;
  /** Warm/red haze rising from the floor (null = none). */
  readonly floorHaze: string | null;
  /** Vignette edge colour baked into the backdrop. */
  readonly vignette: string;
  /** P3 heartbeat: background and vignette pulse red. */
  readonly heartbeat: boolean;
  /** Bright dust motes. */
  readonly mote: string;
}

export const ARENA_MOODS: Record<ArenaPhase, ArenaMood> = {
  1: {
    phase: 1,
    skyTop: "hsl(222, 24%, 5%)",
    skyMid: "hsl(216, 16%, 10%)",
    skyLow: "hsl(224, 20%, 4.5%)",
    farCourse: "hsla(215, 20%, 60%, 0.035)",
    farPillar: "hsl(217, 13%, 11.5%)",
    farPillarEdge: "hsla(205, 30%, 70%, 0.075)",
    fog: "hsla(212, 22%, 24%, 0.30)",
    archFill: "hsl(222, 16%, 6%)",
    archRim: "hsla(205, 35%, 72%, 0.16)",
    orbitLine: "hsla(210, 22%, 62%, 0.10)",
    orbitGlowRGB: [175, 195, 225],
    stoneBase: [216, 9, 15],
    rimLight: "hsl(205, 40%, 82%)",
    rimSoft: "hsla(205, 40%, 75%, 0.22)",
    undersideLight: "hsla(205, 30%, 60%, 0.10)",
    seamGlow: null,
    seamCore: null,
    floorHaze: null,
    vignette: "rgba(2, 3, 6, 0.78)",
    heartbeat: false,
    mote: "hsla(205, 40%, 80%, ",
  },
  2: {
    phase: 2,
    skyTop: "hsl(20, 16%, 5%)",
    skyMid: "hsl(16, 14%, 9.5%)",
    skyLow: "hsl(14, 30%, 7%)",
    farCourse: "hsla(25, 25%, 60%, 0.035)",
    farPillar: "hsl(18, 11%, 11%)",
    farPillarEdge: "hsla(28, 60%, 62%, 0.10)",
    fog: "hsla(18, 28%, 22%, 0.30)",
    archFill: "hsl(16, 14%, 5.5%)",
    archRim: "hsla(26, 70%, 60%, 0.18)",
    orbitLine: "hsla(24, 40%, 58%, 0.11)",
    orbitGlowRGB: [255, 150, 80],
    stoneBase: [20, 8, 14],
    rimLight: "hsl(32, 55%, 80%)",
    rimSoft: "hsla(30, 60%, 66%, 0.22)",
    undersideLight: "hsla(20, 80%, 50%, 0.14)",
    seamGlow: "hsla(18, 100%, 50%, 0.55)",
    seamCore: "hsla(36, 100%, 72%, 0.9)",
    floorHaze: "hsla(16, 90%, 40%, 0.20)",
    vignette: "rgba(6, 2, 1, 0.80)",
    heartbeat: false,
    mote: "hsla(30, 90%, 70%, ",
  },
  3: {
    phase: 3,
    skyTop: "hsl(350, 24%, 4%)",
    skyMid: "hsl(352, 20%, 8%)",
    skyLow: "hsl(354, 36%, 6.5%)",
    farCourse: "hsla(350, 30%, 60%, 0.03)",
    farPillar: "hsl(352, 12%, 9.5%)",
    farPillarEdge: "hsla(350, 60%, 60%, 0.10)",
    fog: "hsla(352, 30%, 18%, 0.32)",
    archFill: "hsl(350, 18%, 4.5%)",
    archRim: "hsla(352, 70%, 55%, 0.18)",
    orbitLine: "hsla(352, 50%, 52%, 0.13)",
    orbitGlowRGB: [255, 60, 80],
    stoneBase: [350, 7, 12],
    rimLight: "hsl(12, 35%, 82%)",
    rimSoft: "hsla(8, 50%, 66%, 0.22)",
    undersideLight: "hsla(352, 80%, 46%, 0.16)",
    seamGlow: "hsla(350, 85%, 30%, 0.5)",
    seamCore: "hsla(8, 90%, 58%, 0.55)",
    floorHaze: "hsla(352, 90%, 36%, 0.24)",
    vignette: "rgba(10, 0, 3, 0.84)",
    heartbeat: true,
    mote: "hsla(355, 80%, 68%, ",
  },
};

export function moodFor(phase: number): ArenaMood {
  return ARENA_MOODS[(phase >= 3 ? 3 : phase <= 1 ? 1 : 2) as ArenaPhase];
}

/** Outer frame of the crucible: everything outside this is wall/ceiling/floor stone. */
export const ARENA_INNER = { left: 40, top: 40, right: 960, bottom: 920 } as const;

/** A solid is part of the fixed outer frame (walls, ceiling, floor) rather than an interior platform. */
export function isFrameSolid(x: number, y: number, w: number, h: number): boolean {
  return x <= ARENA_INNER.left || x + w >= ARENA_INNER.right || y <= ARENA_INNER.top || y + h >= ARENA_INNER.bottom;
}

/** Small deterministic hash -> [0, 1). Used for procedural cracks so they never flicker between frames. */
export function hash01(a: number, b: number = 0): number {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return ((h >>> 0) % 100000) / 100000;
}
