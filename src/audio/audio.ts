/**
 * Everything you hear is made here, as it is needed. This is the only file of it the rest of the game knows:
 * it switches the sound on and off, and has the band and every effect on it, by who makes them.
 *
 *   The player has the bells: each is the next note of the theme, and short. Everything else they strike
 *   is a muted string and a drum, on the root of whatever chord the band is on: in tune, and going nowhere.
 *   Every stroke starts with the same small tick, whatever it lands on, so that it is always their stroke.
 */
import { band } from "./band";
import { bells } from "./effects/bells";
import { bowstrings } from "./effects/bowstrings";
import { companions } from "./effects/companions";
import { inside } from "./effects/inside";
import { king } from "./effects/king";
import { minions } from "./effects/minions";
import { paper } from "./effects/paper";
import { player } from "./effects/player";
import { shield } from "./effects/shield";
import { solids } from "./effects/solids";
import { leading } from "./effects/sound";
import { story } from "./effects/story";
import { workshop } from "./effects/workshop";
import { BASS, RHYTHM } from "./harmony";
import { choirOf } from "./instruments/choir";
import { DRUMS, drumOf } from "./instruments/drumkit";
import { barOf } from "./instruments/bars";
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
    () => barOf(mixer, "tine"),
    () => barOf(mixer, "wood"),
    () => barOf(mixer, "felt"),
    ...strings(72, BASS, "pick"),
    ...strings(36, RHYTHM, "mute"),
    ...strings(36, RHYTHM, "harp"),
    ...strings(36, RHYTHM, "quill"),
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

  /** One note, as loud as that slider has just been put. By itself, because while you choose, everything else is stopped. */
  sample(level: number): void {
    if (level <= 0) return;
    const ctx = new AudioContext();
    const out = ctx.createGain();
    out.connect(ctx.destination);
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(0.25 * level, ctx.currentTime + 0.004);
    out.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
    [523.25, 1046.5].forEach((freq, i) => {
      const o = ctx.createOscillator();
      o.frequency.value = freq;
      o.connect(out);
      o.start();
      o.stop(ctx.currentTime + 0.95);
      if (i) o.onended = () => void ctx.close();
    });
  },

  band,
  // A bell, and his shield going, are what you most want to hear.
  bells: { ...bells, ring: leading(bells.ring) },
  bowstrings,
  companions,
  inside,
  king,
  minions,
  paper,
  player,
  shield: { ...shield, shatter: leading(shield.shatter) },
  solids,
  story,
  workshop,
};
