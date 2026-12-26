/** What listen.mjs and scales.mjs need of the game: its sound, and enough of the score to know which note is which. */
import { LEAD, hz, pitch } from "@/audio/harmony";
import { SCORE, climb, phrase, type Mood } from "@/audio/score";

export { audio } from "@/audio/audio";
export { choirOf } from "@/audio/instruments/choir";
export { stringOf } from "@/audio/instruments/strings";
export { openMixer } from "@/audio/mixer";
export { barOf } from "@/audio/instruments/bars";
export { rubs } from "@/audio/through/turning";
export { LEAD, SCORE, climb, phrase, pitch };

/** What bell `k` of `n` sounds like there, in hertz. */
export const bellAt = (mood: Mood, k: number, n: number): number =>
  hz(pitch(SCORE[mood].form[0].bars[0].mode, LEAD, (mood === "home" ? climb : phrase)(mood, k, n)));
