import { audio } from "@/audio/audio";
import { TAU, clamp } from "@/engine/math";
import type { Net } from "./nets";
import { go, type Shape, type Solid } from "./solid";

/**
 * Going over and over, a face at a time, which is how everything he folds gets about but the first. Each clump is a true
 * turn about one edge of the face it is standing on. The more faces a thing has the less it turns each time, and the nearer
 * it is to rolling: 90 degrees for a cube, then 71, 63 and 42. It would need no end of faces to be nothing at all.
 */

interface Gait {
  net: Net;
  r: number;
  /** How many faces it goes over in one journey, if there is room, from here. */
  far(s: Solid, you: number): number;
  /** How many it goes too far, and then back, and so on, before it can stop. */
  rocks?: readonly number[];
  /** Seconds the `i`th of `n` takes to go over, and then lies there. */
  beat(i: number, n: number): [over: number, wait: number];
  /** How far over it is, for how much of that has gone: slow to start is heavy. */
  heave(u: number): number;
  /** How hard it comes down: 1 is a cube. */
  heft: number;
}

/** From the middle of a face to its edges, and from there to the middle of the whole thing: how far, and how steep. */
function measure({ corners, side, core }: Net): { across: number; arm: number; rise: number } {
  const across = side / 2 / Math.tan(Math.PI / corners);
  return { across, arm: Math.hypot(across, core[1]), rise: Math.atan2(-core[1], across) };
}

/** Where its middle is while it is part of the way over an edge, from where it was standing. */
export function middleOf(net: Net, { roll, heading }: Pick<Solid, "roll" | "heading">): { x: number; y: number; z: number } {
  const { across, arm, rise } = measure(net);
  const on = across - arm * Math.cos(rise + roll);
  return { x: on * Math.cos(heading), y: -arm * Math.sin(rise + roll), z: on * Math.sin(heading) };
}

/** The way over whichever of its edges is most nearly the way it is going. */
function headingOf({ corners }: Net, spin: number, way: number): number {
  const each = TAU / corners;
  const all = Array.from({ length: corners }, (_, k) => Math.PI / 2 + (k + 1) * each - spin);
  return all.reduce((a, b) => (Math.cos(b) * way > Math.cos(a) * way + 1e-6 ? b : a));
}

/** All the way over. It is standing on another face, and they are all the same, so it might as well be the first. */
function land(net: Net, s: Solid): void {
  const { across } = measure(net);
  s.x += 2 * across * Math.cos(s.heading);
  s.z += 2 * across * Math.sin(s.heading);
  s.spin = (-Math.PI / 2 - s.heading) % (TAU / net.corners);
  s.roll = 0;
}

/** Everything about a solid that comes of its being one that rolls. */
export function roller(gait: Gait): Pick<Shape, "middle" | "start" | "plan" | "setOff" | "move" | "struck"> {
  const { net, r, rocks = [], heft } = gait;
  const { corners } = net;
  const reach = 16 + Math.max(...net.leaves.flatMap(({ pts }) => pts.map(([x]) => Math.abs(x))));
  /** How far along each clump takes it. With an odd number of edges it has to go from side to side. */
  const step = 2 * measure(net).across * (corners % 2 ? Math.cos(Math.PI / corners / 2) : 1);

  return {
    middle(s) {
      const { x, y } = middleOf(net, s);
      return [s.x + x, s.y + y];
    },

    /** At one end or the other, but with all of it on the page while it is flat. */
    start: ({ x0, x1 }, left) => ({ x: left ? Math.max(x0 + r, reach) : Math.min(x1 - r, 1000 - reach), spin: 0 }),

    /** As far as there is room for, or as far as it goes. */
    plan(g, s, { x0, x1 }) {
      const room = (way: number) => Math.floor((way > 0 ? x1 - s.x : s.x - x0) / step - r / step + 0.1) - (rocks[0] ?? 0);
      if (room(s.way) < Math.min(3, room(-s.way))) s.way = s.way > 0 ? -1 : 1;
      s.steps = Math.max(1, Math.min(gait.far(s, g.player.x), room(s.way)));
      return [
        [s.x, s.y],
        [s.x + s.way * (s.steps + (rocks[0] ?? 0)) * step, s.y],
      ];
    },

    setOff(s) {
      const { way } = s;
      s.clumps = [...new Array<number>(s.steps).fill(way), ...rocks.flatMap((n, i) => new Array<number>(n).fill(i % 2 ? -way : way))];
      s.gone = s.wait = 0;
      s.heading = headingOf(net, s.spin, way);
    },

    /** Heaves itself up on to an edge, and falls over it. */
    move(g, s) {
      const [long, lies] = gait.beat(s.gone, s.steps);
      const u = clamp((s.t - s.wait) / long);
      s.roll = net.shut * gait.heave(u);
      if (u < 1) return;
      land(net, s);
      s.pRoll = 0;
      [s.px, s.pz] = [s.x, s.z];
      s.sqV = 5 * heft;
      if (heft > 0.7) g.fx.shake(1.5 * heft, 0, 1);
      g.wind.push(s.x + s.way * 40, s.y, s.way * 260 * heft, -60 * heft, 120);
      audio.solids.tumble(s.x, heft);
      s.t = 0;
      s.wait = lies;
      const next = s.clumps[++s.gone];
      if (next) {
        s.heading = headingOf(net, s.spin, next);
        return;
      }
      s.way = s.way > 0 ? -1 : 1;
      go(s, "resting");
    },

    /** Already more than half way over? Then that is the side it comes down on. */
    struck(_, s) {
      if (s.roll > net.shut / 2) {
        const left = net.shut - s.roll;
        const { heading } = s;
        land(net, s);
        s.roll = left;
        s.heading = heading + Math.PI;
      }
      return "falling open";
    },
  };
}
