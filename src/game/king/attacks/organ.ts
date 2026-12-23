import type { Script } from "@/engine/script";
import type { King } from "@/game/king/king";
import type { Attack } from "./attack";
import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import { wait } from "@/engine/script";
import { laneMid } from "@/game/tuning";
import { springOut } from "./common";

/**
 * His chords, spelled as lanes: three of the eight notes you are playing, always. What you dodge is
 * what you hear. No two neighbours share a note, so a lane that has just sounded is always the next
 * safe place to stand.
 */
const TRIADS = [
  [0, 2, 4],
  [3, 5, 7],
  [1, 4, 6],
  [0, 3, 5],
  [2, 4, 6],
  [1, 3, 5],
] as const;

/** He goes to the loft and plays: triads, one on each beat, each heard as it is seen. */
function* organ(k: King, chords: number, beat: number): Script {
  const { body } = k;
  k.toX = 500;
  k.toY = 200;
  yield* wait(0.45 / k.tempo);
  const from = Math.floor(k.g.dice.roll() * TRIADS.length);
  const step = beat / k.tempo;
  const { flair } = k.manner;
  for (let i = 0; i < chords; i++) {
    const lanes = TRIADS[(from + i) % TRIADS.length];
    for (const lane of lanes) k.pipes.push({ lane, t: 0, warn: step, fire: 0.3 });
    audio.king.warn(lanes[0]);
    // He conducts: up on the breath, down on the beat, leaning toward the chord.
    body.sizeTo = 1 - 0.12 * flair;
    body.limbsTo = 1 - 0.28 * flair;
    k.toY = 200 - 32 * flair;
    k.toX = 500 + (laneMid(lanes[1]) - 500) * 0.16 * flair;
    if (flair > 1) yield* hunt(k, lanes, step);
    else {
      k.face.look = { ...k.manner.plan, at: [(laneMid(lanes[1]) - k.x) / 500, 0.8] };
      yield* wait(step);
    }
    springOut(k);
    k.vy = 420 * flair;
    k.toY = 200;
    body.stretchAxis = Math.PI / 2;
    body.stretch = -0.2 * flair;
    // Was that him?
    if (flair > 1) k.face.awe = i ? 0.1 : 0.3;
    k.g.fx.shake(6, 0, 1);
    for (const lane of lanes) k.g.instruments.quake(laneMid(lane), 0.4);
    audio.king.fireLanes(lanes);
    yield* wait(0.12);
  }
  k.face.look = null;
  if (flair > 1) k.face.gloat = 0.7;
  yield* wait(0.3);
}

/** Which one was it? He goes along the keys with his eye, and his whole body after it, and finds each just in time. */
function* hunt(k: King, lanes: readonly number[], s: number): Script {
  const { body } = k;
  for (let t = 0; t < s; t += DT) {
    const i = Math.min(2, Math.floor((t / s) * 3));
    const x = laneMid(lanes[[2, 0, 1][i]]);
    k.face.look = { lid: 0.24, pupil: 0.8, at: [(x - k.x) / 300, 0.9] };
    k.toX = 500 + (x - 500) * 0.22;
    body.spinSpeed += Math.sign(x - k.x) * 9 * DT;
    yield;
  }
}

/** Chords, played as lanes: four slow ones, or three on a longer beat. */
export const ORGAN = [
  { name: "organ", run: (k) => organ(k, 4, 0.78) },
  { name: "chorale", run: (k) => organ(k, 3, 0.86) },
] as const satisfies readonly Attack[];
