import { TAU, clamp } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import { L, R } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import type { King } from "./king";
import type { Ending, Stumble } from "./manners";

/**
 * How the king gets over an effort, which in the early fights is a performance of its own. Nearly every attack where he
 * comes at you ends in `recover`. Which stumble goes with which fight is in manners.ts.
 */

const DOWN = Math.PI / 2;

/**
 * What that cost him. He is anybody's until it is over: he can't hurt you, and he stays where he is. On his way
 * into something else he doesn't let it cost him anything.
 */
export function* recover(k: King, how: Ending): Script {
  if (k.mind.chaining) {
    yield* wait(0.1);
    return;
  }
  const { spent, stumbles } = k.manner;
  // Longer for anyone who has fallen a lot.
  const s = (spent * FIGHTS[k.fight].pace) / k.tempo;
  k.winded = true;
  yield* (stumbles[how] ? STUMBLES[stumbles[how]] : breath)(k, s);
  k.winded = false;
}

/** Getting it back: he rocks on whatever he landed on, less every fight, until there is nothing left to see but the eye. */
function* breath(k: King, s: number): Script {
  const mess = Math.max(k.manner.wobble, k.manner.lurch);
  k.face.look = { lid: 0.5 + 0.2 * mess, tilt: 0.2 * mess };
  for (let t = 0; t < s; t += DT) {
    steady(k, rock(t, 2.6 * mess));
    if (t > s * 0.6) k.face.look = null;
    yield;
  }
}

/** Flat on a side, more or less. When he has too many to lie on, he only stops. */
function steady(k: King, more: number): void {
  const { body } = k;
  if (k.manner.liesFlat) body.settleFlat();
  else body.steer = 0;
  body.steer! += more;
}

const rock = (t: number, much: number): number => Math.cos(t * 12) * much * Math.exp(-t * 3);

/** Wound up in his own thread at the far end of the swing. It has to unwind, and he has to go round with it. */
function* tangled(k: King, s: number): Script {
  const { body } = k;
  const way = Math.sign(k.x - 500) || 1;
  const [x, y] = [k.x, k.y];
  const much = Math.min(1, k.manner.spent);
  k.face.look = { lid: 0.46, pupil: 0.76, roll: 6.5 };
  for (let t = 0; t < s; t += DT) {
    const u = t / s;
    k.tangle = 1 - u * u;
    body.steer = way * 9 * much * Math.cos(u * 4.4);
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
  body.sizeV += 2;
  audio.bells.clonk(k.x);
  k.face.look = { lid: 0.62, pupil: 0.8, at: [-way * 0.2, 1] };
  k.drifting = true;
  yield* wait(0.3);
}

/** Flat on his face, with the point of him that was taped on gone into the floor. Three good tugs. */
function* planted(k: King, s: number): Script {
  const { body } = k;
  const nose = body.limbs[body.limbs.length - 1];
  const { y } = k;
  const into = (t: number) => {
    // Pulling: long and thin, a bit more every time, and back.
    const u = clamp((t / s - 0.3) / 0.7, 0, 1);
    const tug = u > 0 ? Math.max(0, Math.sin(u * 3 * TAU - 0.6)) * (0.5 + u * 0.5) : 0;
    // The rest of it is under the floor.
    nose.len = Math.min(nose.len, 0.34 + 0.3 * tug);
    nose.v = nose.bv = 0;
    body.stretchAxis = DOWN;
    body.stretchTo = tug * 0.3 - (u ? 0 : 0.2);
    k.vy = (y - 24 * tug - k.y) * 18;
    k.face.look = u ? { lid: tug > 0.15 ? 0.9 : 0.3, pupil: 0.8, at: [0.15, 1] } : { lid: 0.6, pupil: 0.62, at: [0, 1] };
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
  k.face.look = { lid: -0.05, pupil: 0.7 };
  body.stretchTo = null;
  body.stretch = 0.3;
  k.drifting = true;
  k.vy = -520;
  const up = Math.trunc(body.spin / TAU) * TAU;
  for (let t = 0; t < 0.42; t += DT) {
    body.turnTo(up, 0.42 - t);
    yield;
  }
}

/** Down in one piece, and then the heavy side of him goes on. */
function* toppled(k: King, s: number): Script {
  const { body } = k;
  const way = Math.sign(Math.cos(body.limbAngle(body.heavyLimb))) || 1;
  const over = body.flatAngle(body.spin + (way * Math.PI) / 2);
  const falls = s * 0.5;
  let down = false;
  for (let t = 0; t < s; t += DT) {
    if (t < s * 0.24) {
      // He has noticed.
      k.face.look = { lid: 0, pupil: 0.66, at: [way, 0.5] };
      body.steer = way * 1.1;
    } else if (t < falls) body.turnTo(over, falls - t);
    else {
      if (!down) {
        down = true;
        body.stretchAxis = DOWN;
        body.stretch = -0.2;
        k.g.fx.shake(4, 0, 1);
        audio.king.rumble(0.8);
      }
      k.face.look = t < s * 0.75 ? { lid: 0.95 } : { lid: 0.45, tilt: way * 0.25 };
      steady(k, rock(t - falls, 2));
    }
    yield;
  }
}

/** Into the wall, and stays on it a moment, like something that was thrown there. */
function* flattened(k: King, s: number): Script {
  const { x, y, body } = k;
  const away = x > (L + R) / 2 ? -1 : 1;
  k.face.dizzy = s * 0.9;
  for (let t = 0; t < s; t += DT) {
    const u = clamp((t / s - 0.35) / 0.65, 0, 1);
    body.stretchTo = -0.3 * (1 - u);
    k.vx = (x + away * 26 * u * u - k.x) * 12;
    k.vy = (y + 34 * u - k.y) * 12;
    body.steer = rock(t, 3) + away * u * 1.3;
    yield;
  }
}

/** It worked! He had no idea it would. This is the last time he laughs. */
function* delighted(k: King, s: number): Script {
  const { body } = k;
  k.face.awe = 0.22;
  yield* wait(0.2);
  k.face.gloat = s - 0.2;
  for (let t = 0.2; t < s; t += DT) {
    body.settleFlat(8);
    yield;
  }
}

/** His teeth are in the wall. They still want to turn. */
function* jammed(k: King, s: number): Script {
  const { x, y, g, body } = k;
  const away = x > (L + R) / 2 ? -1 : 1;
  k.face.look = { lid: 0.6, tilt: 0.3, pupil: 0.7, at: [-away, 0] };
  for (let t = 0; t < s; t += DT) {
    const u = t / s;
    const pull = Math.max(0, Math.sin(u * 13)) * u;
    body.stretchAxis = 0;
    body.stretchTo = 0.16 * pull;
    k.vx = (x + away * 10 * pull - k.x) * 16;
    k.vy = (y - k.y) * 16;
    body.steer = Math.sin(t * 46) * 3 * (1 - u * 0.6);
    if (Math.random() < 0.25) g.fx.burst(x - away * k.r * 0.8, y, 2, g.backdrop.theme.text, 300, away > 0 ? 0 : Math.PI, 0.9);
    yield;
  }
  k.face.look = null;
  body.stretchTo = null;
  k.vx = away * 420;
  body.sizeV += 2;
  body.steer = null;
  body.spinSpeed = away * 6;
  audio.bells.clonk(k.x);
}

const STUMBLES: Record<Stumble, (k: King, s: number) => Script> = { tangled, planted, toppled, flattened, delighted, jammed };
