/**
 * What every effect begins with. An effect is written as a function of `s`, the sound being made: when it is,
 * where it comes from and what chord it has to be in tune with. `effect` and `single` make it into something
 * the game can call, which does nothing if nobody could hear it.
 */
import { band } from "../band";
import { chordPitch, hz, pitch, type Bar, type Mode } from "../harmony";
import type { Cue } from "../instruments/cue";
import { openMixer, type Mixer } from "../mixer";

/** One sound, being made now. It is handed to the instruments as it is. */
export class Sound implements Cue {
  /** In the middle, or wherever `from` puts it. */
  out: AudioNode;
  /** The player's own guitar plays all the strings in the effects. */
  readonly strings: AudioNode;
  readonly hall: AudioNode;
  /** Which part of the desk this one is on. */
  private bus: GainNode;

  constructor(
    readonly mixer: Mixer,
    readonly now: number
  ) {
    this.out = this.bus = mixer.sound;
    this.strings = mixer.lead;
    this.hall = mixer.hall;
  }

  /** This is one of the small ones, which gives way. Say so before anything else. */
  small(): void {
    this.out = this.bus = this.mixer.small;
  }

  /** The rest of it comes from `x` across the screen, though never from quite as far over as that. */
  from(x: number): void {
    this.out = this.at(x);
  }

  /** Only what is sent here comes from `x`. */
  at(x: number): AudioNode {
    return this.mixer.panner(Math.max(-1, Math.min(1, (x - 500) / 500)) * 0.4, this.bus);
  }

  /** What the band is on. */
  get bar(): Bar {
    return band.barAt(this.now);
  }

  get mode(): Mode {
    return this.bar.mode;
  }

  /** The root of the chord that is sounding, from `low` up, or another note of it. In hertz. */
  chord(low: number, k = 0): number {
    return hz(chordPitch(this.bar, low, k));
  }

  /** That, or up to `by` of it either way: nobody does the same small thing twice in exactly the same way. Never for a note. */
  about(value: number, by: number): number {
    return value * (1 + (Math.random() * 2 - 1) * by);
  }

  /** A step of the mode that is sounding, from the C below middle C. In hertz. */
  degree(step: number, octave = 0): number {
    return hz(pitch(this.mode, 48 + 12 * octave, step));
  }
}

/** Two of the same within this many seconds are one, not twice as loud. */
const TOGETHER = 0.08;

/** `react` is what the band does about it, which it does even if the effects are turned right down. */
export function effect<A extends unknown[]>(make: (s: Sound, ...a: A) => void, react?: (...a: NoInfer<A>) => void): (...a: A) => void {
  return (...a) => {
    const mixer = openMixer();
    const now = mixer?.now ?? null;
    if (!mixer || now === null) return;
    react?.(...a);
    if (mixer.hasSound) make(new Sound(mixer, now), ...a);
  };
}

/** The same, for what a whole crowd may do at once, or one thing may do over and over: never two within `gap` seconds. */
export function single<A extends unknown[]>(make: (s: Sound, ...a: A) => void, gap = TOGETHER): (...a: A) => void {
  let last = -1;
  return effect((s, ...a) => {
    if (s.now - last < gap) return;
    last = s.now;
    make(s, ...a);
  });
}

/** For something that has to be heard, made elsewhere: the small sounds give way as it starts. */
export function leading<A extends unknown[]>(play: (...a: A) => void): (...a: A) => void {
  return (...a) => {
    openMixer()?.makeWay();
    play(...a);
  };
}
