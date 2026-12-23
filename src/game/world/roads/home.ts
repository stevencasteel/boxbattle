import { THEMES } from "@/game/palette";
import { FLOOR, L, R } from "@/game/tuning";
import { ward } from "../wards";
import type { RoadPlan } from "./plan";

const HOME_LONG = 4000;
/** On the flat, past thirteen bells, with nothing sharp anywhere. */
export const HOME: RoadPlan = {
  long: HOME_LONG,
  dx: -1,
  dy: 0,
  mood: "home",
  from: { x: 500, y: FLOOR - 20 },
  themes: [THEMES.light],
  bells: Array.from({ length: 13 }, (_, i) => ({ x: 560 - i * 250, y: 770 - (i % 4) * 28 })),
  blocks: [{ x: R - HOME_LONG, y: FLOOR, w: HOME_LONG - R + L, h: 200 }],
  saws: [],
  rests: [],
  locks: [{ ward: ward("square", 4, "sky") }],
};
