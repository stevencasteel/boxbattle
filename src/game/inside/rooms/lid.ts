import { INSIDE } from "@/game/palette";
import { Hand } from "../bosses/hand";
import type { Face } from "../faces";
import type { RoomPlan } from "../room";

/** The lid: back up where you came in, and shut. There is light all the way round it, and somebody on the other side. */
const common = { theme: INSIDE.lid, mood: "lid" } as const;

const first: RoomPlan = {
  ...common,
  id: "lid-1",
  exits: { "1": "bottom", "2": "hand" },
  map: [
    "############222##########",
    "#                       #",
    "#                       #",
    "#                       #",
    "#        fffff          #",
    "#        bbbbb          #",
    "#                       #",
    "#                       #",
    "#   ffff                #",
    "#                       #",
    "#                       #",
    "#             bbbb      #",
    "#                       #",
    "#                       #",
    "#      ffff             #",
    "#                       #",
    "#                       #",
    "#               bbbb    #",
    "#                       #",
    "#                       #",
    "#    S      a           #",
    "#########################",
    "#########################",
    "#########################",
    "#########################",
  ],
};

export const lid: Face = {
  id: "lid",
  boss: "hand",
  rooms: [first],
  den: {
    id: "hand",
    theme: INSIDE.lid,
    mood: "hand",
    exits: {},
    who: (g, room) => new Hand(g, room),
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
      "#    o             o    #",
      "#                       #",
      "#                       #",
      "#                       #",
      "# =====           ===== #",
      "#                       #",
      "#                       #",
      "#                       #",
      "#                       #",
      "#                       #",
      "#   S                   #",
      "#########################",
      "#########################",
      "#########################",
    ],
  },
};
