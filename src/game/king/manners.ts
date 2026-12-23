import { TAU, clamp } from "@/engine/math";
import type { King, Look } from "./king";
import { audio } from "@/audio/audio";
import type { Move } from "@/game/world/fights";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { L, R } from "@/game/tuning";

/**
 * How he goes about it. What he does to you is in moves.ts, and hardly changes; this is how well he does it, and
 * what it costs him, from the first fight, where every effort ends in a muddle, to the last, where he only stops.
 */
export interface Manner {
  /** Seconds he is good for nothing after an effort. Longer for anyone who keeps falling. */
  spent: number;
  /** Seconds he then drifts about within reach. */
  rest: number;
  /** How much he fidgets while he is winding up, and how far his heavy side pulls him round. */
  wobble: number;
  lurch: number;
  /** Winding up, he keeps perfectly still until it has clicked. */
  still: boolean;
  /** How far a knock moves him. */
  flinch: number;
  /** His face, with nothing on his mind, and with you on it. */
  idle: Look;
  plan: Look;
  /** Moves he goes straight on from, into another. */
  flows: Partial<Record<Move, Move>>;
}

export const MANNERS: readonly Manner[] = [
  // He has seen this done.
  {
    spent: 1.2,
    rest: 2,
    wobble: 1,
    lurch: 0,
    still: false,
    flinch: 1.6,
    idle: { lid: 0.06, pupil: 1.06 },
    plan: { lid: 0.42, tilt: 0.12, pupil: 0.8 },
    flows: {},
  },
  // More of him on one side than on the other.
  {
    spent: 1.1,
    rest: 1.3,
    wobble: 0.5,
    lurch: 1,
    still: false,
    flinch: 1.35,
    idle: { lid: 0.1 },
    plan: { lid: 0.3, tilt: 0.2, pupil: 0.84 },
    flows: {},
  },
  // It is beginning to work.
  {
    spent: 0.95,
    rest: 1.45,
    wobble: 0.2,
    lurch: 0.35,
    still: false,
    flinch: 1.1,
    idle: { lid: 0.14 },
    plan: { lid: 0.34, tilt: 0.34, pupil: 0.86 },
    flows: {},
  },
  // He wants it now.
  {
    spent: 0.8,
    rest: 1.15,
    wobble: 0,
    lurch: 0,
    still: false,
    flinch: 1,
    idle: { lid: 0.2, tilt: 0.12 },
    plan: { lid: 0.38, tilt: 0.42, pupil: 0.74 },
    flows: {},
  },
  // And doesn't enjoy it.
  {
    spent: 0.65,
    rest: 1.5,
    wobble: 0,
    lurch: 0,
    still: false,
    flinch: 0.85,
    idle: { lid: 0.32, pupil: 0.9 },
    plan: { lid: 0.44, tilt: 0.1, pupil: 0.8 },
    flows: {},
  },
  {
    spent: 0.5,
    rest: 1.8,
    wobble: 0,
    lurch: 0,
    still: true,
    flinch: 0.75,
    idle: { lid: 0.36, pupil: 0.86 },
    plan: { lid: 0.36, tilt: 0, pupil: 0.7 },
    flows: { skip: "swing", swing: "lunge" },
  },
];

const DOWN = Math.PI / 2;

/** What shows of the state he is in while he winds up. `u` is how far through it he is. */
export function fidget(k: King, u: number, locked: boolean): void {
  const { wobble, lurch, still } = k.manner;
  if (still && !locked) {
    k.stTo = k.spinV = 0;
    k.limbTo = 1;
  }
  k.spin += Math.cos(k.g.time * 13) * 2.4 * wobble * (0.4 + u) * DT;
  // Whatever is heaviest would like to be at the bottom.
  k.spin += Math.sin(DOWN - k.angle(k.heavy)) * 1.5 * lurch * u * DT;
}

