/**
 * Per-phase art direction for the crucible.
 *
 * Each phase owns a palette you can name at a glance, while the field never borrows a SIGNAL hue
 * at signal strength (green = player agency, red = boss/lethal, yellow = telegraph, cyan = minion
 * logic all have to stay readable on top of it, including in greyscale). Escalation is still carried
 * by VALUE: every phase is darker and higher-contrast than the last.
 *   P1 composed: cool blue-grey stone under soft moonlight (the lightest, calmest field).
 *   P2 pressure: the room sinks into a cold storm-steel slate; every rim, shaft and orbit is lit
 *      by a pale ice light, and structural fractures (dark, no glow) open in the slabs. Never
 *      violet: that hue belongs to heal / resolve.
 *   P3 eclipse : near-black stone, stark white light shafts through the vault, a cold silver
 *      vignette at the edges of the room and a dark heartbeat that tightens it on every beat.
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
  /** The aphelion orrery behind the arena: static line colour and reactive flare channel. */
  readonly orbitLine: string;
  readonly orbitGlowRGB: readonly [number, number, number];
  /** Baked orrery halo: strength and colour of the deep glow behind the astrolabe. */
  readonly orreryHalo: number;
  readonly depthGlowRGB: readonly [number, number, number];
  /** Stone masonry. */
  readonly stoneBase: readonly [number, number, number]; // h, s, l
  readonly rimLight: string;
  readonly rimSoft: string;
  readonly undersideLight: string;
  /** Structural fractures cut into interior slabs (dark, unlit): 0 = none, 1 = sparse, 2 = heavy. */
  readonly fractures: 0 | 1 | 2;
  /** Pale catch-light on the lower lip of each fracture (null = none). */
  readonly fractureCatch: string | null;
  /** Low mist pooling over the floor (additive; null = none). */
  readonly floorHaze: string | null;
  /** Light shafts falling through the vault: 0 = none, otherwise peak alpha of the shafts. */
  readonly shafts: number;
  /** Key light of the phase: shafts, the phase-break flash remnant and the wipe ring's cool edge. */
  readonly lightRGB: readonly [number, number, number];
  /** Vignette edge colour baked into the backdrop, and how far it reaches in (lower = heavier). */
  readonly vignette: string;
  readonly vignetteInner: number;
  /** Additive light bleeding in at the very edges of the room (P3 cold silver), or null. */
  readonly edgeGlow: string | null;
  /** P3 heartbeat: the edges of the room tighten (darken) on every beat. */
  readonly heartbeat: boolean;
  /** Dust / ash motes. */
  readonly mote: string;
}

export const ARENA_MOODS: Record<ArenaPhase, ArenaMood> = {
  1: {
    phase: 1,
    // Cool blue-grey under moonlight: the lightest, calmest field of the fight.
    skyTop: "hsl(214, 30%, 8%)",
    skyMid: "hsl(209, 27%, 14.5%)",
    skyLow: "hsl(216, 28%, 7%)",
    farCourse: "hsla(206, 36%, 74%, 0.05)",
    farPillar: "hsl(211, 21%, 16%)",
    farPillarEdge: "hsla(200, 48%, 80%, 0.13)",
    fog: "hsla(206, 36%, 33%, 0.30)",
    archFill: "hsl(214, 26%, 8%)",
    archRim: "hsla(200, 48%, 80%, 0.22)",
    orbitLine: "hsla(204, 40%, 72%, 0.14)",
    orbitGlowRGB: [150, 192, 238],
    orreryHalo: 0.17,
    depthGlowRGB: [74, 98, 126],
    stoneBase: [210, 15, 21],
    rimLight: "hsl(200, 52%, 86%)",
    rimSoft: "hsla(200, 52%, 80%, 0.24)",
    undersideLight: "hsla(200, 44%, 66%, 0.14)",
    fractures: 0,
    fractureCatch: null,
    floorHaze: "hsla(205, 40%, 46%, 0.08)",
    shafts: 0,
    lightRGB: [196, 222, 250],
    vignette: "rgba(3, 8, 16, 0.70)",
    vignetteInner: 0.55,
    edgeGlow: null,
    heartbeat: false,
    mote: "hsla(203, 52%, 84%, ",
  },
  2: {
    phase: 2,
    // Cold storm-steel: the room sinks into a blue-green slate darkness and every edge is caught by
    // a pale ice light. Kept off violet entirely (violet is reserved for heal / resolve).
    skyTop: "hsl(203, 30%, 4.2%)",
    skyMid: "hsl(197, 24%, 9.6%)",
    skyLow: "hsl(206, 32%, 3.6%)",
    farCourse: "hsla(194, 26%, 74%, 0.04)",
    farPillar: "hsl(199, 17%, 10%)",
    farPillarEdge: "hsla(188, 56%, 84%, 0.17)",
    fog: "hsla(198, 28%, 18%, 0.36)",
    archFill: "hsl(203, 26%, 4%)",
    archRim: "hsla(188, 60%, 82%, 0.36)",
    orbitLine: "hsla(190, 44%, 80%, 0.13)",
    orbitGlowRGB: [168, 228, 244],
    orreryHalo: 0.26,
    depthGlowRGB: [44, 92, 112],
    stoneBase: [201, 11, 12.5],
    rimLight: "hsl(188, 62%, 82%)",
    rimSoft: "hsla(188, 62%, 78%, 0.3)",
    undersideLight: "hsla(196, 34%, 64%, 0.14)",
    fractures: 1,
    fractureCatch: "hsla(190, 50%, 84%, 0.18)",
    floorHaze: "hsla(198, 34%, 30%, 0.16)",
    shafts: 0.05,
    lightRGB: [184, 232, 248],
    vignette: "rgba(1, 7, 11, 0.88)",
    vignetteInner: 0.42,
    edgeGlow: null,
    heartbeat: false,
    mote: "hsla(190, 50%, 86%, ",
  },
  3: {
    phase: 3,
    // Eclipse: near-black stone, stark white shafts, a cold silver rim at the edges of the room.
    skyTop: "hsl(225, 8%, 2.2%)",
    skyMid: "hsl(225, 6%, 4.4%)",
    skyLow: "hsl(228, 8%, 1.6%)",
    farCourse: "hsla(220, 10%, 82%, 0.03)",
    farPillar: "hsl(222, 6%, 6.2%)",
    farPillarEdge: "hsla(210, 22%, 96%, 0.2)",
    fog: "hsla(220, 8%, 11%, 0.30)",
    archFill: "hsl(222, 8%, 1.6%)",
    archRim: "hsla(210, 20%, 95%, 0.34)",
    orbitLine: "hsla(210, 14%, 90%, 0.10)",
    orbitGlowRGB: [232, 238, 252],
    orreryHalo: 0.05,
    depthGlowRGB: [64, 66, 74],
    stoneBase: [222, 5, 8.5],
    rimLight: "hsl(210, 28%, 97%)",
    rimSoft: "hsla(210, 28%, 92%, 0.3)",
    undersideLight: "hsla(220, 16%, 82%, 0.1)",
    fractures: 2,
    fractureCatch: "hsla(210, 22%, 92%, 0.18)",
    floorHaze: "hsla(215, 12%, 56%, 0.09)",
    shafts: 0.2,
    lightRGB: [242, 246, 255],
    vignette: "rgba(0, 0, 2, 0.92)",
    vignetteInner: 0.36,
    edgeGlow: "rgba(200, 212, 232, 0.24)",
    heartbeat: true,
    mote: "hsla(210, 16%, 95%, ",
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
