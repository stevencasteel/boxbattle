/**
 * What the band does with one sixteenth inside the box, where there are two of it. The bass and your four are the same on
 * both sides of the page. Everything else is played twice, by different people and at the same moment, and which of them
 * you hear is only a matter of which side is up. band.ts says which sixteenth it is; who is on which side is in the score.
 */
import type { Step } from "./arrangement";
import { BASS, CHORDS, LEAD, RHYTHM, chordPitch, hz, pitch } from "./harmony";
import { strikeBar } from "./instruments/bars";
import { bow } from "./instruments/bow";
import { sing } from "./instruments/choir";
import type { Cue } from "./instruments/cue";
import { hit, type Drum } from "./instruments/drumkit";
import { box } from "./instruments/percussion";
import { pluck } from "./instruments/strings";
import { tone } from "./instruments/tones";
import { blow } from "./instruments/wind";
import type { Cast, Note, Side, Voice } from "./notation";
import type { Face, Page } from "./sides";

/** What a letter in the drum part means here: which, how hard, how fast it is played back, and from which side. */
const LETTERS: Record<string, readonly [drum: Drum, level: number, rate: number, side: -1 | 0 | 1]> = {
  k: ["kick", 0.72, 1, 0],
  s: ["snare", 0.56, 1, 0],
  g: ["ghost", 0.18, 1, 0],
  r: ["rim", 0.34, 1, -1],
  o: ["open", 0.26, 1, 1],
  c: ["crash", 0.28, 1, -1],
  h: ["tom", 0.46, 1.62, -1],
  m: ["tom", 0.5, 1.24, 0],
  l: ["tom", 0.56, 0.92, 1],
  b: ["skin", 0.62, 1, 0],
  d: ["skin", 0.26, 2.05, 1],
  f: ["felt", 0.8, 1, 0],
  p: ["slap", 0.44, 1, 0],
  q: ["slap", 0.16, 1.3, -1],
  w: ["brush", 0.27, 1, 0],
  B: ["boom", 0.85, 1, 0],
};
/** The small ones. Nobody would know if they were left out of the side that is face down, so they are. */
const SMALL = "gdq";

/** How loud each voice is, so that they are all as loud as each other. */
const LOUD: Record<Voice, number> = {
  guitar: 0.52,
  harp: 0.5,
  quill: 0.4,
  tine: 0.42,
  wood: 0.68,
  fiddle: 0.215,
  cello: 0.27,
  saw: 0.28,
  reed: 0.2,
  tube: 0.27,
  pipes: 0.185,
  horn: 0.2,
  comb: 0.17,
  choir: 0.3,
};
/** How much louder somebody has to play an octave down. */
const DEEP = 1.25;
/** And how far off its written octave it plays. */
const OCTAVE: Partial<Record<Voice, number>> = { cello: -12 };

/** Everybody's part of it, on both sides. `back` is which way up it is, and `press` how hard pressed you are, from 0. */
export function playInside(b: Step, page: Page, back: boolean, press: number): void {
  const { mixer, t: now, four, zone, section, calm } = b;
  const { sides, gap } = zone;
  if (!sides) return;
  const { bass, four: fist } = mixer.layers;
  const shared = (out: AudioNode): Cue => ({ mixer, now, out, strings: out, hall: mixer.bandHall });
  const silent = !!gap && b.s >= gap[0] && b.s < gap[1];
  if (four && !silent) box(shared(fist), { level: calm ? 0.36 : 0.46, at: four.late });
  // Everybody has stopped to see what he will do.
  const bare = section.bare?.includes(b.n) ?? false;
  if (!bare) low(b, shared(bass));
  if (silent) return;
  for (const [part, face, cast, up] of [
    [section, page.front, { ...sides.front, ...section.with?.front }, !back],
    [section.back, page.back, { ...sides.back, ...section.with?.back }, back],
  ] as const) {
    if (!part) continue;
    lines(b, part, face, cast);
    if (bare) continue;
    shape(b, part, face, cast, up);
    if (b.s === 0) chord(b, face, cast);
    drums(b, part, face, cast, up, press);
  }
}

/** The bass, which goes straight through the page. */
function low({ section, bar, next, n, s, six, stop, late }: Step, cue: Cue): void {
  const part = section.low?.[n % section.low.length];
  const letter = part?.[s];
  if (!part || !letter || letter === "." || letter === "-" || (stop && late)) return;
  let long = 1;
  while (s + long < part.length && part[s + long] === ".") long++;
  let midi = letter === ">" ? 0 : chordPitch(bar, BASS, +letter);
  if (letter === ">") {
    // The step just past where it is going, on the side it is coming from.
    const [from, to] = [chordPitch(bar, BASS, 0), chordPitch(next, BASS, 0)];
    const [there, past] = [0, from > to ? 1 : -1].map((d) => pitch(next.mode, BASS, next.on + d));
    midi = to + past - there;
  }
  const ring = Math.min(1.1, long * six * 0.92);
  pluck(cue, { midi, level: 0.54, ring });
  tone(cue, { freq: hz(midi), dur: Math.max(0.2, ring * 0.7), level: 0.28, attack: 0.005, decay: Math.max(0.18, ring * 0.66) });
}

