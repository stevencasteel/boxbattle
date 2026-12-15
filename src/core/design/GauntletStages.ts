import { LevelConfig, SpawnAnchor } from "../levelData";
import { Rectangle } from "../Interfaces";

export interface VisualShape {
    type: "organic" | "polygon" | "circle";
    points?: {x: number, y: number}[];
    center?: {x: number, y: number};
    radius?: number;
    colorRole: "arena-stone" | "arena-infection";
    infectionSeams?: boolean;
}

/**
 * Arena geometry the crucible morphs into when the boss reaches a new phase.
 * Outer walls/ceiling stay fixed; interior pieces interpolate from the previous layout.
 */
export interface PhaseLayout {
  name: string;
  solids: Rectangle[];
  onewayPlatforms: Rectangle[];
  hazards: Rectangle[];
  dissolvePlatforms?: Rectangle[];
  pogoPosts?: Rectangle[];
  dashResetGates?: Rectangle[];
  spawnAnchors?: SpawnAnchor[];
}

export interface StageConfig extends LevelConfig {
  /** Layouts for boss phases 2 and 3. Phase 1 is the stage's own geometry. */
  phaseLayouts?: { 2?: PhaseLayout; 3?: PhaseLayout };
  visualShapes?: VisualShape[];
  id: string;
  title: string;
  subtitle: string;
  midBossId: string;
  midBossDisplayName: string;
  /** Epithet shown above the boss's name on the entrance title card. */
  midBossEpithet?: string;
  midBossMaxHp: number;
  dissolvePlatforms?: Rectangle[];
  pogoPosts?: Rectangle[];
  dashResetGates?: Rectangle[];
}

