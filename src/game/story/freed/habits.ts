import { TAU, clamp } from "@/engine/math";
import type { MinionKind } from "@/game/court/minions/minions";
import type { Game } from "@/game/game";
import type { Little } from "./little";

/**
 * They all look alike once they are flat, so what tells them apart is what is left of what they were: how each gets
 * through the air, how it sits, and how it is pleased. None of it changes where one goes or when it gets there.
 */
interface Habit {
  /** How far over it is, in the air: `u` of the way there, going this way, and whether it is high enough to show off. */
  fly(u: number, way: number, high: boolean): number;
  /** Sitting: how far over, and how flat. */
  sit(g: Game, k: Little): { lean: number; low: number };
  /** One jump for joy, `u` of the way through it: how high, and how far round. */
  joy(u: number): [up: number, turn: number];
  /** How flat it lies when there is something loud. */
  duck: number;
}

const arc = (u: number): number => Math.sin(u * Math.PI);
/** What anybody does who can't resist: head over heels, this many times. */
const over =
  (times: number): Habit["fly"] =>
  (u, way, high) =>
    way * (high ? times * TAU * u ** 1.4 : 0.16 * arc(u));

const HABITS: Record<MinionKind, Habit> = {
  // Squat, and breathing. It goes up nearly twice as high as anybody, the right way up.
  frog: {
    fly: (u, way) => way * 0.22 * arc(u),
    sit: (_, k) => ({ lean: 0, low: 0.13 + Math.sin(k.t * 2.6) * 0.05 }),
    joy: (u) => [arc(u) * 36, 0],
    duck: 0.5,
  },
  // Nose up and then nose down. It leans the way you go, and waggles its wings, which it hasn't got.
  dart: {
    fly: (u, way) => -way * 0.6 * Math.cos(u * Math.PI) * clamp(Math.min(u, 1 - u) * 7),
    sit: ({ player: p }, k) => ({ lean: clamp((p.x - k.x) / 260, -1, 1) * 0.2, low: 0 }),
    joy: (u) => [arc(u) * 18, Math.sin(u * TAU) * 0.42],
    duck: 0.42,
  },
  // Round and round, whatever it is doing.
  pinwheel: {
    fly: over(2),
    sit: (_, k) => ({ lean: Math.sin(k.t * 1.25) * 0.16, low: 0 }),
    joy: (u) => [arc(u) * 20, TAU * u * u * (3 - 2 * u)],
    duck: 0.42,
  },
  // Very upright, and shuffles from foot to foot. It flutters, and it won't get right down for anybody.
  crane: {
    fly: over(1),
    sit(_, k) {
      const step = Math.floor(k.t / 0.55) % 6;
      return { lean: step === 1 ? -0.13 : step === 3 ? 0.13 : 0, low: -0.13 };
    },
    joy: (u) => [Math.abs(Math.sin(u * 3 * Math.PI)) * 9 + arc(u) * 5, 0],
    duck: 0.24,
  },
  // All the same way at the same time, as if they still had hold of each other.
  dolls: {
    fly: over(1),
    sit: (g) => ({ lean: Math.sin(g.time * 2.4) * 0.15, low: 0 }),
    joy: (u) => [arc(u) * 20, 0],
    duck: 0.42,
  },
};

export const habitOf = (k: Little): Habit => HABITS[k.kind];

/** How it holds itself, this far through a leap. Walking home they are all in step with nobody, and none of this. */
export function carry(k: Little): void {
  const l = k.leap;
  if (l && k.doing !== "walking") k.a = habitOf(k).fly(l.t, Math.sign(l.tx - l.x), l.up > 60);
}
