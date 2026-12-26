/** The king is the organ: his pipes fire in threes, out of the same eight notes as everybody else has. */
import { band } from "../band";
import { BASS, CHORDS, LEAD, RHYTHM, chordPitch, hz, pitch } from "../harmony";
import { sing } from "../instruments/choir";
import { organ } from "../instruments/organ";
import { crackle, drum, edge, mallet, wood } from "../instruments/percussion";
import { chug, pluck } from "../instruments/strings";
import { envelope, hiss, tone, wave } from "../instruments/tones";
import { orbit } from "./orbit";
import { effect, single, type Sound } from "./sound";

/** All of his weight, coming down. */
const slam = single((s) => {
  tone(s, { freq: 130, to: 32, dur: 0.6, level: 0.75, attack: 0.002, decay: 0.5 });
  hiss(s, { filter: "lowpass", freq: 900, to: 120, q: 0.6, level: 0.55, attack: 0.001, decay: 0.32 });
});

/** How far through the theme your blows have got. */
export const blows = { n: 0 };

/** Every blow is the next note of the theme, unless the chord has something against it. A MIDI number. */
export function nextBlow(s: Sound): number {
  const midi = pitch(s.mode, LEAD, band.theme(blows.n++));
  const chord = [0, 1, 2, 4].map((k) => chordPitch(s.bar, CHORDS, k));
  if (!chord.some((c) => [1, 11].includes((((c - midi) % 12) + 12) % 12))) return midi;
  return chord.map((c) => c + 12 * Math.round((midi - c) / 12)).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0];
}

