/** The king's folded paper things: the frog, the dart, the pinwheel, the crane and the dancers. */
import { CHORDS } from "../harmony";
import { card, crackle, drum, edge } from "../instruments/percussion";
import { hiss, shiver, tone } from "../instruments/tones";
import { single } from "./sound";

export const minions = {
  /** The frog, pressing itself flat. */
  squat: single((s, x: number) => {
    s.mixer.makeWay();
    s.from(x);
    [0, 0.06, 0.11, 0.15].forEach((d, i) => hiss(s, { freq: 1500 - i * 200, q: 4, level: 1.9, at: d, attack: 0.004, decay: 0.035 }));
    tone(s, { wave: "triangle", freq: 260, to: 170, dur: 0.2, level: 0.22, attack: 0.03, decay: 0.15 });
  }),

  /** And off. A bent card, let go. */
  hop: single((s, x: number) => {
    s.from(x);
    card(s, { level: 0.5, freq: 330 });
    tone(s, { wave: "triangle", freq: 210, to: 560, glide: 0.1, dur: 0.15, level: 0.44, attack: 0.004, decay: 0.13 });
    hiss(s, { freq: 1300, to: 3200, q: 0.9, level: 1.1, attack: 0.012, decay: 0.11 });
  }),

  /** And down, on its stomach. */
  plop: single((s, x: number) => {
    s.from(x);
    drum(s, { freq: 130, level: 0.4, decay: 0.12 });
    hiss(s, { freq: 1200, to: 700, q: 0.8, level: 1.6, attack: 0.001, decay: 0.05 });
  }),

  /** You came down on it while it was flat. It has been waiting all its life for this. */
  fling: single((s, x: number) => {
    s.from(x);
    edge(s, { level: 0.6 });
    drum(s, { freq: s.chord(CHORDS), level: 0.45, decay: 0.2 });
    card(s, { level: 0.6, freq: 380 });
    // Boing: a ruler on the edge of a desk, being let further and further in.
    const boing = tone(s, { wave: "triangle", freq: 150, to: 620, glide: 0.4, dur: 0.45, level: 0.72, attack: 0.004, decay: 0.44 });
    shiver(s, boing.detune, { rate: [17, 34], depth: [420, 60], over: 0.45, dur: 0.5 });
    hiss(s, { freq: 700, to: 4200, q: 0.8, level: 2.6, at: 0.02, attack: 0.05, decay: 0.38 });
    crackle(s, { at: 0.05, dur: 0.3, grains: 4, freq: 3000, level: 0.7 });
  }),

  /** The dart, with its nose up: a paper wing starting to buzz. */
  sight: single((s, x: number) => {
    s.mixer.makeWay();
    s.from(x);
    for (let i = 0; i < 7; i++)
      hiss(s, { freq: 1700 + i * 170, q: 5, level: 0.5 + i * 0.12, at: 0.5 * (1 - (1 - i / 7) ** 1.7), attack: 0.003, decay: 0.03 });
  }),

  /** And down its line. It takes `secs` seconds, and it is loudest where it is lowest. */
  dive: single((s, x: number, secs: number) => {
    s.from(x);
    hiss(s, { freq: 1100, to: 3000, q: 1.6, level: 1.1, attack: secs * 0.45, decay: secs * 0.4 });
    tone(s, { wave: "triangle", freq: 680, to: 300, glide: secs * 0.55, dur: secs, level: 0.1, attack: secs * 0.45, decay: secs * 0.4 });
  }),

  /** One sail of the pinwheel going by, and how fast. */
  sail: single((s, speed: number, x: number) => {
    s.from(x);
    hiss(s, { freq: 1100 + 1500 * speed, q: 3, level: 0.35 + 0.8 * speed, attack: 0.003, decay: 0.03 });
    tone(s, { wave: "triangle", freq: 300 + 260 * speed, dur: 0.03, level: 0.05 + 0.1 * speed, attack: 0.001, decay: 0.026 });
  }),

  /** A lot of air, all at once and then for `secs` seconds. */
  gust: single((s, x: number, secs: number) => {
    s.from(x);
    hiss(s, { freq: 480, to: 900, q: 0.6, level: 1.5, attack: 0.08, decay: secs * 0.9 });
    hiss(s, { freq: 1500, to: 2600, q: 0.9, level: 0.6, attack: 0.05, decay: secs * 0.7 });
    crackle(s, { at: 0.05, dur: secs * 0.7, grains: 6, freq: 2600, level: 0.35 });
  }),

  /** One small foot, on a bell it has its wings round. */
  shuffle: single((s, x: number) => {
    s.small();
    hiss(s, { freq: 1500 + Math.random() * 500, q: 2.5, level: 0.22, attack: 0.006, decay: 0.035, out: s.at(x) });
  }),

  /** All wings and no going anywhere. */
  flutter: single((s, x: number) => {
    s.small();
    s.from(x);
    [0, 0.075, 0.14, 0.2, 0.26].forEach((d, i) =>
      hiss(s, { freq: 1500 - i * 110, to: 800, q: 1.1, level: 1 - i * 0.14, at: d, attack: 0.012, decay: 0.04 })
    );
  }),

  /** What it thinks of you. */
  rude: single((s, x: number) => {
    s.from(x);
    const lips = s.mixer.ctx.createBiquadFilter();
    lips.type = "bandpass";
    lips.frequency.value = 900;
    lips.Q.value = 0.8;
    lips.connect(s.out);
    // Two lips, or whatever it has: a flap of paper opening and shutting too slowly to be a note.
    [0, 0.031, 0.06, 0.09, 0.121, 0.154, 0.19, 0.229, 0.272].forEach((d, i) =>
      tone(s, {
        wave: "sawtooth",
        freq: 172 - i * 6,
        to: 118,
        at: d,
        dur: 0.02,
        level: 0.8 - i * 0.04,
        attack: 0.002,
        decay: 0.02,
        out: lips,
      })
    );
    hiss(s, { freq: 1900, to: 1200, q: 0.8, level: 0.5, attack: 0.03, decay: 0.26 });
  }),

  /** Paper hands taking hold. */
  grip: single((s, x: number) => {
    s.from(x);
    [0, 0.09, 0.18].forEach((d, i) => card(s, { at: d, level: 0.3, freq: 330 + i * 60 }));
  }),

  /** Round once, all together, skirts out, in `secs` seconds. */
  whirl: single((s, x: number, secs: number) => {
    s.from(x);
    for (let i = 0; i < 6; i++)
      hiss(s, {
        freq: i % 2 ? 1700 : 1100,
        to: i % 2 ? 1100 : 1900,
        q: 1.2,
        level: 1.3 - i * 0.1,
        at: (i * secs) / 6.5,
        attack: secs * 0.07,
        decay: secs * 0.1,
      });
  }),
};
