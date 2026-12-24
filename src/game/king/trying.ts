import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { over, toward } from "./acting";
import type { Oddment } from "./benches";
import type { Workshop } from "./workshop";

/**
 * On the way up: what he goes through with each of the things he tries on. He picks something up, and has hopes of
 * it, and then he sees himself. No two benches are the same, and he is a little surer of himself at each of them.
 */

/** Something he has got hold of. Where it is goes by him, with `x` towards the bench, and it is always a moment behind. */
export interface Held {
  readonly what: Oddment;
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  /** Where he is holding it, or trying to. */
  to: Hold;
  grip: number;
  /** Taped on him, and how far it has slipped from where he put it. */
  on: boolean;
  slip: number;
  /** Behind his back; and where it was before that. */
  hidden: boolean;
  was?: Hold;
}
type Hold = readonly [x: number, y: number, a: number];

const UP = -Math.PI / 2;
/** On the plank with the others; up where he can see it; held against him; and where nobody will look. */
const PILE: Hold = [104, 54, UP];
const OUT: Hold = [106, -36, UP];
const NEAR: Hold = [84, -26, -0.9];
const HIDDEN: Hold = [-46, 26, 2.5];
/** Which way out from him it goes on. */
const FITS = -0.5;

/** How it leaves him: over his shoulder; hurled; or only let go of. */
export type Parting = "over" | "hurled" | "dropped";

/** What he is holding, a tick later. `lean` is his, `r` how large he is. */
export function carry(h: Held, lean: number, r: number, dt: number): void {
  const a = FITS + lean;
  const [x, y, to] = h.on ? [Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, a + h.slip] : h.to;
  const w = h.on ? 30 : h.grip;
  h.vx += ((x - h.x) * w * w - h.vx * 1.5 * w) * dt;
  h.vy += ((y - h.y) * w * w - h.vy * 1.5 * w) * dt;
  // It swings on its tape, and turns in his hand.
  h.va += ((to - h.a) * 190 - h.va * 13) * dt;
  h.x += h.vx * dt;
  h.y += h.vy * dt;
  h.a += h.va * dt;
}

// --- the things his hands do --------------------------------------------------------------------------------------

/** Up off the plank, this quickly. */
function* pick(s: Workshop, t = 0.4): Script {
  const { pose } = s;
  pose.rest();
  pose.look("curious", toward(s.way * 0.8, 0.8));
  pose.lean = 0.07;
  pose.tall = -0.05;
  yield* wait(t * 0.4);
  s.held = {
    what: s.next(),
    x: PILE[0],
    y: PILE[1],
    a: PILE[2],
    vx: 0,
    vy: 0,
    va: 0,
    to: OUT,
    grip: 13,
    on: false,
    slip: 0,
    hidden: false,
  };
  pose.sight = s.atHeld;
  pose.lean = pose.tall = 0;
  yield* wait(t);
}

const hold = (s: Workshop, to: Hold, grip = 13): void => {
  if (s.held) Object.assign(s.held, { to, grip, on: false, hidden: false });
};

/** And on. */
function* fix(s: Workshop, hard: number): Script {
  hold(s, [118, -48, -0.8], 20);
  s.pose.lean = -0.05;
  yield* wait(0.1);
  if (s.held) s.held.on = true;
  s.pose.lean = 0;
  s.pose.start(-s.way * 50 * hard, 0, 2.2 * hard);
  s.say((x) => audio.workshop.slap(x, 0.6 * hard));
}

/** Behind his back with it, or out again. */
export function hide(h: Held | null, away: boolean): void {
  if (!h || h.on || h.hidden === away) return;
  [h.to, h.was] = [away ? HIDDEN : (h.was ?? OUT), h.to];
  h.hidden = away;
}

function rip(s: Workshop, how: Parting): void {
  s.pose.start(0, 0, -1.4);
  s.say(audio.workshop.tape);
  s.part(how);
}

const slips = (s: Workshop, to: number, t: number): Script =>
  over(t, (u) => {
    if (s.held) s.held.slip = to * u * u;
  });

// --- and what goes with them --------------------------------------------------------------------------------------

type Go = (s: Workshop) => Script;

