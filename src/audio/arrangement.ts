/**
 * What each player in the band does with one sixteenth: two guitars, whoever has the tune, chords, a choir, bass
 * and drums. band.ts says which sixteenth it is; what they have to play is in score.ts.
 */
import { BASS, CHORDS, LEAD, RHYTHM, chordPitch, hz, pitch, type Bar } from "./harmony";
import { sing } from "./instruments/choir";
import type { Cue } from "./instruments/cue";
import { hit, type Drum } from "./instruments/drumkit";
import { pipe } from "./instruments/organ";
import { box } from "./instruments/percussion";
import { pluck } from "./instruments/strings";
import { tone } from "./instruments/tones";
import { blow } from "./instruments/wind";
import type { Mixer } from "./mixer";
import type { Note, Section, Zone } from "./notation";

/** What a letter in the drum part means: which, how hard, how fast it is played back, and from which side. */
const LETTERS: Record<string, readonly [drum: Drum, level: number, rate: number, side: -1 | 0 | 1]> = {
  k: ["kick", 0.74, 1, 0],
  s: ["snare", 0.62, 1, 0],
  g: ["ghost", 0.2, 1, 0],
  r: ["rim", 0.4, 1, -1],
  o: ["open", 0.32, 1, 1],
  c: ["crash", 0.34, 1, -1],
  h: ["tom", 0.5, 1.62, -1],
  m: ["tom", 0.54, 1.24, 0],
  l: ["tom", 0.6, 0.92, 1],
  b: ["skin", 0.62, 1, 0],
  d: ["skin", 0.26, 2.05, 1],
};

/** The longest note in a bar, which is the one it was about. */
const bone = (bar: readonly Note[]): Note | undefined => bar.reduce<Note | undefined>((a, b) => (a && a.len >= b.len ? a : b), undefined);

/** How many times the kick comes in this much of a drum part. */
const kicks = (part: string): number => part.split(/[kb]/).length - 1;

/** One sixteenth, and everything the players need to know about it. */
export interface Step {
  mixer: Mixer;
  /** When it is, and how long, in seconds. */
  t: number;
  six: number;
  zone: Zone;
  section: Section;
  /** How many it is since the place began, and since this section of it did. */
  step: number;
  count: number;
  /** Which sixteenth of bar `n` it is. A bar is `len` long. */
  s: number;
  n: number;
  len: number;
  bar: Bar;
  next: Bar;
  /** An accent falls on it; and it is in the last group of the bar. */
  accent: boolean;
  late: boolean;
  /** The band is only waiting. */
  calm: boolean;
  /** Everybody stops. */
  stop: boolean;
  /** Which of your four beats starts in this sixteenth, and how many seconds into it. */
  four: { beat: number; late: number } | null;
  /** Somebody has the tune in this bar. */
  singing: boolean;
  /** Every second time round. */
  again: boolean;
  /** What the drums will play when they next have a fill, if they have any. */
  fill?: string;
  /** Bars for the drums to sit out, this one included. */
  hole: number;
  chain: number;
  /** You are well up, or he is nearly done. */
  high: boolean;
  /** Whether the second guitar may fill in between. */
  fills: boolean;
}

/** Everybody's part of it. */
export function play(b: Step): void {
  const { mixer, t: now, four } = b;
  const { layers, tuneGuitar } = mixer;
  const on = (out: AudioNode, strings = out): Cue => ({ mixer, now, out, strings, hall: mixer.bandHall });
  const [pad, bass] = [on(layers.pad), on(layers.bass)];
  guitars(b, on(layers.tap), on(layers.weave));
  if (four) box(on(layers.four), { level: b.calm ? 0.36 : 0.5, at: four.late });
  melody(b, on(layers.tune, tuneGuitar), pad);
  chords(b, on(layers.chords), pad);
  const { walk, kit } = b.section;
  const walked = walk && b.s % 2 === 0 ? walk[b.s >> 1] : null;
  if (typeof walked === "number") bassNote(bass, chordPitch(b.bar, BASS, walked), b.six * 7);
  if (kit.length) drums(b, on(layers.drums), bass);
}

