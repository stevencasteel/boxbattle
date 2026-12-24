/** The scenes between the fights, and the end. */
import { band } from "../band";
import { CHORDS, LEAD, RHYTHM, hz, pitch } from "../harmony";
import { pipe } from "../instruments/organ";
import { card, drum, mallet } from "../instruments/percussion";
import { pluck } from "../instruments/strings";
import { hiss, tone } from "../instruments/tones";
import { SCORE } from "../score";
import { effect, single } from "./sound";

/** The last chord there is. */
const HOME = SCORE.home.form[1].bars[0];
/** What he plays under the first seven notes of the ending, each a third or a fifth or so below. */
const UNDER = [2, 4, 7, 6, 2, 4, 9] as const;

export const story = {
  /** The one big bell over the title. */
  tollTitle: effect((s) => {
    mallet(s, { freq: s.degree(0, 0), level: 0.5, decay: 3.2, send: 0.9 });
    mallet(s, { freq: s.degree(4, 0) * 1.004, level: 0.2, decay: 2.4, send: 0.6 });
  }),

  /** Something small arriving, all of a sudden. */
  pop: effect((s) => {
    tone(s, { freq: s.chord(RHYTHM), to: s.chord(RHYTHM, 2), glide: 0.07, dur: 0.13, level: 0.4, attack: 0.002, decay: 0.11 });
    hiss(s, { freq: 900, q: 1.2, level: 0.26, attack: 0.001, decay: 0.07 });
  }),

  /** Something small landing. He can bounce along a falling floor, so not every time he touches it. */
  thud: single((s) => {
    s.small();
    drum(s, { freq: s.chord(CHORDS), level: 0.5, decay: 0.18 });
    hiss(s, { freq: 700, to: 420, q: 0.8, level: 0.24, attack: 0.001, decay: 0.05 });
  }, 0.2),

  /** One more on a count. */
  tick: effect((s) => {
    s.small();
    card(s, { level: 0.22, freq: 420 });
  }),

  /**
   * The `i`th side of a box coming up, of six. Card, and very quietly under it the long way home: down the
   * scale over six, four, one, two, five; and then there.
   */
  raiseSide: effect(
    (s, i: number) => {
      const { mode } = HOME;
      card(s, { level: 0.16 });
      hiss(s, { freq: 2600, to: 1500, q: 1.1, level: 0.4, attack: 0.03, decay: 0.06 });
      const root = [5, 3, 0, 1, 4, 0][i];
      const at = 0.09;
      const last = i === 5;
      // The one before the last leans on the fourth, and only then lets go of it.
      const over = [
        [9, 11],
        [10, 12],
        [9, 11],
        [8, 10],
        [7, 8],
        [4, 9],
      ][i];
      pluck(s, { midi: pitch(mode, 36, root), at, level: 0.17, ring: last ? 1.8 : 1.3, send: 0.5, touch: "harp" });
      over.forEach((d, j) =>
        pluck(s, { midi: pitch(mode, LEAD, d), at: at + 0.05 + j * 0.045, level: 0.1, ring: 1.5, send: 0.5, touch: "harp" })
      );
      const top = [11, 10, 9, 8, 7, 7][i];
      mallet(s, { freq: hz(pitch(mode, LEAD, top)), at: at + 0.12, level: 0.07, decay: last ? 2.6 : 1.1, send: 0.7 });
      if (i === 4) mallet(s, { freq: hz(pitch(mode, LEAD, 6)), at: at + 0.46, level: 0.055, decay: 0.9, send: 0.7 });
      if (last)
        [7, 11, 14].forEach((d, j) =>
          pluck(s, { midi: pitch(mode, LEAD, d), at: at + 0.2 + j * 0.05, level: 0.11, ring: 1.7, send: 0.6, touch: "harp" })
        );
    },
    () => band.hush(0.25, 2.4)
  ),

  /** How it ends: the riff from home, all of it, let ring. You have the tune and he goes under it, and at the end he has the thirds and you have the rest. */
  finalNote: effect((s, i: number) => {
    const m = HOME.mode;
    const d = SCORE.home.riff[i];
    pluck(s, { midi: pitch(m, LEAD, d), level: 0.5, ring: 1.8, send: 0.7 });
    mallet(s, { freq: hz(pitch(m, LEAD, d)), level: 0.1, decay: 2.4, send: 0.7 });
    if (i < 7) pipe(s, { midi: pitch(m, LEAD, UNDER[i]), level: 0.06, dur: 0.5 });
    else {
      for (const third of [2, 9]) pipe(s, { midi: pitch(m, LEAD, third), level: 0.075, dur: 2.4 });
      [0, 4, 8, 11, 13].forEach((q, k) => pluck(s, { midi: pitch(m, 41, q), at: 0.02 + k * 0.03, level: 0.36, ring: 1.8, send: 0.7 }));
    }
  }),
};
