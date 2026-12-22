import { save } from "./save";

/**
 * The whole soundtrack is synthesised and everything in it is in C Dorian, so anything the player
 * strikes, in any order, belongs to the song.
 *
 *   The player is the melody: each strike in the air is the next degree of the scale.
 *   The king is the harmony: his pipes fire in triads.
 *   The band listens: the higher the chain, the more of it plays. Land, and it closes back down.
 */
const DORIAN = [0, 2, 3, 5, 7, 9, 10, 12] as const;
const C3 = 130.813;

/** Frequency of a scale degree (0-7) in a given octave above C3. */
export const degree = (d: number, octave = 0): number => {
  const wrap = Math.floor(d / 7);
  const i = ((d % 7) + 7) % 7;
  return C3 * Math.pow(2, octave + wrap + DORIAN[i] / 12);
};

export const BPM = 120;
const STEP = 60 / BPM / 4;

/** One chord per bar, as scale degrees: Cm7, F, Bb, Gm. */
const CHORDS = [
  [0, 2, 4, 6],
  [3, 5, 7, 9],
  [6, 8, 10, 12],
  [4, 6, 8, 11],
] as const;
const BASS = [0, 3, 6, 4] as const;
const BASS_RHYTHM = [
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
  [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0],
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1],
] as const;

export type Mood = "still" | "title" | "one" | "two" | "three";

