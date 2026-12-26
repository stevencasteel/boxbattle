import { INSIDE } from "@/game/palette";
import { CELL } from "@/game/tuning";
import { Blot } from "../bosses/blot";
import type { Face } from "../faces";
import type { Room, RoomPlan } from "../room";
import { Drip, type DripPlan } from "../things/drip";
import { Flood } from "../things/flood";
import type { Hollow } from "../things/ink";
import { Well } from "../things/well";

/**
 * The spill: ink on a page that was folded while it was wet. It soaks through, so that it rises on whichever side you are; it
 * drips; and what there is on the left in front is on the right behind. None of it hurts. It is only a matter of where it leaves you.
 */
const common = { theme: INSIDE.spill, mood: "spill" } as const;

/** The hollow between two of these, which are in the bottom corners of it. */
const between = ({ at }: Room, mark: string): Hollow => {
  const [a, b] = at(mark);
  return { x: a.x - CELL / 2, w: b.x - a.x + CELL, floor: a.y + CELL / 2 };
};

/** So many letters up from the bottom of it, and a hair under, so that you can walk on to it and off it. */
const up = ({ floor }: Hollow, n: number): number => floor - n * CELL + 4;

type Two = readonly [drained: number, full: number];
const well = (r: Room, mark: string, front: Two, back: Two, rate?: number): Well => {
  const h = between(r, mark);
  const both = ([a, b]: Two) => [up(h, a), up(h, b)] as const;
  return new Well(r.g, { ...h, front: both(front), back: both(back), rate });
};

const drip = ({ g, mark }: Room, m: string, plan: Omit<DripPlan, "x" | "y">): Drip => {
  const { x, y } = mark(m);
  return new Drip(g, { x, y: y - Math.sign(plan.to - y) * (CELL / 2 - 2), ...plan });
};

/** It comes up on the side that you are on. First to cross by, then to go up by, then to be out from under; and then very fast. */
const first: RoomPlan = {
  ...common,
  id: "spill-1",
  exits: { "1": "bottom", "2": "spill-2" },
  things: (r) => [
    well(r, "K", [1, 6], [1, 6]),
    well(r, "L", [1, 14], [1, 6], 270),
    well(r, "M", [2, 10], [2, 10], 150),
    well(r, "N", [2, 10], [2, 3.5], 100),
  ],
  map: [
    "##########################################################################################################",
    "##########################################################################################################",
    "##########################################################################################################",
    "##########################################################################################################",
    "1              FF            FF                        FFFF######FF                   FF  BB             2",
    "1              FF            FF                        FFFF######FF                   FF  BB             2",
    "1              FF            FF                        FFFF######FF                   FF  BB     a       2",
    "1              FF            FF                        FFFF######FF                   FF  BB #############",
    "1              FF            FF           a            FFFF######FF                   FF  BB #############",
    "1              FF            FF       ###########      FFFF######FF                   FF  BB #############",
    "1              FF            FF      x###########      FFFF######FF                   FF  BB #############",
    "1              FF            FF      x###########      FFFF######FF                   FF  BB #############",
    "1              FF            FF      x###########      FFFF######FF         a         FF  BB #############",
    "1              FF            FF      x###########      FFFF######FF      ##########   FF  BB #############",
    "1              FF            FF      x###########      FFFF######FF      ##########   FF  BB #############",
    "1              FF            FF       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "1  S           FF       a    FF       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "###########          ##########       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "###########          ##########       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "###########          ##########       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "###########          ##########       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "###########          ##########       ###########      FFFFFFFFFFFF      ##########   FF  BB #############",
    "###########K        K##########L     L###########M     FFFFFFFFFFFF     M##########N  FF  BBN#############",
    "##########################################################################################################",
    "##########################################################################################################",
  ],
};

/** It drips. Stand on what has landed, or strike what hasn't; and round the back of a page that is upside down, it all goes up. */
const second: RoomPlan = {
  ...common,
  id: "spill-2",
  exits: { "1": "spill-1", "2": "spill-3" },
  things: (r) => {
    const [flat, deep] = [17 * CELL, 22 * CELL];
    const lands = { to: flat, lap: 3.6, w: 128 };
    const rains = { to: deep, lap: 1.25, speed: 270 };
    const rises = { to: 2 * CELL, lap: 1.35, speed: 210, side: "back" } as const;
    return [
      drip(r, "D", { ...lands, w: 160 }),
      drip(r, "E", { ...lands, side: "front" }),
      drip(r, "G", { ...lands, side: "back", from: -0.22 }),
      drip(r, "H", { ...lands, side: "front", from: -0.44 }),
      drip(r, "I", { ...rains, side: "front" }),
      drip(r, "J", { ...rains, side: "front", from: 0.5 }),
      drip(r, "K", { ...rains, side: "back" }),
      drip(r, "L", rises),
      drip(r, "M", { ...rises, from: 0.5 }),
    ];
  },
  map: [
    "##############################################################################################################",
    "##############################################################################################################",
    "############################################################################                                 2",
    "############################################################################                                 2",
    "1                  D                  E    G    H                 I   J   K                                  2",
    "1                                                                                    c                       2",
    "1                                                                                                    a       2",
    "1                                                                                                #############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1                                                                                               x#############",
    "1  S                        a                            a                       a              x#############",
    "#############            ########                     ########                 #########        x#############",
    "#############            ########                     ########                 #########        x#############",
    "#############            ########                     ########                 #########         #############",
    "#############            ########                     ########                 #########         #############",
    "#################################                     ########                 #########  L   M  #############",
    "#################################xxxxxxxxxxxxxxxxxxxxx########xxxxxxxxxxxxxxxxx#########xxxxxxxxx#############",
    "##############################################################################################################",
    "##############################################################################################################",
  ],
};

