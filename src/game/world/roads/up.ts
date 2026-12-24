import { planks } from "@/game/king/benches";
import { THEMES } from "@/game/palette";
import { L } from "@/game/tuning";
import { SAW_LAP, SAW_LATER } from "../timing";
import { ward } from "../wards";
import type { RoadPlan } from "./plan";

/** Bounce, and what is shut opens. */
export const UP: RoadPlan = {
  long: 6120,
  planks: planks(0),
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
    {
      x: 640,
      y: -2810,
      rail: [
        [640, -2810],
        [780, -2900],
        [800, -3005],
        [700, -3100],
        [590, -3200],
        [450, -3290],
      ],
    },
    // One to a page, and each of them turns all the pages over.
    { x: 480, y: -3510 },
    { x: 620, y: -3715 },
    { x: 380, y: -3925 },
    { x: 620, y: -4135 },
    { x: 380, y: -4345 },
    // Beads: once, twice, once, three times. Each brings the next, and all of them the sky. You have to stay on the
    // last of them while the sky is still shut, so that is a whole bounce below it, with room to spare.
    { x: 420, y: -4580, hits: 1, gives: "a" },
    { x: 580, y: -4670, hits: 2, needs: "a", gives: "b" },
    { x: 700, y: -4750, hits: 1, needs: "b", gives: "c" },
    { x: 500, y: -4700, hits: 3, needs: "c", gives: "d" },
  ],
  blocks: [
    { x: L, y: -1910, w: 394, h: 60, door: { when: "up2", dx: -400, dy: 0 } },
    { x: L, y: -1310, w: 500, h: 60, thorns: "udr" },
    { x: 460, y: -1910, w: 500, h: 60, thorns: "udl" },
    { x: L, y: -3150, w: 440, h: 60, thorns: "udr" },
    { x: 212, y: -5014, w: 288, h: 30, door: { when: "up6", dx: -290, dy: 0 } },
    { x: 500, y: -5014, w: 288, h: 30, door: { when: "up6", dx: 290, dy: 0 } },
  ],
  saws: [
    { x: 780, y: -2295, r: 32, ax: 26, lap: SAW_LAP.up },
    { x: 450, y: -2505, r: 32, ax: 44, lap: SAW_LAP.upSlow, from: SAW_LATER },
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
    // The biggest there is, and then a harp to go up through, whose strings are as long as 12, 10⅔, 9 and 8:
    // a note, the one above it, its fourth and its fifth.
    { kind: "string", x: 330, y: -4875, x1: 550, y1: -4875, power: 1750, needs: "up6" },
    { kind: "string", x: 308, y: -4992, x1: 692, y1: -4992, quick: true, needs: "up6", after: 0.3 },
    { kind: "string", x: 329, y: -5031, x1: 671, y1: -5031, quick: true, needs: "up6", after: 0.42 },
    { kind: "string", x: 356, y: -5070, x1: 644, y1: -5070, quick: true, needs: "up6", after: 0.54 },
    { kind: "string", x: 372, y: -5109, x1: 628, y1: -5109, quick: true, needs: "up6", after: 0.66 },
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
};
