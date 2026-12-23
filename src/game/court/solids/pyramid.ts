import { audio } from "@/audio/audio";
import { TAU, clamp } from "@/engine/math";
import { netOf } from "./nets";
import { go, type Shape } from "./solid";

/**
 * Four triangles, all the same: a tetrahedron. It stands there with its point up, and then goes where it is pointing.
 * Struck, its sides slap down and throw you.
 */

const SIDE = 112;
/** How high it goes, and how many seconds it is gone. */
const LEAP = 215;
const GONE = 1.1;
const THIRD = TAU / 3;

/** One triangle, and one on each side of it. */
const net = netOf({
  corners: 3,
  side: SIDE,
  shut: Math.PI - Math.acos(1 / 3),
  joins: [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
});

export const PYRAMID: Shape = {
  net,
  r: 34,
  trips: 3,
  rest: 1.3,
  cleanTop: false,
  give: 1.3,
  middle: (s) => [s.x, s.y - net.tall * 0.36],

  idle(s, dt) {
    s.spin += (0.5 + s.tell * s.tell * 9) * dt;
  },
  plan: (_, s) => [
    [s.x, s.y],
    [s.x, s.y - LEAP - net.tall * 0.6],
  ],
  setOff: () => audio.king.spring(),

  /** Straight up, like a drill, and down again. */
  move(g, s, dt) {
    const u = clamp(s.t / GONE);
    const [[, y]] = s.path;
    s.y = y - LEAP * (u < 0.3 ? 1 - (1 - u / 0.3) ** 2 : 1 - clamp((u - 0.38) / 0.62) ** 2);
    s.spin += (15 * (1 - u) + 1) * dt;
    if (u < 1) return;
    s.y = y;
    s.sqV = 7;
    g.fx.shake(3, 0, 1);
    audio.solids.tumble(s.x);
    go(s, "resting");
  },

  struck(_, s) {
    s.spin = Math.round(s.spin / THIRD) * THIRD;
    return "falling open";
  },
  floor: (s) => [s.x - SIDE * 0.9, SIDE * 1.8],
  /** Three sides held up by nothing in particular go down slowly. */
  sinks: 14,
};