/** How an effort came to an end. */
export type Ending = "swung" | "fell" | "bounced" | "rolled" | "struck" | "stopped" | "sawed";

/** The one thing each fight is remembered for getting wrong. Everything else is only getting his breath back. */
const ENDINGS: readonly Partial<Record<Ending, (k: King, s: number) => Script>>[] = [
  { swung: tangled, fell: planted },
  { bounced: toppled, struck: flattened },
  { swung: tangled, rolled: delighted },
  { sawed: jammed, rolled: jammed },
  {},
  {},
];

/**
 * What that cost him. He is anybody's until it is over: he can't hurt you, and he stays where he is. On his way
 * into something else he doesn't let it cost him anything.
 */
export function* recover(k: King, how: Ending): Script {
  if (k.flowing) {
    yield* wait(0.1);
    return;
  }
  const s = k.manner.spent * k.slower;
  k.spent = true;
  yield* (ENDINGS[k.fight][how] ?? breath)(k, s);
  k.spent = false;
}

/** Getting it back: he rocks on whatever he landed on, less every fight, until there is nothing left to see but the eye. */
function* breath(k: King, s: number): Script {
  const mess = Math.max(k.manner.wobble, k.manner.lurch);
  k.look = { lid: 0.5 + 0.2 * mess, tilt: 0.2 * mess };
  for (let t = 0; t < s; t += DT) {
    steady(k, rock(t, 2.6 * mess));
    if (t > s * 0.6) k.look = null;
    yield;
  }
}

/** Flat on a side, more or less. When he has too many to lie on, he only stops. */
function steady(k: King, more: number): void {
  if (k.fight < 3) k.square();
  else k.steer = 0;
  k.steer! += more;
}

const rock = (t: number, much: number): number => Math.cos(t * 12) * much * Math.exp(-t * 3);

/** Wound up in his own thread at the far end of the swing. It has to unwind, and he has to go round with it. */
function* tangled(k: King, s: number): Script {
  const way = Math.sign(k.x - 500) || 1;
  const [x, y] = [k.x, k.y];
  const much = Math.min(1, k.manner.spent);
  k.look = { lid: 0.46, pupil: 0.76, roll: 6.5 };
  for (let t = 0; t < s; t += DT) {
    const u = t / s;
    k.tangle = 1 - u * u;
    k.steer = way * 9 * much * Math.cos(u * 4.4);
    // Gone slack: he slides back towards the middle, and out, and it does his stomach no good.
    const sag = Math.sin(t * 5) * Math.exp(-t * 1.6);
    k.vx = (x - way * 34 * sag - k.x) * 9;
    k.vy = (y + 16 * Math.abs(sag) - k.y) * 9;
    yield;
  }
  k.tangle = 0;
  k.thread = null;
  k.vx = 0;
  k.vy = 260;
  k.sv += 2;
  audio.bells.clonk(k.x);
  k.look = { lid: 0.62, pupil: 0.8, at: [-way * 0.2, 1] };
  k.free = true;
  yield* wait(0.3);
}

/** Flat on his face, with the point of him that was taped on gone into the floor. Three good tugs. */
function* planted(k: King, s: number): Script {
  const nose = k.limbs[k.limbs.length - 1];
  const { y } = k;
  const into = (t: number) => {
    // Pulling: long and thin, a bit more every time, and back.
    const u = clamp((t / s - 0.3) / 0.7, 0, 1);
    const tug = u > 0 ? Math.max(0, Math.sin(u * 3 * TAU - 0.6)) * (0.5 + u * 0.5) : 0;
    // The rest of it is under the floor.
    nose.len = Math.min(nose.len, 0.34 + 0.3 * tug);
    nose.v = nose.bv = 0;
    k.axis = DOWN;
    k.stTo = tug * 0.3 - (u ? 0 : 0.2);
    k.vy = (y - 24 * tug - k.y) * 18;
    k.look = u ? { lid: tug > 0.15 ? 0.9 : 0.3, pupil: 0.8, at: [0.15, 1] } : { lid: 0.6, pupil: 0.62, at: [0, 1] };
    steady(k, Math.sin(t * 40) * tug * 1.6);
  };
  for (let t = 0; t < s; t += DT) {
    into(t);
    yield;
  }
  // Out it comes, and over he goes with it.
  nose.v = 17;
  audio.bells.clonk(k.x);
  if (k.g.arena.groundAt(k.x) !== null) k.g.dust(k.x, y + k.r * 0.72, 8);
  k.look = { lid: -0.05, pupil: 0.7 };
  k.stTo = null;
  k.st = 0.3;
  k.free = true;
  k.vy = -520;
  const up = Math.trunc(k.spin / TAU) * TAU;
  for (let t = 0; t < 0.42; t += DT) {
    k.bring(up, 0.42 - t);
    yield;
  }
}

