import { INSIDE } from "@/game/palette";
import { PLAYER } from "@/game/tuning";
import type { FaceId } from "../faces";
import { progress } from "../progress";
import type { RoomPlan } from "../room";
import { Friend } from "../things/friend";
import { Net } from "../things/net";
import { Pile } from "../things/pile";
import { Pinned } from "../things/pinned";

/** Where each face goes in the cross that a box makes when it is opened out, the middle being this one. */
export const CROSS: Readonly<Record<FaceId, readonly [number, number]>> = {
  corrugate: [1, 0],
  workbasket: [0, -1],
  board: [-1, 0],
  spill: [0, 1],
  post: [0, 2],
  lid: [2, 0],
};

/**
 * The bottom of the box, and all of the way down to it. You fall in at the top. There is a way out in each wall, and one in the
 * floor, and the last is back up where you came from.
 */
export const bottom: RoomPlan = {
  id: "bottom",
  theme: INSIDE.bottom,
  mood: "bottom",
  exits: { "1": "corrugate-1", "2": "workbasket-1", "3": "board-1", "4": "spill-1", "5": "post-1", "6": "lid-1" },
  things: ({ g, mark }) => {
    const [friend, wall] = [mark("r"), mark("w")];
    const down = friend.y + 20 - PLAYER.half;
    const pins = progress.now.won.map((f) => {
      const [i, j] = CROSS[f as FaceId];
      return new Pinned(g, f as FaceId, { x: 500 + i * 96, y: 2600 + j * 88 });
    });
    const pile = progress.has("lid") ? [new Pile(g, { x: 560, y: friend.y + 20 })] : [];
    const net = new Net(g, { x: 180, y: friend.y + 20 });
    return [
      net,
      ...pins,
      ...pile,
      new Friend(
        g,
        { x: friend.x, y: down },
        { x: wall.x + 20, y: down },
        net,
        pile[0] ?? null,
        !progress.now.won.length && progress.fresh
      ),
    ];
  },
  map: [
    "#########6666666#########",
    "#######           #######",
    "#######           #######",
    "#######     S     #######",
    "#######           #######",
    "######             ######",
    "######             ######",
    "######====        o######",
    "######             ######",
    "######             ######",
    "######  o          ######",
    "#####               #####",
    "#####          bbbbb#####",
    "#####               #####",
    "#####            q  #####",
    "#####               #####",
    "#####fffff          #####",
    "#####               #####",
    "#####  p            #####",
    "#####               #####",
    "####                 ####",
    "####            =====####",
    "####                 ####",
    "####               o ####",
    "####                 ####",
    "####                 ####",
    "####                 ####",
    "####=====            ####",
    "####                 ####",
    "####                 ####",
    "####    o            ####",
    "###                   ###",
    "###                   ###",
    "###            ffff   ###",
    "###            bbbb   ###",
    "###                   ###",
    "###                   ###",
    "###                   ###",
    "###   ====            ###",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##                     ##",
    "##             o       ##",
    "##                     ##",
    "##                     ##",
    "##     ===             ##",
    "##                     ##",
    "##                     ##",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "5                       2",
    "5                       2",
    "5                       2",
    "######             ######",
    "######             ######",
    "#                       #",
    "#                       #",
    "#                       #",
    "#       ===             #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                       #",
    "#                    ####",
    "3                    F  1",
    "3                    F  1",
    "3  a     r a        wF  1",
    "###############44########",
    "###############44########",
    "###############44########",
  ],
};
