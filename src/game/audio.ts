import { save } from "./save";
import { SCORE, barLength, climb, tone, voice, type Bar, type Mode, type Mood, type Zone } from "./score";

/**
 * Everything you hear is made here, as it is needed: plucked strings, a kit, an organ, a stone room.
 * What it plays is in score.ts.
 *
 *   The player has the bells: each is the next note up, with a jingle after it. Everything else they strike
 *   is a muted string and a drum, on the root of whatever chord the band is on: in tune, and going nowhere.
 *   Every stroke starts with the same small tick, whatever it lands on, so that it is always their stroke.
 *   The king is the organ: his pipes fire in threes, out of the same eight notes.
 *   The band listens: the longer you stay up, the more of it plays. Land, and it closes back down.
 */
const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** The lowest home note each of them will use. The tune sits above it, around and over middle C. */
const LEAD = 50;
const RHYTHM = 50;
const CHORDS = 38;
const BASS = 28;

class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private band!: GainNode;
  private bandTone!: BiquadFilterNode;
  private duck!: GainNode;
  private hall!: GainNode;
  private layers!: Record<"bass" | "drums" | "tap" | "chords", GainNode>;
  private noise!: AudioBuffer;
  private timer = 0;
  private nextStep = 0;
  private step = 0;
  private mood: Mood = "title";
  private playing = false;
  private chain = 0;
  /** The step the tune came in on; -1 if it is about to, -2 if it hasn't been let. */
  private tune = -2;
  /** What chord we are on, and what chord we will be on shortly. */
  private bars: { t: number; bar: Bar }[] = [{ t: 0, bar: SCORE.title.bars[0] }];
  private echo!: DelayNode;
  private readonly strings = new Map<number, AudioBuffer>();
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
    const amp = (to: AudioNode, pan: number) => {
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
      bite.gain.value = 5;
      bite.connect(warm);
      const low = ctx.createBiquadFilter();
      low.type = "highpass";
      low.frequency.value = 130;
      low.connect(bite);
      return low;
    };
    this.layers = {
      bass: gain(0, this.duck),
      drums: gain(0, this.duck),
      tap: gain(0, amp(this.bandTone, -0.45)),
      chords: gain(0, amp(this.bandTone, 0.45)),
    };
    this.layers.tap.connect(gain(0.16, this.hall));
    this.layers.chords.connect(gain(0.2, this.hall));
    this.layers.drums.connect(gain(0.07, this.hall));
    this.lead = amp(this.sfx, 0);

    // The lead comes back three sixteenths later, darker each time, so one note at a time still keeps time.
    this.echo = ctx.createDelay(1);
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 2400;
    this.lead.connect(gain(0.3, this.echo));
    this.echo.connect(dark);
    dark.connect(gain(0.36, this.echo));
    dark.connect(this.sfx);

    // Tune up before anybody has to play: every string in the score, a few at a time.
    for (let n = 0; n < 72; n++) window.setTimeout(() => this.ctx && this.string(BASS + n), 40 + n * 14);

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
  }

  private hiss(type: BiquadFilterType, f: number, q: number, peak: number, at: number, attack: number, decay: number, to: AudioNode, toF?: number): void {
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
    for (const o of [mod, car]) {
      o.start(at);
      o.stop(at + decay + 0.05);
    }
    this.osc("sine", f * 2, at, decay * 0.5, this.env(vel * 0.22, at, 0.002, decay * 0.45, to));
  }

  /**
   * A string, by Karplus and Strong: a burst of noise going round and round a delay line as long as the
   * note is low, losing a little of its edge each time. Each pitch is worked out once and kept.
   */
  private string(midi: number): AudioBuffer {
    const kept = this.strings.get(midi);
    if (kept) return kept;
    const ctx = this.ctx!;
    const rate = ctx.sampleRate;
    const period = rate / hz(midi);
    const n = Math.floor(period - 0.51);
    const frac = period - 0.5 - n;
    const all = (1 - frac) / (1 + frac);
    const secs = midi < 50 ? 1.3 : 1.7;
    const buffer = ctx.createBuffer(1, Math.floor(rate * secs), rate);
    const out = buffer.getChannelData(0);
    // Plucked a sixth of the way along, which takes out every sixth harmonic.
    const line = new Float32Array(n);
    const pluck = Math.max(1, Math.round(n / 6));
    let soft = 0;
    // The same noise every time, so a note is the same note tomorrow.
    let seed = midi * 7919 + 17;
    const dice = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    const burst = Array.from({ length: n }, () => (soft += (dice() - soft) * 0.62));
    for (let i = 0; i < n; i++) line[i] = burst[i] - burst[(i + n - pluck) % n];
    const mean = line.reduce((a, b) => a + b, 0) / n;
    const keep = 0.001 ** (period / rate / (midi < 50 ? 1.6 : 2.4 - (midi - 50) * 0.028));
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
    this.strings.set(midi, buffer);
    return buffer;
  }

  /** `ring` is how long before a finger comes down on it. */
  private pluck(midi: number, at: number, vel: number, to: AudioNode, ring = 1.6, send = 0, bend = 1): void {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.string(midi);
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
    s.stop(at + ring + 0.3);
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
    notes.forEach((k, i) => this.pluck(voice(bar, low, k), at + i * 0.006, lean * (1 - i * 0.16), this.lead, ring, send, 1 + (Math.random() - 0.5) * 0.004));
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
    const jingle = (d: number, i: number, vel: number) => this.mallet(hz(tone(m, LEAD, step + d)), t + 0.055 + i * 0.062, vel, 0.5, out, 0.5);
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
    this.edge(t, 0.4, out);
    if (on === "king") {
      this.chug(CHORDS, [0, 1, 2], t, 0.33, 0.13);
      this.skin(this.chordal(CHORDS), t, 0.42, 0.18, out);
    } else if (on === "shield") {
      // Glass in the way: shorter, and with a chink to it.
      this.chug(CHORDS, [0, 2], t, 0.3, 0.06);
      this.mallet(this.chordal(CHORDS + 36, 1), t, 0.1, 0.2, out, 0.3);
      this.skin(this.chordal(CHORDS), t, 0.3, 0.1, out);
    } else if (on === "steel") {
      this.chug(RHYTHM, [0, 2], t, 0.31, 0.09);
      const f = this.chordal(RHYTHM + 12);
      for (const p of [1, 2.76, 5.4]) this.osc("triangle", f * p, t, 0.26, this.env(0.17 / p, t, 0.001, 0.24, out));
    } else {
      const big = on === "mote";
      this.chug(RHYTHM, [0, 2], t, big ? 0.34 : 0.28, 0.08);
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
    [0, 0.022, 0.051, 0.094].forEach((d, i) => this.hiss("bandpass", 1400 + ((i * 37) % 5) * 420, 2.4, 1.1 - i * 0.2, t + d, 0.001, 0.035, out));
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
    [0, 4, 7, 11, 14, 16].forEach((d, i) => this.pluck(tone(m, 40, d), t + i * 0.012, 0.36, this.lead, 1.5, 0.5));
    // Glass, falling: a handful of bright pieces, none of them on the beat.
    for (let i = 0; i < 9; i++) this.mallet(this.deg(18 - i * 1 + (i % 3) * 2, 2), t + 0.02 + i * 0.038 + Math.random() * 0.02, 0.07, 0.4, this.sfx, 0.6);
    this.osc("sine", 140, t, 0.5, this.env(0.6, t, 0.002, 0.42, this.sfx), 38);
    this.hiss("highpass", 3600, 0.6, 0.3, t, 0.001, 0.5, this.sfx, 7800);
  }

  /** It closes round him again: down, and shut. */
  guard(n: number): void {
    const t = this.now();
    if (t === null) return;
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
    this.chug(CHORDS, deep ? [0, 1, 2, 4] : [0, 1, 2], t, deep ? 0.5 : 0.4, deep ? 0.42 : 0.24, 0.25);
    this.skin(this.chordal(BASS + 5), t, deep ? 0.75 : 0.55, deep ? 0.3 : 0.2, this.sfx);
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

  shot(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("triangle", this.chordal(RHYTHM + 12, 1), t, 0.14, this.env(0.32, t, 0.002, 0.12, this.sfx), this.chordal(RHYTHM, 0), 0.09);
    this.hiss("bandpass", 1300, 1, 0.2, t, 0.001, 0.05, this.sfx);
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

  /** One of his points, going into the floor, and shivering there. */
  stake(x: number): void {
    const t = this.now();
    if (t === null) return;
    const out = this.pan(x, this.sfx);
    this.edge(t, 0.5, out);
    this.skin(this.chordal(CHORDS), t, 0.6, 0.16, out);
    this.wood(this.chordal(RHYTHM), t, 0.34, 0.2, out);
    for (let i = 0; i < 4; i++) this.osc("triangle", this.chordal(RHYTHM, 2) * (i % 2 ? 1.03 : 0.98), t + 0.03 + i * 0.05, 0.05, this.env(0.1 - i * 0.02, t + 0.03 + i * 0.05, 0.002, 0.045, out));
  }

  private lastSlam = -1;
  slam(): void {
    const t = this.now();
    // Two at once are one, not twice as loud.
    if (t === null || t - this.lastSlam < 0.07) return;
    this.lastSlam = t;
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

  // --- his court --------------------------------------------------------------------------------------

  pop(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", this.chordal(RHYTHM), t, 0.13, this.env(0.4, t, 0.002, 0.11, this.sfx), this.chordal(RHYTHM, 2), 0.07);
    this.hiss("bandpass", 900, 1.2, 0.26, t, 0.001, 0.07, this.sfx);
  }

  /** A shell going over. */
  clank(): void {
    const t = this.now();
    if (t === null) return;
    this.wood(this.chordal(RHYTHM + 12), t, 0.3, 0.16, this.sfx);
    this.wood(this.chordal(RHYTHM + 12, 1), t + 0.06, 0.2, 0.16, this.sfx);
  }

  creak(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sawtooth", 82, t, 0.36, this.env(0.09, t, 0.05, 0.3, this.sfx), 128);
    this.hiss("bandpass", 420, 6, 0.3, t, 0.04, 0.3, this.sfx, 760);
  }

  spit(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("triangle", this.chordal(RHYTHM, 1), t, 0.14, this.env(0.32, t, 0.002, 0.12, this.sfx), this.chordal(CHORDS, 0), 0.1);
    this.hiss("bandpass", 1200, 1, 0.24, t, 0.001, 0.06, this.sfx);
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
    const m = SCORE.home.bars[0].mode;
    const d = SCORE.home.riff[i];
    this.pluck(tone(m, LEAD, d), t, 0.5, this.lead, 1.8, 0.7);
    this.mallet(hz(tone(m, LEAD, d)), t, 0.1, 2.4, this.sfx, 0.7);
    if (i === 7) [0, 4, 8, 9, 13, 16].forEach((q, k) => this.pluck(tone(m, 41, q), t + 0.02 + k * 0.03, 0.36, this.lead, 1.8, 0.7));
  }

  // --- things that are new, and quiet until somebody writes them a sound ---------------------------------------

  /** A bowstring being pulled down by someone standing on it: `pull` goes from 0 to 1. Called every few ticks. */
  strain(_pull: number, _x: number): void {}
  /** And let go of. */
  twang(_power: number, _x: number): void {}
  /** Shears coming together. */
  snip(_x: number): void {}
  /** A press coming down through paper. */
  punch(_x: number): void {}
  /** A needle going through, and pulling its thread after it. */
  stitch(_x: number): void {}
  /** A big page turning over. */
  flap(_x: number): void {}
  /** Something folded coming undone, gladly. The `k`th of a few. */
  unfold(_k: number, _x: number): void {}
  /** Something being folded up. */
  fold(_x: number): void {}
  /** The hard top of a bell, knocked off. */
  cap(_x: number): void {}
  /** A bell that can't be rung yet, or not from there, or not before the others. Not a punishment. */
  deny(_x: number): void {}
  /** The scene showing you which order: bell `k` of `n`, played softly by itself. */
  cue(_k: number, _n: number, _x: number): void {}
  /** He has had one bar too many taken off him, and he is not having it. */
  roar(): void {}
  /** A place standing itself up out of the page. */
  popup(): void {}
  /** The `i`th side of a box coming up, of six. */
  box(_i: number): void {}

  tick(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(this.deg(4, 2), t, 0.16, 0.16, this.sfx, 0.2);
  }

  // --- the band ----------------------------------------------------------------------------------------

  /** Move to another part of the score. It starts from the top, on the beat, `after` seconds from now. */
  enter(m: Mood, after = 0): void {
    if (m === this.mood && this.playing) return;
    this.mood = m;
    this.playing = true;
    this.step = 0;
    if (this.ctx) {
      const t = this.ctx.currentTime + 0.06 + after;
      this.nextStep = t;
      this.bars = [this.bars[0], { t, bar: SCORE[m].bars[0] }];
      this.echo.delayTime.setTargetAtTime(this.sixteenth * 3, t, 0.05);
    }
    this.applyMood();
  }

  /** The band stops. Whatever was ringing rings. */
  still(): void {
    this.playing = false;
    this.applyMood();
  }

  /** His shield is down, and the band has the tune until it is up again. */
  solo(on: boolean): void {
    if (on === this.tune >= -1) return;
    this.tune = on ? -1 : -2;
  }

  /** The band opens up as the chain climbs and closes when it breaks. */
  setChain(n: number): void {
    if (n === this.chain) return;
    this.chain = n;
    this.applyMood();
  }

  private applyMood(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const c = Math.min(8, this.chain) / 8;
    const quiet = this.mood === "title" || this.mood === "home";
    const set = (g: AudioParam, v: number, tau: number) => g.setTargetAtTime(this.playing ? v : 0, t, this.playing ? tau : 0.12);
    const up = c > 0 ? 0.08 : 0.25;
    set(this.layers.bass.gain, quiet ? 0.5 * c : 0.5, 0.08);
    set(this.layers.drums.gain, this.mood === "title" ? 0.4 * Math.max(0, c - 0.25) : quiet ? 0.2 : 0.28 + 0.16 * c, 0.08);
    set(this.layers.tap.gain, quiet ? 0.4 : 0.26 + 0.3 * c, up);
    set(this.layers.chords.gain, quiet ? 0.42 : 0.3 + 0.16 * c, 0.1);
    this.bandTone.frequency.setTargetAtTime(quiet ? 3200 : 2200 + 7000 * c * c, t, up);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running" || !this.playing) return;
    const zone = SCORE[this.mood];
    if (this.nextStep < ctx.currentTime - 0.2) this.nextStep = ctx.currentTime + 0.05;
    while (this.nextStep < ctx.currentTime + 0.12) {
      this.playStep(zone, this.step, this.nextStep);
      this.step++;
      this.nextStep += this.sixteenth;
    }
  }

  private playStep(z: Zone, step: number, t: number): void {
    const len = barLength(z);
    const n = Math.floor(step / len);
    const s = step % len;
    const bar = z.bars[n % z.bars.length];
    const next = z.bars[(n + 1) % z.bars.length];
    if (s === 0 && this.bars[this.bars.length - 1].bar !== bar) this.bars.push({ t, bar });
    const { bass, drums, tap, chords } = this.layers;
    const six = this.sixteenth;
    const high = this.chain >= 4;

    let group = 0;
    let at = 0;
    while (at + z.groups[group] <= s) at += z.groups[group++];
    const accent = s === at;

    // The second guitar: a shape in eighths. Once you are well up, the other hand fills in between.
    const eighth = s >> 1;
    const cell = z.tap[eighth];
    if (s % 2 === 0 && cell !== null) this.pluck(voice(bar, RHYTHM, cell), t, accent ? 0.42 : 0.3, tap, six * (z.tap[eighth + 1] === null ? 4 : 2.6));
    else if (s % 2 === 1 && high && cell !== null && this.mood !== "home") this.pluck(voice(bar, RHYTHM, (cell + 2) % 6), t, 0.16, tap, six * 0.9);

    // The tune, over all of it, on the beat your foot is on.
    if (this.tune > -2 && step % 4 === 0) {
      if (this.tune < 0 || this.tune > step) this.tune = step;
      const f = tone(bar.mode, LEAD, z.riff[((step - this.tune) / 4) % 8]);
      this.pluck(f, t, 0.34, this.lead, six * 4.5, 0.3);
      this.pluck(f, t + 0.011, 0.14, this.lead, six * 4, 0.2, 1.0035);
    }

    // The chord, once, let ring. Then one push on the way out of the bar.
    if (s === 0) {
      [0, 1, 3, 4, 6].forEach((k, i) => this.pluck(voice(bar, CHORDS, k), t + i * 0.011, i ? 0.24 : 0.3, chords, six * (len - 4)));
      for (const k of [1, 3, 4]) this.osc("triangle", hz(voice(bar, CHORDS + 12, k)), t, six * len, this.env(0.05, t, six * 3, six * (len - 3), chords));
    } else if (accent && group === z.groups.length - 1) [1, 3, 4].forEach((k, i) => this.pluck(voice(bar, CHORDS, k), t + i * 0.008, 0.2, chords, six * 1.6));

    // Bass and kick are one instrument: root, fifth, octave, and then a step away from wherever it is going.
    const hit = z.kit[s];
    if (hit === "k") {
      const nth = z.kit.slice(0, s).split("k").length - 1;
      const last = z.kit.indexOf("k", s + 1) < 0;
      const from = voice(bar, BASS, 0);
      const to = voice(next, BASS, 0);
      const f = nth === 0 ? from : last ? to + (from > to ? 2 : -2) : voice(bar, BASS, nth % 2 ? 1 : 2);
      this.pluck(f, t, 0.75, bass, six * 3.4);
      this.osc("sine", hz(f), t, 0.3, this.env(0.5, t, 0.004, 0.28, bass));
      this.osc("sine", 150, t, 0.2, this.env(0.8, t, 0.002, 0.16, drums), 46, 0.07);
    }
    if (hit === "s") {
      this.hiss("bandpass", 1900, 0.5, 0.4, t, 0.001, 0.15, drums);
      this.hiss("highpass", 5200, 0.6, 0.12, t, 0.001, 0.09, drums);
      this.osc("triangle", 200, t, 0.1, this.env(0.36, t, 0.001, 0.09, drums), 150);
    }
    if (hit === "g") this.hiss("bandpass", 1700, 0.8, 0.08, t, 0.001, 0.05, drums);
    // The cymbal counts straight through the bar lines. Whatever the bar is, this is where your foot goes.
    if (step % 4 === 0) this.hiss("highpass", 7400, 0.7, 0.2, t, 0.001, 0.06, drums);
    else if (step % 2 === 0) this.hiss("highpass", 8600, 0.6, 0.1, t, 0.001, 0.03, drums);
    else if (high) this.hiss("highpass", 9200, 0.6, 0.04, t, 0.001, 0.025, drums);
    if (s === 0 && n % z.bars.length === 0 && high) this.hiss("highpass", 5200, 0.4, 0.16, t, 0.002, 0.9, drums);
  }
}

export const audio = new Audio();
