import { INSIDE } from "@/game/palette";
import type { RoomPlan } from "../room";

/** The bottom of the box. Where you land, and where you come back to. */
export const bottom: RoomPlan = {
  id: "bottom",
  theme: INSIDE.bottom,
  mood: "title",
  exits: { "1": "corrugate-1" },
  map: [
    "#########################",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                    ####",
    "#                    F  1",
    "#                    F  1",
    "#   S                F  1",
    "#########################",
    "#########################",
    "#########################",
  ],
};
