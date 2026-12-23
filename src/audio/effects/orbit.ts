/** What he sings as he goes round you in the last fight: one long note, high when he is quick and low when he is slow. */
import { chordPitch, hz } from "../harmony";
import { effect } from "./sound";

/** The lowest note he may sing, in MIDI numbers, and how many above it the highest is. It is under the bells, most of the way. */
const LOW = 42;
const SPAN = 24;
/** Seconds between listening to how fast he is going, and how long it holds on after the last time anybody said. */
const EVERY = 0.05;
const HOLDS = 0.25;

/** The voice, while there is one. */
let voice: { pitches: AudioParam[]; level: AudioParam; side: AudioParam; sources: OscillatorNode[]; heard: number; midi: number } | null =
  null;

/** Two soft waves, a breath apart, with the top taken off. */
function begin(ctx: AudioContext, out: AudioNode, midi: number): NonNullable<typeof voice> {
  const side = ctx.createStereoPanner();
  side.connect(out);
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(side);
  const dark = ctx.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 700;
  dark.connect(level);
  const sources = [-4, 4].map((off) => {
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = hz(midi);
    o.detune.value = off;
    o.connect(dark);
    o.start();
    return o;
  });
  return { pitches: sources.map((o) => o.frequency), level: level.gain, side: side.pan, sources, heard: -1, midi };
}

/**
 * Say every tick how fast he is going, from 0 at the far end to 1 at the near one, and where he is across the screen.
 * It slides from one note of the chord that is sounding to the next, and stops by itself soon after you stop saying.
 */
export const orbit = effect((s, speed: number, x: number) => {
  const { now, mixer, bar } = s;
  if (voice && now - voice.heard < EVERY) return;
  const wanted = LOW + SPAN * Math.max(0, Math.min(1, speed));
  // The nearest note of the chord, but he stays where he is unless another is clearly nearer.
  let midi = LOW;
  let best = Infinity;
  for (const anchor of [LOW - 11, LOW + 1, LOW + 13])
    for (const i of [0, 1, 4]) {
      const note = chordPitch(bar, anchor, i);
      const far = Math.abs(note - wanted) - (note === voice?.midi ? 0.8 : 0);
      if (note >= LOW - 3 && note <= LOW + SPAN + 3 && far < best) [midi, best] = [note, far];
    }
  if (!voice) {
    const mine = (voice = begin(mixer.ctx, mixer.sound, midi));
    mine.sources[0].onended = () => {
      if (voice === mine) voice = null;
    };
  }
  voice.heard = now;
  if (midi !== voice.midi) for (const p of voice.pitches) p.setTargetAtTime(hz(midi), now, 0.05);
  voice.midi = midi;
  voice.side.setTargetAtTime(Math.max(-1, Math.min(1, (x - 500) / 500)) * 0.4, now, 0.05);
  // It gets no louder as it gets higher, or it would be in the way.
  voice.level.cancelScheduledValues(now);
  voice.level.setTargetAtTime(0.05 - 0.015 * speed, now, 0.12);
  voice.level.setTargetAtTime(0, now + HOLDS, 0.12);
  for (const o of voice.sources) o.stop(now + HOLDS + 0.8);
});
