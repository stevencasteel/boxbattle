import { audio } from "@/audio/audio";
import { netOf } from "./nets";
import { roller } from "./roller";
import type { Shape } from "./solid";

/** Six squares. It goes over and over on the beat, from one end to the other. Struck, it falls open, and is somewhere to stand. */

/** Seconds to go over once. */
const OVER = 0.36;

/** A cross. The last of it is the lid. */
const net = netOf({
  corners: 4,
  side: 64,
  shut: Math.PI / 2,
  joins: [
    [0, 0],
    [0, 3],
    [0, 2],
    [0, 1],
    [3, 2],
  ],
});

const rolls = roller({
  net,
  r: 33,
  far: () => 99,
  beat: () => [OVER, Math.max(0.2, Math.min(1, audio.band.untilBeat(OVER + 0.3) - OVER))],
  heave: (u) => u * (0.35 + 0.65 * u * u),
  heft: 1,
});

export const CUBE: Shape = {
  net,
  r: 33,
  trips: 5,
  rest: 0.7,
  cleanTop: true,
  give: 1,
  ...rolls,
  /** Its long side towards the middle. */
  start: ({ x0, x1 }, left) => (left ? { x: x0 + net.side / 2, spin: 0 } : { x: x1 - net.side / 2, spin: Math.PI }),
  struck(g, s, dir) {
    const how = rolls.struck(g, s, dir);
    // The long end of it goes where there is more room.
    s.spin = s.x < 500 ? 0 : Math.PI;
    return how;
  },
};