interface Say {
  note: Note;
  level: number;
  dur: number;
  part: "tune" | "second" | "tap";
  /** An octave up, or down. */
  shift?: number;
}

/** One note of a line, on whatever it is that has it. */
function say(b: Step, face: Face, who: Voice, { note, level, dur, part, shift = 0 }: Say): void {
  const { mixer, t: now, bar } = b;
  const out = face.layers[part];
  const cue: Cue = { mixer, now, out, strings: face.amps[part], hall: face.hall };
  const { step, turn } = note;
  const midi = pitch(bar.mode, LEAD, step) + (OCTAVE[who] ?? 0) + shift;
  const loud = level * LOUD[who];
  const flick = turn === "^" || turn === "~";
  switch (who) {
    case "guitar":
    case "harp":
    case "quill": {
      const touch = who === "guitar" ? "pick" : who;
      if (flick) pluck(cue, { midi: pitch(bar.mode, LEAD, step + 1) + shift, at: -0.045, level: loud * 0.4, ring: 0.04, touch });
      const string = pluck(cue, { midi, level: loud, ring: dur + b.six * 0.8, send: 0.22, touch });
      if (turn === "/") {
        string.playbackRate.setValueAtTime(0.891, now);
        string.playbackRate.exponentialRampToValueAtTime(1, now + 0.09);
      }
      if (part === "tune") pluck(cue, { midi, at: 0.012, level: loud * 0.36, ring: dur, bend: 1.0035, touch });
      return;
    }
    case "tine":
    case "wood":
      strikeBar(cue, { who, midi, level: loud, ring: Math.max(0.25, dur * (who === "tine" ? 1.6 : 1)), send: who === "tine" ? 0.3 : 0.16 });
      // A wooden bar doesn't ring, so a long note on it is a roll, and it dies away.
      if (who === "wood" && note.len > 6)
        for (let i = 1; i * b.six * 2 < dur - 0.05; i++)
          strikeBar(cue, { who, midi, at: i * b.six * 2, level: loud * 0.42 * 0.82 ** i, ring: 0.2 });
      return;
    case "fiddle":
    case "cello":
    case "saw":
      // A saw is bent to find its note, so it always comes at it from somewhere.
      return bow(cue, { who, midi, level: loud, dur: dur * 0.97, slide: turn === "/" ? 2 : flick || who === "saw" ? 1 : 0 });
    case "choir":
      return sing(cue, { midi, level: loud, dur, swell: Math.min(0.3, dur * 0.35), held: true });
    default:
      // A whole octave of room under it, so that anything can go down one.
      return blow(cue, { who, mode: bar.mode, note, dur: dur - (note.len > 2 ? 0.03 : 0.012), level: loud, low: LEAD + shift });
  }
}

/** The shape in eighths, and the other one going round against it. */
function shape(b: Step, part: Side, face: Face, cast: Cast, up: boolean): void {
  const { s, count, bar, six, accent, stop, section, four, mixer, t: now } = b;
  if (stop || s % 2) return;
  const cue: Cue = { mixer, now, out: face.layers.tap, strings: face.amps.tap, hall: face.hall };
  const strike = (k: number, level: number, ring: number, tilt = 0) => {
    const midi = chordPitch(bar, RHYTHM, k) + tilt;
    if (cast.tap === "tine" || cast.tap === "wood")
      strikeBar(cue, { who: cast.tap, midi, level: level * (cast.tap === "wood" ? 1.8 : 1.05), ring: ring * 1.5 });
    else if (cast.tap === "fiddle" || cast.tap === "cello")
      bow(cue, { who: cast.tap, midi, level: level * 0.24, dur: Math.min(ring, six * 1.7) });
    else pluck(cue, { midi, level, ring, touch: cast.tap === "harp" || cast.tap === "mute" ? cast.tap : "pick" });
  };
  const eighth = count >> 1;
  const cell = part.tap[eighth % part.tap.length];
  if (cell !== null) {
    const gap = part.tap[(eighth + 1) % part.tap.length] === null;
    strike(cell, accent ? 0.4 : 0.28, six * (section.kit.length ? (gap ? 4 : 2.6) : 7));
  } else if (four && section.four) strike(section.four[four.beat], 0.3, six * 2.4);
  const k = up && part.weave ? part.weave[eighth % part.weave.length] : null;
  if (k !== null) strike(k, 0.2, six * 3, 12);
}

