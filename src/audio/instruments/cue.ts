/**
 * What every instrument is handed when it is asked to play, and the count of how many are playing.
 * A telephone can only do so many things at once, so whoever plays signs in here first.
 */
import type { Mixer } from "../mixer";

/** When and where. Every instrument's own `at` is in seconds after `now`. */
export interface Cue {
  mixer: Mixer;
  now: number;
  /** Where the sound goes. */
  out: AudioNode;
  /** Where it goes if it comes from a string. */
  strings: AudioNode;
  /** The way into the stone hall, which is turned down along with whoever is playing. */
  hall: AudioNode;
}

/** As many sounds as there may be at one time. Inside the box both sides of the page are being played, so there it is more. */
const MOST = { one: 29, both: 52 };
let most = MOST.one;

/** Whether what comes next has two sides to it. */
export const seatBoth = (both: boolean): void => {
  most = both ? MOST.both : MOST.one;
};

interface Sounding {
  at: number;
  until: number;
  /** How loud it was to start with, and how to stop it short. Only strings and voices can be. */
  level: number;
  cut?: (t: number) => void;
}

let sounding: Sounding[] = [];
/** Long notes that somebody in the band is still holding. */
let held: { gain: AudioParam; until: number }[] = [];

/** Something is going to be heard from `at` until `until`, on the context's clock. */
export function signIn(mixer: Mixer, at: number, until: number, level = 0, cut?: (t: number) => void): void {
  makeRoom(mixer, 1);
  sounding.push({ at, until, level, cut });
}

/** See that there is space for `n` more. If there isn't, whatever has died away the most is stopped: nobody will miss it. */
export function makeRoom(mixer: Mixer, n: number): void {
  const t = mixer.ctx.currentTime;
  sounding = sounding.filter((v) => v.until > t);
  const left = (v: Sounding) => v.level * Math.exp(-2.5 * Math.max(0, t - v.at));
  while (sounding.length > most - n) {
    let quietest: Sounding | null = null;
    for (const v of sounding) if (v.cut && v.at < t && (!quietest || left(v) < left(quietest))) quietest = v;
    if (!quietest) break;
    quietest.cut!(t);
    sounding.splice(sounding.indexOf(quietest), 1);
  }
}

/** A way to stop it in a fiftieth of a second, which is quick, but isn't a click. */
export const damper = (gain: AudioParam, source: AudioScheduledSourceNode) => (t: number) => {
  gain.cancelScheduledValues(t);
  gain.setTargetAtTime(0, t, 0.008);
  source.stop(t + 0.045);
};

/** A long note, until `until`, that may have to be let go of early. */
export function hold(mixer: Mixer, gain: AudioParam, until: number): void {
  held = held.filter((h) => h.until > mixer.ctx.currentTime);
  held.push({ gain, until });
}

/** Everybody stop for breath. The next place is in another key, and mustn't find them still at this one. */
export function letGo(mixer: Mixer): void {
  const t = mixer.ctx.currentTime;
  for (const { gain } of held) {
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(0, t, 0.1);
  }
  held = [];
}
