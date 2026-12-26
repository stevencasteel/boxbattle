/**
 * The mixing desk: every fader, amplifier and echo between an instrument and the speakers, built once.
 * The instruments plug into it, the band moves its faders, and audio.ts opens it.
 */

/** The parts of the band that have a fader each. */
export type Layer = "bass" | "drums" | "tap" | "weave" | "chords" | "pad" | "tune" | "four";

/** A curve for a WaveShaper: `f` of -1 to 1, in `n` steps. */
function curve(n: number, f: (x: number) => number): Float32Array<ArrayBuffer> {
  const half = (n - 1) / 2;
  return Float32Array.from({ length: n }, (_, i) => f(i / half - 1));
}

/** How quiet the small sounds go for something important, and for how many seconds. */
const SHY = 0.3;
const ROOM = 0.15;

/** One desk. Everything public on it is somewhere to plug in, or a fader. */
export class Mixer {
  /** Everything that isn't the band. */
  readonly sound: GainNode;
  /** The part of that which is only small: feet, air and paper. It gets out of the way of what matters. */
  readonly small: GainNode;
  /** The player's own guitar, which has an echo. */
  readonly lead: AudioNode;
  /** A stone hall. However much is sent to it comes back later from all round. The band has its own way in. */
  readonly hall: GainNode;
  readonly bandHall: GainNode;
  /** The band, a fader to each part of it. */
  readonly layers: Readonly<Record<Layer, GainNode>>;
  /** The guitar that plays the tune, through its amplifier. */
  readonly tuneGuitar: AudioNode;
  /** Whoever has the tune stands where the bells are, so there is a hand on this. */
  readonly tuneFader: AudioParam;
  /** The kit, from left to right. */
  readonly kitSides: readonly AudioNode[];
  /** How bright the guitars of the band are allowed to be. */
  readonly bandTone: AudioParam;
  /** Holds the whole band down for a moment. */
  readonly duck: AudioParam;
  /** Where the band goes in, and where whoever has the tune does. For the two sides of the page (sides.ts), which are the same band again. */
  readonly duckIn: AudioNode;
  readonly leanIn: AudioNode;
  /** How long the lead's echo takes to come back. */
  readonly echoTime: AudioParam;
  /** Two seconds of hiss, which all hisses are cut out of. */
  readonly noise: AudioBuffer;
  /** A slow wave for long notes to waver by. One pair of lungs between everybody who blows. */
  readonly breath: GainNode;
  private readonly music: GainNode;