/**
 * Over the fold. The ink that is full on the left in front is full on the right behind, so whoever goes over the middle has to go
 * through it as well, and then they are in the same place as they were, only the other way about.
 */
const third: RoomPlan = {
  ...common,
  id: "spill-3",
  exits: { "1": "spill-2", "2": "spill-4" },
  things: (r) => [
    well(r, "K", [1, 1.5], [9, 26], 260),
    well(r, "L", [7, 24], [1, 1.5], 250),
    well(r, "M", [1, 1.5], [8, 26], 250),
    well(r, "N", [9, 20], [1, 1.5], 260),
    well(r, "O", [0, 0], [2, 2], 260),
  ],
  map: [
    "#########################",
    "##                     22",
    "##                     22",
    "##                     22",
    "##                     22",
    "##        xxxxx       a22",
    "##        #####     #####",
    "##x      x#####O   O#####",
    "##x      x#####xxxxx#####",
    "##x      x###############",
    "##x      x###############",
    "##x      xF            ##",
    "##x      xF            ##",
    "##x      xF            ##",
    "##x      xF            ##",
    "##x      xF a          ##",
    "##        #####        ##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####       x##",
    "##        ########    x##",
    "##        ########    x##",
    "##        #####xxx    x##",
    "##N      N#####x      x##",
    "###############x       ##",
    "###############x    #####",
    "##            Bx    #####",
    "##            Bx    xxx##",
    "##            Bx      x##",
    "##            Bx      x##",
    "##          a B        ##",
    "##        #####        ##",
    "##x      x#####        ##",
    "##x       #####        ##",
    "##x    ########       x##",
    "##x    ########       x##",
    "##x    xxx#####       x##",
    "##       x#####     c x##",
    "#####    x#####       x##",
    "#####    x#####M      M##",
    "##xxx    x###############",
    "##x      x###############",
    "##x      xF            ##",
    "##x      xF            ##",
    "##x      xF            ##",
    "##x      xF            ##",
    "##        F a          ##",
    "##        #####        ##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##        #####x      x##",
    "##L      L#####x      x##",
    "###############x      x##",
    "###############x      x##",
    "11            Bx      x##",
    "11            Bx      x##",
    "11            Bx      x##",
    "11            B        ##",
    "11            B        ##",
    "11            B        ##",
    "11 S          B        ##",
    "###############        ##",
    "###############        ##",
    "###############        ##",
    "###############        ##",
    "###############        ##",
    "###############        ##",
    "###############        ##",
    "###############        ##",
    "###############K      K##",
    "#########################",
    "#########################",
    "#########################",
  ],
};

/** All of it at once. It is on your side, and it is in a hurry. */
const fourth: RoomPlan = {
  ...common,
  id: "spill-4",
  exits: { "1": "spill-3", "2": "blot" },
  things: (r) => {
    const h = between(r, "K");
    const [from, a, b, c] = [3, 23, 54, 86].map((n) => up(h, n));
    return [
      new Flood(r.g, {
        ...h,
        from,
        rises: [
          { to: a, slow: 130, fast: 200 },
          { to: b, slow: 190, fast: 270 },
          { to: c, slow: 240, fast: 330 },
          { to: 8 * CELL, slow: 260, fast: 900 },
        ],
        spout: 1500,
      }),
    ];
  },
  map: [
    "########222222222########",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##########     ##########",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##          a          ##",
    "##       =======       ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##x                   x##",
    "##                     ##",
    "##############FFFFFFFFF##",
    "##xxxxxxxxxxxxxxxxxxxxx##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##                     ##",
    "##BBBBBBBBBBBBBBBBBBBBB##",
    "##xxxxxxxxxxxxxxxxxxxxx##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##                     ##",
    "##FFFFFFFFFF BBBBBBBBBB##",
    "##xxxxxxxxxx xxxxxxxxxx##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##          a          ##",
    "##       =======       ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##x                   x##",
    "##                     ##",
    "##FFFFFFFFFFFFFFFFFFFFF##",
    "##xxxxxxxxxxxxxxxxxxxxx##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##                     ##",
    "##BBBBBBBBBBBBBBBBBBBBB##",
    "##xxxxxxxxxxxxxxxxxxxxx##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##                     ##",
    "##FFFFFFFFFFFFFFFFFFFFF##",
    "##xxxxxxxxxxxxxxxxxxxxx##",
    "##x                   x##",
    "##x                   x##",
    "##x                   x##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##          a          ##",
    "##       =======       ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##           ############",
    "##           xxxxxxxxxx##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "############           ##",
    "##xxxxxxxxxx           ##",
    "11                     ##",
    "11                     ##",
    "11                     ##",
    "11                     ##",
    "11                     ##",
    "11  S                  ##",
    "##======               ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##K                   K##",
    "#########################",
    "#########################",
    "#########################",
  ],
};

export const spill: Face = {
  id: "spill",
  boss: "blot",
  rooms: [first, second, third, fourth],
  den: {
    ...common,
    id: "blot",
    mood: "blot",
    exits: {},
    who: (g, room) => new Blot(g, room),
    map: [
      "#########################",
      ...Array.from({ length: 12 }, () => "#                       #"),
      "#    p             q    #",
      ...Array.from({ length: 7 }, () => "#                       #"),
      "#     S                 #",
      "#########################",
      "#########################",
      "#########################",
    ],
  },
};