/** Down in one piece, and then the heavy side of him goes on. */
function* toppled(k: King, s: number): Script {
  const way = Math.sign(Math.cos(k.angle(k.heavy))) || 1;
  const over = k.flat(k.spin + (way * Math.PI) / 2);
  const falls = s * 0.5;
  let down = false;
  for (let t = 0; t < s; t += DT) {
    if (t < s * 0.24) {
      // He has noticed.
      k.look = { lid: 0, pupil: 0.66, at: [way, 0.5] };
      k.steer = way * 1.1;
    } else if (t < falls) k.bring(over, falls - t);
    else {
      if (!down) {
        down = true;
        k.axis = DOWN;
        k.st = -0.2;
        k.g.fx.shake(4, 0, 1);
        audio.king.rumble(0.8);
      }
      k.look = t < s * 0.75 ? { lid: 0.95 } : { lid: 0.45, tilt: way * 0.25 };
      steady(k, rock(t - falls, 2));
    }
    yield;
  }
}

/** Into the wall, and stays on it a moment, like something that was thrown there. */
function* flattened(k: King, s: number): Script {
  const { x, y } = k;
  const away = x > (L + R) / 2 ? -1 : 1;
  k.dizzy = s * 0.9;
  for (let t = 0; t < s; t += DT) {
    const u = clamp((t / s - 0.35) / 0.65, 0, 1);
    k.stTo = -0.3 * (1 - u);
    k.vx = (x + away * 26 * u * u - k.x) * 12;
    k.vy = (y + 34 * u - k.y) * 12;
    k.steer = rock(t, 3) + away * u * 1.3;
    yield;
  }
}

/** It worked! He had no idea it would. This is the last time he laughs. */
function* delighted(k: King, s: number): Script {
  k.awe = 0.22;
  yield* wait(0.2);
  k.gloat = s - 0.2;
  for (let t = 0.2; t < s; t += DT) {
    k.square(8);
    yield;
  }
}

/** His teeth are in the wall. They still want to turn. */
function* jammed(k: King, s: number): Script {
  const { x, y, g } = k;
  const away = x > (L + R) / 2 ? -1 : 1;
  k.look = { lid: 0.6, tilt: 0.3, pupil: 0.7, at: [-away, 0] };
  for (let t = 0; t < s; t += DT) {
    const u = t / s;
    const pull = Math.max(0, Math.sin(u * 13)) * u;
    k.axis = 0;
    k.stTo = 0.16 * pull;
    k.vx = (x + away * 10 * pull - k.x) * 16;
    k.vy = (y - k.y) * 16;
    k.steer = Math.sin(t * 46) * 3 * (1 - u * 0.6);
    if (Math.random() < 0.25) g.fx.burst(x - away * k.r * 0.8, y, 2, g.backdrop.theme.text, 300, away > 0 ? 0 : Math.PI, 0.9);
    yield;
  }
  k.look = null;
  k.stTo = null;
  k.vx = away * 420;
  k.sv += 2;
  k.steer = null;
  k.spinV = away * 6;
  audio.bells.clonk(k.x);
}
