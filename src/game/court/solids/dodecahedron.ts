import { netOf } from "./nets";
import { roller } from "./roller";
import type { Shape } from "./solid";

/** Twelve pentagons. It goes over twelve times, as steady as a clock, and rests. Struck, it falls open like a flower. */

/** One in the middle, five round it, five more round those, and the lid. */
const net = netOf({
  corners: 5,
  side: 30,
  shut: Math.PI - Math.acos(-1 / Math.sqrt(5)),
  joins: [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 2],
    [5, 2],
    [6, 3],
  ],
});

export const DODECAHEDRON: Shape = {
  net,
  r: 35,
  trips: 2,
  rest: 1.5,
  cleanTop: true,
  give: 1,
  inset: 0.1,
  ...roller({
    net,
    r: 35,
    far: () => 12,
    beat: () => [0.21, 0.05],
    heave: (u) => u * (0.6 + 0.4 * u),
    heft: 0.6,
  }),
};