class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private band!: GainNode;
  private bandTone!: BiquadFilterNode;
  private duck!: GainNode;
  private hall!: GainNode;
  private layers!: Record<"bass" | "drums" | "arp" | "pad", GainNode>;
  private noise!: AudioBuffer;
  private timer = 0;
  private nextStep = 0;
  private step = 0;
  private mood: Mood = "still";
  private chain = 0;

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

    this.layers = {
      bass: gain(0, this.bandTone),
      drums: gain(0, this.duck),
      arp: gain(0, this.bandTone),
      pad: gain(0, this.bandTone),
    };
    this.layers.arp.connect(gain(0.25, this.hall));
    this.layers.pad.connect(gain(0.35, this.hall));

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

  private now(): number | null {
    return this.ctx && this.ctx.state === "running" ? this.ctx.currentTime : null;
  }

  // --- the player's melody ----------------------------------------------------------------------

  /** `n` is the chain length (1-based); it keeps climbing through octaves while the player stays up. */
  note(n: number, x: number, on: "king" | "bell" | "mote" | "shot" | "point"): void {
    const t = this.now();
    if (t === null) return;
    const i = n - 1;
    const oct = 2 + Math.min(1, Math.floor(i / 8));
    const f = degree(i % 8, oct);
    const out = this.pan(x, this.sfx);
    const v = 0.3 + (i % 8) * 0.014;
    this.mallet(f, t, v, on === "bell" ? 1.5 : 0.8, out, on === "bell" ? 0.5 : 0.28);
    if (on === "king") {
      this.osc("sine", 170, t, 0.14, this.env(0.5, t, 0.001, 0.13, out), 52);
      this.hiss("bandpass", 2400, 0.8, 0.22, t, 0.001, 0.05, out);
    } else if (on === "mote") {
      this.hiss("bandpass", 1500, 1, 0.16, t, 0.001, 0.07, out);
    } else if (on === "point") {
      // Steel on steel.
      for (const m of [1, 2.76, 5.4]) this.osc("triangle", 620 * m, t, 0.3, this.env(0.13 / m, t, 0.001, 0.28, out));
      this.hiss("highpass", 3600, 0.7, 0.2, t, 0.001, 0.06, out);
    }
  }

  octave(): void {
    const t = this.now();
    if (t === null) return;
    [0, 2, 4, 7, 9, 11, 14].forEach((d, i) => this.mallet(degree(d, 2), t + i * 0.045, 0.2, 1.8, this.sfx, 0.5));
    this.osc("sine", 110, t, 0.9, this.env(0.6, t, 0.004, 0.8, this.sfx), 41);
    this.hiss("highpass", 5000, 0.5, 0.09, t, 0.01, 0.7, this.sfx);
  }

  /** The melody falls off: two damped steps down from wherever it had got to. */
  dropped(n: number): void {
    const t = this.now();
    if (t === null || n < 2) return;
    const i = Math.min(7, (n - 1) % 8);
    this.osc("triangle", degree(i, 1), t, 0.16, this.env(0.1, t, 0.004, 0.14, this.sfx));
    this.osc("triangle", degree(Math.max(0, i - 2), 1), t + 0.09, 0.25, this.env(0.1, t + 0.09, 0.004, 0.22, this.sfx));
  }

  // --- the player's body --------------------------------------------------------------------------

  jump(double: boolean): void {
    const t = this.now();
    if (t === null) return;
    const f = double ? 330 : 220;
    this.osc("sine", f, t, 0.12, this.env(0.12, t, 0.004, 0.11, this.sfx), f * 1.7);
  }

  land(hard: number): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", 120, t, 0.1, this.env(0.12 + hard * 0.16, t, 0.002, 0.09, this.sfx), 55);
  }

  dash(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 700, 1.1, 0.3, t, 0.01, 0.16, this.sfx, 2600);
  }

  swing(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 3200, 1.4, 0.13, t, 0.004, 0.07, this.sfx, 1300);
  }

  hurt(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sawtooth", 230, t, 0.3, this.env(0.2, t, 0.002, 0.28, this.sfx), 70);
    this.hiss("lowpass", 1600, 0.7, 0.4, t, 0.001, 0.18, this.sfx, 200);
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(0.15, t);
    this.duck.gain.linearRampToValueAtTime(1, t + 0.9);
  }

  shatter(): void {
    const t = this.now();
    if (t === null) return;
    [7, 5, 2, 0].forEach((d, i) => this.mallet(degree(d, 2), t + i * 0.1, 0.2, 0.7, this.sfx, 0.4));
    this.hiss("highpass", 3000, 0.7, 0.2, t, 0.001, 0.35, this.sfx);
  }

  heal(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(degree(4, 3), t + 0.32, 0.12, 0.6, this.sfx, 0.4);
    this.mallet(degree(7, 3), t + 0.4, 0.14, 0.9, this.sfx, 0.4);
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
    for (const det of [0.997, 1.004]) this.osc("sawtooth", degree(d, 0) * det, t, 0.5, lp);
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
    for (const l of lanes) {
      this.osc("square", degree(l, 0), t, 0.6, lp);
      this.osc("sawtooth", degree(l, 1) * 1.003, t, 0.6, lp);
    }
    this.osc("sine", 90, t, 0.4, this.env(0.5, t, 0.002, 0.35, this.sfx), 40);
  }

  shot(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("triangle", 520, t, 0.12, this.env(0.14, t, 0.002, 0.11, this.sfx), 160);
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
    this.hiss("bandpass", 300, 0.8, 0.5, t, 0.03, 0.4, this.sfx, 1600);
  }

  break(): void {
    const t = this.now();
    if (t === null) return;
    this.slam();
    const out = this.env(0.2, t, 0.01, 1.4, this.sfx);
    out.connect(this.hall);
    for (const d of [0, 1, 4]) this.osc("sawtooth", degree(d, -1), t, 1.5, out, degree(d, -1) * 0.5);
  }

  bell(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(degree(0, 0), t, 0.5, 3.2, this.sfx, 0.9);
    this.mallet(degree(4, 0) * 1.004, t, 0.2, 2.4, this.sfx, 0.6);
  }

  /** One of his points breaking away: the scale, coming back down. */
  shed(i: number): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(degree(10 - i, 2), t, 0.24, 1.3, this.sfx, 0.6);
  }

  /** One of his points pushing out: the scale going up, in his voice. */
  grow(i: number): void {
    const t = this.now();
    if (t === null) return;
    const lp = this.ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(500, t + 0.2);
    const out = this.env(0.13, t, 0.003, 0.22, this.sfx);
    lp.connect(out);
    out.connect(this.hall);
    this.osc("sawtooth", degree(i, 0) * 0.94, t, 0.25, lp, degree(i, 0), 0.05);
    this.hiss("bandpass", 1300, 1.2, 0.16, t, 0.001, 0.05, this.sfx);
  }

  /** He tries the song over to himself, low and a little late. */
  echo(): void {
    const t0 = this.now();
    if (t0 === null) return;
    for (let i = 0; i < 8; i++) {
      const t = t0 + 0.5 + i * 0.15;
      const lp = this.ctx!.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1100;
      const out = this.env(0.12 - i * 0.006, t, 0.03, 0.42, this.sfx);
      lp.connect(out);
      out.connect(this.hall);
      this.osc("square", degree(i, 0) * 0.998, t, 0.5, lp);
      this.osc("sine", degree(i, 1), t, 0.5, lp);
    }
  }

  toss(): void {
    const t = this.now();
    if (t === null) return;
    this.hiss("bandpass", 900, 1.6, 0.34, t, 0.01, 0.3, this.sfx, 3400);
    this.osc("triangle", 420, t, 0.24, this.env(0.12, t, 0.004, 0.22, this.sfx), 980);
  }

  /** His own point, put back where it came from. */
  returned(): void {
    const t = this.now();
    if (t === null) return;
    this.slam();
    for (const d of [0, 4, 9]) this.mallet(degree(d, 1), t, 0.2, 1.1, this.sfx, 0.4);
    for (const m of [1, 2.76, 5.4]) this.osc("triangle", 340 * m, t, 0.6, this.env(0.16 / m, t, 0.001, 0.55, this.sfx));
  }

  // --- his court --------------------------------------------------------------------------------------

  pop(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", 190, t, 0.12, this.env(0.24, t, 0.002, 0.1, this.sfx), 520);
    this.hiss("bandpass", 700, 1.4, 0.16, t, 0.001, 0.08, this.sfx);
  }

  /** A shell going over. */
  clank(): void {
    const t = this.now();
    if (t === null) return;
    for (const m of [1, 1.52, 2.4]) this.osc("triangle", 290 * m, t, 0.2, this.env(0.12 / m, t, 0.001, 0.18, this.sfx));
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
    this.osc("triangle", 300, t, 0.14, this.env(0.18, t, 0.002, 0.12, this.sfx), 90);
    this.hiss("bandpass", 1200, 1, 0.14, t, 0.001, 0.06, this.sfx);
  }

  thud(): void {
    const t = this.now();
    if (t === null) return;
    this.osc("sine", 150, t, 0.16, this.env(0.4, t, 0.002, 0.14, this.sfx), 60);
  }

  resolve(): void {
    const t = this.now();
    if (t === null) return;
    [0, 4, 7, 9, 11, 14, 16, 21].forEach((d, i) => this.mallet(degree(d, 1), t + i * 0.26, 0.24, 3.2, this.sfx, 0.7));
  }

  tick(): void {
    const t = this.now();
    if (t === null) return;
    this.mallet(degree(4, 2), t, 0.08, 0.12, this.sfx, 0);
  }

  // --- the band ----------------------------------------------------------------------------------------

  setMood(m: Mood): void {
    if (m === this.mood) return;
    this.mood = m;
    this.applyMood();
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
    const fight = this.mood === "one" || this.mood === "two" || this.mood === "three";
    const c = Math.min(8, this.chain) / 8;
    const set = (g: AudioParam, v: number, tau: number) => g.setTargetAtTime(v, t, tau);
    const up = c > 0 ? 0.08 : 0.25;
    set(this.layers.bass.gain, fight ? 0.5 : 0, fight ? 0.1 : 0.4);
    set(this.layers.drums.gain, fight ? 0.42 : 0, fight ? 0.1 : 0.3);
    set(this.layers.pad.gain, this.mood === "title" ? 1.1 : fight ? 0.28 + 0.2 * c : 0, 0.5);
    set(this.layers.arp.gain, fight ? 0.05 + 0.34 * c : this.mood === "title" ? 0.28 * c : 0, up);
    set(this.bandTone.frequency, fight ? 700 + 6500 * c * c : 1400 + 3000 * c, up);
  }

  private schedule(): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    if (this.nextStep < ctx.currentTime - 0.2) this.nextStep = ctx.currentTime + 0.05;
    while (this.nextStep < ctx.currentTime + 0.12) {
      if (this.mood !== "still") this.playStep(this.step, this.nextStep);
      this.step = (this.step + 1) % 64;
      this.nextStep += STEP;
    }
  }

  private playStep(step: number, t: number): void {
    const bar = step >> 4;
    const s = step & 15;
    const intensity = this.mood === "three" ? 2 : this.mood === "two" ? 1 : 0;
    const chord = CHORDS[bar];

    if (s === 0) {
      const lp = this.ctx!.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 900;
      const g = this.env(0.09, t, 0.5, 2.2, this.layers.pad);
      lp.connect(g);
      for (const d of chord) for (const det of [0.996, 1.004]) this.osc("sawtooth", degree(d, 0) * det, t, 2.7, lp);
    }

    // The arpeggio leans on the chord and rises with the phase.
    const arpOn = this.mood === "title" ? s % 4 === 0 : intensity > 0 || s % 2 === 0;
    if (arpOn) {
      const walk = [0, 1, 2, 3, 2, 1, 3, 2];
      const d = chord[walk[(intensity > 0 ? s : s >> 1) % 8]];
      this.osc("triangle", degree(d, 1 + (s >= 8 ? 1 : 0)), t, 0.16, this.env(0.2, t, 0.003, 0.15, this.layers.arp));
    }
    if (this.mood === "title") return;

    if (BASS_RHYTHM[intensity][s]) {
      const lp = this.ctx!.createBiquadFilter();
      lp.type = "lowpass";
      lp.Q.value = 3;
      lp.frequency.setValueAtTime(900, t);
      lp.frequency.exponentialRampToValueAtTime(160, t + 0.18);
      lp.connect(this.env(0.42, t, 0.004, 0.22, this.layers.bass));
      const f = degree(BASS[bar], -1) * (s === 11 || s === 15 ? 2 : 1);
      this.osc("sawtooth", f, t, 0.26, lp);
      this.osc("sine", f, t, 0.26, this.env(0.4, t, 0.004, 0.22, this.layers.bass));
    }

    const kick = intensity === 0 ? s === 0 || s === 8 : s % 4 === 0;
    if (kick) this.osc("sine", 140, t, 0.2, this.env(0.75, t, 0.002, 0.18, this.layers.drums), 44, 0.09);
    if (s === 4 || s === 12) this.hiss("bandpass", 1900, 0.7, 0.3, t, 0.001, 0.12, this.layers.drums);
    if (intensity === 2 ? true : s % 2 === 0 && (intensity === 1 || this.chain >= 3))
      this.hiss("highpass", 8000, 0.6, s % 4 === 2 ? 0.22 : 0.1, t, 0.001, 0.035, this.layers.drums);
  }
}

export const audio = new Audio();
