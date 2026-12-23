import { save } from "@/game/save";
import { SCORE, barLength, bone, climb, tone, voice, type Bar, type Mode, type Mood, type Note, type Section, type Zone } from "./score";

/**
 * Everything you hear is made here, as it is needed: plucked strings, a kit, a whistle, a choir, an organ, a
 * stone room.
 * What it plays is in score.ts.
 *
 *   The player has the bells: each is the next note up, with a jingle after it. Everything else they strike
 *   is a muted string and a drum, on the root of whatever chord the band is on: in tune, and going nowhere.
 *   Every stroke starts with the same small tick, whatever it lands on, so that it is always their stroke.
 *   The king is the organ: his pipes fire in threes, out of the same eight notes.
 *   The band listens: the longer you stay up, the more of it plays. Land, and it closes back down. Anything
 *   it does about you it does on the next beat, and when you ring a bell whoever has the tune leans back.
 */
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** The lowest home note each of them will use. The tune sits above it, around and over middle C. */
const LEAD = 50;
const RHYTHM = 50;
const CHORDS = 38;
const BASS = 28;

/** As many sounds as there may be at one time. */
const MOST = 29;

/** Plucked with a pick, with the side of the hand on it, or with the soft of a finger half way along. */
type Touch = "pick" | "mute" | "harp";
const TOUCH = {
  pick: { soft: 0.62, along: 6, ring: 1, secs: 1.7 },
  mute: { soft: 0.4, along: 5, ring: 0.16, secs: 0.42 },
  harp: { soft: 0.26, along: 2.3, ring: 1.15, secs: 1.8 },
} as const;

