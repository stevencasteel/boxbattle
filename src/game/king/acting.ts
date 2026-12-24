import { turnTo } from "@/engine/math";
import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { At } from "@/game/world/wards";
import type { Look } from "./face";
import type { King } from "./king";

/**
 * How he holds himself between fights, when there is nobody to frighten and he can be seen to think. What he goes
 * through at each bench is in trying.ts and grinding.ts, and what he makes of you in noticing.ts; they say how he
 * should be, a beat at a time, and this gets him there. All of it goes on to the springs he already has.
 */

/** The faces he has when he thinks nobody is looking. A brow that comes down in front is cross, and behind is sorry. */
export const LOOKS = {
  easy: { lid: 0.14 },
  curious: { lid: 0, pupil: 1.16 },
  doubting: { lid: 0.42, tilt: 0.16, pupil: 0.78 },
  cross: { lid: 0.46, tilt: 0.42, pupil: 0.74 },
  sorry: { lid: 0.4, tilt: -0.34, pupil: 1 },
  alarmed: { lid: -0.15, pupil: 0.52 },
  thrilled: { lid: -0.15, pupil: 1.24 },
  smug: { lid: 0.54, pupil: 0.92 },
  bracing: { lid: 0.95 },
  /** Through one eye, if you have only the one. */
  squinting: { lid: 0.56, pupil: 0.72 },
  careful: { lid: 0.32, pupil: 0.86 },
  innocent: { lid: 0.08, pupil: 0.9 },
} as const satisfies Record<string, Look>;
export type Feels = keyof typeof LOOKS;

/** Something to look at: a way to look in, or a thing that may be moving. Nothing at all is you. */
export type Sight = At | (() => At) | null;

export class Pose {
  /** Off the upright, or off whichever way round he was, and how firmly he goes to it. */
  lean = 0;
  grip = 9;
  /** Which way round he is when he isn't leaning; null has him upright. */
  round: number | null = null;
  /** Standing up tall, or drawn down small. */
  tall = 0;
  big = 1;
  /** How far out all of his points are. */
  perk = 1;
  /** Away from where he stands at the bench; `x` is towards his tools. */
  x = 0;
  y = 0;
  feels: Feels = "easy";
  sight: Sight = null;

  constructor(private readonly k: King) {}

  /** Nothing on his mind. */
  rest(): void {
    this.lean = this.tall = this.x = this.y = 0;
    this.big = this.perk = 1;
    this.round = null;
    this.grip = 9;
    this.feels = "easy";
    this.sight = null;
  }

  /** Feel this, and look at that. */
  look(feels: Feels, sight: Sight = null): void {
    this.feels = feels;
    this.sight = sight;
  }

  /** The state of him now, to be put back afterwards. */
  save(): () => void {
    const { lean, grip, round, tall, big, perk, x, y, feels, sight } = this;
    return () => Object.assign(this, { lean, grip, round, tall, big, perk, x, y, feels, sight });
  }

  /** All of a sudden: thrown this far, and drawn in (less than nothing) or let out. */
  start(vx: number, vy: number, size = 0): void {
    this.k.vx += vx;
    this.k.vy += vy;
    this.k.body.sizeV += size;
  }

  /** `way` is which side of him his tools are; `turning` leaves how he turns to somebody else. */
  apply(way: number, turning: boolean, size: number): void {
    const { body } = this.k;
    this.wear();
    body.sizeTo = size * this.big;
    body.limbsTo = this.perk;
    body.stretchAxis = Math.PI / 2;
    body.stretchTo = this.tall;
    if (turning) body.steer = null;
    else body.steer = turnTo(body.spin, (this.round ?? 0) + this.lean * way) * this.grip;
  }

  /** Only his face, which he takes with him. */
  wear(): void {
    const { face, x, y } = this.k;
    const { sight } = this;
    const at = typeof sight === "function" ? sight() : sight;
    const { player: p } = this.k.g;
    const look: Look = LOOKS[this.feels];
    const front = Math.sign(at ? at[0] : p.x - x) || 1;
    // Never quite level with you: he is higher up, and would like it noticed.
    face.look = { ...look, tilt: (look.tilt ?? 0) * front, at: at ?? toward(p.x - x, p.y - y) };
  }
}

export const toward = (x: number, y: number): At => {
  const d = Math.hypot(x, y) || 1;
  return [x / d, y / d];
};

/** For this long, `each` tick of it, from 0 to 1. */
export function* over(s: number, each: (u: number) => void): Script {
  for (let t = 0; t < s; t += DT) {
    each(t / s);
    yield;
  }
  each(1);
}