  constructor(
    readonly ctx: AudioContext,
    private soundLevel: number,
    private musicLevel: number
  ) {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    // The limiter lets the first milliseconds of a hit through; this rounds them off instead of clipping.
    const ceiling = this.shaper(ctx.destination, 2049, (x) => {
      const a = Math.abs(x * 2);
      return Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36));
    });
    limiter.connect(this.fader(0.8 / 2, ceiling));
    const master = this.fader(1.15, limiter);
    this.sound = this.fader(soundLevel, master);
    this.small = this.fader(1, this.sound);
    this.music = this.fader(musicLevel, master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const hiss = this.noise.getChannelData(0);
    for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;

    const verb = ctx.createConvolver();
    verb.buffer = this.stone();
    this.hall = this.fader(soundLevel, verb);
    this.bandHall = this.fader(musicLevel, verb);
    verb.connect(this.fader(0.5, master));

    const duck = this.fader(1, this.music);
    this.duck = duck.gain;
    this.duckIn = duck;
    const guitars = this.filter("lowpass", 600, duck);
    guitars.Q.value = 0.4;
    this.bandTone = guitars.frequency;
    const leaning = this.fader(1, duck);
    this.tuneFader = leaning.gain;
    this.leanIn = leaning;
    // The bass has a bit of a growl, which is also the only part of it a telephone can play.
    const growl = this.shaper(this.filter("lowpass", 3000, duck), 1025, (x) => Math.tanh(x * 2.2 + 0.18) * 0.72 - 0.128);
    this.layers = {
      bass: this.fader(0, growl),
      drums: this.fader(0, duck),
      tap: this.fader(0, this.amp(guitars, -0.5)),
      weave: this.fader(0, this.amp(guitars, 0.62)),
      chords: this.fader(0, this.amp(guitars, 0.35)),
      pad: this.fader(0, duck),
      tune: this.fader(0, leaning),
      four: this.fader(0, this.panner(-0.12, duck)),
    };
    this.tuneGuitar = this.amp(this.layers.tune, 0.08);
    const { tap, weave, chords, drums, pad, four } = this.layers;
    for (const [part, amount] of [
      [tap, 0.16],
      [weave, 0.3],
      [chords, 0.2],
      [drums, 0.07],
      [pad, 0.5],
      [four, 0.12],
      [leaning, 0.3],
    ] as const)
      part.connect(this.fader(amount, this.bandHall));
    this.kitSides = [-0.35, 0, 0.35].map((x) => this.panner(x, drums));

    const lungs = ctx.createOscillator();
    lungs.frequency.value = 5.1;
    this.breath = ctx.createGain();
    lungs.connect(this.breath);
    lungs.start();

    // The lead comes back three sixteenths later, darker each time, so one note at a time still keeps time.
    this.lead = this.amp(this.sound, 0, 5);
    const echo = ctx.createDelay(1);
    this.echoTime = echo.delayTime;
    const dark = this.filter("lowpass", 2400, this.sound);
    this.lead.connect(this.fader(0.3, echo));
    echo.connect(dark);
    dark.connect(this.fader(0.36, echo));
  }

  /** The time, or null if the browser isn't letting us make any noise just now. */
  get now(): number | null {
    return this.ctx.state === "running" ? this.ctx.currentTime : null;
  }

  /** Whether the effects are turned up at all. If not there is no point in making any. */
  get hasSound(): boolean {
    return this.soundLevel > 0;
  }

  /** The same for the band. */
  get hasMusic(): boolean {
    return this.musicLevel > 0;
  }

  /** Both from 0 to 1. */
  setVolumes(sound: number, music: number): void {
    this.soundLevel = sound;
    this.musicLevel = music;
    for (const g of [this.sound, this.hall]) g.gain.setTargetAtTime(sound, this.ctx.currentTime, 0.03);
    for (const g of [this.music, this.bandHall]) g.gain.setTargetAtTime(music, this.ctx.currentTime, 0.03);
  }

  /** Something that has to be heard is starting: the small sounds drop, and come back a moment later. */
  makeWay(): void {
    const t = this.ctx.currentTime;
    const { gain } = this.small;
    gain.cancelScheduledValues(t);
    gain.setTargetAtTime(SHY, t, 0.008);
    gain.setTargetAtTime(1, t + ROOM, 0.05);
  }

  /** Something to turn up or down, on the way to `to`. */
  fader(level: number, to: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = level;
    g.connect(to);
    return g;
  }

  /** Somewhere between left (-1) and right (1). */
  panner(side: number, to: AudioNode): StereoPannerNode {
    const p = this.ctx.createStereoPanner();
    p.pan.value = side;
    p.connect(to);
    return p;
  }

  /** Takes the top or the bottom off. */
  filter(type: BiquadFilterType, freq: number, to: AudioNode): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.connect(to);
    return f;
  }

  private shaper(to: AudioNode, n: number, f: (x: number) => number): WaveShaperNode {
    const w = this.ctx.createWaveShaper();
    w.curve = curve(n, f);
    w.connect(to);
    return w;
  }

  /** A small clean amplifier: no mud, some bite, barely breaking up. Gives back the end you plug into. */
  amp(to: AudioNode, side: number, edge = 3.5): AudioNode {
    const warm = this.shaper(this.panner(side, to), 1025, (x) => Math.tanh(x * 1.6) / Math.tanh(1.6));
    const bite = this.filter("peaking", 2300, warm);
    bite.gain.value = edge;
    const wood = this.filter("peaking", 270, bite);
    wood.Q.value = 0.8;
    wood.gain.value = 3;
    return this.filter("highpass", 130, wood);
  }

  /** What a hall says back to a clap: two seconds of darkening noise, different in each ear. */
  private stone(): AudioBuffer {
    const { ctx } = this;
    const echo = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = echo.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < out.length; i++) {
        const t = i / out.length;
        low += (Math.random() * 2 - 1 - low) * (0.55 - 0.45 * t);
        out[i] = low * Math.pow(1 - t, 2.6);
      }
    }
    return echo;
  }
}

let open: Mixer | null = null;

/** The desk, or null if nobody has touched anything yet: browsers only allow sound after a gesture. */
export const openMixer = (): Mixer | null => open;

/** Sets it up, at these volumes. Call it from a gesture, once. */
export const buildMixer = (sound: number, music: number): Mixer =>
  (open = new Mixer(new AudioContext({ latencyHint: "interactive" }), sound, music));
