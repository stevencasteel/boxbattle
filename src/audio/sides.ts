/**
 * The two sides of the page, on the mixing desk. Inside the box the same music is always being played on both of
 * them, in time, and a hand on two faders says which of them you hear. Going through is only that hand moving: nobody
 * stops, nobody starts, and it can be done as often as you like.
 */
import type { Mixer } from "./mixer";

/** How long it takes to turn over: the time in which it does most of it, in seconds. All of it is about four of these. */
const TURN = 0.014;
/** How far down the rest of them go for a note of yours. The drums stay where they are. */
const YIELDS = 0.28;
/** How much of each part the hall gets. */
const ROOM = { tap: 0.16, chords: 0.22, held: 0.5, drums: 0.08, second: 0.34 };

/** The parts one side of the page has to itself. */
export type Part = keyof typeof ROOM | "tune";

/** One side: somewhere to plug everybody in. */
export class Face {
  readonly layers: Readonly<Record<Part, GainNode>>;
  /** The same, through an amplifier, for whoever has a guitar. */
  readonly amps: Readonly<Record<"tap" | "chords" | "second" | "tune", AudioNode>>;
  /** The kit, from left to right. */
  readonly kit: readonly AudioNode[];
  /** How much of the top gets through. */
  readonly bright: AudioParam;
  /** The way into the hall, which is shut when you are on the other side. What is in there already rings on. */
  readonly hall: GainNode;
  private readonly hands: readonly AudioParam[];

  constructor(mixer: Mixer, lean: AudioNode, give: AudioNode, duck: AudioNode, open: boolean) {
    const level = open ? 1 : 0;
    const all = mixer.fader(level, give);
    const beat = mixer.fader(level, duck);
    // The tune stands apart, because it leans back when you strike something with a note in it.
    const tune = mixer.fader(level, lean);
    this.hall = mixer.fader(level, mixer.bandHall);
    this.hands = [all.gain, beat.gain, tune.gain, this.hall.gain];
    const top = mixer.filter("lowpass", 9000, all);
    top.Q.value = 0.3;
    this.bright = top.frequency;
    const layer = (part: Part, to: AudioNode) => {
      const g = mixer.fader(0, to);
      if (part !== "tune") g.connect(mixer.fader(ROOM[part], this.hall));
      return g;
    };
    this.layers = {
      tap: layer("tap", mixer.panner(-0.42, top)),
      chords: layer("chords", mixer.panner(0.3, top)),
      held: layer("held", top),
      drums: layer("drums", beat),
      second: layer("second", mixer.panner(0.34, top)),
      tune: layer("tune", tune),
    };
    const { tap, chords, second, tune: lead, drums } = this.layers;
    this.amps = { tap: mixer.amp(tap, 0), chords: mixer.amp(chords, 0), second: mixer.amp(second, 0), tune: mixer.amp(lead, -0.06) };
    this.kit = [-0.35, 0, 0.35].map((x) => mixer.panner(x, drums));
  }

  /** Face up, or face down. */
  show(up: boolean, t: number): void {
    for (const hand of this.hands) {
      hand.cancelScheduledValues(t);
      hand.setTargetAtTime(up ? 1 : 0, t, TURN);
    }
  }
}

/** Both of them. */
export class Page {
  readonly front: Face;
  readonly back: Face;
  /** Everybody with a note in them, and whoever has the tune, who leans back once already for anything you strike. */
  private readonly give: readonly AudioParam[];

  constructor(mixer: Mixer, back: boolean) {
    const { duckIn, leanIn } = mixer;
    const give = mixer.fader(1, duckIn);
    const lead = mixer.fader(1, leanIn);
    this.give = [give.gain, lead.gain];
    this.front = new Face(mixer, lead, give, duckIn, !back);
    this.back = new Face(mixer, lead, give, duckIn, back);
  }

  /** You struck something with a note in it. They make a little room for it, and only then. */
  yield(t: number): void {
    for (const give of this.give) {
      give.cancelScheduledValues(t);
      give.setTargetAtTime(YIELDS, t, 0.012);
      give.setTargetAtTime(1, t + 0.2, 0.16);
    }
  }

  /** The other way up. */
  turn(back: boolean, t: number): void {
    this.front.show(!back, t);
    this.back.show(back, t);
  }
}
