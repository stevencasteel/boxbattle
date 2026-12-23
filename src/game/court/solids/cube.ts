import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import { netOf } from "./nets";
import { go, type Shape, type Solid } from "./solid";

/** It goes over and over, a face at a time, on the beat. Struck, it falls open, and is somewhere to stand. */

const SIDE = 64;
/** Seconds to go over once. */
const OVER = 0.36;

/** Going over on an edge moves the middle of it along: so far. */
export const shiftOf = (roll: number): number => Math.sign(roll) * (SIDE / 2) * (1 - Math.cos(roll) + Math.sin(Math.abs(roll)));

export const CUBE: Shape = {
  /** A cross. The last of it is the lid. */
  net: netOf({
    corners: 4,
    side: SIDE,
    shut: Math.PI / 2,
    joins: [
      [0, 0],
      [0, 3],
      [0, 2],
      [0, 1],
      [3, 2],
    ],
  }),
  r: 33,
  trips: 5,
  rest: 0.7,
  cleanTop: true,
  give: 1,
  middle: (s: Solid) => [s.x + shiftOf(s.roll), s.y - (SIDE / 2) * (Math.cos(s.roll) + Math.abs(Math.sin(s.roll)))],

  /** At one end or the other, and its long side towards the middle. */
  start: ({ x0, x1 }, left) => (left ? { x: x0 + SIDE / 2, spin: 0 } : { x: x1 - SIDE / 2, spin: Math.PI }),

  /** To the other end, and next time back again. */
  plan(_, s, { x0, x1 }) {
    const room = s.way > 0 ? x1 - s.x - SIDE / 2 : s.x - SIDE / 2 - x0;
    return [
      [s.x, s.y],
      [s.x + s.way * Math.floor(room / SIDE + 0.1) * SIDE, s.y],
    ];
  },

  setOff(s) {
    s.steps = Math.round(Math.abs(s.path[1][0] - s.path[0][0]) / SIDE);
    s.wait = 0;
  },

  /** Heaves itself up on to an edge, and falls over it, and comes down on the beat. */
  move(g, s) {
    const u = clamp((s.t - s.wait) / OVER);
    s.roll = (s.way * Math.PI * u * (0.35 + 0.65 * u * u)) / 2;
    if (u < 1) return;
    s.x += s.way * SIDE;
    s.roll = s.pRoll = 0;
    s.px = s.x;
    s.sqV = 5;
    g.fx.shake(1.5, 0, 1);
    g.wind.push(s.x + s.way * 40, s.y, s.way * 260, -60, 120);
    audio.solids.tumble(s.x);
    s.t = 0;
    s.wait = Math.max(0.2, Math.min(1, audio.band.untilBeat(OVER + 0.3) - OVER));
    if (--s.steps > 0) return;
    s.way = s.way > 0 ? -1 : 1;
    go(s, "resting");
  },

  struck(_, s) {
    // Already more than half way over? Then that is the side it comes down on.
    if (Math.abs(s.roll) > Math.PI / 4) {
      s.x += Math.sign(s.roll) * SIDE;
      s.roll -= (Math.sign(s.roll) * Math.PI) / 2;
    }
    // The long end of it goes where there is more room.
    s.spin = s.x < 500 ? 0 : Math.PI;
    return "falling open";
  },
  floor: (s) => [s.x - SIDE * (s.spin ? 2.5 : 1.5), SIDE * 4],
};