/** The second guitar and the third. */
function guitars({ section, four, chain, fills, zone, count, s, bar, six, accent, calm, stop, high }: Step, second: Cue, third: Cue): void {
  if (stop) return;
  const { tap, weave } = section;
  const eighth = count >> 1;
  // The second: a shape in eighths. Once you are well up, the other hand fills in between.
  const cell = tap[eighth % tap.length];
  if (four && section.four && (cell === null || s % 2)) {
    // The other hand has your four, and leans on it.
    pluck(second, {
      midi: chordPitch(bar, RHYTHM, section.four[four.beat]),
      at: four.late,
      level: 0.34,
      ring: six * 2.4,
      touch: chain < 2 && zone.waits ? "mute" : "pick",
    });
  } else if (cell !== null) {
    if (s % 2 === 0) {
      const gap = tap[(eighth + 1) % tap.length] === null;
      pluck(second, {
        midi: chordPitch(bar, RHYTHM, cell),
        level: accent ? 0.42 : 0.3,
        ring: six * (calm ? 9 : gap ? 4 : 2.6),
        // Waiting where nobody else is about, there is one guitar, and it is cold.
        touch: calm ? (zone.waits ? "pick" : "harp") : chain < 2 && zone.waits ? "mute" : "pick",
      });
    } else if (high && !calm && fills) pluck(second, { midi: chordPitch(bar, RHYTHM, (cell + 2) % 6), level: 0.16, ring: six * 0.9 });
  }
  // And the third, going round at its own length.
  if (!weave || s % 2 || chain <= 2) return;
  const k = weave[eighth % weave.length];
  if (k !== null) pluck(third, { midi: chordPitch(bar, RHYTHM, k), level: 0.3, ring: six * 3, bend: 1.0015 });
}

/** The tune, if somebody is playing it. If nobody is, then only the note each bar of it leans on, from a long way off. */
function melody({ section, singing, again, zone, s, n, len, bar, six, calm }: Step, lead: Cue, pad: Cue): void {
  const { tune, overheard } = section;
  if (!tune) return;
  const { mode } = bar;
  const note = tune[n].find((q) => q.at === s);
  if (!singing) {
    // Harmonics, an octave up: somebody working it out for themselves.
    if (note && overheard?.includes(n))
      pluck(lead, { midi: pitch(mode, LEAD, note.step) + 12, level: 0.34, ring: note.len * six + 0.2, send: 0.4, touch: "harp" });
    const leansOn = s === 0 && bone(tune[n]);
    if (leansOn) sing(pad, { midi: pitch(mode, LEAD, leansOn.step), level: 0.13, dur: six * (len - 2), held: true });
    return;
  }
  if (!note) return;
  const { step, turn } = note;
  const dur = note.len * six;
  if (zone.lead === "whistle" || zone.lead === "pipes")
    blow(lead, { who: zone.lead, mode, note, dur: dur - (note.len > 2 ? 0.03 : 0.012), level: zone.lead === "whistle" ? 0.115 : 0.14 });
  else if (zone.lead === "organ") pipe(lead, { midi: pitch(mode, LEAD, step), level: 0.13, dur });
  else {
    const midi = pitch(mode, LEAD, step);
    const harp = zone.lead === "harp";
    if (turn === "^") pluck(lead, { midi: pitch(mode, LEAD, step + 1), at: -0.045, level: 0.22, ring: 0.04 });
    const level = (s === 0 || note.len > 5 ? 0.62 : 0.5) * (harp ? 0.7 : 0.8);
    // Two strings to a note, a hair apart.
    for (const [at, share, bend] of [
      [0, 1, 1],
      [0.011, 0.42, 1.0035],
    ]) {
      const string = pluck(lead, {
        midi,
        at,
        level: level * share,
        ring: dur + six * 0.6,
        send: 0.25,
        bend,
        touch: harp ? "harp" : "pick",
      });
      if (turn !== "/") continue;
      string.playbackRate.setValueAtTime(bend * 0.891, lead.now + at);
      string.playbackRate.exponentialRampToValueAtTime(bend, lead.now + at + 0.09);
    }
    // The octave, touched and not pressed.
    if (note.len > 5) pluck(lead, { midi: midi + 12, at: 0.004, level: 0.13, ring: dur, send: 0.4, touch: "harp" });
  }
  // Second time round it isn't alone: a third or so under it, as long as that isn't next door to a bell.
  if (!again || calm || note.len <= 3 || bar.kind === "dim" || bar.kind === "aug") return;
  const under = [2, 3, 4].map((d) => step - d).find((d) => [0, 2, 4].includes((((d - bar.on) % 7) + 7) % 7))!;
  const midi = pitch(mode, LEAD, under);
  if (!zone.climb.some((c) => Math.abs(pitch(mode, LEAD, c) - midi) === 1))
    pluck(lead, { midi, at: 0.018, level: 0.3, ring: dur, send: 0.2 });
}

