/**
 * Everything you hear is made here, as it is needed. This is the only file of it the rest of the game knows:
 * it switches the sound on and off, and has the band and every effect on it, by who makes them.
 *
 *   The player has the bells: each is the next note up, with a jingle after it. Everything else they strike
 *   is a muted string and a drum, on the root of whatever chord the band is on: in tune, and going nowhere.
 *   Every stroke starts with the same small tick, whatever it lands on, so that it is always their stroke.
 */
import { band } from "./band";
import { bells } from "./effects/bells";
import { bowstrings } from "./effects/bowstrings";
import { companions } from "./effects/companions";
import { king } from "./effects/king";
import { minions } from "./effects/minions";
import { paper } from "./effects/paper";
import { player } from "./effects/player";
import { shield } from "./effects/shield";
import { solids } from "./effects/solids";
import { story } from "./effects/story";
import { workshop } from "./effects/workshop";
import { BASS, RHYTHM } from "./harmony";
import { choirOf } from "./instruments/choir";
import { DRUMS, drumOf } from "./instruments/drumkit";
import { stringOf } from "./instruments/strings";
import { buildMixer, openMixer, type Mixer } from "./mixer";

let volumes = { sound: 1, music: 1 };

/** Tunes up before anybody has to play: every drum, and every string in the score, a few at a time. */
function tuneUp(mixer: Mixer): void {
  const strings = (n: number, low: number, touch: Parameters<typeof stringOf>[2]) =>
    Array.from({ length: n }, (_, i) => () => stringOf(mixer, low + i, touch));
  [
    ...DRUMS.map((name) => () => drumOf(mixer, name)),
    () => choirOf(mixer),
    ...strings(72, BASS, "pick"),
    ...strings(36, RHYTHM, "mute"),
    ...strings(36, RHYTHM, "harp"),
  ].forEach((make, i) => window.setTimeout(make, 40 + i * 14));
}

export const audio = {
  /** Browsers only allow sound after a gesture; call this from one. */
  unlock(): void {
    if (openMixer()) return audio.resume();
    const mixer = buildMixer(volumes.sound, volumes.music);
    tuneUp(mixer);
    band.join(mixer);
    audio.resume();
  },

  suspend(): void {
    const ctx = openMixer()?.ctx;
    if (ctx?.state === "running") void ctx.suspend();
  },

  resume(): void {
    const ctx = openMixer()?.ctx;
    // Not only "suspended": after a phone call Safari says "interrupted", and stays like that until asked.
    if (ctx && ctx.state !== "running" && ctx.state !== "closed") void ctx.resume().catch(() => {});
  },

  /** Both from 0 to 1. */
  setVolumes(sound: number, music: number): void {
    volumes = { sound, music };
    openMixer()?.setVolumes(sound, music);
  },

  band,
  bells,
  bowstrings,
  companions,
  king,
  minions,
  paper,
  player,
  shield,
  solids,
  story,
  workshop,
};
