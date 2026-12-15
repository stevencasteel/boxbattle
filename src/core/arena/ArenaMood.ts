/**
 * Per-phase art direction for the crucible.
 *
 * The arena never takes a signal hue: green = player agency, red = boss/lethal, yellow = telegraph,
 * violet = resolve, cyan = minion logic all have to stay readable on top of it, including in
 * greyscale. Escalation is therefore carried by VALUE and CONTRAST, never by tinting the field:
 *   P1 composed: cool desaturated stone, soft moonlit rims.
 *   P2 pressure: a darker field sinking into violet-black depth, colder and crisper rims, faint
 *      light shafts, structural fractures (dark, no glow) in the slabs.
 *   P3 eclipse : the deepest field, a heavy cool vignette, dramatic light shafts through the vault
 *      and a dark heartbeat that tightens the edges of the room on every beat.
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
  /** The aphelion orrery behind the arena: static line colour and reactive (neutral) flare channel. */
  readonly orbitLine: string;
  readonly orbitGlowRGB: readonly [number, number, number];
  /** Baked orrery halo strength (neutral cool light, never a signal hue). */
  readonly orreryHalo: number;
  /** Stone masonry. */
  readonly stoneBase: readonly [number, number, number]; // h, s, l
  readonly rimLight: string;
  readonly rimSoft: string;
  readonly undersideLight: string;
  /** Structural fractures cut into interior slabs (dark, unlit): 0 = none, 1 = sparse, 2 = heavy. */
  readonly fractures: 0 | 1 | 2;
  /** Pale catch-light on the lower lip of each fracture (null = none). */
  readonly fractureCatch: string | null;
  /** Low mist pooling over the floor (neutral, additive; null = none). */
  readonly floorHaze: string | null;
  /** Light shafts falling through the vault: 0 = none, otherwise peak alpha of the shafts. */
  readonly shafts: number;
  /** Vignette edge colour baked into the backdrop, and how far it reaches in (lower = heavier). */
  readonly vignette: string;
  readonly vignetteInner: number;
  /** P3 heartbeat: the edges of the room tighten (darken) on every beat. */
  readonly heartbeat: boolean;
  /** Dust / ash motes. */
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
    orreryHalo: 0.1,
    stoneBase: [216, 9, 15],
    rimLight: "hsl(205, 40%, 82%)",
    rimSoft: "hsla(205, 40%, 75%, 0.22)",
    undersideLight: "hsla(205, 30%, 60%, 0.10)",
    fractures: 0,
    fractureCatch: null,
    floorHaze: null,
    shafts: 0,
    vignette: "rgba(2, 3, 6, 0.78)",
    vignetteInner: 0.5,
    heartbeat: false,
    mote: "hsla(205, 40%, 80%, ",
  },
  2: {
    phase: 2,
    // Darker overall, sinking into a violet-black floor of depth (value drop, no signal hue).
    skyTop: "hsl(228, 22%, 3.6%)",
    skyMid: "hsl(232, 15%, 7.4%)",
    skyLow: "hsl(258, 20%, 3.4%)",
    farCourse: "hsla(225, 18%, 62%, 0.03)",
    farPillar: "hsl(230, 12%, 8.8%)",
    farPillarEdge: "hsla(212, 32%, 82%, 0.10)",
    fog: "hsla(248, 16%, 15%, 0.34)",
    archFill: "hsl(234, 18%, 3.4%)",
    archRim: "hsla(210, 36%, 84%, 0.22)",
    orbitLine: "hsla(220, 20%, 72%, 0.11)",
    orbitGlowRGB: [200, 210, 236],
    orreryHalo: 0.06,
    stoneBase: [228, 8, 12],
    // Colder, brighter rims against a darker field: heavier contrast.
    rimLight: "hsl(210, 34%, 89%)",
    rimSoft: "hsla(210, 34%, 82%, 0.24)",
    undersideLight: "hsla(250, 24%, 62%, 0.10)",
    fractures: 1,
    fractureCatch: "hsla(212, 30%, 82%, 0.10)",
    floorHaze: "hsla(252, 18%, 26%, 0.14)",
    shafts: 0.045,
    vignette: "rgba(1, 1, 5, 0.86)",
    vignetteInner: 0.42,
    heartbeat: false,
    mote: "hsla(215, 22%, 80%, ",
  },
  3: {
    phase: 3,
    // The deepest field: near-black, cool, with dramatic shafts cutting through the vault.
    skyTop: "hsl(226, 18%, 2.4%)",
    skyMid: "hsl(228, 13%, 5.4%)",
    skyLow: "hsl(244, 16%, 2.2%)",
    farCourse: "hsla(222, 16%, 62%, 0.025)",
    farPillar: "hsl(228, 10%, 7.2%)",
    farPillarEdge: "hsla(208, 30%, 88%, 0.13)",
    fog: "hsla(232, 14%, 11%, 0.32)",
    archFill: "hsl(230, 16%, 2.2%)",
    archRim: "hsla(208, 34%, 88%, 0.26)",
    orbitLine: "hsla(214, 18%, 76%, 0.10)",
    orbitGlowRGB: [214, 222, 245],
    orreryHalo: 0.04,
    stoneBase: [225, 7, 10],
    rimLight: "hsl(206, 28%, 93%)",
    rimSoft: "hsla(206, 28%, 86%, 0.26)",
    undersideLight: "hsla(240, 20%, 64%, 0.09)",
    fractures: 2,
    fractureCatch: "hsla(208, 26%, 86%, 0.12)",
    floorHaze: "hsla(226, 14%, 22%, 0.12)",
    shafts: 0.1,
    vignette: "rgba(0, 1, 5, 0.94)",
    vignetteInner: 0.34,
    heartbeat: true,
    mote: "hsla(210, 20%, 86%, ",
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