/** He has no idea. He turns it over, and it won't stay on, and he hopes you didn't see that. */
function* unsure(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.42);
  hold(s, [100, -40, UP + 0.75]);
  pose.lean = 0.08;
  yield* wait(0.32);
  hold(s, [100, -40, UP - 0.75]);
  pose.lean = -0.1;
  yield* wait(0.36);
  hold(s, NEAR);
  pose.lean = 0;
  yield* wait(0.16);
  yield* fix(s, 0.5);
  // Don't anybody breathe.
  pose.look("careful", s.atHeld);
  pose.big = 0.95;
  yield* wait(0.34);
  yield* slips(s, 1.5, 0.42);
  pose.look("alarmed", s.atHeld);
  yield* wait(0.2);
  pose.sight = null;
  yield* wait(0.38);
  if (s.held) Object.assign(s.held, { on: false, to: HIDDEN, grip: 22, hidden: true });
  s.say(audio.workshop.tape);
  pose.lean = -0.13;
  pose.look("innocent", [s.way * 0.25, -1]);
  yield* wait(0.75);
  s.part("dropped");
  pose.lean = 0;
  yield* wait(0.35);
}

/** Now that is more like it. Isn't it? */
function* vain(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.3);
  yield* fix(s, 1);
  pose.tall = 0.17;
  pose.perk = 1.1;
  pose.lean = -0.15;
  pose.look("smug");
  yield* wait(0.85);
  pose.sight = s.atHeld;
  yield* wait(0.26);
  pose.look("careful");
  yield* wait(0.3);
  // He has seen it.
  pose.look("doubting", s.atHeld);
  pose.tall = -0.06;
  pose.perk = 0.9;
  pose.lean = 0.05;
  yield* wait(0.4);
  rip(s, "over");
  pose.look("cross", s.atPile);
  yield* wait(0.45);
}

/** This one? No. */
function* nope(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.38);
  yield* wait(0.12);
  pose.look("easy");
  yield* wait(0.3);
  pose.look("smug", s.atHeld);
  yield* wait(0.22);
  pose.lean = 0.1;
  // He doesn't trouble to watch it go.
  s.part("over");
  pose.sight = s.atPile;
  yield* wait(0.4);
}

/** It won't stay up, and he takes it personally. */
function* cross(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.26);
  yield* fix(s, 1);
  pose.look("smug");
  yield* wait(0.24);
  yield* slips(s, 1.5, 0.16);
  pose.look("doubting", s.atHeld);
  yield* wait(0.26);
  if (s.held) s.held.slip = 0;
  s.pose.start(0, 0, 1.6);
  s.say((x) => audio.workshop.slap(x, 0.6));
  yield* wait(0.3);
  yield* slips(s, 1.7, 0.14);
  pose.look("cross", s.atHeld);
  pose.tall = -0.1;
  yield* wait(0.42);
  // Back,
  s.say(audio.workshop.tape);
  hold(s, [66, -92, -2.4], 20);
  pose.lean = 0.24;
  pose.tall = 0.08;
  pose.x = 8;
  yield* wait(0.24);
  // and away.
  s.part("hurled");
  pose.lean = -0.26;
  pose.grip = 16;
  pose.x = -8;
  pose.start(-s.way * 120, 0, 1.6);
  pose.sight = [-s.way, 0.2];
  yield* wait(0.45);
  // That's better.
  pose.grip = 6;
  pose.lean = pose.x = 0;
  pose.tall = 0.09;
  yield* wait(0.28);
  pose.look("sorry", s.atPile);
  pose.tall = -0.09;
  yield* wait(0.45);
}

/** It nearly gets away from him. He meant to do that. */
function* fumble(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.22);
  for (const [vy, va] of [
    [-420, 9],
    [-300, -11],
  ]) {
    if (s.held) Object.assign(s.held, { grip: 7, vy, va, to: [100, 6, UP] });
    pose.look("alarmed", s.atHeld);
    pose.start(s.way * 40, 0, 0.8);
    yield* wait(0.3);
    pose.lean = vy < -400 ? 0.12 : -0.08;
  }
  hold(s, NEAR, 24);
  pose.start(0, 0, -1.4);
  yield* wait(0.2);
  pose.look("careful");
  pose.lean = 0;
  yield* wait(0.36);
  yield* fix(s, 0.8);
  pose.look("smug", [-s.way * 0.5, -0.8]);
  pose.tall = 0.12;
  yield* wait(0.5);
  pose.look("doubting", s.atHeld);
  yield* wait(0.4);
  rip(s, "over");
  yield* wait(0.35);
}