export const GAUNTLET_STAGES: StageConfig[] = [
  {
    id: "stage-1",
    title: "THE SOVEREIGN CRUCIBLE",
    subtitle: "THE APHELION CHANCEL",
    midBossId: "prime-aphelion",
    midBossDisplayName: "PRIME APHELION",
    midBossEpithet: "SOVEREIGN OF THE CRUCIBLE",
    midBossMaxHp: 80,
    solids: [
      { x: 0, y: 920, width: 320, height: 80 },
      { x: 680, y: 920, width: 320, height: 80 },
      { x: 320, y: 960, width: 360, height: 40 },
      { x: 0, y: 0, width: 1000, height: 40 },
      { x: 0, y: 0, width: 40, height: 1000 },
      { x: 960, y: 0, width: 40, height: 1000 },
      { x: 340, y: 640, width: 320, height: 32 },
    ],
    onewayPlatforms: [
      { x: 40, y: 440, width: 240, height: 16 },
      { x: 720, y: 440, width: 240, height: 16 },
    ],
    hazards: [{ x: 320, y: 920, width: 360, height: 80 }],
    spawnAnchors: [
      { id: "left-catwalk", x: 140, y: 392, tags: ["high", "left", "perch"] },
      { id: "right-catwalk", x: 860, y: 392, tags: ["high", "right", "perch"] },
      { id: "center-bridge", x: 500, y: 592, tags: ["mid", "center", "ground"] },
      { id: "left-ground", x: 184, y: 872, tags: ["low", "left", "ground"] },
      { id: "right-ground", x: 816, y: 872, tags: ["low", "right", "ground"] },
      { id: "upper-air-left", x: 288, y: 304, tags: ["air", "left", "ambush"] },
      { id: "upper-air-right", x: 712, y: 304, tags: ["air", "right", "ambush"] },
      { id: "center-air", x: 500, y: 264, tags: ["air", "center", "elite"] },
      { id: "pit-warning-left", x: 344, y: 864, tags: ["low", "hazard-edge"] },
      { id: "pit-warning-right", x: 656, y: 864, tags: ["low", "hazard-edge"] }
    ],
    encounterWaves: [
      {
        id: "s1-w1",
        phase: 1,
        earliestTime: 1,
        cooldownRange: [3, 5],
        maxActiveMinions: 4,
        entries: [
          { type: "TURRET", anchorIds: ["left-catwalk", "right-catwalk"], weight: 20 },
          { type: "LANCER", anchorIds: ["center-bridge"], weight: 20 },
          { type: "FLYER", anchorTags: ["air"], weight: 20 },
          { type: "COMPASS_WASP", anchorTags: ["air"], weight: 40 }
        ]
      },
      {
        id: "s1-w2",
        phase: 2,
        cooldownRange: [3, 5],
        maxActiveMinions: 6,
        entries: [
          { type: "SHIELDER", anchorTags: ["ground"], weight: 20 },
          { type: "PIT_LANCER", anchorTags: ["ground"], weight: 20 },
          { type: "CLAMPJAW", anchorTags: ["ground"], weight: 20 },
          { type: "SHARD_CHOIR", anchorTags: ["air", "perch"], weight: 40 }
        ]
      },
      {
        id: "s1-w3",
        phase: 3,
        cooldownRange: [2, 4],
        maxActiveMinions: 8,
        entries: [
          { type: "HYMN_NAIL", anchorTags: ["perch"], weight: 25 },
          { type: "BLISTER_OX", anchorTags: ["ground"], weight: 25 },
          { type: "BELL_HAMMER", anchorTags: ["ground"], weight: 25 },
          { type: "SHARD_CHOIR", anchorTags: ["air"], weight: 25 }
        ]
      }
    ],
    playerStart: { x: 120, y: 800 },
    bossStart: { x: 840, y: 800 },
    dissolvePlatforms: [
      { x: 380, y: 440, width: 240, height: 16 }
    ],
    pogoPosts: [
      { x: 470, y: 720, width: 60, height: 32 }
    ],
    // Props stay out of the boss's hover/orbit band (phase 1 hover ~ (570, 390), ring radius ~250):
    // the dash gate hangs over the left catwalk, a single jump from it (apex clears its lower half).
    dashResetGates: [
      { x: 130, y: 272, width: 40, height: 40 }
    ],
    phaseLayouts: {
      // Phase 2 — The Shifting Redoubt: the bridge splits into staggered bastions,
      // catwalks tilt to opposite heights and twin pogo posts open cross-ups over the pit.
      2: {
        name: "THE SHIFTING REDOUBT",
        solids: [
          { x: 0, y: 920, width: 320, height: 80 },
          { x: 680, y: 920, width: 320, height: 80 },
          { x: 320, y: 960, width: 360, height: 40 },
          { x: 0, y: 0, width: 1000, height: 40 },
          { x: 0, y: 0, width: 40, height: 1000 },
          { x: 960, y: 0, width: 40, height: 1000 },
          { x: 300, y: 690, width: 150, height: 32 },
          { x: 560, y: 600, width: 150, height: 32 },
        ],
        onewayPlatforms: [
          { x: 40, y: 500, width: 220, height: 16 },
          { x: 740, y: 390, width: 220, height: 16 },
        ],
        hazards: [{ x: 320, y: 920, width: 360, height: 80 }],
        dissolvePlatforms: [{ x: 390, y: 430, width: 200, height: 16 }],
        pogoPosts: [
          { x: 350, y: 800, width: 52, height: 30 },
          { x: 598, y: 780, width: 52, height: 30 },
        ],
        // Off the phase-2 hover band (~ (500, 380)): over the low left catwalk, one jump up from it.
        dashResetGates: [{ x: 130, y: 326, width: 40, height: 40 }],
        spawnAnchors: [
          { id: "left-catwalk", x: 150, y: 452, tags: ["high", "left", "perch"] },
          { id: "right-catwalk", x: 850, y: 342, tags: ["high", "right", "perch"] },
          { id: "left-bastion", x: 375, y: 642, tags: ["mid", "left", "ground"] },
          { id: "right-bastion", x: 635, y: 552, tags: ["mid", "right", "ground"] },
          { id: "left-ground", x: 184, y: 872, tags: ["low", "left", "ground"] },
          { id: "right-ground", x: 816, y: 872, tags: ["low", "right", "ground"] },
          { id: "upper-air-left", x: 288, y: 304, tags: ["air", "left", "ambush"] },
          { id: "upper-air-right", x: 712, y: 304, tags: ["air", "right", "ambush"] },
          { id: "center-air", x: 500, y: 264, tags: ["air", "center", "elite"] },
        ],
      },
      // Phase 3 — The Aphelion Sky-Circuit: the floor margins retreat, the pit widens and an
      // upper circuit of perches, dissolving steps, twin dash gates and pogo anchors rewards staying airborne.
      3: {
        name: "THE APHELION SKY-CIRCUIT",
        solids: [
          { x: 0, y: 920, width: 260, height: 80 },
          { x: 740, y: 920, width: 260, height: 80 },
          { x: 260, y: 960, width: 480, height: 40 },
          { x: 0, y: 0, width: 1000, height: 40 },
          { x: 0, y: 0, width: 40, height: 1000 },
          { x: 960, y: 0, width: 40, height: 1000 },
          { x: 190, y: 640, width: 120, height: 24 },
          { x: 690, y: 640, width: 120, height: 24 },
        ],
        onewayPlatforms: [
          { x: 40, y: 430, width: 150, height: 16 },
          { x: 810, y: 430, width: 150, height: 16 },
        ],
        hazards: [{ x: 260, y: 920, width: 480, height: 80 }],
        dissolvePlatforms: [
          { x: 300, y: 330, width: 110, height: 16 },
          { x: 590, y: 330, width: 110, height: 16 },
        ],
        // Phase-3 hover sits dead centre (~ (500, 490)): the pogo anchors form a low chain across
        // the widened pit (the centre one dips below the boss's ring band) and the twin dash gates
        // hang over the outer catwalks, a single jump from each.
        pogoPosts: [
          { x: 474, y: 770, width: 52, height: 30 },
          { x: 340, y: 790, width: 52, height: 30 },
          { x: 608, y: 790, width: 52, height: 30 },
        ],
        dashResetGates: [
          { x: 115, y: 244, width: 40, height: 40 },
          { x: 845, y: 244, width: 40, height: 40 },
        ],
        spawnAnchors: [
          { id: "left-catwalk", x: 115, y: 382, tags: ["high", "left", "perch"] },
          { id: "right-catwalk", x: 885, y: 382, tags: ["high", "right", "perch"] },
          { id: "left-perch", x: 250, y: 592, tags: ["mid", "left", "perch"] },
          { id: "right-perch", x: 750, y: 592, tags: ["mid", "right", "perch"] },
          { id: "left-ground", x: 150, y: 872, tags: ["low", "left", "ground"] },
          { id: "right-ground", x: 850, y: 872, tags: ["low", "right", "ground"] },
          { id: "upper-air-left", x: 300, y: 230, tags: ["air", "left", "ambush"] },
          { id: "upper-air-right", x: 700, y: 230, tags: ["air", "right", "ambush"] },
          { id: "center-air", x: 500, y: 200, tags: ["air", "center", "elite"] },
        ],
      },
    },
  }
];
