/**
 * Inside the box: the page turning over, what you strike in there, and what six tools sound like when they are about to do
 * something. Card, wood, thread and the band's own instruments. You do some of this three times a second, so those are small,
 * and soft at the front, and have nothing in them that rings.
 */
import { band } from "../band";
import { BASS, CHORDS, LEAD, RHYTHM, chordPitch, hz, pitch, type Mode } from "../harmony";
import { strikeBar } from "../instruments/bars";
import { bow } from "../instruments/bow";
import { sing } from "../instruments/choir";
import { card, crackle, drum, edge, wood } from "../instruments/percussion";
import { chug, pluck } from "../instruments/strings";
import { hiss, tone } from "../instruments/tones";
import { ionian } from "../modes";
import { nextBlow } from "./king";
import { effect, leading, single, type Sound } from "./sound";

/** How the theme ends when it is let: five, one, five, and home. */
const ENDING = [4, 7, 11, 14] as const;

/** Something with a good deal of weight in it, meeting the floor. `heft` from 0 to 1. */
function thump(s: Sound, heft: number, at = 0): void {
  tone(s, { freq: 118, to: 40, glide: 0.09, at, dur: 0.2 + 0.3 * heft, level: 0.4 + 0.3 * heft, attack: 0.003, decay: 0.16 + 0.28 * heft });
  drum(s, { freq: s.chord(BASS + 12), at, level: 0.2 + 0.15 * heft, decay: 0.12 + 0.12 * heft });
  hiss(s, { filter: "lowpass", freq: 900, to: 180, q: 0.6, at, level: 0.3 + 0.3 * heft, attack: 0.002, decay: 0.07 + 0.12 * heft });
}

/** A wind-up, which has to be heard over everything, so the band leans away from it. `secs` is how long there is until it comes. */
const windUp = (make: (s: Sound, x: number, secs: number) => void, usual: number) => {
  const play = leading(
    effect<[x: number, secs: number]>(
      (s, x, secs) => {
        s.from(x);
        make(s, x, secs);
      },
      (_, secs) => band.attend(secs)
    )
  );
  return (x: number, secs = usual): void => play(x, secs);
};

/** Two blows closer together than this, in seconds, are part of the same flurry. */
const FLURRY = 0.3;
let lastBlow = -1;

