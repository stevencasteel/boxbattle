import { netOf } from "./nets";
import { roller } from "./roller";
import type { Shape } from "./solid";

/** Eight triangles. It comes after you, two faces at a time. Struck, it comes undone, and is gone. */

const net = netOf({
  corners: 3,
  side: 66,
  shut: Math.PI - Math.acos(-1 / 3),
  joins: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 2],
  ],
});

export const OCTAHEDRON: Shape = {
  net,
  r: 34,
  trips: 3,
  rest: 1.3,
  cleanTop: true,
  give: 1,
  ...roller({
    net,
    r: 34,
    /** After you, more or less, and never only a step. */
    far: (s, you) => Math.max(4, Math.min(8, 2 * Math.round(Math.abs(you - s.x) / 66))),
    beat: (i) => [0.27, i % 2 ? 0.26 : 0.03],
    heave: (u) => u * (0.4 + 0.6 * u),
    heft: 0.85,
  }),
  struck({ player: p }, s, dir) {
    s.vx = dir === "side" ? p.face * 460 : (s.x < p.x ? -1 : 1) * 160;
    s.vy = dir === "down" ? 120 : -420;
    return "undone";
  },
};
