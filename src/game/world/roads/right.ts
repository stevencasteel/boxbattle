import { planks } from "@/game/king/benches";
import { THEMES } from "@/game/palette";
import { FLOOR, R, SIZE, T } from "@/game/tuning";
import { SAW_LAP, SHEARS_LATER, THROW_EVERY } from "../timing";
import { ward } from "../wards";
import type { Block, RoadPlan } from "./plan";

/** A pair of teeth with a gap between them, from `top` to `bottom`. */
const gate = (x: number, top: number, bottom: number): Block[] => [
  { x, y: T, w: 56, h: top - T, thorns: "dlr" },
  { x, y: bottom, w: 56, h: SIZE + 60 - bottom, thorns: "ulr" },
];

/** The same bounce, sideways, after a bell that runs. Then: what he throws at you is a bell that comes to meet you. */
export const RIGHT: RoadPlan = {
  long: 7430,
  planks: planks(1),
  dx: 1,
  dy: 0,
  mood: "right",
  from: { x: 900, y: FLOOR - 20 },
  themes: [THEMES.right, THEMES.right, THEMES.rightB, THEMES.rightB, THEMES.right],
  bells: [
    // The first few steps of it have the ground still under them.
    {
      x: 1060,
      y: 780,
      rail: [
        [1060, 780],
        [1220, 760],
        [1385, 780],
        [1550, 760],
        [1710, 780],
      ],
    },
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
    { x: 5400, y: 730 },
    { x: 5810, y: 700 },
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
  saws: [{ x: 4810, y: 640, r: 32, ay: 30, lap: SAW_LAP.right }],
  hazards: [
    { kind: "string", x: 2120, y: 700, x1: 2280, y1: 800, power: 1200 },
    { kind: "string", x: 2690, y: 675, x1: 2850, y1: 775 },
    // From one to another.
    { kind: "string", x: 3210, y: 660, x1: 3370, y1: 760, power: 1200 },
    { kind: "shears", x: 5730, y: 770, len: 225, a: Math.PI },
    { kind: "shears", x: 6030, y: 960, len: 256, a: -Math.PI / 2, wide: 0.5, phase: SHEARS_LATER },
    // And out.
    { kind: "string", x: 7200, y: 700, x1: 7360, y1: 800, needs: "right4" },
  ],
  streams: [{ x: 7290, y: 860, vx: -170, vy: 0, every: THROW_EVERY, phase: 0, leg: 4 }],
  rests: [
    { x: 1850, y: 800, w: 240, needs: "right0" },
    { x: 4060, y: 800, w: 240, needs: "right1" },
    // Long enough to stand and watch the shears from.
    { x: 5210, y: 800, w: 340 },
    { x: 6410, y: 800, w: 230, needs: "right3" },
  ],
};