export const king = {
  /** A warning always sounds before anything that can hurt: one low organ breath. */
  warn: effect((s, d: number) => {
    s.mixer.makeWay();
    const out = organ(s, { level: 0.13, attack: 0.12, decay: 0.35, bright: [260, 1100], over: 0.4 });
    for (const det of [0.997, 1.004]) wave(s, { wave: "sawtooth", freq: s.degree(d, 0) * det, dur: 0.5, out });
    // The low of it gets lost under the band, so it starts with the breath catching on the little pipes, where the ear is keen.
    for (const k of [0, 1]) {
      const midi = chordPitch(s.bar, RHYTHM + 36, k);
      // Never the note that is being kept back.
      const freq = hz(midi + +((midi - s.mode.root - 4) % 12 === 0));
      tone(s, { freq, dur: 0.3, level: 0.08, attack: 0.03, decay: 0.24 });
    }
    hiss(s, { freq: 2000, q: 1.5, level: 0.42, attack: 0.03, decay: 0.16 });
  }),

  /**
   * The moment he stops choosing. Whatever is amber now is where it will be. It is over in a tenth of a second and the band has
   * the same notes, so it is a latch as well as a bar of wood: small, dry, and up where the ear is keenest.
   */
  lock: effect((s) => {
    s.mixer.makeWay();
    [0, 0.07].forEach((at, i) => {
      wood(s, { freq: s.chord(RHYTHM + 24, i), at, level: 0.34 - i * 0.04, decay: 0.08 });
      hiss(s, { freq: 3500 - i * 500, q: 3, at, level: 1.7 - i * 0.25, attack: 0.001, decay: 0.026 });
    });
  }),

  /** The pipes speak: the lanes he fires are the chord you hear. */
  fireLanes: effect((s, lanes: readonly number[]) => {
    const out = organ(s, { level: 0.17, attack: 0.006, decay: 0.55, hall: true, bright: [3600, 500], over: 0.5 });
    const bar = s.bar;
    lanes.forEach((_, i) => {
      wave(s, { wave: "square", freq: hz(chordPitch(bar, CHORDS, i)), dur: 0.6, out });
      wave(s, { wave: "sawtooth", freq: hz(chordPitch(bar, CHORDS + 12, i + 2)) * 1.003, dur: 0.6, out });
    });
    tone(s, { freq: 90, to: 40, dur: 0.4, level: 0.5, attack: 0.002, decay: 0.35 });
  }),

  /** Something very heavy going past on the end of a string, loudest half way. */
  swoop: effect((s, secs: number) => {
    hiss(s, { freq: 240, to: 900, q: 0.8, level: 0.6, attack: secs * 0.5, decay: secs * 0.42 });
    const f = s.chord(CHORDS);
    tone(s, { freq: f * 0.75, to: f * 1.5, glide: secs * 0.5, dur: secs, level: 0.18, attack: secs * 0.5, decay: secs * 0.45 });
  }),

  /** Your own jump, an octave down and a good deal heavier. */
  spring: effect((s) => {
    tone(s, { freq: s.degree(0, 0), to: s.degree(4, 0), glide: 0.12, dur: 0.24, level: 0.5, attack: 0.01, decay: 0.22 });
    tone(s, { wave: "triangle", freq: s.degree(0, 1), to: s.degree(4, 1), glide: 0.1, dur: 0.16, level: 0.14, attack: 0.01, decay: 0.14 });
    hiss(s, { freq: 500, to: 1500, q: 0.8, level: 0.4, attack: 0.01, decay: 0.16 });
  }),

  /** One turn of a wheel over boards. */
  rumble: effect((s, hard: number) => {
    drum(s, { freq: s.chord(BASS + 5), level: 0.2 + 0.24 * hard, decay: 0.1 });
    hiss(s, { freq: 520, to: 300, q: 0.9, level: 0.2 + 0.24 * hard, attack: 0.004, decay: 0.06 });
  }),

  /** Teeth, on something harder than they are. */
  grind: single((s, hard: number) => {
    s.small();
    hiss(s, { freq: 2600 + 1500 * hard, to: 1900, q: 5, level: 0.3 + 0.5 * hard, attack: 0.004, decay: 0.09 });
    tone(s, {
      wave: "sawtooth",
      freq: s.chord(BASS + 12) * (1 + 0.5 * hard),
      dur: 0.09,
      level: 0.05 + 0.05 * hard,
      attack: 0.006,
      decay: 0.08,
    });
  }, 0.14),

  /** One of his points, going into the floor, and shivering there. */
  stake: effect((s, x: number) => {
    s.from(x);
    edge(s, { level: 0.5 });
    drum(s, { freq: s.chord(CHORDS), level: 0.6, decay: 0.16 });
    wood(s, { freq: s.chord(RHYTHM), level: 0.34, decay: 0.2 });
    for (let i = 0; i < 4; i++)
      tone(s, {
        wave: "triangle",
        freq: s.chord(RHYTHM, 2) * (i % 2 ? 1.03 : 0.98),
        at: 0.03 + i * 0.05,
        dur: 0.05,
        level: 0.1 - i * 0.02,
        attack: 0.002,
        decay: 0.045,
      });
  }),

  slam,
  orbit,

  /** Straight at you, all of him at once. */
  rush: effect((s) => {
    hiss(s, { freq: 300, to: 1700, q: 0.7, level: 0.95, attack: 0.03, decay: 0.4 });
    tone(s, { freq: s.chord(BASS + 5), to: s.chord(CHORDS), dur: 0.4, level: 0.24, attack: 0.04, decay: 0.34 });
  }),

  /** One of his points, thrown. */
  throwPoint: effect((s) => {
    hiss(s, { freq: 900, to: 3000, q: 1.3, level: 0.5, attack: 0.01, decay: 0.3 });
    tone(s, {
      wave: "triangle",
      freq: s.chord(RHYTHM + 12),
      to: s.chord(RHYTHM + 12, 1),
      dur: 0.24,
      level: 0.26,
      attack: 0.004,
      decay: 0.22,
    });
  }),

  /** His own point, put back where it came from. */
  pointReturned: effect((s) => {
    slam();
    edge(s, { level: 0.5 });
    chug(s, { low: CHORDS, notes: [0, 1, 2, 4], level: 0.5, ring: 0.4, send: 0.3 });
  }),

  /** One of his points breaking away: the scale, coming back down. */
  losePoint: effect((s, i: number) => {
    mallet(s, { freq: s.degree(10 - i, 2), level: 0.24, decay: 1.3, send: 0.6 });
  }),

  /** One of his points pushing out: the scale going up, in his voice. */
  growPoint: effect((s, i: number) => {
    const out = organ(s, { level: 0.24, attack: 0.003, decay: 0.22, hall: true, bright: [3200, 500], over: 0.2 });
    wave(s, { wave: "sawtooth", freq: s.degree(i, 0) * 0.94, to: s.degree(i, 0), glide: 0.05, dur: 0.25, out });
    hiss(s, { freq: 1300, q: 1.2, level: 0.26, attack: 0.001, decay: 0.05 });
  }),

  /** Nothing in the way of it this time. The whole chord, low down, and let go of. */
  wound: effect((s, deep: boolean) => {
    s.mixer.makeWay();
    edge(s, { level: 0.38 });
    chug(s, { low: CHORDS, notes: [0, 1], level: deep ? 0.36 : 0.3, ring: deep ? 0.3 : 0.18, send: 0.15, touch: "harp" });
    pluck(s, { midi: nextBlow(s), level: deep ? 0.42 : 0.3, ring: deep ? 0.5 : 0.3, send: 0.25, touch: "harp" });
    drum(s, { freq: s.chord(BASS + 5), level: deep ? 0.48 : 0.44, decay: deep ? 0.3 : 0.2 });
    hiss(s, { freq: 900, to: 380, q: 0.8, level: deep ? 0.5 : 0.36, attack: 0.001, decay: 0.09 });
  }),

  /** He has had one bar too many taken off him, and he is not having it. */
  roar: effect((s) => {
    // Brass, blown too hard: it opens as it gets louder, and he runs out of breath before it runs out of him.
    const out = organ(s, { level: 0.36, attack: 0.16, decay: 1.05, hall: true, bright: [260, 3800], over: 0.28 });
    out.frequency.exponentialRampToValueAtTime(320, s.now + 1.15);
    for (const k of [0, 1, 2]) {
      const f = s.chord(CHORDS + 12, k);
      const o = s.mixer.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f * 0.8, s.now);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, s.now + 0.2);
      o.frequency.setValueAtTime(f * 1.02, s.now + 0.7);
      o.frequency.exponentialRampToValueAtTime(f * 0.7, s.now + 1.2);
      o.connect(out);
      o.start(s.now);
      o.stop(s.now + 1.25);
    }
    // And a sheet of something torn right down the middle.
    hiss(s, { freq: 900, to: 2400, q: 0.7, level: 1.4, at: 0.04, attack: 0.22, decay: 0.7 });
    crackle(s, { at: 0.06, dur: 0.8, grains: 9, freq: 2100, level: 1.8 });
    tone(s, { freq: 96, to: 42, dur: 1, level: 0.36, attack: 0.05, decay: 0.85 });
  }),

  /**
   * He is beaten here, and one enormous chord is left ringing. The band sinks under it, and only the `last` time does
   * it stop dead: a picture and a tune that stop together feel like something has broken.
   */
  beaten: effect(
    (s, last: boolean) => {
      const m = s.mode;
      [0, 4, 8, 9, 13, 16, 18].forEach((d, i) => pluck(s, { midi: pitch(m, 40, d), at: i * 0.014, level: 0.4, ring: 1.8, send: 0.6 }));
      // The theme goes on by itself over the top of it. Not the last time: that is somebody else's to finish.
      const over = last ? [14, 18, 20] : [0, 1, 2, 3].map((k) => band.theme(k) + 7);
      over.forEach((d, i) =>
        mallet(s, { freq: hz(pitch(m, LEAD, d)), at: 0.14 + i * (last ? 0.09 : band.sixteenth * 3), level: 0.07, decay: 1.6, send: 0.8 })
      );
      // And under it, while he listens, the floor moves and the chord doesn't.
      [4, 8, 9, 13].forEach((d) => sing(s, { midi: pitch(m, LEAD, d), at: 0.1, level: 0.045, dur: 1.9, swell: 0.7 }));
      pluck(s, { midi: pitch(m, BASS, 5), at: 0.95, level: 0.5, ring: 1.3, send: 0.4, out: s.out });
      tone(s, { freq: 110, to: 41, dur: 0.9, level: 0.6, attack: 0.004, decay: 0.8 });
      hiss(s, { filter: "highpass", freq: 5000, q: 0.5, level: 0.1, attack: 0.004, decay: 0.9 });
    },
    (last) => (last ? band.hush(0.05, 0.9) : band.hush(0.3, 0.9))
  ),

  /** And down he comes. */
  fallApart: effect((s) => {
    slam();
    const out = envelope(s, { level: 0.2, attack: 0.01, decay: 1.4, hall: true });
    for (const d of [0, 1, 4]) wave(s, { wave: "sawtooth", freq: s.degree(d, -1), to: s.degree(d, -1) * 0.5, dur: 1.5, out });
  }),
};