export const inside = {
  /**
   * Through the page. It is a page: lifted, over, and flat again, in a tenth of a second, and it is the coming down flat that you hear.
   * Going to the back it falls and coming to the front it rises, by no more than you would notice if you were asked.
   * Inside the box this is what a dash sounds like, instead of `player.dash` and not as well as it.
   */
  through: single<[back: boolean]>((s, back) => {
    s.small();
    const air = s.about(1, 0.1);
    const [from, to] = back ? [1500, 760] : [800, 1500];
    hiss(s, { freq: from * air, to: to * air, q: 0.9, level: s.about(0.34, 0.1), attack: 0.018, decay: 0.05 });
    // And flat: the slap of it, the card under that, and a little of the note everybody is on.
    const at = 0.052;
    const slap = (back ? 780 : 960) * s.about(1, 0.05);
    hiss(s, { freq: slap, q: 1.7, level: s.about(1.4, 0.08), at, attack: 0.002, decay: 0.036 });
    tone(s, { wave: "triangle", freq: slap * 1.12, to: slap * 0.8, glide: 0.03, at, dur: 0.05, level: 0.15, attack: 0.002, decay: 0.045 });
    card(s, { at, level: s.about(0.15, 0.12), freq: (back ? 215 : 265) * s.about(1, 0.04) });
    tone(s, { freq: s.chord(RHYTHM, back ? 0 : 1), at: 0.058, dur: 0.1, level: 0.075, attack: 0.008, decay: 0.09 });
  }, 0.06),

  /**
   * The same, past the edge of something that was there: a wall, or a blow. A low octave under it, the string behind everything
   * plucked once, and the scrape of the card going by. It is heard a few times a minute, so it can be larger.
   */
  slip: single<[x: number, back: boolean]>((s, x, back) => {
    s.from(x);
    const f = s.chord(RHYTHM, back ? 0 : 1);
    tone(s, { freq: f * 0.5, dur: 0.2, level: 0.26, attack: 0.006, decay: 0.2 });
    drum(s, { freq: s.chord(BASS + 12), level: 0.3, decay: 0.14 });
    pluck(s, { midi: chordPitch(s.bar, RHYTHM, back ? 0 : 1), level: 0.24, ring: 0.3, touch: "harp", send: 0.2 });
    hiss(s, { freq: back ? 1700 : 1100, to: back ? 600 : 2300, q: 1.4, level: 0.7, attack: 0.012, decay: 0.09 });
    card(s, { at: 0.03, level: 0.3, freq: 210 });
  }, 0.1),

  /** There is something in the way on the other side. A knuckle on thick card, and it doesn't give. */
  knock: single<[x?: number]>((s, x = 500) => {
    s.small();
    s.from(x);
    drum(s, { freq: 92, level: 0.44, decay: 0.09 });
    card(s, { level: 0.34, freq: 165 });
    drum(s, { freq: 84, at: 0.075, level: 0.2, decay: 0.07 });
  }, 0.12),

  /**
   * The `k`th brad in a row without coming down. They say the theme as this place has it, as the bells did, and each keeps
   * its note: a steel tine on the front of the page, and on the back a softer one, with felt on the hammer and an octave in it.
   * Nobody in the band has that one, or it would only be another note of theirs.
   */
  brad: effect<[k: number, x: number]>(
    (s, k, x) => {
      s.mixer.makeWay();
      s.from(x);
      const midi = pitch(s.mode, LEAD, band.theme(k));
      const who = band.reversed ? "felt" : "tine";
      strikeBar(s, { who, midi, level: who === "tine" ? 0.47 : 0.49, ring: 0.36, send: 0.14 });
      // The head of the pin, going down flat; and under the first note of each four a little of the string that is behind it all.
      card(s, { level: 0.13, freq: 330 });
      if (k % 4 === 0) pluck(s, { midi: midi - 12, level: 0.16, ring: 0.3, touch: "harp" });
    },
    () => band.leanBack()
  ),

  /** The two halves of a pair of shears meeting. */
  snip: single<[x: number]>((s, x) => {
    s.from(x);
    hiss(s, { freq: 1500, to: 2700, q: 1.6, level: 0.75, attack: 0.045, decay: 0.03 });
    card(s, { at: 0.058, level: 0.34, freq: 390 });
    hiss(s, { freq: 2300, to: 1500, q: 1.4, level: 0.7, at: 0.058, attack: 0.002, decay: 0.04 });
    wood(s, { freq: s.chord(RHYTHM + 12), at: 0.06, level: 0.15, decay: 0.07 });
  }, 0.1),

  /** A thread, cut. It was tight, so there is a note in it; and then whatever it was holding goes. */
  thread: effect<[x: number]>((s, x) => {
    s.from(x);
    const string = pluck(s, { midi: chordPitch(s.bar, RHYTHM + 12, 1), level: 0.17, ring: 0.16, touch: "harp", send: 0.15 });
    string.playbackRate.setValueAtTime(1, s.now + 0.03);
    string.playbackRate.exponentialRampToValueAtTime(0.6, s.now + 0.2);
    card(s, { level: 0.09, freq: 420 });
    hiss(s, { freq: 1300, to: 480, q: 0.8, level: 0.3, at: 0.07, attack: 0.06, decay: 0.2 });
  }),

  /** Something heavy coming down, and staying there. `hard` from 0 to 1. */
  land: single<[x: number, hard?: number]>((s, x, hard = 1) => {
    s.from(x);
    thump(s, hard);
    card(s, { level: 0.4 * hard, freq: 150 });
  }, 0.1),

  /** The same with ink on it: down, and then the paper coming away from it wet. */
  print: single<[x: number]>((s, x) => {
    s.from(x);
    thump(s, 0.9);
    card(s, { level: 0.5, freq: 190 });
    hiss(s, { freq: 620, to: 1500, q: 2.2, level: 0.62, at: 0.13, attack: 0.07, decay: 0.07 });
    crackle(s, { at: 0.17, dur: 0.09, grains: 3, freq: 1200, level: 0.7 });
  }, 0.12),

  /** One of the presses in the post room. It does this all day, so it isn't loud. */
  press: single<[x: number]>((s, x) => {
    s.small();
    s.from(x);
    thump(s, 0.15);
    hiss(s, { freq: 1100, to: 420, q: 0.8, level: 0.3, at: 0.07, attack: 0.03, decay: 0.16 });
  }, 0.1),

  /**
   * One of your blows, telling. Each is the next note of the theme, on a harp, over all the wood there is. When they come quickly
   * they are only the harp and a little wood, so that a flurry of them is a run up the theme and not a drum solo.
   */
  bossHurt: effect<[x: number]>((s, x) => {
    s.mixer.makeWay();
    s.from(x);
    const alone = s.now - lastBlow > FLURRY;
    lastBlow = s.now;
    pluck(s, { midi: nextBlow(s), level: 0.28, ring: 0.34, send: 0.2, touch: "harp" });
    drum(s, { freq: s.chord(BASS + 5), level: alone ? 0.32 : 0.2, decay: alone ? 0.2 : 0.12 });
    card(s, { level: alone ? 0.24 : 0.14, freq: 240 });
    if (!alone) return;
    edge(s, { level: 0.11 });
    chug(s, { low: CHORDS, notes: [0, 1], level: 0.18, ring: 0.14, touch: "harp" });
  }),

  /** Off its feet: three steps down, none of them where it meant to put them. */
  stagger: effect<[x: number]>((s, x) => {
    s.from(x);
    [9, 7, 4].forEach((d, i) => {
      const at = [0, 0.13, 0.3][i];
      wood(s, { freq: s.degree(d) * [1, 0.985, 0.97][i], at, level: 0.6 - i * 0.06, decay: 0.18 });
      drum(s, { freq: s.chord(BASS + 12), at, level: 0.24 + i * 0.05, decay: 0.12 });
    });
    hiss(s, { freq: 900, to: 380, q: 0.8, level: 0.3, at: 0.3, attack: 0.02, decay: 0.2 });
  }),

  /** A section of it, gone. Everything stops for a moment to look. Call it with `band.press`, which is what they do next. */
  breakSection: leading(
    effect<[x: number]>(
      (s, x) => {
        thump(s, 1);
        chug(s, { low: CHORDS, notes: [0, 1, 2, 4], level: 0.42, ring: 0.7, send: 0.4 });
        const out = s.at(x);
        [330, 270, 220, 180].forEach((freq, i) => card(s, { at: 0.05 + i * 0.075, level: 0.55 - i * 0.09, freq, out }));
        hiss(s, { freq: 1500, to: 500, q: 0.7, level: 0.8, attack: 0.012, decay: 0.36, out });
        crackle(s, { at: 0.05, dur: 0.4, grains: 6, freq: 1500, level: 0.9 });
        // The first two notes of the theme, for you: that is an edge mended.
        [0, 1].forEach((k) =>
          strikeBar(s, { who: "tine", midi: pitch(s.mode, LEAD, band.theme(k)), at: 0.42 + k * 0.13, level: 0.2, ring: 0.5, send: 0.35 })
        );
      },
      () => band.hush(0.22, 0.8)
    )
  ),

  /** And it is over. One wide chord with the band sinking under it, and the first half of the theme going on by itself over the top. */
  bossDown: leading(
    effect<[x: number]>(
      (s, x) => {
        thump(s, 1);
        thump(s, 0.6, 0.34);
        const m = s.mode;
        [0, 4, 7, 11, 14].forEach((d, i) =>
          pluck(s, { midi: pitch(m, 40, d), at: i * 0.022, level: 0.36, ring: 1.8, send: 0.5, touch: "harp" })
        );
        [0, 1, 2, 3].forEach((k) =>
          strikeBar(s, { who: "tine", midi: pitch(m, LEAD, band.theme(k)), at: 0.5 + k * 0.24, level: 0.2 - k * 0.02, ring: 1, send: 0.6 })
        );
        [4, 7, 11].forEach((d) => sing(s, { midi: pitch(m, LEAD, d), at: 0.25, level: 0.05, dur: 2, swell: 0.8 }));
        hiss(s, { freq: 1200, to: 260, q: 0.7, level: 0.8, attack: 0.02, decay: 0.8, out: s.at(x) });
        [300, 230, 190, 160, 140].forEach((freq, i) => card(s, { at: 0.12 + i * 0.11 + i * i * 0.012, level: 0.42 - i * 0.06, freq }));
      },
      () => band.hush(0.12, 2.4)
    )
  ),

  /** PUNCH, squeezing his spring: a creak going up in jerks, and a hungry breath in. The bite is `land`. */
  punchChomp: windUp((s, _, secs) => {
    const jerks = 5;
    const f = s.chord(CHORDS);
    for (let i = 0; i < jerks; i++) {
      const at = secs * 0.8 * (i / jerks) ** 0.8;
      tone(s, {
        wave: "triangle",
        freq: f * (1 + i * 0.17),
        to: f * (1.13 + i * 0.17),
        at,
        dur: 0.075,
        level: 0.44,
        attack: 0.012,
        decay: 0.06,
      });
      card(s, { at, level: 0.24, freq: 230 + i * 26 });
    }
    hiss(s, { freq: 420, to: 1150, q: 1.6, level: 0.75, at: secs * 0.25, attack: secs * 0.55, decay: secs * 0.16 });
  }, 0.55),

  /** THE SHEARS, opening: one long whisper of steel that gets narrower, with two notes singing in it, a fifth apart, as a saw does. */
  bladeSweep: windUp((s, _, secs) => {
    hiss(s, { freq: 1100, to: 2300, q: 3.4, level: 1, attack: secs * 0.8, decay: secs * 0.18 });
    [0, 1].forEach((k) => {
      const midi = chordPitch(s.bar, RHYTHM + 12, k);
      bow(s, { who: "saw", midi, at: secs * 0.3 * k, level: 0.15, dur: secs * (k ? 0.64 : 0.88), slide: 3 });
    });
    card(s, { level: 0.2, freq: 390 });
  }, 0.55),

  /** COMPASS, turning on her point: a ratchet that goes round the chord, quicker and quicker, with a good solid table under it, and a pencil. */
  compassTurn: windUp((s, _, secs) => {
    const teeth = 8;
    for (let i = 0; i < teeth; i++) {
      const at = secs * 0.92 * (i / teeth) ** 0.72;
      wood(s, { freq: s.chord(RHYTHM, [0, 1, 2, 4][i % 4]), at, level: 0.42 + 0.026 * i, decay: 0.075 });
      card(s, { at, level: 0.17 + 0.014 * i, freq: 410 });
    }
    hiss(s, { freq: 1300, to: 1900, q: 2.2, level: 0.5, attack: secs * 0.7, decay: secs * 0.24 });
  }, 0.6),

  /** BLOT, gathering itself: three round bubbles, each bigger and lower than the last. */
  blotSplash: windUp((s, _, secs) => {
    [0, 0.36, 0.7].forEach((u, i) => {
      const f = 330 - i * 80;
      const at = u * secs;
      tone(s, { freq: f * 0.55, to: f * 1.25, glide: 0.09, at, dur: 0.12, level: 0.42 + i * 0.05, attack: 0.012, decay: 0.1 });
      // The skin of it, giving. Without this a telephone has nothing to play.
      tone(s, { wave: "triangle", freq: f * 1.6, to: f * 3.9, glide: 0.08, at, dur: 0.09, level: 0.17, attack: 0.014, decay: 0.07 });
    });
    hiss(s, { filter: "lowpass", freq: 320, to: 860, q: 2.4, level: 0.6, attack: secs * 0.75, decay: secs * 0.2 });
  }, 0.55),

  /** THE STAMP, clearing his throat. Left, right, and then there is nothing at all where he is going to be. */
  stampSlam: windUp((s, _, secs) => {
    [0, 0.3].forEach((u, i) => {
      const at = u * secs;
      wood(s, { freq: s.chord(CHORDS + 12, i), at, level: 0.56, decay: 0.15 });
      card(s, { at, level: 0.56, freq: 200 - i * 24 });
    });
    hiss(s, { filter: "lowpass", freq: 700, to: 240, q: 1, level: 0.4, at: secs * 0.34, attack: secs * 0.1, decay: secs * 0.3 });
  }, 0.6),

  /** THE HAND, going up: all the air in the room moving, and one low bowed fifth under it. */
  handSlap: windUp((s, _, secs) => {
    hiss(s, { freq: 190, to: 620, q: 0.7, level: 1.05, attack: secs * 0.75, decay: secs * 0.24 });
    [0, 1].forEach((k) =>
      bow(s, { who: "cello", midi: chordPitch(s.bar, CHORDS, k), level: 0.13, dur: secs * 0.86, slide: 2, soft: true })
    );
  }, 0.8),

  /** And one finger of it bent back behind the thumb: a string pulled, and pulled, and held. */
  handFlick: windUp((s, _, secs) => {
    [0, 0.2, 0.36].forEach((u, i) => pluck(s, { midi: chordPitch(s.bar, RHYTHM, i), at: u * secs, level: 0.3, ring: 0.07, touch: "harp" }));
    const f = s.chord(RHYTHM, 2);
    tone(s, {
      wave: "triangle",
      freq: f * 0.75,
      to: f,
      glide: secs * 0.45,
      at: secs * 0.4,
      dur: secs * 0.5,
      level: 0.2,
      attack: secs * 0.3,
      decay: secs * 0.2,
    });
  }, 0.5),

  /** Ink, rising or draining: something round and wet, somewhere behind the wall. */
  ink: single<[x: number]>((s, x) => {
    s.small();
    s.from(x);
    const f = s.about(250, 0.22);
    tone(s, { freq: f * 0.6, to: f * 1.2, glide: 0.07, dur: 0.1, level: 0.2, attack: 0.014, decay: 0.08 });
    tone(s, { freq: f * 0.8, to: f * 1.5, glide: 0.06, at: s.about(0.12, 0.3), dur: 0.08, level: 0.13, attack: 0.012, decay: 0.065 });
    hiss(s, { filter: "lowpass", freq: 480, q: 1.4, level: 0.16, attack: 0.05, decay: 0.16 });
  }, 0.16),

  /** One join in a belt going over its roller. */
  belt: single<[x: number]>((s, x) => {
    s.small();
    s.from(x);
    card(s, { level: 0.11, freq: s.about(180, 0.05) });
    card(s, { at: 0.05, level: 0.06, freq: s.about(150, 0.05) });
  }, 0.16),

  /**
   * You have gained a side. It is the end of the theme, the part that was kept back all through the first game until you were home: five, one,
   * five, and home, in the major wherever you are. `n` is how many sides you have now, up to six, and there is one more note in
   * the last chord for each.
   */
  face: leading(
    effect<[n?: number]>(
      (s, n = 6) => {
        const mode: Mode = { root: s.mode.root, scale: ionian };
        const beat = 0.21;
        // The side of you folding up into its place.
        hiss(s, { freq: 700, to: 1900, q: 0.8, level: 0.55, attack: 0.16, decay: 0.12 });
        card(s, { at: 0.26, level: 0.5, freq: 230 });
        ENDING.forEach((d, i) => {
          const at = 0.3 + i * beat;
          const last = i === ENDING.length - 1;
          const midi = pitch(mode, LEAD, d);
          strikeBar(s, { who: "tine", midi, at, level: 0.27, ring: last ? 1.6 : 0.6, send: 0.45 });
          pluck(s, { midi, at, level: 0.32, ring: last ? 1.8 : 0.6, send: 0.35, touch: "harp", keep: true });
          pluck(s, {
            midi: pitch(mode, LEAD, d) - 12,
            at: at + 0.01,
            level: 0.2,
            ring: last ? 1.8 : 0.5,
            send: 0.3,
            touch: "harp",
            keep: true,
          });
        });
        const at = 0.3 + 3 * beat;
        drum(s, { freq: hz(pitch(mode, BASS, 0)), at, level: 0.45, decay: 0.5 });
        [0, 4, 9, 11, 7, 16].slice(0, Math.max(1, Math.min(6, n))).forEach((d, i) => {
          const midi = pitch(mode, CHORDS, d);
          pluck(s, { midi, at: at + 0.03 + i * 0.045, level: 0.28, ring: 1.8, send: 0.5, touch: "harp", keep: true });
          sing(s, { midi: midi + 12, at, level: 0.05, dur: 1.9, swell: 0.5 });
        });
      },
      () => band.hush(0.1, 3)
    )
  ),

  /** The lid, coming up: a long wide breath, a chord going up through three octaves, and people singing in the light. */
  lid: leading(
    effect(
      (s) => {
        const mode: Mode = { root: s.mode.root, scale: ionian };
        hiss(s, { freq: 260, to: 1500, q: 0.6, level: 0.9, attack: 0.8, decay: 0.9 });
        tone(s, { freq: hz(pitch(mode, BASS, 0)), dur: 2, level: 0.34, attack: 0.5, decay: 1.4 });
        [0, 4, 7, 8, 9, 11, 14, 16, 18].forEach((d, i) =>
          pluck(s, { midi: pitch(mode, CHORDS, d), at: 0.25 + i * 0.095, level: 0.27, ring: 1.8, send: 0.5, touch: "harp" })
        );
        [4, 7, 9, 11].forEach((d) => sing(s, { midi: pitch(mode, LEAD, d), at: 0.5, level: 0.075, dur: 2.4, swell: 1.1 }));
      },
      () => band.hush(0.2, 2.6)
    )
  ),
};