type Drum = "kick" | "snare" | "ghost" | "rim" | "hat" | "open" | "ride" | "crash" | "tom" | "skin";
/** What a letter in the drum part means: which, how hard, how fast it is played back, and from which side. */
const KIT: Record<string, readonly [Drum, number, number, -1 | 0 | 1]> = {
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
/** The note the choir was recorded on, so to speak. Close to middle C, and a whole number of waves long. */
const SUNG = 262;

class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private band!: GainNode;
  private bandTone!: BiquadFilterNode;
  private duck!: GainNode;
  private hall!: GainNode;
  private layers!: Record<"bass" | "drums" | "tap" | "weave" | "chords" | "pad" | "tune", GainNode>;
  /** The kit, from left to right. */
  private sides!: AudioNode[];
  private guitar!: AudioNode;
  private reeds!: Record<"whistle" | "pipes", PeriodicWave>;
  private wobble!: GainNode;
  private leaning!: GainNode;
  private noise!: AudioBuffer;
  private timer = 0;
  private nextStep = 0;
  private step = 0;
  private mood: Mood = "title";
  private playing = false;
  private chain = 0;
  /** The band has heard that something has changed, and will do something about it on the next beat. */
  private stirred = false;
  /** Whether the tune has been let in, and whether anybody is playing it in this bar. */
  private let = false;
  private singing = false;
  /** What is being played: which part of the form, since when, and how many times it has been right round. */
  private section: Section = SCORE.title.form[0];
  private place = 0;
  private from = 0;
  private pass = 0;
  /** Where to go instead, and not before when. */
  private cued: { place: number; t: number } | null = null;
  /** Bars for the drums to sit out. */
  private hole = 0;
  /** He is down to his last. */
  private last = false;
  /** What chord we are on, and what chord we will be on shortly. */
  private bars: { t: number; bar: Bar }[] = [{ t: 0, bar: SCORE.title.form[0].bars[0] }];
  private echo!: DelayNode;
  private readonly strings = new Map<string, AudioBuffer>();
  private readonly drums = new Map<Drum, AudioBuffer>();
  private choir: AudioBuffer | null = null;
  /** Long notes that somebody is still holding. */
  private held: { gain: AudioParam; until: number }[] = [];
  /** Everything making a noise: until when, and if it can be stopped short, how loud it was and since when. */
  private sounding: { until: number; at: number; vel: number; cut?: (t: number) => void }[] = [];
  private readonly lately = new Map<string, number>();
  private lead!: AudioNode;

  /** Browsers only allow sound after a gesture; call this from one. */
  unlock = () => {
    if (!this.ctx) this.build(new AudioContext({ latencyHint: "interactive" }));
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  };

  get running(): boolean {
    return this.ctx?.state === "running";
  }

  private build(ctx: AudioContext): void {
    this.ctx = ctx;
    const gain = (v: number, to: AudioNode) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(to);
      return g;
    };

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    // The limiter lets the first milliseconds of a hit through; this rounds them off instead of clipping.
    const ceiling = ctx.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / 1024 - 1) * 2;
      const a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36));
    }
    ceiling.curve = curve;
    ceiling.connect(ctx.destination);
    limiter.connect(gain(0.8 / 2, ceiling));

    this.master = gain(1.15, limiter);
    this.sfx = gain(save.sound, this.master);
    this.band = gain(save.music, this.master);
    this.duck = gain(1, this.band);
    this.bandTone = ctx.createBiquadFilter();
    this.bandTone.type = "lowpass";
    this.bandTone.frequency.value = 600;
    this.bandTone.Q.value = 0.4;
    this.bandTone.connect(this.duck);

    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;

    // A stone hall: two seconds of darkening, decorrelated noise.
    const ir = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.45 * t);
        d[i] = lp * Math.pow(1 - t, 2.6);
      }
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    this.hall = gain(1, verb);
    verb.connect(gain(0.5, this.master));

    // A small clean amplifier: no mud, some bite, barely breaking up.
    const amp = (to: AudioNode, pan: number, edge = 3.5) => {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(to);
      const warm = ctx.createWaveShaper();
      const c = new Float32Array(1025);
      for (let i = 0; i < c.length; i++) c[i] = Math.tanh((i / 512 - 1) * 1.6) / Math.tanh(1.6);
      warm.curve = c;
      warm.connect(p);
      const bite = ctx.createBiquadFilter();
      bite.type = "peaking";
      bite.frequency.value = 2300;
      bite.gain.value = edge;
      bite.connect(warm);
      // The wood of it.
      const body = ctx.createBiquadFilter();
      body.type = "peaking";
      body.frequency.value = 270;
      body.Q.value = 0.8;
      body.gain.value = 3;
      body.connect(bite);
      const low = ctx.createBiquadFilter();
      low.type = "highpass";
      low.frequency.value = 130;
      low.connect(body);
      return low;
    };
    // Whoever has the tune stands where the bells are, so there is a hand on this.
    this.leaning = gain(1, this.duck);
    // The bass has a bit of a growl, which is also the only part of it a telephone can play.
    const growl = ctx.createWaveShaper();
    const g = new Float32Array(1025);
    for (let i = 0; i < g.length; i++) g[i] = Math.tanh((i / 512 - 1) * 2.2 + 0.18) * 0.72 - 0.128;
    growl.curve = g;
    const cab = ctx.createBiquadFilter();
    cab.type = "lowpass";
    cab.frequency.value = 3000;
    growl.connect(cab);
    cab.connect(this.duck);
    this.layers = {
      bass: gain(0, growl),
      drums: gain(0, this.duck),
      tap: gain(0, amp(this.bandTone, -0.5)),
      weave: gain(0, amp(this.bandTone, 0.62)),
      chords: gain(0, amp(this.bandTone, 0.35)),
      pad: gain(0, this.duck),
      tune: gain(0, this.leaning),
    };
    this.guitar = amp(this.layers.tune, 0.08);
    this.layers.tap.connect(gain(0.16, this.hall));
    this.layers.weave.connect(gain(0.3, this.hall));
    this.layers.chords.connect(gain(0.2, this.hall));
    this.layers.drums.connect(gain(0.07, this.hall));
    this.layers.pad.connect(gain(0.5, this.hall));
    this.leaning.connect(gain(0.3, this.hall));
    this.sides = [-0.35, 0, 0.35].map((x) => {
      const p = ctx.createStereoPanner();
      p.pan.value = x;
      p.connect(this.layers.drums);
      return p;
    });
    // Hardly anything but the note itself, for the whistle. The pipes are all reed.
    const reed = (...h: number[]) => ctx.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
    this.reeds = { whistle: reed(1, 0.3, 0.14, 0.04, 0.02), pipes: reed(0.7, 0.6, 0.55, 0.32, 0.26, 0.14, 0.1, 0.05) };
    // One pair of lungs between them.
    const breath = ctx.createOscillator();
    breath.frequency.value = 5.1;
    this.wobble = ctx.createGain();
    breath.connect(this.wobble);
    breath.start();
    this.lead = amp(this.sfx, 0, 5);

    // The lead comes back three sixteenths later, darker each time, so one note at a time still keeps time.
    this.echo = ctx.createDelay(1);
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 2400;
    this.lead.connect(gain(0.3, this.echo));
    this.echo.connect(dark);
    dark.connect(gain(0.36, this.echo));
    dark.connect(this.sfx);

    // Tune up before anybody has to play: every string in the score, and every drum, a few at a time.
    const later = [
      ...(["kick", "snare", "ghost", "hat", "rim", "open", "tom", "ride", "crash", "skin"] as const).map((d) => () => this.piece(d)),
      () => this.voices(),
      ...Array.from({ length: 72 }, (_, n) => () => this.string(BASS + n)),
      ...Array.from({ length: 36 }, (_, n) => () => this.string(RHYTHM + n, "mute")),
      ...Array.from({ length: 36 }, (_, n) => () => this.string(RHYTHM + n, "harp")),
    ];
    later.forEach((f, n) => window.setTimeout(() => this.ctx && f(), 40 + n * 14));

    this.nextStep = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 30);
    this.applyMood();
  }

  volumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(save.sound, t, 0.03);
    this.band.gain.setTargetAtTime(save.music, t, 0.03);
  }

  suspend(): void {
    if (this.ctx?.state === "running") void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx?.state === "suspended") void this.ctx.resume();
  }

  destroy(): void {
    window.clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }

  // --- voices ---------------------------------------------------------------------------------

  private env(peak: number, at: number, attack: number, decay: number, to: AudioNode): GainNode {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    g.connect(to);
    return g;
  }

  private pan(x: number, to: AudioNode): AudioNode {
    const p = this.ctx!.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, (x - 500) / 500)) * 0.4;
    p.connect(to);
    return p;
  }

  private osc(type: OscillatorType, f: number, at: number, dur: number, to: AudioNode, toF?: number, glide = dur): void {
    const o = this.ctx!.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, at);
    if (toF) o.frequency.exponentialRampToValueAtTime(toF, at + glide);
    o.connect(to);
    o.start(at);
    o.stop(at + dur + 0.05);
    this.count(at, at + dur + 0.05);
  }

  /**
   * A telephone can only do so many things at once. Too many, and whatever has died away the most is stopped
   * where it is, strings and voices only: nobody will miss it.
   */
  private count(at: number, until: number, vel = 0, cut?: (t: number) => void): void {
    this.room(1);
    this.sounding.push({ at, until, vel, cut });
  }

  /** See that there is space for `n` more. */
  private room(n: number): void {
    const t = this.ctx!.currentTime;
    this.sounding = this.sounding.filter((v) => v.until > t);
    while (this.sounding.length > MOST - n) {
      const left = (v: { at: number; vel: number }) => v.vel * Math.exp(-2.5 * Math.max(0, t - v.at));
      const quiet = this.sounding.filter((v) => v.cut && v.at < t).sort((a, b) => left(a) - left(b))[0];
      if (!quiet) break;
      quiet.cut!(t);
      this.sounding = this.sounding.filter((v) => v !== quiet);
    }
  }

  /** Gone in a fiftieth of a second, which is quick, but isn't a click. */
  private damp(gain: AudioParam, source: AudioScheduledSourceNode): (t: number) => void {
    return (t) => {
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(0, t, 0.008);
      source.stop(t + 0.045);
    };
  }

  private hiss(
    type: BiquadFilterType,
    f: number,
    q: number,
    peak: number,
    at: number,
    attack: number,
    decay: number,
    to: AudioNode,
    toF?: number
  ): void {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.noise;
    const b = this.ctx!.createBiquadFilter();
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, at);
    if (toF) b.frequency.exponentialRampToValueAtTime(toF, at + attack + decay);
    s.connect(b);
    b.connect(this.env(peak, at, attack, decay, to));
    s.start(at, Math.random());
    s.stop(at + attack + decay + 0.05);
    this.count(at, at + attack + decay + 0.05);
  }

  /** Struck glass: a sine with a quick inharmonic bite and a soft octave above it. */
  private mallet(f: number, at: number, vel: number, decay: number, to: AudioNode, send: number): void {
    const ctx = this.ctx!;
    const out = this.env(vel, at, 0.002, decay, to);
    if (send > 0) {
      const s = ctx.createGain();
      s.gain.value = send;
      out.connect(s);
      s.connect(this.hall);
    }
    const mod = ctx.createOscillator();
    const depth = ctx.createGain();
    mod.frequency.value = f * 3.01;
    depth.gain.setValueAtTime(f * 1.6, at);
    depth.gain.exponentialRampToValueAtTime(1, at + 0.09);
    const car = ctx.createOscillator();
    car.frequency.value = f;
    mod.connect(depth);
    depth.connect(car.frequency);
    car.connect(out);
    // The strike is all over in a tenth of a second. What did the striking needn't stay for the rest.
    for (const [o, until] of [
      [mod, Math.min(0.1, decay)],
      [car, decay + 0.05],
    ] as const) {
      o.start(at);
      o.stop(at + until);
      this.count(at, at + until);
    }
    if (decay > 0.5) this.osc("sine", f * 2, at, decay * 0.5, this.env(vel * 0.22, at, 0.002, decay * 0.45, to));
  }

  /**
   * A string, by Karplus and Strong: a burst of noise going round and round a delay line as long as the
   * note is low, losing a little of its edge each time. Each pitch is worked out once and kept.
   */
  private string(midi: number, touch: Touch = "pick"): AudioBuffer {
    const kept = this.strings.get(touch + midi);
    if (kept) return kept;
    const { soft: edge, along, ring, secs: longest } = TOUCH[touch];
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const period = rate / hz(midi);
    const n = Math.floor(period - 0.51);
    const frac = period - 0.5 - n;
    const all = (1 - frac) / (1 + frac);
    const secs = Math.min(longest, midi < 50 ? 1.3 : longest);
    const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
    const out = buffer.getChannelData(0);
    // Plucked a sixth of the way along, which takes out every sixth harmonic; or half way, and it is a harp.
    const line = new Float32Array(n);
    const pluck = Math.max(1, Math.round(n / along));
    let soft = 0;
    // The same noise every time, so a note is the same note tomorrow.
    let seed = midi * 7919 + 17;
    const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const burst = Array.from({ length: n }, () => (soft += (dice() - soft) * edge));
    for (let i = 0; i < n; i++) line[i] = burst[i] - burst[(i + n - pluck) % n];
    const mean = line.reduce((a, b) => a + b, 0) / n;
    const keep = 0.001 ** (period / rate / ((midi < 50 ? 1.6 : 2.4 - (midi - 50) * 0.028) * ring));
    let i = 0;
    let last = 0;
    let ax = 0;
    let ay = 0;
    let peak = 0;
    for (let t = 0; t < out.length; t++) {
      const v = line[i] - (t < n ? mean : 0);
      out[t] = v;
      peak = Math.max(peak, Math.abs(v));
      const damped = (v + last) * 0.5 * keep;
      last = v;
      ay = all * damped + ax - all * ay;
      ax = damped;
      line[i] = ay;
      i = (i + 1) % n;
    }
    const tail = Math.floor(rate * 0.08);
    // As loud as its neighbours, going by the first fifth of a second and not by its one highest point.
    let power = 0;
    const early = Math.floor(rate * 0.2);
    for (let t = 0; t < early; t++) power += out[t] ** 2;
    const level = Math.min(1.25 / peak, 0.2 / Math.sqrt(power / early));
    for (let t = 0; t < out.length; t++) out[t] *= level * Math.min(1, (out.length - t) / tail);
    this.strings.set(touch + midi, buffer);
    return buffer;
  }

  /** `ring` is how long before a finger comes down on it. */
  private pluck(
    midi: number,
    at: number,
    vel: number,
    to: AudioNode,
    ring = 1.6,
    send = 0,
    bend = 1,
    touch: Touch = "pick"
  ): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.string(midi, touch);
    s.playbackRate.value = bend;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, at);
    g.gain.setTargetAtTime(0, at + ring, 0.04);
    s.connect(g);
    g.connect(to);
    if (send > 0) {
      const v = ctx.createGain();
      v.gain.value = send;
      g.connect(v);
      v.connect(this.hall);
    }
    s.start(at);
    s.stop(at + ring + 0.2);
    this.count(at, at + Math.min(ring + 0.2, s.buffer.duration), vel, this.damp(g.gain, s));
    return s;
  }

  /** The kit, each piece of it worked out once and kept. */
  private piece(name: Drum): AudioBuffer {
    const kept = this.drums.get(name);
    if (kept) return kept;
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const { sin, exp, PI } = Math;
    const wave = (f: number, t: number) => sin(2 * PI * f * t);
    // How far round it has got, of a note that starts `by` higher and settles at `k`.
    const falling = (f: number, by: number, k: number, t: number) => sin(2 * PI * f * (t + (by * (1 - exp(-k * t))) / k));
    const metal = [205.3, 304.4, 369.6, 522.7, 540, 800];
    const clang = (t: number, by: number) => metal.reduce((a, f) => a + ((f * by * t) % 1 < 0.5 ? 1 : -1), 0) / 6;
    const [secs, thin, f] = (
      {
        kick: [0.36, 0, (t, n) => Math.tanh(1.7 * falling(53, 2.8, 36, t) * exp(-13 * t)) + n * 0.5 * exp(-200 * t)],
        snare: [
          0.34,
          0.55,
          (t, n) =>
            0.75 * falling(192, 0.5, 60, t) * exp(-24 * t) +
            0.3 * wave(331, t) * exp(-34 * t) +
            n * (0.75 * exp(-19 * t) + 0.5 * exp(-90 * t)),
        ],
        ghost: [0.12, 0.5, (t, n) => 0.5 * wave(205, t) * exp(-50 * t) + n * 0.8 * exp(-46 * t)],
        rim: [0.09, 0.3, (t, n) => wave(1720, t) * exp(-95 * t) + 0.8 * wave(520, t) * exp(-70 * t) + n * 0.3 * exp(-300 * t)],
        hat: [0.09, 0.93, (t, n) => (clang(t, 11) * 0.6 + n) * exp(-62 * t)],
        open: [0.42, 0.93, (t, n) => (clang(t, 11) * 0.6 + n) * exp(-9 * t)],
        ride: [0.7, 0.9, (t, n) => (clang(t, 9) * 0.5 + n * 0.45) * exp(-6 * t) + n * exp(-120 * t) + 0.09 * wave(3110, t) * exp(-7 * t)],
        crash: [1.2, 0.82, (t, n) => (clang(t, 7.3) * 0.35 + n) * (0.7 * exp(-4 * t) + 0.5 * exp(-16 * t))],
        tom: [0.42, 0, (t, n) => falling(108, 0.6, 26, t) * exp(-9.5 * t) + 0.22 * wave(181, t) * exp(-20 * t) + n * 0.25 * exp(-150 * t)],
        // No snare on it, no click to it, and a hand moving about behind.
        skin: [0.5, 0, (t, n) => falling(74, 0.5, 18, t) * exp(-9 * t) + 0.35 * wave(139, t) * exp(-16 * t) + n * 0.16 * exp(-70 * t)],
      } as const satisfies Record<Drum, readonly [number, number, (t: number, noise: number) => number]>
    )[name];
    const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
    const out = buffer.getChannelData(0);
    // `thin` is how much of the bottom is taken out of the noise, or of the whole of a cymbal.
    let low = 0;
    let peak = 0;
    const all = thin > 0.8;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      const n = Math.random() * 2 - 1;
      const x = all ? f(t, n) : n;
      low += (x - low) * (all ? thin : 0.4);
      const v = all ? x - low : f(t, thin ? n - low * thin : low);
      out[i] = v * Math.min(1, (out.length - i) / 400);
      peak = Math.max(peak, Math.abs(v));
    }
    for (let i = 0; i < out.length; i++) out[i] /= peak;
    this.drums.set(name, buffer);
    return buffer;
  }

  /** Nobody hits a thing the same way twice. */
  private hit(name: Drum, at: number, vel: number, rate = 1, side = 0): void {
    const s = this.ctx!.createBufferSource();
    s.buffer = this.piece(name);
    s.playbackRate.value = rate * (0.985 + Math.random() * 0.03);
    const g = this.ctx!.createGain();
    g.gain.value = vel * (0.88 + Math.random() * 0.24);
    s.connect(g);
    g.connect(this.sides[side + 1]);
    s.start(at);
    this.count(at, at + s.buffer.duration / rate);
  }

  /** Some people a long way off, all on one note and none of them quite. One second, that joins up. */
  private voices(): AudioBuffer {
    if (this.choir) return this.choir;
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(2, rate, rate);
    const loud = [1, 0.42, 0.3, 0.12, 0.05, 0.03];
    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      loud.forEach((vel, h) => {
        for (const off of [-1, 0, 1]) {
          // A whole hertz at a time, or the ends won't meet.
          const w = (2 * Math.PI * (SUNG * (h + 1) + off * (1 + (h >> 1)))) / rate;
          const k = 2 * Math.cos(w);
          const start = (ch * 2.1 + h * 1.7 + off * 2.6) % 6.283;
          let [a, b] = [Math.sin(start - w), Math.sin(start - 2 * w)];
          for (let i = 0; i < out.length; i++) {
            const v = k * a - b;
            b = a;
            a = v;
            out[i] += v * vel * 0.24;
          }
        }
      });
    }
    this.choir = buffer;
    return buffer;
  }

  private hold(gain: AudioParam, until: number): void {
    const t = this.ctx!.currentTime;
    this.held = this.held.filter((h) => h.until > t);
    this.held.push({ gain, until });
  }

  /** Everybody stop for breath. The next place is in another key, and mustn't find them still at this one. */
  private release(): void {
    if (this.ctx)
      for (const { gain } of this.held) {
        gain.cancelScheduledValues(this.ctx.currentTime);
        gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      }
    this.held = [];
  }

  /** Slow to come and slow to go. */
  private sing(midi: number, at: number, vel: number, dur: number, to: AudioNode, swell = dur * 0.3): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.voices();
    s.loop = true;
    s.playbackRate.value = hz(midi) / SUNG;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.setTargetAtTime(vel, at, swell / 2.5);
    g.gain.setTargetAtTime(0, at + dur, 0.12);
    if (to === this.layers.pad) this.hold(g.gain, at + dur + 0.5);
    s.connect(g);
    g.connect(to);
    s.start(at, Math.random());
    s.stop(at + dur + 0.55);
    // First to go: nobody is looking at them.
    this.count(at, at + dur + 0.55, vel * 0.4, this.damp(g.gain, s));
  }

  /**
   * Blown. The breath arrives before the note does, a long one starts to waver, and the ornaments aren't
   * notes, only fingers: a flick up on the way in, that and one down in the middle, or a slide.
   */
  private blow(who: "whistle" | "pipes", mode: Mode, { step, turn }: Note, at: number, dur: number, vel: number, to: AudioNode): void {
    const ctx = this.ctx!;
    const f = hz(tone(mode, LEAD, step));
    const [above, below] = [hz(tone(mode, LEAD, step + 1)), hz(tone(mode, LEAD, step - 1))];
    const o = ctx.createOscillator();
    o.setPeriodicWave(this.reeds[who]);
    const go = (to: number, t: number) => o.frequency.setTargetAtTime(to, at + t, 0.004);
    o.frequency.setValueAtTime(turn === "/" ? f * 0.9 : turn ? above : f, at);
    if (turn === "/") o.frequency.exponentialRampToValueAtTime(f, at + 0.11);
    if (turn === "^" || turn === "~") go(f, 0.035);
    if (turn === "~")
      for (const [to, t] of [
        [above, 0.34],
        [f, 0.4],
        [below, 0.66],
        [f, 0.71],
      ])
        go(to, dur * t);
    const waver = ctx.createGain();
    waver.gain.setValueAtTime(0, at + Math.min(0.2, dur * 0.4));
    waver.gain.linearRampToValueAtTime(who === "whistle" ? 13 : 5, at + dur);
    this.wobble.connect(waver);
    waver.connect(o.detune);
    o.onended = () => this.wobble.disconnect(waver);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.setTargetAtTime(vel, at, 0.009);
    g.gain.setTargetAtTime(vel * 0.8, at + 0.06, 0.3);
    g.gain.setTargetAtTime(0, at + dur, 0.025);
    this.hold(g.gain, at + dur);
    o.connect(g);
    g.connect(to);
    o.start(at);
    o.stop(at + dur + 0.16);
    this.count(at, at + dur + 0.16);
    if (who === "whistle") this.hiss("bandpass", f * 2, 1.4, vel * 0.3, at, 0.018, Math.min(0.4, dur), to);
  }

  /** A drum with a pitch: it starts sharp, as skins do, and settles on the note. */
  private skin(f: number, at: number, vel: number, decay: number, to: AudioNode): void {
    this.osc("sine", f * 2.1, at, decay, this.env(vel, at, 0.001, decay, to), f, 0.045);
    this.osc("sine", f * 3.2, at, decay * 0.4, this.env(vel * 0.3, at, 0.001, decay * 0.35, to), f * 1.5, 0.04);
  }

  /** A wooden bar. The second of its two notes is two octaves up, and gone almost at once. */
  private wood(f: number, at: number, vel: number, decay: number, to: AudioNode): void {
    this.osc("sine", f, at, decay, this.env(vel, at, 0.001, decay, to));
    this.osc("sine", f * 4, at, decay * 0.3, this.env(vel * 0.42, at, 0.001, decay * 0.28, to));
    this.osc("sine", f * 9.8, at, 0.03, this.env(vel * 0.14, at, 0.001, 0.024, to));
  }

  /** The edge of a stroke. */
  private edge(at: number, vel: number, to: AudioNode): void {
    this.hiss("bandpass", 3100, 0.8, vel, at, 0.001, 0.022, to);
    this.hiss("bandpass", 1500, 1.2, vel * 0.7, at, 0.001, 0.04, to);
  }

  /** Strings stopped with the side of the hand: these notes of the chord, from `low` up. */
  private chug(low: number, notes: readonly number[], at: number, vel: number, ring: number, send = 0.12): void {
    const bar = this.barAt(at);
    // No two strokes are quite the same.
    const lean = vel * (0.94 + Math.random() * 0.12);
    notes.forEach((k, i) =>
      this.pluck(voice(bar, low, k), at + i * 0.006, lean * (1 - i * 0.16), this.lead, ring, send, 1 + (Math.random() - 0.5) * 0.004)
    );
  }

  /** The root of the chord that is sounding, or another note of it, for things that aren't strings. */
  private chordal(low: number, k = 0): number {
    return hz(voice(this.barAt(this.ctx!.currentTime), low, k));
  }

  private barAt(t: number): Bar {
    while (this.bars.length > 1 && this.bars[1].t <= t) this.bars.shift();
    return this.bars[0].bar;
  }

  private modeAt(t: number): Mode {
    return this.barAt(t).mode;
  }

  /** A note of the mode that is sounding now, for everything that isn't the band. */
  private deg(d: number, octave = 0): number {
    return hz(tone(this.modeAt(this.ctx!.currentTime), 48 + 12 * octave, d));
  }

  private get sixteenth(): number {
    return 60 / SCORE[this.mood].bpm / 4;
  }

  /** The time, unless this one has only just been heard: two of anything at once are one, not twice as loud. */
  private once(name: string): number | null {
    const t = this.now();
    if (t === null || t - (this.lately.get(name) ?? -1) < 0.08) return null;
    this.lately.set(name, t);
    return t;
  }

  private now(): number | null {
    return this.ctx && this.ctx.state === "running" ? this.ctx.currentTime : null;
  }

  // --- the player's melody ----------------------------------------------------------------------

  /**
   * The `k`th bell of `n`. Only bells have notes in them, and every one is higher than the one before. A
   * jingle runs up off the top of it, and it is a longer one the nearer you are to the last. One that has
   * been rung already says its own again, with a shorter jingle; and one that hasn't had its rest is a hand
   * laid on a ringing bell, the more so the less of a bounce there was in it (`give`).
   */
  ring(k: number, n: number, x: number, fresh: boolean, give = 1): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    const step = climb(this.mood, k, n);
    const f = tone(m, LEAD, step);
    const out = this.pan(x, this.sfx);
    const lean = this.leaning.gain;
    lean.cancelScheduledValues(t);
    lean.setTargetAtTime(0.42, t, 0.012);
    lean.setTargetAtTime(1, t + 0.22, 0.2);
    const jingle = (d: number, i: number, vel: number) =>
      this.mallet(hz(tone(m, LEAD, step + d)), t + 0.055 + i * 0.062, vel, 0.5, out, 0.5);
    this.edge(t, 0.12, out);
    if (!fresh) {
      const open = Math.max(0, give * 1.8 - 0.8);
      this.pluck(f, t, 0.24 + 0.16 * open, this.lead, 0.1 + 0.9 * open, 0.25 * open);
      this.mallet(hz(f), t, 0.08 + 0.1 * open, 0.2 + open, out, 0.4 * open);
      if (open > 0.5) [4, 7].forEach((d, i) => jingle(d, i, 0.09 * open));
      return;
    }
    // Two strings, a hair apart, for the shimmer, and the bell itself on top.
    this.pluck(f, t, 0.56, this.lead, 1.5, 0.3);
    this.pluck(f, t + 0.011, 0.2, this.lead, 1.2, 0.2, 1.0035);
    this.mallet(hz(f), t, 0.2, 1.6, out, 0.5);
    [4, 7, 9, 11].slice(0, 2 + Math.round((2 * k) / Math.max(1, n - 1))).forEach((d, i) => jingle(d, i, 0.12 - i * 0.012));
    // Home again. It has its octave under it.
    if (k === n - 1) this.pluck(tone(m, LEAD, step - 7), t, 0.36, this.lead, 1.6, 0.3);
  }

  /** Anything else you strike: in tune with the band, and always the same, so it never sounds like getting anywhere. */
  knock(on: "king" | "shield" | "mote" | "shot" | "steel", x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.5, out);
    if (on === "king") {
      this.chug(CHORDS, [0, 1, 2], t, 0.37, 0.13);
      this.skin(this.chordal(CHORDS), t, 0.42, 0.18, out);
    } else if (on === "shield") {
      // Glass in the way: shorter, and with a chink to it.
      this.chug(CHORDS, [0, 2], t, 0.44, 0.06);
      this.mallet(this.chordal(CHORDS + 36, 1), t, 0.1, 0.2, out, 0.3);
      this.skin(this.chordal(CHORDS), t, 0.3, 0.1, out);
    } else if (on === "steel") {
      this.chug(RHYTHM, [0, 2], t, 0.43, 0.09);
      const f = this.chordal(RHYTHM + 12);
      for (const p of [1, 2.76, 5.4]) this.osc("triangle", f * p, t, 0.26, this.env(0.17 / p, t, 0.001, 0.24, out));
    } else {
      const big = on === "mote";
      this.chug(RHYTHM, [0, 2], t, big ? 0.42 : 0.37, 0.08);
      this.wood(this.chordal(RHYTHM + (big ? 0 : 12), big ? 0 : 1), t, big ? 0.42 : 0.3, 0.2, out);
    }
  }

  /** A plate coming off his shield. Thin glass. */
  chip(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("highpass", 5200, 0.7, 0.2, t, 0.001, 0.09, this.sfx);
    [0, 0.034, 0.081].forEach((d, i) => this.hiss("bandpass", 3600 + i * 900, 7, 0.34 - i * 0.07, t + d, 0.001, 0.09, this.sfx));
  }

  /** A bell that nobody touched, catching the light: two pinpricks, a long way up. */
  glint(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.07].forEach((d, i) => this.mallet(this.deg(18 + i * 2, 2), t + 0.09 + d, 0.045, 0.5, out, 0.6));
  }

  /** Away along its rail. */
  zip(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1300, 3, 0.8, t + 0.03, 0.03, 0.2, out, 3600);
    for (let i = 0; i < 5; i++) this.wood(this.chordal(RHYTHM + 24), t + 0.05 + i * 0.034, 0.24, 0.04, out);
  }

  /** One layer off something that takes a few strikes. A shell, cracking. */
  husk(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.022, 0.051, 0.094].forEach((d, i) =>
      this.hiss("bandpass", 1400 + ((i * 37) % 5) * 420, 2.4, 1.1 - i * 0.2, t + d, 0.001, 0.035, out)
    );
    this.wood(this.chordal(RHYTHM, 1), t, 0.5, 0.14, out);
  }

  /** A floor with a hole under it: a big drum, and it is tighter the less of it there is left. */
  drum(left: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    this.edge(t, 0.4, this.pan(x, this.sfx));
    this.chug(CHORDS, [0, 1], t, 0.4, 0.12);
    this.skin(this.chordal(CHORDS, Math.max(0, 2 - left)), t, 0.6, 0.34, this.sfx);
    this.husk(x);
  }

  /** The `k`th bell of `n`, falling quiet; or a piece of the clock going out. Always one lower than the last. */
  quiet(k: number, n: number): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(hz(tone(this.modeAt(t), LEAD, climb(this.mood, k, n))), t, 0.12, 0.2, this.sfx, 0.2);
    this.hiss("bandpass", 1900, 2, 0.12, t, 0.001, 0.035, this.sfx);
  }

  /** The last of them. It all goes at once, and the whole band comes in through the gap. */
  breach(): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    this.hush(0.1, 0.42);
    this.release();
    this.room(18);
    [0, 4, 7, 11, 16].forEach((d, i) => this.pluck(tone(m, 40, d), t + i * 0.012, 0.36, this.lead, 1.5, 0.5));
    // Glass, falling: a handful of bright pieces, none of them on the beat.
    for (let i = 0; i < 5; i++)
      this.mallet(this.deg(18 - i * 1 + (i % 3) * 2, 2), t + 0.07 + i * 0.06 + Math.random() * 0.02, 0.07, 0.4, this.sfx, 0.6);
    this.osc("sine", 140, t, 0.5, this.env(0.6, t, 0.002, 0.42, this.sfx), 38);
    this.hiss("highpass", 3600, 0.6, 0.3, t, 0.001, 0.5, this.sfx, 7800);
  }

  /**
   * It closes round him again: down, and shut. If it cost him something (`spent`) the band breaks off too, and
   * comes back somewhere else; and once he is down to his `last` it doesn't hold anything back.
   */
  guard(n: number, spent = false, last = false): void {
    const t = this.now();
    if (t === null) return;
    this.last = last;
    if (spent) {
      this.cued = { place: SCORE[this.mood].form.length - 1, t };
      this.hole = 2;
    }
    this.hiss("bandpass", 420, 1.4, 0.3, t, 0.26, 0.08, this.sfx, 3200);
    for (let i = 0; i < Math.min(n, 11); i++) this.mallet(this.deg(Math.min(n, 11) - i + 3, 1), t + i * 0.028, 0.06, 0.2, this.sfx, 0.3);
    const at = t + 0.32;
    for (const m of [1, 1.5, 2.76]) this.osc("triangle", 196 * m, at, 0.5, this.env(0.15 / m, at, 0.001, 0.42, this.sfx));
    this.osc("sine", 120, at, 0.3, this.env(0.4, at, 0.002, 0.26, this.sfx), 48);
  }

  /** Nothing in the way of it this time. The whole chord, low down, and let go of. */
  wound(deep: boolean): void {
    const t = this.now();
    if (t === null) return;
    this.edge(t, 0.55, this.sfx);
    this.chug(CHORDS, deep ? [0, 1, 2, 4] : [0, 1, 2], t, deep ? 0.36 : 0.32, deep ? 0.42 : 0.24, 0.25);
    this.skin(this.chordal(BASS + 5), t, deep ? 0.42 : 0.4, deep ? 0.3 : 0.2, this.sfx);
    this.hiss("bandpass", 900, 0.8, deep ? 0.5 : 0.36, t, 0.001, 0.09, this.sfx, 380);
    if (deep) this.mallet(this.chordal(CHORDS + 24, 0), t, 0.12, 0.5, this.sfx, 0.5);
  }

  /** Something heavy, moving out of the way. */
  slide(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("lowpass", 340, 1.2, 0.5, t + 0.05, 0.05, 0.42, this.sfx, 170);
    this.osc("sine", 74, t + 0.42, 0.3, this.env(0.5, t + 0.42, 0.002, 0.26, this.sfx), 40);
  }

  /** He is beaten here. The band stops dead, and one enormous chord is left ringing over the hole. */
  phrase(): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    this.hush(0.05, 0.9);
    [0, 4, 8, 9, 13, 16, 18].forEach((d, i) => this.pluck(tone(m, 40, d), t + i * 0.014, 0.4, this.lead, 1.8, 0.6));
    [14, 18, 20].forEach((d, i) => this.mallet(hz(tone(m, LEAD, d)), t + 0.14 + i * 0.09, 0.07, 1.6, this.sfx, 0.8));
    // And under it, while he listens, the floor moves and the chord doesn't.
    [4, 8, 9, 13].forEach((d) => this.sing(tone(m, LEAD, d), t + 0.1, 0.045, 1.9, this.sfx, 0.7));
    this.pluck(tone(m, BASS, 5), t + 0.95, 0.5, this.sfx, 1.3, 0.4);
    this.osc("sine", 110, t, 0.9, this.env(0.6, t, 0.004, 0.8, this.sfx), 41);
    this.hiss("highpass", 5000, 0.5, 0.1, t, 0.004, 0.9, this.sfx);
  }

  /** What was shut is open: the same thing, in passing. */
  mend(): void {
    const t = this.now();
    if (t === null) return;
    const m = this.modeAt(t);
    [4, 8, 9, 13, 15].forEach((d, i) => this.pluck(tone(m, 52, d), t + i * 0.02, 0.3, this.lead, 1.2, 0.5));
    this.hiss("highpass", 6000, 0.5, 0.06, t, 0.004, 0.4, this.sfx);
  }

  private hush(to: number, s: number): void {
    const t = this.ctx!.currentTime;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(to, t);
    this.duck.gain.setValueAtTime(to, t + s * 0.6);
    this.duck.gain.linearRampToValueAtTime(1, t + s);
  }

  /** `k` bells, and you came down, and they have all to be rung again: two damped steps from wherever it had got to. */
  dropped(k: number, n: number): void {
    const t = this.now();
    if (t === null || k < 2) return;
    const from = climb(this.mood, k - 1, n);
    const m = this.modeAt(t);
    this.pluck(tone(m, LEAD, from - 2), t, 0.24, this.lead, 0.05);
    this.pluck(tone(m, LEAD, from - 4), t + 0.09, 0.24, this.lead, 0.05);
  }

  // --- the player's body --------------------------------------------------------------------------

  /** Breath, and a finger drawn up a string: home to the fifth, or from there to the octave. */
  jump(double: boolean): void {
    const t = this.now();
    if (t === null) return;
    const [from, to] = double ? [this.deg(4, 1), this.deg(7, 1)] : [this.deg(0, 1), this.deg(4, 1)];
    this.osc("sine", from, t, 0.13, this.env(0.24, t, 0.006, 0.12, this.sfx), to, 0.07);
    this.hiss("bandpass", 900, 0.8, 0.12, t, 0.008, 0.08, this.sfx, 2200);
  }

  land(hard: number): void {
    const t = this.now();
    if (t === null) return;
    this.skin(this.chordal(CHORDS), t, 0.16 + hard * 0.2, 0.12, this.sfx);
    this.hiss("bandpass", 700, 0.8, 0.12 + hard * 0.12, t, 0.001, 0.05, this.sfx, 420);
  }

  dash(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 600, 0.9, 0.62, t, 0.012, 0.17, this.sfx, 2800);
    this.osc("sine", this.deg(7, 1), t, 0.16, this.env(0.12, t, 0.01, 0.14, this.sfx), this.deg(0, 1));
  }

  /** Air. If it lands there will be something to hear, so this is only as loud as a miss. */
  swing(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 2600, 1, 0.34, t, 0.012, 0.085, this.sfx, 900);
  }

  /** Two strings that don't agree, and the wind knocked out of you. */
  hurt(): void {
    const t = this.now();
    if (t === null) return;
    const root = voice(this.barAt(t), RHYTHM, 0);
    [0, 1, 6].forEach((d, i) => this.pluck(root - 12 + d, t + i * 0.012, 0.24, this.lead, 0.2, 0.3, 0.985));
    this.skin(hz(root - 13), t, 0.6, 0.3, this.sfx);
    this.hiss("lowpass", 1500, 0.7, 0.5, t, 0.001, 0.16, this.sfx, 220);
    this.hush(0.15, 0.9);
  }

  shatter(): void {
    const t = this.now();
    if (t === null) return;
    [7, 5, 2, 0].forEach((d, i) => this.mallet(this.deg(d, 2), t + i * 0.1, 0.2, 0.7, this.sfx, 0.4));
    this.hiss("highpass", 3000, 0.7, 0.2, t, 0.001, 0.35, this.sfx);
  }

  heal(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(4, 3), t + 0.32, 0.12, 0.6, this.sfx, 0.4);
    this.mallet(this.deg(7, 3), t + 0.4, 0.14, 0.9, this.sfx, 0.4);
  }

  // --- the king -------------------------------------------------------------------------------------

  /** A warning always sounds before anything that can hurt: one low organ breath. */
  warn(d = 0): void {
    const t = this.now();
    if (t === null) return;
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.exponentialRampToValueAtTime(1100, t + 0.4);
    lp.connect(this.env(0.13, t, 0.12, 0.35, this.sfx));
    for (const det of [0.997, 1.004]) this.osc("sawtooth", this.deg(d, 0) * det, t, 0.5, lp);
  }

  /** The pipes speak: the lanes he fires are the chord you hear. */
  chord(lanes: readonly number[]): void {
    const t = this.now();
    if (t === null) return;
    const out = this.env(0.17, t, 0.006, 0.55, this.sfx);
    out.connect(this.hall);
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3600, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.5);
    lp.connect(out);
    const bar = this.barAt(t);
    lanes.forEach((_, i) => {
      this.osc("square", hz(voice(bar, CHORDS, i)), t, 0.6, lp);
      this.osc("sawtooth", hz(voice(bar, CHORDS + 12, i + 2)) * 1.003, t, 0.6, lp);
    });
    this.osc("sine", 90, t, 0.4, this.env(0.5, t, 0.002, 0.35, this.sfx), 40);
  }

  /** The moment he stops choosing. Whatever is amber now is where it will be. */
  lock(): void {
    const t = this.now();
    if (t === null) return;
    this.wood(this.chordal(RHYTHM + 24), t, 0.26, 0.07, this.sfx);
    this.wood(this.chordal(RHYTHM + 24, 1), t + 0.07, 0.22, 0.07, this.sfx);
  }

  /** Something very heavy going past on the end of a string, loudest half way. */
  swoop(s: number): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 240, 0.8, 0.6, t, s * 0.5, s * 0.42, this.sfx, 900);
    const f = this.chordal(CHORDS);
    this.osc("sine", f * 0.75, t, s, this.env(0.18, t, s * 0.5, s * 0.45, this.sfx), f * 1.5, s * 0.5);
  }

  /** Your own jump, an octave down and a good deal heavier. */
  spring(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", this.deg(0, 0), t, 0.24, this.env(0.5, t, 0.01, 0.22, this.sfx), this.deg(4, 0), 0.12);
    this.osc("triangle", this.deg(0, 1), t, 0.16, this.env(0.14, t, 0.01, 0.14, this.sfx), this.deg(4, 1), 0.1);
    this.hiss("bandpass", 500, 0.8, 0.4, t, 0.01, 0.16, this.sfx, 1500);
  }

  /** One turn of a wheel over boards. */
  rumble(hard: number): void {
    const t = this.now();
    if (t === null) return;
    this.skin(this.chordal(BASS + 5), t, 0.2 + 0.24 * hard, 0.1, this.sfx);
    this.hiss("bandpass", 520, 0.9, 0.2 + 0.24 * hard, t, 0.004, 0.06, this.sfx, 300);
  }

  /** Teeth, on something harder than they are. */
  grind(hard: number): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 2600 + 1500 * hard, 5, 0.3 + 0.5 * hard, t, 0.004, 0.09, this.sfx, 1900);
    this.osc("sawtooth", this.chordal(BASS + 12) * (1 + 0.5 * hard), t, 0.09, this.env(0.05 + 0.05 * hard, t, 0.006, 0.08, this.sfx));
  }

  /** One of his points, going into the floor, and shivering there. */
  stake(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.5, out);
    this.skin(this.chordal(CHORDS), t, 0.6, 0.16, out);
    this.wood(this.chordal(RHYTHM), t, 0.34, 0.2, out);
    for (let i = 0; i < 4; i++)
      this.osc(
        "triangle",
        this.chordal(RHYTHM, 2) * (i % 2 ? 1.03 : 0.98),
        t + 0.03 + i * 0.05,
        0.05,
        this.env(0.1 - i * 0.02, t + 0.03 + i * 0.05, 0.002, 0.045, out)
      );
  }

  slam(): void {
    const t = this.once("slam");
    if (t === null) return;
    this.osc("sine", 130, t, 0.6, this.env(0.75, t, 0.002, 0.5, this.sfx), 32);
    this.hiss("lowpass", 900, 0.6, 0.55, t, 0.001, 0.32, this.sfx, 120);
  }

  rush(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 300, 0.7, 0.95, t, 0.03, 0.4, this.sfx, 1700);
    this.osc("sine", this.chordal(BASS + 5), t, 0.4, this.env(0.24, t, 0.04, 0.34, this.sfx), this.chordal(CHORDS));
  }

  break(): void {
    const t = this.now();
    if (t === null) return;
    this.slam();
    const out = this.env(0.2, t, 0.01, 1.4, this.sfx);
    out.connect(this.hall);
    for (const d of [0, 1, 4]) this.osc("sawtooth", this.deg(d, -1), t, 1.5, out, this.deg(d, -1) * 0.5);
  }

  bell(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(0, 0), t, 0.5, 3.2, this.sfx, 0.9);
    this.mallet(this.deg(4, 0) * 1.004, t, 0.2, 2.4, this.sfx, 0.6);
  }

  /** One of his points breaking away: the scale, coming back down. */
  shed(i: number): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(10 - i, 2), t, 0.24, 1.3, this.sfx, 0.6);
  }

  /** One of his points pushing out: the scale going up, in his voice. */
  grow(i: number): void {
    const t = this.now();
    if (t === null) return;
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.2);
    const out = this.env(0.24, t, 0.003, 0.22, this.sfx);
    lp.connect(out);
    out.connect(this.hall);
    this.osc("sawtooth", this.deg(i, 0) * 0.94, t, 0.25, lp, this.deg(i, 0), 0.05);
    this.hiss("bandpass", 1300, 1.2, 0.26, t, 0.001, 0.05, this.sfx);
  }

  toss(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 900, 1.3, 0.5, t, 0.01, 0.3, this.sfx, 3000);
    this.osc("triangle", this.chordal(RHYTHM + 12), t, 0.24, this.env(0.26, t, 0.004, 0.22, this.sfx), this.chordal(RHYTHM + 12, 1));
  }

  /** His own point, put back where it came from. */
  returned(): void {
    const t = this.now();
    if (t === null) return;
    this.slam();
    for (const d of [0, 4, 9]) this.mallet(this.deg(d, 1), t, 0.2, 1.1, this.sfx, 0.4);
    this.edge(t, 0.5, this.sfx);
    this.chug(CHORDS, [0, 1, 2, 4], t, 0.5, 0.4, 0.3);
  }

  // --- his court: paper, all of them ------------------------------------------------------------------------

  /** The frog, pressing itself flat. */
  squat(x: number): void {
    const t = this.once("squat");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.06, 0.11, 0.15].forEach((d, i) => this.hiss("bandpass", 1500 - i * 200, 4, 1.9, t + d, 0.004, 0.035, out));
    this.osc("triangle", 260, t, 0.2, this.env(0.22, t, 0.03, 0.15, out), 170);
  }

  /** And off. A bent card, let go. */
  hop(x: number): void {
    const t = this.once("hop");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.card(t, 0.5, out, 330);
    this.osc("triangle", 210, t, 0.15, this.env(0.44, t, 0.004, 0.13, out), 560, 0.1);
    this.hiss("bandpass", 1300, 0.9, 1.1, t, 0.012, 0.11, out, 3200);
  }

  /** And down, on its stomach. */
  plop(x: number): void {
    const t = this.once("plop");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.skin(130, t, 0.4, 0.12, out);
    this.hiss("bandpass", 1200, 0.8, 1.6, t, 0.001, 0.05, out, 700);
  }

  /** You came down on it while it was flat. It has been waiting all its life for this. */
  fling(x: number): void {
    const t = this.once("fling");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.6, out);
    this.skin(this.chordal(CHORDS), t, 0.45, 0.2, out);
    this.card(t, 0.6, out, 380);
    // Boing: a ruler on the edge of a desk, being let further and further in.
    const o = this.ctx!.createOscillator();
    const shake = this.ctx!.createOscillator();
    const wide = this.ctx!.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.4);
    shake.frequency.setValueAtTime(17, t);
    shake.frequency.linearRampToValueAtTime(34, t + 0.45);
    wide.gain.setValueAtTime(420, t);
    wide.gain.exponentialRampToValueAtTime(60, t + 0.45);
    shake.connect(wide);
    wide.connect(o.detune);
    o.connect(this.env(0.72, t, 0.004, 0.44, out));
    for (const q of [o, shake]) {
      q.start(t);
      q.stop(t + 0.5);
      this.count(t, t + 0.5);
    }
    this.hiss("bandpass", 700, 0.8, 2.6, t + 0.02, 0.05, 0.38, out, 4200);
    this.crackle(t + 0.05, 0.3, 4, 3000, 0.7, out);
  }

  /** The dart, with its nose up: a paper wing starting to buzz. */
  sight(x: number): void {
    const t = this.once("sight");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    for (let i = 0; i < 7; i++)
      this.hiss("bandpass", 1700 + i * 170, 5, 0.5 + i * 0.12, t + 0.5 * (1 - (1 - i / 7) ** 1.7), 0.003, 0.03, out);
  }

  /** And down its line. It takes `s` seconds, and it is loudest where it is lowest. */
  dive(x: number, s: number): void {
    const t = this.once("dive");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1100, 1.6, 1.1, t, s * 0.45, s * 0.4, out, 3000);
    this.osc("triangle", 680, t, s, this.env(0.1, t, s * 0.45, s * 0.4, out), 300, s * 0.55);
  }

  /** One sail of the pinwheel going by, and how fast. */
  sail(speed: number, x: number): void {
    const t = this.once("sail");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1100 + 1500 * speed, 3, 0.35 + 0.8 * speed, t, 0.003, 0.03, out);
    this.osc("triangle", 300 + 260 * speed, t, 0.03, this.env(0.05 + 0.1 * speed, t, 0.001, 0.026, out));
  }

  /** A lot of air, all at once and then for `s` seconds. */
  gust(x: number, s: number): void {
    const t = this.once("gust");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 480, 0.6, 1.5, t, 0.08, s * 0.9, out, 900);
    this.hiss("bandpass", 1500, 0.9, 0.6, t, 0.05, s * 0.7, out, 2600);
    this.crackle(t + 0.05, s * 0.7, 6, 2600, 0.35, out);
  }

  /** One small foot, on a bell it has its wings round. */
  shuffle(x: number): void {
    const t = this.once("shuffle");
    if (t === null) return;
    this.hiss("bandpass", 1500 + Math.random() * 500, 2.5, 0.22, t, 0.006, 0.035, this.pan(x, this.sfx));
  }

  /** All wings and no going anywhere. */
  flutter(x: number): void {
    const t = this.once("flutter");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.075, 0.14, 0.2, 0.26].forEach((d, i) => this.hiss("bandpass", 1500 - i * 110, 1.1, 1 - i * 0.14, t + d, 0.012, 0.04, out, 800));
  }

  /** What it thinks of you. */
  rude(x: number): void {
    const t = this.once("rude");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "bandpass";
    lp.frequency.value = 900;
    lp.Q.value = 0.8;
    lp.connect(out);
    // Two lips, or whatever it has: a flap of paper opening and shutting too slowly to be a note.
    [0, 0.031, 0.06, 0.09, 0.121, 0.154, 0.19, 0.229, 0.272].forEach((d, i) =>
      this.osc("sawtooth", 172 - i * 6, t + d, 0.02, this.env(0.8 - i * 0.04, t + d, 0.002, 0.02, lp), 118)
    );
    this.hiss("bandpass", 1900, 0.8, 0.5, t, 0.03, 0.26, out, 1200);
  }

  /** Paper hands taking hold. */
  grip(x: number): void {
    const t = this.once("grip");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 0.09, 0.18].forEach((d, i) => this.card(t + d, 0.3, out, 330 + i * 60));
  }

  /** Round once, all together, skirts out, in `s` seconds. */
  whirl(x: number, s: number): void {
    const t = this.once("whirl");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    for (let i = 0; i < 6; i++)
      this.hiss("bandpass", i % 2 ? 1700 : 1100, 1.2, 1.3 - i * 0.1, t + (i * s) / 6.5, s * 0.07, s * 0.1, out, i % 2 ? 1100 : 1900);
  }

  // --- and what they were before ----------------------------------------------------------------------------------

  /** Very small, and pleased to see you. */
  hello(x: number): void {
    const t = this.once("hello");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 520, t, 0.07, this.env(0.17, t, 0.006, 0.055, out), 790);
    this.osc("sine", 640, t + 0.1, 0.1, this.env(0.2, t + 0.1, 0.006, 0.08, out), 1050);
  }

  cheer(x: number): void {
    const t = this.once("cheer");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 560, t, 0.13, this.env(0.12, t, 0.01, 0.11, out), 1120, 0.09);
    this.hiss("bandpass", 2400, 1.4, 0.4, t, 0.004, 0.04, out);
  }

  wince(x: number): void {
    const t = this.once("wince");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 760, t, 0.13, this.env(0.12, t, 0.008, 0.11, out), 430);
  }

  pop(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", this.chordal(RHYTHM), t, 0.13, this.env(0.4, t, 0.002, 0.11, this.sfx), this.chordal(RHYTHM, 2), 0.07);
    this.hiss("bandpass", 900, 1.2, 0.26, t, 0.001, 0.07, this.sfx);
  }

  thud(): void {
    const t = this.now();
    if (t === null) return;
    this.skin(this.chordal(CHORDS), t, 0.5, 0.18, this.sfx);
    this.hiss("bandpass", 700, 0.8, 0.24, t, 0.001, 0.05, this.sfx, 420);
  }

  /** How it ends: the riff from home, all of it, let ring. */
  resolve(i: number): void {
    const t = this.now();
    if (t === null) return;
    const m = SCORE.home.form[0].bars[0].mode;
    const d = SCORE.home.riff[i];
    this.pluck(tone(m, LEAD, d), t, 0.5, this.lead, 1.8, 0.7);
    this.mallet(hz(tone(m, LEAD, d)), t, 0.1, 2.4, this.sfx, 0.7);
    if (i === 7) [0, 4, 8, 9, 13, 16].forEach((q, k) => this.pluck(tone(m, 41, q), t + 0.02 + k * 0.03, 0.36, this.lead, 1.8, 0.7));
  }

  // --- what he folds, late on -------------------------------------------------------------------------------------

  /** Seconds to the next steady beat that is at least `least` away. With no band, whenever suits you. */
  untilBeat(least: number): number {
    const t = this.now();
    const { bpm, foot } = SCORE[this.mood];
    const long = (60 / bpm / 4) * foot;
    if (t === null || !this.playing) return Math.ceil(least / long) * long;
    const next = this.nextStep + ((foot - (this.step % foot)) % foot) * this.sixteenth - t;
    return next + Math.ceil((least - next) / long) * long;
  }

  /** A thumbnail down a crease, and the card clicking over: the `k`th of them, and each is higher. */
  crease(k: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 2300 + 260 * k, 2.6, 0.9, t, 0.012, 0.045, out, 3600 + 320 * k);
    this.wood(this.deg(k, 1), t + 0.02, 0.42, 0.09, out);
    this.edge(t + 0.02, 0.3, out);
  }

  /** An empty box going over on to its next side. */
  tumble(x: number): void {
    const t = this.once("tumble");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.skin(this.chordal(BASS + 12), t, 0.55, 0.13, out);
    this.card(t, 0.5, out, 210);
    this.hiss("lowpass", 420, 0.7, 0.4, t, 0.002, 0.07, out);
  }

  /** All the air in it, let out; and the sides of it coming down flat. */
  sigh(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1900, 0.8, 1.1, t, 0.03, 0.42, out, 380);
    this.osc("sine", this.deg(4, 1), t, 0.34, this.env(0.16, t, 0.04, 0.28, out), this.deg(0, 1), 0.3);
    [0.13, 0.19, 0.24].forEach((d, i) => this.card(t + d, 0.5 - i * 0.1, out, 260 - i * 30));
  }

  /** Something that won't go. Every note of the chord and the one next door to it, cut up small; `u` is how badly. */
  glitch(u: number, x: number): void {
    const t = this.once("glitch");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    [0, 2, 4, 7].forEach((d, i) => {
      const f = this.deg(d, 1);
      const at = t + i * 0.021;
      this.osc("square", f, at, 0.07, this.env(0.07 + 0.05 * u, at, 0.001, 0.06, out), f * (1 + (i % 2 ? 0.06 : -0.05) * (1 + u)), 0.05);
    });
    this.hiss("bandpass", 5200, 5, 0.5 * u, t + 0.03, 0.001, 0.03, out, 1700);
  }

  /** And it doesn't. All of it, down a flight of stairs. */
  collapse(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    for (let i = 0; i < 8; i++) {
      const at = t + 0.055 * i + 0.012 * i * i;
      this.wood(this.deg(9 - i, 0), at, 0.5 - i * 0.035, 0.11, out);
      this.card(at, 0.55, out, 320 - i * 22);
    }
    this.hiss("bandpass", 1500, 0.7, 1.2, t + 0.1, 0.05, 0.7, out, 260);
  }

  // --- him, at his bench -----------------------------------------------------------------------------------

  /** Which beat of the band is sounding now, counting from wherever; null if nobody is listening. */
  get foot(): number | null {
    const t = this.now();
    if (t === null || !this.playing) return null;
    return Math.floor((this.step - (this.nextStep - t) / this.sixteenth) / SCORE[this.mood].foot);
  }

  /** A length of tape coming off the roll, and bitten through. */
  tape(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1500, 1.6, 1.3, t, 0.03, 0.2, out, 3400);
    for (let i = 0; i < 6; i++) this.hiss("bandpass", 2100 + i * 260, 3, 1.1, t + 0.02 + i * 0.03, 0.001, 0.02, out);
    this.edge(t + 0.24, 0.7, out);
  }

  /** Something slapped on, with the flat of the hand. */
  slap(x: number, vel = 1): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.card(t, 0.7 * vel, out, 260);
    this.hiss("bandpass", 1200, 0.8, 1.9 * vel, t, 0.001, 0.05, out, 700);
  }

  /** The fifth of them, which doesn't belong: nearly the note above, and it sags. */
  sour(): void {
    const t = this.now();
    if (t === null) return;
    const f = this.deg(4, 0) * 1.045;
    const out = this.env(0.2, t, 0.004, 0.75, this.sfx);
    out.connect(this.hall);
    this.osc("triangle", f, t, 0.8, out, f * 0.9, 0.7);
    this.osc("sawtooth", f * 1.012, t, 0.5, this.env(0.05, t, 0.004, 0.45, this.sfx), f * 0.88, 0.5);
  }

  /** The `i`th leaf of him falling open: a barn door, and a note. */
  leaf(i: number): void {
    const t = this.now();
    if (t === null) return;
    this.skin(78 - i * 5, t, 0.8, 0.3, this.sfx);
    this.card(t, 1, this.sfx, 190);
    this.hiss("lowpass", 700, 0.7, 0.7, t, 0.001, 0.18, this.sfx, 160);
    this.wood(this.deg([0, 2, 4, 7][i] ?? 7, 0), t + 0.01, 0.55, 0.5, this.sfx);
  }

  /** A staple, driven. */
  staple(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.card(t, 0.7, out, 240);
    this.edge(t, 1.1, out);
    for (const m of [1, 2.76]) this.osc("triangle", 1240 * m, t + 0.008, 0.06, this.env(0.2 / m, t + 0.008, 0.001, 0.05, out));
  }

  /** A point held to the stone for a beat: the stone hums under it, and the sparks crackle. `fine` is how smooth it has got. */
  whet(x: number, fine: number, s = 0.3): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    const f = 92 + 46 * fine;
    this.osc("sawtooth", f, t, s, this.env(0.05, t, 0.04, s, out), f * 0.94);
    this.hiss("bandpass", 2300 + 2600 * fine, 5, 0.5, t, 0.03, s, out, 1900 + 2400 * fine);
    this.crackle(t + 0.02, s, 5, 5200, 0.5, out);
  }

  /** Tin, prised off and dropped. */
  tin(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 1900, 5, 0.8, t, 0.06, 0.12, out, 3100);
    [0.42, 0.55, 0.63].forEach((d, i) =>
      [1, 1.58, 2.41].forEach((m) =>
        this.osc("triangle", (610 + i * 45) * m, t + d, 0.1, this.env((0.12 - i * 0.03) / m, t + d, 0.001, 0.09, out))
      )
    );
  }

  /** A clean cut, all the way through something, and the two halves of it going their own ways. */
  cleave(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 3200, 1.4, 1.6, t, 0.02, 0.12, out, 7000);
    this.osc("triangle", 2350, t, 0.9, this.env(0.09, t, 0.002, 0.8, out), 2300);
    this.card(t + 0.5, 0.7, out, 220);
    this.card(t + 0.66, 0.5, out, 280);
  }

  /** Dark glass growing: small cracks, going up. `k` from 0 to 1. */
  glaze(k: number): void {
    const t = this.now();
    if (t === null) return;
    this.crackle(t, 0.1, 3, 3600 + 2600 * k, 0.8, this.sfx);
    this.osc("sine", 1500 + 1300 * k, t, 0.24, this.env(0.05, t, 0.002, 0.22, this.sfx), 1540 + 1320 * k);
  }

  /** One black plate shutting against the next. */
  plate(k: number): void {
    const t = this.now();
    if (t === null) return;
    this.skin(62 - k * 14, t, 0.6, 0.35, this.sfx);
    this.edge(t, 0.8, this.sfx);
    this.osc("sine", 1980, t, 0.3, this.env(0.06, t, 0.001, 0.28, this.sfx), 1960);
  }

  /** A blade of it coming away from him and going off, end over end. */
  glass(i: number): void {
    const t = this.now();
    if (t === null) return;
    this.edge(t, 0.7, this.sfx);
    [0, 0.05, 0.12, 0.23].forEach((d, k) => {
      const f = 2600 + ((i * 3 + k * 5) % 7) * 310;
      this.osc("sine", f, t + d, 0.4, this.env(0.09 - k * 0.018, t + d, 0.001, 0.36 - k * 0.06, this.sfx));
      this.osc("sine", f * 2.32, t + d, 0.12, this.env(0.03, t + d, 0.001, 0.1, this.sfx));
    });
  }

  // --- paper, thread, and a bow ----------------------------------------------------------------------------------

  /** Paper: a few small dry noises where one long one would sound like the sea. */
  private crackle(at: number, dur: number, grains: number, f: number, vel: number, to: AudioNode): void {
    for (let i = 0; i < grains; i++)
      this.hiss(
        "bandpass",
        f * (0.7 + Math.random() * 0.9),
        1.3,
        vel * (0.6 + Math.random() * 0.4),
        at + (dur * (i + Math.random() * 0.8)) / grains,
        0.002,
        0.018 + Math.random() * 0.022,
        to
      );
  }

  /** A knuckle on card. */
  private card(at: number, vel: number, to: AudioNode, f = 300): void {
    this.osc("sine", f * 1.5, at, 0.07, this.env(vel, at, 0.001, 0.06, to), f, 0.03);
    this.hiss("bandpass", 1900, 0.8, vel * 2.2, at, 0.001, 0.034, to);
  }

  private lastStrain = -1;
  /** A bowstring being pulled down by someone standing on it: `pull` goes from 0 to 1. Called every few ticks. */
  strain(pull: number, x: number): void {
    const t = this.now();
    // The tighter it is, the quicker it ticks.
    if (t === null || t - this.lastStrain < 0.11 - 0.06 * pull) return;
    this.lastStrain = t;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", (700 + 1100 * pull) * (0.94 + Math.random() * 0.12), 5, 1.6 + 3 * pull, t, 0.004, 0.035, out);
    this.osc("triangle", 150 + 110 * pull, t, 0.06, this.env(0.12 + 0.16 * pull, t, 0.006, 0.05, out), 164 + 126 * pull);
  }

  /** And let go of. The thump of it, the string shivering, and the air you have just been thrown through. */
  twang(power: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    const p = 0.55 + 0.45 * Math.min(1, power);
    this.edge(t, 0.4 * p, out);
    this.skin(this.chordal(CHORDS), t, 0.7 * p, 0.2, out);
    for (const [k, vel] of [
      [0, 0.52],
      [1, 0.3],
    ]) {
      const string = this.pluck(voice(this.barAt(t), CHORDS, k), t, vel * p, this.lead, 0.5 + 0.35 * p, 0.25);
      // It goes sharp as it is let go, and shakes itself still.
      const shiver = this.ctx!.createOscillator();
      const depth = this.ctx!.createGain();
      shiver.frequency.setValueAtTime(27, t);
      shiver.frequency.linearRampToValueAtTime(15, t + 0.6);
      depth.gain.setValueAtTime(95 * p, t);
      depth.gain.exponentialRampToValueAtTime(1, t + 0.6);
      shiver.connect(depth);
      depth.connect(string.detune);
      shiver.start(t);
      shiver.stop(t + 0.7);
      string.playbackRate.setValueAtTime(1.12, t);
      string.playbackRate.exponentialRampToValueAtTime(1, t + 0.07);
    }
    this.hiss("bandpass", 620, 0.9, 1.5 * p, t + 0.012, 0.03, 0.3, out, 3600);
    this.hiss("highpass", 5200, 0.6, 0.3 * p, t + 0.05, 0.08, 0.3, out);
  }

  /** Shears coming together. */
  snip(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 2600, 2, 1.5, t, 0.05, 0.02, out, 5600);
    const at = t + 0.062;
    for (const m of [1, 1.51, 2.3]) this.osc("triangle", 1870 * m, at, 0.09, this.env(0.24 / m, at, 0.001, 0.08, out));
    this.edge(at, 1.1, out);
    this.card(at, 0.4, out, 420);
  }

  /** A press coming down through paper. */
  punch(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.skin(96, t, 0.5, 0.2, out);
    this.card(t, 0.8, out, 340);
    this.hiss("bandpass", 2300, 0.7, 3, t + 0.006, 0.001, 0.05, out, 900);
    // What it cut out, dropping.
    this.card(t + 0.15, 0.18, out, 520);
    this.card(t + 0.2, 0.1, out, 600);
  }

  /** A needle going through, and pulling its thread after it. */
  stitch(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.osc("sine", 940, t, 0.05, this.env(0.5, t, 0.001, 0.04, out), 300, 0.03);
    this.hiss("bandpass", 3000, 1.1, 2, t, 0.001, 0.018, out);
    this.hiss("bandpass", 900, 4, 2.4, t + 0.025, 0.05, 0.09, out, 2900);
  }

  /** Something folded coming undone, gladly. The `k`th of a few. */
  unfold(k: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.crackle(t, 0.13, 4, 2500 + 220 * k, 2, out);
    this.wood(this.chordal(RHYTHM + 12), t, 0.55, 0.12, out);
    this.wood(this.chordal(RHYTHM + 12, 1), t + 0.07, 0.55, 0.14, out);
    this.osc("sine", 420, t + 0.02, 0.14, this.env(0.26, t + 0.02, 0.02, 0.1, out), 880, 0.12);
  }

  /** A big page turning over. */
  flap(x: number): void {
    const t = this.once("flap");
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 420, 0.7, 1.5, t, 0.12, 0.2, out, 1500);
    this.crackle(t + 0.05, 0.2, 5, 2300, 1, out);
    this.skin(84, t + 0.27, 0.4, 0.14, out);
    this.hiss("bandpass", 1100, 0.8, 1.5, t + 0.27, 0.001, 0.07, out, 500);
  }

  /** Something being folded up. */
  fold(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.hiss("bandpass", 2600, 1.1, 1.3, t, 0.03, 0.06, out, 1500);
    this.card(t + 0.085, 0.55, out);
    // The nail run along the crease.
    this.hiss("bandpass", 3300, 2.4, 1, t + 0.13, 0.03, 0.05, out, 4300);
  }

  /** The hard top of a bell, knocked off. */
  cap(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.8, out);
    this.wood(this.chordal(RHYTHM + 12, 1), t, 0.85, 0.12, out);
    // And away across the floor.
    [0.1, 0.17, 0.215, 0.245].forEach((d, i) => this.wood(860 + i * 60, t + d, 0.32 - i * 0.06, 0.035, out));
  }

  /** A bell that can't be rung yet, or not from there, or not before the others. Not a punishment. */
  deny(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    // A thumb in the bell's mouth: "nuh-uh".
    const f = this.chordal(RHYTHM + 12);
    [0, 0.12].forEach((d, i) => {
      this.osc("sine", f * (i ? 0.92 : 1.1), t + d, 0.1, this.env(0.6 - i * 0.08, t + d, 0.008, 0.08, out), f * (i ? 0.72 : 0.98));
      this.osc("triangle", f * (i ? 1.84 : 2.2), t + d, 0.06, this.env(0.36, t + d, 0.006, 0.05, out), f * (i ? 1.44 : 1.96));
    });
  }

  /** The scene showing you which order: bell `k` of `n`, played softly by itself. */
  cue(k: number, n: number, x: number): void {
    const t = this.now();
    if (t === null) return;
    const f = tone(this.modeAt(t), LEAD, climb(this.mood, k, n));
    this.pluck(f, t, 0.2, this.lead, 0.9, 0.4, 1, "harp");
    this.mallet(hz(f), t, 0.09, 1, this.pan(x, this.sfx), 0.6);
  }

  /** He has had one bar too many taken off him, and he is not having it. */
  roar(): void {
    const t = this.now();
    if (t === null) return;
    // Brass, blown too hard: it opens as it gets louder, and he runs out of breath before it runs out of him.
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1;
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.exponentialRampToValueAtTime(3800, t + 0.28);
    lp.frequency.exponentialRampToValueAtTime(320, t + 1.15);
    const out = this.env(0.36, t, 0.16, 1.05, this.sfx);
    out.connect(this.hall);
    lp.connect(out);
    for (const k of [0, 1, 2]) {
      const f = this.chordal(CHORDS + 12, k);
      const o = this.ctx!.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f * 0.8, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, t + 0.2);
      o.frequency.setValueAtTime(f * 1.02, t + 0.7);
      o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 1.2);
      o.connect(lp);
      o.start(t);
      o.stop(t + 1.25);
    }
    // And a sheet of something torn right down the middle.
    this.hiss("bandpass", 900, 0.7, 1.4, t + 0.04, 0.22, 0.7, this.sfx, 2400);
    this.crackle(t + 0.06, 0.8, 9, 2100, 1.8, this.sfx);
    this.osc("sine", 96, t, 1, this.env(0.36, t, 0.05, 0.85, this.sfx), 42);
  }

  /** A place standing itself up out of the page. */
  popup(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 380, 0.7, 1.3, t, 0.16, 0.2, this.sfx, 1700);
    [0.06, 0.13, 0.19, 0.24, 0.28].forEach((d, i) => {
      this.card(t + d, 0.36 + i * 0.05, this.pan(260 + ((i * 370) % 520), this.sfx), 240 + i * 46);
      this.hiss("bandpass", 1700 + i * 260, 1.3, 0.9, t + d, 0.002, 0.03, this.sfx);
    });
    this.skin(98, t + 0.34, 0.32, 0.2, this.sfx);
  }

  /**
   * The `i`th side of a box coming up, of six. Card, and very quietly under it the long way home: down the
   * scale over six, four, one, two, five; and then there.
   */
  box(i: number): void {
    const t = this.now();
    if (t === null) return;
    const { mode } = SCORE.home.form[0].bars[0];
    this.hush(0.25, 2.4);
    this.card(t, 0.16, this.sfx);
    this.hiss("bandpass", 2600, 1.1, 0.4, t, 0.03, 0.06, this.sfx, 1500);
    const root = [5, 3, 0, 1, 4, 0][i];
    const at = t + 0.09;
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
    this.pluck(tone(mode, 36, root), at, 0.17, this.lead, last ? 1.8 : 1.3, 0.5, 1, "harp");
    over.forEach((d, j) => this.pluck(tone(mode, LEAD, d), at + 0.05 + j * 0.045, 0.1, this.lead, 1.5, 0.5, 1, "harp"));
    const top = [11, 10, 9, 8, 7, 7][i];
    this.mallet(hz(tone(mode, LEAD, top)), at + 0.12, 0.07, last ? 2.6 : 1.1, this.sfx, 0.7);
    if (i === 4) this.mallet(hz(tone(mode, LEAD, 6)), at + 0.46, 0.055, 0.9, this.sfx, 0.7);
    if (last) [7, 11, 14].forEach((d, j) => this.pluck(tone(mode, LEAD, d), at + 0.2 + j * 0.05, 0.11, this.lead, 1.7, 0.6, 1, "harp"));
  }

  tick(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(4, 2), t, 0.16, 0.16, this.sfx, 0.2);
  }

  // --- the band ----------------------------------------------------------------------------------------

  /** Move to another part of the score. It starts from the top, on the beat, `after` seconds from now. */
  enter(m: Mood, after = 0): void {
    if (m === this.mood && this.playing) return;
    this.release();
    this.mood = m;
    this.playing = true;
    this.step = 0;
    this.hole = (SCORE[m].alone ?? -1) + 1;
    this.place = this.pass = -1;
    this.cued = null;
    this.last = false;
    this.turn(SCORE[m], true);
    if (this.ctx) {
      const t = this.ctx.currentTime + 0.06 + after;
      this.nextStep = t;
      this.bars = [this.bars[0], { t, bar: this.section.bars[0] }];
      this.echo.delayTime.setTargetAtTime(this.sixteenth * 3, t, 0.05);
    }
    this.applyMood();
  }

  /** The band stops. Whatever was ringing rings. */
  still(): void {
    this.playing = false;
    this.release();
    this.applyMood();
  }

  /** His shield is down, and the band has the tune until it is up again. It comes in from the top, through the gap. */
  solo(on: boolean): void {
    if (on === this.let) return;
    this.let = on;
    if (!on || !this.ctx) return;
    this.cued = { place: 0, t: this.ctx.currentTime + 0.25 };
    this.hole = 0;
  }

  /** The band opens up as the chain climbs and closes when it breaks. */
  setChain(n: number): void {
    if (n === this.chain) return;
    this.chain = n;
    if (this.playing) this.stirred = true;
    else this.applyMood();
  }

  private applyMood(t = this.ctx?.currentTime ?? 0): void {
    if (!this.ctx) return;
    this.stirred = false;
    const c = Math.min(8, this.chain) / 8;
    const quiet = this.mood === "title" || this.mood === "home";
    const set = (g: AudioParam, v: number, tau: number) => g.setTargetAtTime(this.playing ? v : 0, t, this.playing ? tau : 0.12);
    const up = c > 0 ? 0.08 : 0.25;
    set(this.layers.bass.gain, quiet ? 0.46 * c : 0.46, 0.08);
    set(this.layers.drums.gain, this.mood === "title" ? 0.4 * Math.max(0, c - 0.25) : quiet ? 0.2 : 0.28 + 0.16 * c, 0.08);
    // The other guitars sit back for whoever has the tune.
    const room = this.singing ? 0.68 : 1;
    set(this.layers.tap.gain, quiet ? 0.4 : (0.28 + 0.24 * c) * room, up);
    set(this.layers.weave.gain, quiet ? 0 : 0.34 * Math.max(0, c - 0.25) * room, up);
    set(this.layers.chords.gain, quiet ? 0.42 : 0.3 + 0.14 * c, 0.1);
    set(this.layers.pad.gain, quiet ? 0 : 0.5, 0.2);
    set(this.layers.tune.gain, 1, 0.05);
    this.bandTone.frequency.setTargetAtTime(quiet ? 3200 : 2200 + 7000 * c * c, t, up);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.playing) return;
    const zone = SCORE[this.mood];
    if (this.nextStep < ctx.currentTime - 0.2) this.nextStep = ctx.currentTime + 0.05;
    while (this.nextStep < ctx.currentTime + 0.12) {
      // Told to go somewhere else, they stop dead until there is a beat to go on. The gap is a real one.
      if (!this.cued || (this.nextStep >= this.cued.t && this.step % zone.foot === 0)) this.playStep(zone, this.step, this.nextStep);
      this.step++;
      this.nextStep += this.sixteenth;
    }
  }

  /** On to the next eight bars or so: what comes next, or where it has been told to go, or somewhere to wait. */
  private turn(z: Zone, idle: boolean): void {
    this.from = this.step;
    if (this.cued) this.place = this.cued.place;
    else if (z.calm && idle && this.section !== z.calm) {
      this.section = z.calm;
      return;
    } else this.place = (this.place + 1) % z.form.length;
    if (this.place === 0 && !this.cued) this.pass++;
    this.cued = null;
    this.section = z.form[this.place];
  }

  private playStep(z: Zone, step: number, t: number): void {
    const len = barLength(z);
    if (this.cued) this.turn(z, false);
    else if ((step - this.from) % len === 0) {
      const over = step - this.from >= len * this.section.bars.length;
      if (over || (this.section === z.calm && this.chain > 2)) this.turn(z, over && this.chain < 2 && !this.let);
    }
    const { section, layers, last } = this;
    const { bars, tap, weave, walk } = section;
    const n = Math.floor((step - this.from) / len);
    const s = (step - this.from) % len;
    const bar = bars[n];
    const next = bars[(n + 1) % bars.length];
    const calm = section === z.calm;
    // Nobody else about: one guitar, and it is cold.
    const cold = calm && z.waits;
    const six = this.sixteenth;
    const high = this.chain >= 4 || last;
    if (s === 0) {
      if (this.bars[this.bars.length - 1].bar !== bar) this.bars.push({ t, bar });
      const sings = !!section.tune && (this.let || calm || !z.waits);
      if (sings !== this.singing) this.stirred = true;
      this.singing = sings;
      if (this.hole > 0) this.hole--;
      // Every other time round, the drums get out of the way for two bars.
      else if (n === 4 && this.pass % 2 > 0 && !calm && !this.let) this.hole = 2;
    }

    let group = 0;
    let at = 0;
    while (at + z.groups[group] <= s) at += z.groups[group++];
    const accent = s === at;
    if (accent && this.stirred) this.applyMood(t);
    // Everybody stops, just before it comes round again, and the drums fall through the hole.
    const end = n === bars.length - 1;
    const stop = end && group === z.groups.length - 1 && this.place === z.form.length - 1 && !calm && !!section.fill;

    // The second guitar: a shape in eighths. Once you are well up, the other hand fills in between.
    const eighth = s >> 1;
    const cell = tap[((step - this.from) >> 1) % tap.length];
    if (!stop && cell !== null) {
      const touch = calm ? (cold ? "pick" : "harp") : this.chain < 2 && z.waits ? "mute" : "pick";
      if (s % 2 === 0)
        this.pluck(
          voice(bar, RHYTHM, cell),
          t,
          accent ? 0.42 : 0.3,
          layers.tap,
          six * (calm ? 9 : tap[(((step - this.from) >> 1) + 1) % tap.length] === null ? 4 : 2.6),
          0,
          1,
          touch
        );
      else if (high && !calm && this.mood !== "home") this.pluck(voice(bar, RHYTHM, (cell + 2) % 6), t, 0.16, layers.tap, six * 0.9);
    }
    // And the third, going round at its own length.
    if (weave && s % 2 === 0 && !stop && this.chain > 2) {
      const k = weave[((step - this.from) >> 1) % weave.length];
      if (k !== null) this.pluck(voice(bar, RHYTHM, k), t, 0.3, layers.weave, six * 3, 0, 1.0015);
    }

    this.melody(z, s, bar, section.tune?.[n], !!section.overheard?.includes(n), t);

    // The chord, once, let ring. Then one push on the way out of the bar.
    if (s === 0) {
      if (!calm)
        (section.tune ? [0, 3, 4, 6] : [0, 1, 3, 4, 6]).forEach((k, i) =>
          this.pluck(voice(bar, CHORDS, k), t + i * 0.011, i ? 0.24 : 0.3, layers.chords, six * (len - 4))
        );
      if (!section.tune)
        for (const k of [1, 3, 4])
          this.osc("triangle", hz(voice(bar, CHORDS + 12, k)), t, six * len, this.env(0.05, t, six * 3, six * (len - 3), layers.chords));
      else if (!cold)
        (z.lead === "pipes" ? [0, 1, 2] : calm ? [0, 1, 4, 6] : [1, 3, 4]).forEach((k) =>
          this.sing(this.pad(z, bar, k), t, calm ? 0.11 : 0.075, six * len - 0.1, layers.pad)
        );
    } else if (accent && group === z.groups.length - 1 && !calm && !stop)
      [1, 3, 4].forEach((k, i) => this.pluck(voice(bar, CHORDS, k), t + i * 0.008, 0.2, layers.chords, six * 1.6));

    if (walk && s % 2 === 0 && walk[eighth] !== null) this.low(voice(bar, BASS, walk[eighth]), t, six * 7);
    if (section.kit.length) this.beat(z, step, s, n, end, high, bar, next, t);
  }

  /** The tune, if somebody is playing it. If nobody is, then only the note each bar of it leans on, from a long way off. */
  private melody(z: Zone, s: number, bar: Bar, notes: readonly Note[] | undefined, overheard: boolean, t: number): void {
    if (!notes) return;
    const { tune, pad } = this.layers;
    const six = this.sixteenth;
    if (!this.singing) {
      const b = bone(notes);
      // Harmonics, an octave up: somebody working it out for themselves.
      const q = overheard && notes.find((o) => o.at === s);
      if (q) this.pluck(tone(bar.mode, LEAD, q.step) + 12, t, 0.34, this.guitar, q.len * six + 0.2, 0.4, 1, "harp");
      if (s === 0 && b) this.sing(tone(bar.mode, LEAD, b.step), t, 0.13, six * (barLength(z) - 2), pad);
      return;
    }
    const note = notes.find((q) => q.at === s);
    if (!note) return;
    const { step, turn } = note;
    const dur = note.len * six;
    const midi = tone(bar.mode, LEAD, step);
    if (z.lead === "whistle" || z.lead === "pipes") {
      this.blow(z.lead, bar.mode, note, t, dur - (note.len > 2 ? 0.03 : 0.012), z.lead === "whistle" ? 0.115 : 0.14, tune);
    } else {
      const touch = z.lead === "harp" ? "harp" : "pick";
      if (turn === "^") this.pluck(tone(bar.mode, LEAD, step + 1), t - 0.045, 0.22, this.guitar, 0.04);
      const vel = (s === 0 || note.len > 5 ? 0.62 : 0.5) * (z.lead === "harp" ? 0.7 : 0.8);
      for (const [late, v, bend] of [
        [0, vel, 1],
        [0.011, vel * 0.42, 1.0035],
      ]) {
        const string = this.pluck(midi, t + late, v, this.guitar, dur + six * 0.6, 0.25, bend, touch);
        if (turn !== "/") continue;
        string.playbackRate.setValueAtTime(bend * 0.891, t + late);
        string.playbackRate.exponentialRampToValueAtTime(bend, t + late + 0.09);
      }
      // The octave, touched and not pressed.
      if (note.len > 5) this.pluck(midi + 12, t + 0.004, 0.13, this.guitar, dur, 0.4, 1, "harp");
    }
    // Second time round it isn't alone.
    if (this.pass % 2 > 0 && this.section !== z.calm && note.len > 3) {
      const under = [2, 3, 4].map((d) => step - d).find((d) => [0, 2, 4].includes((((d - bar.on) % 7) + 7) % 7))!;
      const near = z.climb.some((c) => Math.abs(tone(bar.mode, LEAD, c) - tone(bar.mode, LEAD, under)) === 1);
      if (!near) this.pluck(tone(bar.mode, LEAD, under), t + 0.018, 0.3, this.guitar, dur, 0.2);
    }
  }

  /** What the choir sings: the chord. Except with pipes about, when it is the drone, whatever the chord thinks. */
  private pad(z: Zone, bar: Bar, k: number): number {
    return z.lead === "pipes" ? tone(bar.mode, CHORDS + 7, [0, 4, 7][k]) : voice(bar, CHORDS + 12, k);
  }

  private low(midi: number, t: number, ring: number): void {
    this.pluck(midi, t, 0.62, this.layers.bass, ring);
    this.osc("sine", hz(midi), t, 0.34, this.env(0.34, t, 0.004, 0.32, this.layers.bass));
  }

  private beat(z: Zone, step: number, s: number, n: number, end: boolean, high: boolean, bar: Bar, next: Bar, t: number): void {
    const { kit, fill, ride } = this.section;
    const len = barLength(z);
    const six = this.sixteenth;
    // Coming back in from a hole takes a fill as well.
    const filling = !!fill && (end || this.hole === 1);
    const part = filling ? fill[Math.max(0, this.pass) % fill.length] : kit[n % kit.length];
    const out = this.hole > 0 && s > 0 && !(filling && s >= len >> 1);
    const char = part[s];
    // Bass and kick are one instrument: root, fifth, octave, and then a step away from wherever it is going.
    if (char === "k" || char === "b") {
      const kicks = (q: string) => q.split(/[kb]/).length - 1;
      const nth = kicks(part.slice(0, s));
      const from = voice(bar, BASS, 0);
      const to = voice(next, BASS, 0);
      const leaving = kicks(part.slice(s + 1)) === 0;
      if (!out) this.low(nth === 0 ? from : leaving ? to + (from > to ? 2 : -2) : voice(bar, BASS, nth % 2 ? 1 : 2), t, six * 3.4);
    }
    if (out) return;
    if (char !== ".") {
      const [name, vel, rate, side] = KIT[char];
      this.hit(name, t, vel * (filling && char !== "g" ? 0.75 + (0.35 * s) / len : 1), rate, side);
    }
    // One beat of the bar was never part of it. A flat hand on a cardboard box.
    if (s === z.stuck) this.hit("rim", t, 0.55, 0.6, 1);
    if (s === 0 && ((n === 0 && high && fill) || this.hole)) this.hit("crash", t, 0.3, 1, -1);
    // The cymbal counts straight through the bar lines. Whatever the bar is, this is where your foot goes.
    if (step % z.foot === 0) this.hit(ride && high ? "ride" : "hat", t, ride && high ? 0.28 : 0.42, 1, 1);
    else if (step % 2 === 0) this.hit("hat", t, 0.23, 1.06, 1);
    else if (high && !filling && char === ".") this.hit("hat", t, 0.085, 1.1, 1);
  }
}

export const audio = new Audio();