/** The tune, and whoever answers it. */
function lines(b: Step, part: Side, face: Face, cast: Cast): void {
  const { n, s, six, again, bar } = b;
  const note = part.tune?.[n]?.find((q) => q.at === s);
  const other = part.second?.[n]?.find((q) => q.at === s);
  if (other) say(b, face, cast.second, { note: other, level: 0.78, dur: other.len * six, part: "second" });
  if (!note) return;
  const dur = note.len * six;
  // Where there are no drums there is less to be heard over.
  const hush = b.section.kit.length ? 1 : 0.78;
  // Low down it takes more to be as loud.
  const [shift, more] = cast.deep ? [-12, DEEP] : [0, 1];
  say(b, face, cast.lead, { note, level: (s === 0 || note.len > 5 ? 1 : 0.84) * hush * more, dur, part: "tune", shift });
  // Second time round it isn't alone: whichever note of the chord is a third or so under it.
  if (!again || part.second || note.len <= 3 || bar.kind === "dim" || bar.kind === "aug") return;
  const under = [2, 3, 4].map((d) => note.step - d).find((d) => [0, 2, 4].includes((((d - bar.on) % 7) + 7) % 7));
  if (under !== undefined) say(b, face, cast.second, { note: { ...note, step: under, turn: "" }, level: 0.5, dur, part: "second" });
}

/** The chord, at the top of the bar. */
function chord({ mixer, t: now, bar, len, six, section, zone, stop }: Step, face: Face, cast: Cast): void {
  if (stop) return;
  const { chords: how } = cast;
  // Where there is a hole in the bar, there is a hole in this too.
  const long = (zone.gap?.[0] ?? len) * six;
  const struck: Cue = { mixer, now, out: face.layers.chords, strings: face.amps.chords, hall: face.hall };
  const held: Cue = { ...struck, out: face.layers.held };
  const quiet = !section.kit.length;
  if (how === "strum" || how === "roll")
    [0, 3, 4, 6].forEach((k, i) =>
      pluck(struck, {
        midi: chordPitch(bar, CHORDS, k),
        at: i * (how === "roll" ? 0.034 : 0.011),
        level: i ? 0.22 : 0.27,
        ring: long - six * 2,
        touch: how === "roll" ? "harp" : "pick",
      })
    );
  // Short, and left alone after; and again half way, more quietly.
  if (how === "pizz")
    for (const [half, loud] of [
      [0, 0.34],
      [Math.floor(long / six / 2), 0.2],
    ])
      [1, 3, 4].forEach((k, i) =>
        pluck(struck, { midi: chordPitch(bar, CHORDS, k), at: half * six + i * 0.008, level: loud, ring: six, touch: "mute", send: 0.2 })
      );
  if (how === "chime")
    [3, 4, 5].forEach((k, i) =>
      strikeBar(held, { who: "tine", midi: chordPitch(bar, CHORDS, k), at: i * 0.03, level: 0.13, ring: long * 0.7, send: 0.3 })
    );
  // Somebody's foot on the bellows.
  if (how === "wheeze")
    for (const k of [1, 3, 4]) {
      const mode = { root: chordPitch(bar, CHORDS, k) % 12, scale: [0] };
      const low = chordPitch(bar, CHORDS, k);
      blow(held, { who: "reed", mode, note: { at: 0, len: long, step: 0, turn: "" }, dur: long - six, level: 0.055, low });
    }
  if (how === "bows") {
    for (const [k, who] of [
      [0, "cello"],
      [1, "cello"],
      [4, "fiddle"],
    ] as const)
      bow(held, { who, midi: chordPitch(bar, CHORDS, k), level: k ? 0.09 : 0.1, dur: long - 0.08, soft: true });
  } else if (how === "choir" || quiet)
    for (const k of quiet ? [1, 4, 6] : [1, 3, 4])
      sing(held, { midi: chordPitch(bar, CHORDS + 12, k), level: quiet ? 0.085 : 0.08, dur: long - 0.1, held: true });
}

/** The drums. */
function drums(b: Step, part: Side, face: Face, cast: Cast, up: boolean, press: number): void {
  const { mixer, t: now, section, hole, again, zone, s, n, len, step, stop, high, accent } = b;
  const { kit, fill } = part;
  if (!kit.length) return;
  const cue: Cue = { mixer, now, out: face.layers.drums, strings: face.layers.drums, hall: face.hall };
  const sides = face.kit;
  // Coming back in from a hole takes a fill as well.
  const filling = !!fill && (n === section.bars.length - 1 || hole === 1);
  const bar = filling ? fill[+again % fill.length] : kit[n % kit.length];
  if (hole > 0 && s > 0 && !(filling && s >= len >> 1)) return;
  const letter = bar[s];
  if (letter !== "." && (up || !SMALL.includes(letter))) {
    const [drum, level, rate, side] = LETTERS[letter];
    hit(cue, { drum, level: level * (filling ? 0.75 + (0.3 * s) / len : 1), rate, side, sides });
  }
  if (s === 0 && ((n === 0 && high && fill) || hole)) hit(cue, { drum: "crash", level: 0.24, side: -1, sides });
  if (stop || !cast.time) return;
  // Straight through the bar lines, whatever the bar is, and the accents of the bar over it.
  const foot = step % zone.foot === 0;
  if (foot || accent) hit(cue, { drum: cast.time, level: foot ? 0.36 : 0.26, side: 1, sides });
  // The big cymbal is still ringing from the last time.
  else if (cast.time === "ride") return;
  else if (up && step % 2 === 0) hit(cue, { drum: cast.time, level: 0.19, rate: 1.06, side: 1, sides });
  else if (up && press > 1 && letter === ".") hit(cue, { drum: cast.time, level: 0.08, rate: 1.1, side: 1, sides });
}
