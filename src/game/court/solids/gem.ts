import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import { netOf } from "./nets";
import { go, smooth, type At, type Shape } from "./solid";

/**
 * Eight triangles, all the same: an octahedron. It spins on one corner, and wanders. Struck, it comes undone in a long
 * strip and is gone.
 */

/** Seconds to get from one place to another. */
const GLIDE = 1;

/** Six in a row, pointing up and down in turn, and one more on either side. */
const net = netOf({
  corners: 3,
  side: 68,
  shut: Math.PI - Math.acos(-1 / 3),
  joins: [
    [0, 1],
    [1, 2],
    [2, 1],
    [3, 2],
    [4, 1],
    [1, 1],
    [4, 2],
  ],
  onPoint: true,
});

export const GEM: Shape = {
  net,
  r: 36,
  trips: 3,
  rest: 1.3,
  cleanTop: true,
  give: 1,
  middle: (s) => [s.x, s.y - net.tall / 2],

  idle(s, dt) {
    s.spin += (4.5 + s.tell * 11) * dt;
  },

  /** After you, more or less, and never only a step. The thread gives in the middle. */
  plan(g, s, { x0, x1 }) {
    const [lo, hi] = [x0 + 30, x1 - 30];
    s.way = g.player.x < s.x ? -1 : 1;
    if ((s.way < 0 ? s.x - lo : hi - s.x) < 90) s.way = s.way < 0 ? 1 : -1;
    const far = Math.max(130, Math.min(260, Math.abs(g.player.x - s.x)));
    const x = Math.max(lo, Math.min(hi, s.x + s.way * far));
    return Array.from({ length: 13 }, (_, i): At => [s.x + ((x - s.x) * i) / 12, s.y + Math.sin((i / 12) * Math.PI) * 24]);
  },
  setOff: (s) => audio.minions.whirl(s.x, GLIDE),

  move(_, s, dt) {
    const u = smooth(clamp(s.t / GLIDE)) * (s.path.length - 1);
    const i = Math.min(s.path.length - 2, Math.floor(u));
    const [[ax, ay], [bx, by]] = [s.path[i], s.path[i + 1]];
    s.x = ax + (bx - ax) * (u - i);
    s.y = ay + (by - ay) * (u - i);
    s.spin += 16 * dt;
    if (s.t >= GLIDE) go(s, "resting");
  },

  struck({ player: p }, s, dir) {
    s.vx = dir === "side" ? p.face * 460 : (s.x < p.x ? -1 : 1) * 160;
    s.vy = dir === "down" ? 120 : -420;
    return "undone";
  },
};