/** The chord, once, let ring. Then one push on the way out of the bar. */
function chords({ section, zone, s, len, bar, six, accent, late, calm, stop }: Step, strings: Cue, pad: Cue): void {
  const { tune } = section;
  if (s > 0) {
    if (accent && late && !calm && !stop)
      [1, 3, 4].forEach((k, i) => pluck(strings, { midi: chordPitch(bar, CHORDS, k), at: i * 0.008, level: 0.2, ring: six * 1.6 }));
    return;
  }
  if (!calm)
    (tune ? [0, 3, 4, 6] : [0, 1, 3, 4, 6]).forEach((k, i) =>
      pluck(strings, { midi: chordPitch(bar, CHORDS, k), at: i * 0.011, level: i ? 0.24 : 0.3, ring: six * (len - 4) })
    );
  if (!tune)
    for (const k of [1, 3, 4])
      tone(strings, {
        wave: "triangle",
        freq: hz(chordPitch(bar, CHORDS + 12, k)),
        dur: six * len,
        level: 0.05,
        attack: six * 3,
        decay: six * (len - 3),
      });
  else if (!(calm && zone.waits)) {
    // The choir sings the chord. Except with pipes about, when it is the drone, whatever the chord thinks.
    const sung =
      zone.lead === "pipes"
        ? [0, 4, 7].map((d) => pitch(bar.mode, CHORDS + 7, d))
        : (calm ? [0, 1, 4, 6] : [1, 3, 4]).map((k) => chordPitch(bar, CHORDS + 12, k));
    for (const midi of sung) sing(pad, { midi, level: calm ? 0.11 : 0.075, dur: six * len - 0.1, held: true });
  }
}

function bassNote(cue: Cue, midi: number, ring: number): void {
  pluck(cue, { midi, level: 0.62, ring });
  tone(cue, { freq: hz(midi), dur: 0.34, level: 0.34, attack: 0.004, decay: 0.32 });
}

/** The drums, and the bass with them. */
function drums({ section, step, hole, fill, zone, s, n, len, bar, next, six, high }: Step, kitCue: Cue, bass: Cue): void {
  const { kit, ride, bars } = section;
  // Coming back in from a hole takes a fill as well.
  const filling = !!fill && (n === bars.length - 1 || hole === 1);
  const part = filling ? fill : kit[n % kit.length];
  if (hole > 0 && s > 0 && !(filling && s >= len >> 1)) return;
  const letter = part[s];
  // Bass and kick are one instrument: root, fifth, octave, and then a step away from wherever it is going.
  if (letter === "k" || letter === "b") {
    const nth = kicks(part.slice(0, s));
    const from = chordPitch(bar, BASS, 0);
    const to = chordPitch(next, BASS, 0);
    const leaving = kicks(part.slice(s + 1)) === 0;
    // The step just past where it is going, on the side it is coming from.
    const [there, past] = [0, from > to ? 1 : -1].map((d) => pitch(next.mode, BASS, next.on + d));
    bassNote(bass, nth === 0 ? from : leaving ? to + past - there : chordPitch(bar, BASS, nth % 2 ? 1 : 2), six * 3.4);
  }
  if (letter !== ".") {
    const [drum, level, rate, side] = LETTERS[letter];
    hit(kitCue, { drum, level: level * (filling && letter !== "g" ? 0.75 + (0.35 * s) / len : 1), rate, side });
  }
  // One beat of the bar was never part of it. A flat hand on a cardboard box.
  if (s === zone.stuck) hit(kitCue, { drum: "rim", level: 0.55, rate: 0.6, side: 1 });
  if (s === 0 && ((n === 0 && high && fill) || hole)) hit(kitCue, { drum: "crash", level: 0.3, side: -1 });
  // The cymbal counts straight through the bar lines. Whatever the bar is, this is where your foot goes.
  if (step % zone.foot === 0) hit(kitCue, ride && high ? { drum: "ride", level: 0.28, side: 1 } : { drum: "hat", level: 0.42, side: 1 });
  else if (step % 2 === 0) hit(kitCue, { drum: "hat", level: 0.23, rate: 1.06, side: 1 });
  else if (high && !filling && letter === ".") hit(kitCue, { drum: "hat", level: 0.085, rate: 1.1, side: 1 });
}