/** He would have liked this one, once. It isn't enough like a point. */
function* fond(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.4);
  hold(s, [88, -20, UP + 0.3], 8);
  pose.look("sorry", s.atHeld);
  pose.lean = 0.12;
  pose.grip = 5;
  yield* wait(0.75);
  yield* fix(s, 0.45);
  pose.look("easy");
  yield* wait(0.55);
  pose.look("careful", s.atHeld);
  yield* wait(0.3);
  s.say(audio.workshop.tape);
  hold(s, [100, -4, UP + 0.5], 7);
  pose.tall = -0.08;
  pose.perk = 0.88;
  pose.look("sorry", s.atHeld);
  yield* wait(0.45);
  s.part("dropped");
  pose.sight = [-s.way * 0.7, 1];
  pose.big = 0.94;
  yield* wait(0.75);
  pose.big = 1;
}

/** He holds his breath, and it stays on. */
function* holds(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.36);
  yield* wait(0.14);
  yield* fix(s, 1);
  s.keep();
  pose.look("bracing");
  pose.big = 0.86;
  pose.lean = -0.14;
  yield* wait(0.36);
  pose.look("squinting", s.atNew);
  yield* wait(0.3);
  pose.look("thrilled", s.atNew);
  pose.big = 1;
  pose.lean = 0;
  pose.start(0, -210, 3);
  yield* wait(0.36);
  s.say(audio.workshop.tape);
  pose.start(0, 0, -1);
  yield* wait(0.3);
  s.say(audio.workshop.tape);
  pose.start(0, 0, -1);
  pose.sight = null;
  pose.perk = 1.12;
  yield* wait(0.45);
  s.laugh(0.6);
  yield* wait(0.6);
}

/** Of course it stays on. */
function* suits(s: Workshop): Script {
  const { pose } = s;
  yield* pick(s, 0.26);
  // He needn't even look.
  pose.look("smug");
  yield* wait(0.14);
  yield* fix(s, 1);
  s.keep();
  s.say(audio.workshop.tape);
  pose.tall = 0.18;
  pose.perk = 1.12;
  pose.lean = -0.16;
  yield* wait(0.7);
  pose.lean = 0.16;
  yield* wait(0.5);
  pose.sight = s.atNew;
  yield* wait(0.3);
}

/** Once it is on he can't leave it alone: a good look at it, a good look at you, and every so often is it still there? */
function* admire(s: Workshop): Script {
  const { pose } = s;
  pose.rest();
  if (s.whim() < 0.35 + 0.4 * s.nerve) {
    const side = s.whim() < 0.5 ? -1 : 1;
    pose.look("thrilled", s.atNew);
    pose.lean = 0.12 * side;
    yield* wait(0.6);
    pose.look("smug");
    pose.tall = 0.13;
    pose.perk = 1.1;
    pose.lean = -0.12 * side;
    yield* wait(0.8);
    return;
  }
  pose.look("careful", s.atNew);
  yield* wait(0.35);
  pose.look("alarmed", s.atNew);
  pose.start(0, 0, -1);
  yield* wait(0.3);
  s.say((x) => audio.workshop.slap(x, 0.4));
  pose.start(0, 0, 1.6);
  s.prod();
  yield* wait(0.3);
  // No. It's all right.
  pose.look("easy", s.atNew);
  pose.tall = -0.06;
  yield* wait(0.6);
}

/** Which of them, at which bench; and when he has been through those, anything. */
const GOES: readonly (readonly Go[])[] = [
  [unsure, nope, fumble],
  [vain, cross, nope],
  [holds],
  [fond, nope, vain],
  [cross, fumble, vain],
  [suits],
  [vain, nope, fond, cross],
];
const ANY: readonly Go[] = [vain, nope, cross, fumble, fond, unsure];

/** For as long as he is at it. `again` is when he has been here before and got what he wanted. */
export function* tryOn(s: Workshop, at: number, keeps: boolean, again: boolean): Script {
  if (!again) for (const go of GOES[at]) yield* go(s);
  for (let last: Go | null = null; ; ) {
    if (keeps) {
      yield* admire(s);
      continue;
    }
    const others = ANY.filter((q) => q !== last);
    last = others[Math.floor(s.whim() * others.length)];
    yield* last(s);
  }
}
