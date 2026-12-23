/** What listen.mjs and scales.mjs need of the game: its sound, and enough of the score to know which note is which. */
import { LEAD, hz, pitch } from "@/audio/harmony";
import { SCORE, climb, type Mood } from "@/audio/score";

export { audio } from "@/audio/audio";
export { choirOf } from "@/audio/instruments/choir";
export { stringOf } from "@/audio/instruments/strings";
export { openMixer } from "@/audio/mixer";
export { LEAD, SCORE, climb, pitch };

/** What bell `k` of `n` sounds like there, in hertz. */
export const bellAt = (mood: Mood, k: number, n: number): number => hz(pitch(SCORE[mood].form[0].bars[0].mode, LEAD, climb(mood, k, n)));
