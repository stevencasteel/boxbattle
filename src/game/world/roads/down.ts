import { THEMES } from "@/game/palette";
import { L, R } from "@/game/tuning";
import { THORN } from "../thorns";
import { SAW_SPEED } from "../timing";
import { ward } from "../wards";
import type { RoadPlan } from "./plan";

/** Falling, slowly enough to look around, and breaking whatever is in the way. */
export const DOWN: RoadPlan = {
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
  saws: [
    { x: 590, y: 2150, r: 32, ax: 96, speed: SAW_SPEED.down, phase: 0 },
    { x: 610, y: 4610, r: 32, ax: 84, speed: SAW_SPEED.chute, phase: 0 },
    { x: 390, y: 4870, r: 32, ax: 84, speed: SAW_SPEED.chute, phase: 2 },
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
};
