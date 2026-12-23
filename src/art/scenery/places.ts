import { type Place } from "./place";
import { climb } from "@/art/scenery/places/climb";
import { flies } from "@/art/scenery/places/flies";
import { gorge } from "@/art/scenery/places/gorge";
import { hall } from "@/art/scenery/places/hall";
import { loft } from "@/art/scenery/places/loft";
import { meadow } from "@/art/scenery/places/meadow";
import { nowhere } from "@/art/scenery/places/nowhere";
import { roofs } from "@/art/scenery/places/roofs";
import { ruins } from "@/art/scenery/places/ruins";
import { steeples } from "@/art/scenery/places/steeples";
import { street } from "@/art/scenery/places/street";
import { thicket } from "@/art/scenery/places/thicket";
import { tumbling } from "@/art/scenery/places/tumbling";
import { THEMES, type Theme } from "@/game/palette";

/** Which place goes with which theme. To add one: write its file in places/, and add it here. */

export const PLACES = new Map<Theme, Place>([
  [THEMES.light, meadow],
  [THEMES.one, hall],
  [THEMES.up, climb],
  [THEMES.upB, steeples],
  [THEMES.upC, flies],
  [THEMES.two, loft],
  [THEMES.twoB, roofs],
  [THEMES.right, ruins],
  [THEMES.rightB, street],
  [THEMES.three, thicket],
  [THEMES.threeB, gorge],
  [THEMES.threeC, nowhere],
  [THEMES.down, { ...tumbling, air: 0.46 }],
  [THEMES.downB, { ...tumbling, air: 0.4 }],
  [THEMES.morning, tumbling],
]);
