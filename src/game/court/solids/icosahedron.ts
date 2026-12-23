import { netOf } from "./nets";
import { roller } from "./roller";
import type { Shape } from "./solid";

/**
 * Twenty triangles, and there is nothing after it. It very nearly rolls. It gets up speed, goes too far, and has to rock to
 * and fro before it can stop. Struck, it falls open, and there is a great deal of it.
 */

/** One in the middle, and round that three, six, six, three, and the lid. */
const net = netOf({
  corners: 3,
  side: 42,
  shut: Math.PI - Math.acos(-Math.sqrt(5) / 3),
  joins: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
    [1, 2],
    [2, 1],
    [2, 2],
    [3, 1],
    [3, 2],
    [4, 2],
    [5, 1],
    [6, 2],
    [7, 1],
    [8, 2],
    [9, 1],
    [10, 1],
    [12, 1],
    [14, 1],
    [16, 2],
  ],
});

/** Seconds a face takes: going, and then each time it rocks. */
const GOING = 0.115;
const ROCKING = [0.17, 0.2, 0.2, 0.26, 0.3];

export const ICOSAHEDRON: Shape = {
  net,
  r: 34,
  trips: 2,
  rest: 1.5,
  cleanTop: true,
  give: 1,
  inset: 0.1,
  ...roller({
    net,
    r: 34,
    far: () => 14,
    rocks: [1, 3, 1],
    beat: (i, n) => [i < n ? GOING + 0.12 * 0.6 ** i : (ROCKING[i - n] ?? 0.3), 0],
    heave: (u) => u * (0.85 + 0.15 * u),
    heft: 0.3,
  }),
};
