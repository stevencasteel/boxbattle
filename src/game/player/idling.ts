import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import type { MoodName } from "./feeling";
import type { Player } from "./player";

/**
 * What it does with itself while you are doing nothing. Little things at first; then it has had enough of waiting; then
 * it shows off; then it nods off. Only ever drawn: where it is and what it can do don't change, and the first thing
 * you press is the end of it.
 */

/** Something to look at: straight out at you, or a thing in the room, or so far forward and so far down. */
type Look = "you" | "him" | "bell" | "friends" | "corner" | "blade" | readonly [number, number];

/** How far each part of it is from how it stands anyway. Forward is the way it faces. */
const REST = {
  /** Tipped on to one corner, in radians, and that corner stays on the ground. */
  lean: 0,
  /** Up off the ground, and along. */
  up: 0,
  x: 0,
  /** The top of it, over its feet. */
  twist: 0,
  wide: 1,
  tall: 1,
  /** The corner that won't stay flat. */
  ear: 0.1,
  /** Somersaults. */
  turn: 0,
  /** Throws of the blade: in the air in between, and in hand at every whole one. */
  toss: 0,
  /** How much it is shivering. */
  shiver: 0,
};
type Shape = typeof REST;

/**
 * One drawing in a bit, and when to have got to it. Whatever isn't mentioned stays as it was. It looks and feels like
 * that from the moment it sets off for it: eyes first.
 */
interface Drawing extends Partial<Shape> {
  at: number;
  /** Off slowly, there quickly; or the other way round. Otherwise a little of both. */
  ease?: "in" | "out";
  look?: Look;
  mood?: MoodName;
  /** Until the next drawing, and no longer. */
  eyes?: "shut" | "wide" | "glad";
  /** Comes down with this much of a bump. */
  thud?: number;
}

interface Bit {
  /** How long you have to have kept it waiting. */
  after: number;
  /** Only when this is so. */
  when?: (g: Game, p: Player) => boolean;
  /** Not in front of him. */
  alone?: boolean;
  /** Which way is forward, if not the way it faces. */
  way?: (g: Game, p: Player) => number;
  drawings: readonly Drawing[];
}

const inView = (g: Game): boolean => {
  const { king, cam } = g;
  return king.here && Math.abs(king.x - cam.x - 500) < 490 && Math.abs(king.y - cam.y - 500) < 490;
};
const toHim = (g: Game, p: Player): number => Math.sign(g.king.x - p.x) || 1;

/** How much ground there is under it to one side, from its middle: less than half of it, at the end of a ledge. */
const footing = ({ x, ground }: Player, side: number): number =>
  ground ? clamp(side > 0 ? ground.x + ground.w - x : x - ground.x, 0, 20) : 20;
const overhang = (p: Player): number => (footing(p, 1) < 9 ? 1 : footing(p, -1) < 9 ? -1 : 0);

export const BITS = {
  // --- little things ---------------------------------------------------------------------------------------------

  /** On to one foot, and after a while on to the other. */
  shift: {
    after: 3,
    drawings: [
      { at: 0.35, lean: 0.09, twist: 0.05, tall: 0.96, wide: 1.03, look: [0.8, 0.3] },
      { at: 1.1 },
      { at: 1.35, lean: 0, tall: 1.04, wide: 0.98, look: [-0.7, 0.1] },
      { at: 1.6, lean: -0.08, twist: -0.05, tall: 0.96, wide: 1.03 },
      { at: 2.2 },
    ],
  },
  /** That corner is up again. Flat. Is it? No. Flat. */
  corner: {
    after: 3,
    drawings: [
      { at: 0.3, ear: 0.75, look: "corner", mood: "curious" },
      { at: 0.7, twist: -0.06 },
      { at: 0.9, tall: 0.88, wide: 1.07, twist: -0.11, ease: "out" },
      { at: 1, tall: 1, wide: 1, ear: 0, twist: 0.08, thud: 0.5 },
      { at: 1.3, twist: 0 },
      { at: 1.45, ear: 0.85 },
      { at: 1.95, look: "you", mood: "judging" },
      { at: 2.1, ear: 0, tall: 0.94, look: "corner", thud: 0.8 },
      { at: 2.5 },
    ],
  },
  /** Up on its toes, to see what is up there. */
  peer: {
    after: 3,
    when: (g, p) => g.scene === "title" || g.melody.wanted.some((b) => b.y < p.y - 90 && Math.hypot(b.x - p.x, b.y - p.y) < 420),
    drawings: [
      { at: 0.35, tall: 0.92, wide: 1.05, look: "bell", mood: "curious" },
      { at: 0.65, tall: 1.13, wide: 0.93, up: 2, lean: 0.05 },
      { at: 1.25, lean: -0.05 },
      { at: 1.45, tall: 1, wide: 1, up: 0, lean: 0, thud: 0.4 },
      { at: 2, look: "you", mood: "calm" },
    ],
  },
  /** Are they all there? One, two, three. Good. */
  friends: {
    after: 3,
    when: (g) => g.companions.on > 0,
    drawings: [
      { at: 0.4, twist: -0.09, lean: -0.06, look: "friends", mood: "curious" },
      { at: 0.65, tall: 0.9, wide: 1.03 },
      { at: 0.85, tall: 1 },
      { at: 1.05, tall: 0.9 },
      { at: 1.25, tall: 1 },
      { at: 1.45, tall: 0.9 },
      { at: 1.6, tall: 1.03, wide: 1 },
      { at: 2, eyes: "glad", twist: -0.03, lean: 0 },
    ],
  },
  /** A long way down. How far, exactly? */
  edge: {
    after: 3,
    when: (_, p) => !!p.ground && !p.ground.solid && overhang(p) !== 0,
    way: (_, p) => overhang(p) || 1,
    drawings: [
      { at: 0.5, lean: 0.1, look: [0.7, 1], mood: "curious" },
      { at: 0.85 },
      { at: 1.4, lean: 0.24, tall: 1.06, wide: 0.96 },
      { at: 1.52, lean: 0.36, ease: "in" },
      { at: 1.72, lean: -0.1, up: 5, x: -5, tall: 1.1, eyes: "wide", ease: "out" },
      { at: 1.84, up: 0, eyes: "wide", thud: 0.8 },
      { at: 2.5, lean: -0.05, look: "you", mood: "calm" },
    ],
  },

  // --- well? -------------------------------------------------------------------------------------------------------

  /** Tap, tap, tap. */
  tap: {
    after: 9,
    drawings: [
      { at: 0.35, lean: -0.15, look: "you", mood: "judging" },
      { at: 0.43, lean: 0, thud: 0.35, ease: "in" },
      { at: 0.62, lean: -0.13 },
      { at: 0.7, lean: 0, thud: 0.35, ease: "in" },
      { at: 0.89, lean: -0.13 },
      { at: 0.97, lean: 0, thud: 0.35, ease: "in" },
      { at: 1.5 },
      { at: 1.6, eyes: "shut" },
      { at: 1.85, lean: -0.17 },
      { at: 1.92, lean: 0, thud: 0.6, ease: "in" },
      { at: 2.5 },
    ],
  },
  /** All the way in, and all the way out, until there is hardly any of it left standing up. */
  sigh: {
    after: 9,
    drawings: [
      { at: 0.75, tall: 1.12, wide: 0.95, look: [0.25, -1], mood: "judging" },
      { at: 0.95 },
      { at: 1.3, tall: 0.84, wide: 1.1, ear: 0, look: [0.15, 1], mood: "drowsy", ease: "out" },
      { at: 2.1 },
      { at: 2.5, tall: 0.98, wide: 1, look: "you" },
    ],
  },
  /** At him, whatever he is up to now. No. Not really. */
  unmoved: {
    after: 3,
    when: inView,
    way: toHim,
    drawings: [
      { at: 0.4, lean: -0.11, twist: -0.04, look: "him", mood: "judging" },
      { at: 1.1 },
      { at: 1.25, twist: 0.06, look: [0.5, 0.1] },
      { at: 1.42, twist: -0.11, look: [-0.5, 0.1] },
      { at: 1.6, twist: 0.05, look: [0.5, 0.1] },
      { at: 2.3, lean: -0.05, twist: 0, look: "you" },
    ],
  },
  /** One more point, is it? It has one of those. There. And look what it does for you. */
  mimic: {
    after: 3,
    when: inView,
    drawings: [
      { at: 0.5, look: "him", mood: "curious" },
      { at: 0.75, ear: 0.85, tall: 0.93, wide: 1.04, look: "corner" },
      { at: 1, tall: 1.12, wide: 0.95, thud: -0.3 },
      { at: 1.3, twist: 0.05, look: "him", mood: "set" },
      { at: 1.9, twist: -0.05 },
      { at: 2.3, look: "you", mood: "judging", twist: 0 },
      { at: 2.42, ear: 0, tall: 0.92, wide: 1.05, thud: 0.8, ease: "in" },
      { at: 2.8 },
    ],
  },
  /** Down to the last of it. It gives itself a shake, and stands up straight. */
  brave: {
    after: 1.5,
    when: (g, p) => g.scene === "fight" && p.edgeCount === 1,
    way: toHim,
    drawings: [
      { at: 0.5, tall: 0.88, wide: 1.05, shiver: 0.03, look: [0.2, 1], mood: "worried" },
      { at: 0.7, eyes: "shut" },
      { at: 0.85, shiver: 0.13, eyes: "shut" },
      { at: 1.1, eyes: "shut" },
      { at: 1.3, shiver: 0, tall: 1.1, wide: 0.96, look: "him", mood: "set", ease: "out" },
      { at: 2, lean: 0.05 },
    ],
  },

  // --- watch this ----------------------------------------------------------------------------------------------------

  /** The blade up, over, and caught; and again, without looking. */
  flick: {
    after: 15,
    drawings: [
      { at: 0.22, tall: 0.88, wide: 1.06, look: "blade", mood: "curious" },
      { at: 0.75, toss: 1, tall: 1, wide: 1, thud: 0.4 },
      { at: 1.15, look: "you", mood: "judging" },
      { at: 1.3, tall: 0.9, wide: 1.05 },
      { at: 1.9, toss: 2, tall: 1, wide: 1, lean: -0.07, thud: 0.4 },
      { at: 2.5, eyes: "glad" },
    ],
  },
  /** On one corner. Nobody asked. And it meant to come down like that. */
  balance: {
    after: 15,
    alone: true,
    drawings: [
      { at: 0.28, tall: 0.82, wide: 1.1, look: [0.6, 0.7], mood: "calm" },
      { at: 0.42, tall: 1.04, wide: 0.98, up: 10, lean: 0.55, x: -11, ease: "out" },
      { at: 0.54, tall: 1, wide: 1, up: 0, lean: 0.86, x: -14.5, thud: 0.3, ease: "in" },
      { at: 0.76, lean: 0.68, x: -13 },
      { at: 0.98, lean: 0.83, x: -14.5 },
      { at: 1.18, lean: 0.76, x: -14 },
      { at: 1.95, look: "you", mood: "judging" },
      { at: 2.1, lean: 0.9, x: -15, eyes: "wide", ease: "in" },
      { at: 2.28, lean: 0, x: 0, thud: 1, ease: "in" },
      { at: 2.9, look: "you" },
    ],
  },
  /** Up, over, and down exactly where it was. */
  hop: {
    after: 15,
    alone: true,
    drawings: [
      { at: 0.3, tall: 0.8, wide: 1.12, look: [0.5, 0.8], mood: "calm" },
      { at: 0.38, tall: 1.12, wide: 0.94, up: 8, ease: "out" },
      { at: 0.52, tall: 1, wide: 1, up: 14, turn: 0.42, ease: "out" },
      { at: 0.72, up: 0, turn: 1, thud: 1, ease: "in" },
      { at: 0.95, look: "you" },
      { at: 1.7, eyes: "glad", lean: -0.06, tall: 1.05 },
    ],
  },

  // --- never mind ------------------------------------------------------------------------------------------------------

  /** Just resting its eyes. It wasn't asleep. */
  doze: {
    after: 24,
    alone: true,
    drawings: [
      { at: 0.8, lean: 0.05, tall: 0.96, wide: 1.02, look: [0.3, 0.7], mood: "drowsy" },
      { at: 1.5, lean: 0.13, tall: 0.92, wide: 1.04, eyes: "shut" },
      { at: 1.8, lean: 0.09, tall: 0.95 },
      { at: 2.6, lean: 0.17, tall: 0.92, eyes: "shut" },
      { at: 3.5, lean: 0.24, tall: 0.9, eyes: "shut" },
      { at: 3.75, lean: 0.42, eyes: "shut", ease: "in" },
      { at: 3.9, lean: -0.06, up: 9, tall: 1.14, wide: 0.93, ear: 0.7, look: [0.9, 0], mood: "calm", eyes: "wide", ease: "out" },
      { at: 4.02, up: 0, tall: 1, wide: 1, eyes: "wide", thud: 0.7, ease: "in" },
      { at: 4.3, look: [-0.9, 0], ear: 0.1, eyes: "wide" },
      { at: 4.6, lean: 0, look: [0.9, 0] },
      { at: 5.2, look: "you" },
    ],
  },
} as const satisfies Record<string, Bit>;

export type BitName = keyof typeof BITS;
const NAMES = Object.keys(BITS) as BitName[];
const PARTS = Object.keys(REST) as (keyof Shape)[];

/** Seconds it takes to come out of one, once it is over. */
const SETTLE = 0.3;

export class Idling {
  /** How it is being held just now, on top of how it stands anyway, and which way forward is. */
  readonly shape: Shape = { ...REST };
  way = 1;
  /** What it is at, and how far into that it is. */
  bit: BitName | null = null;
  private t = 0;
  /** What it did last, and the time before. Nobody does the same thing twice running. */
  private done: BitName[] = [];
  /** Seconds you have kept it waiting. */
  private waited = 0;
  /** Seconds to stand still for before the next. */
  private pause = 0;
  /** Where its eyes are, how it feels about it, and what they are doing: if it is up to it. */
  look: { x: number; y: number } | null = null;
  mood: MoodName | null = null;
  eyes: Drawing["eyes"] | null = null;
  /** How hard it came down, this tick. */
  thud = 0;

  constructor(
    private readonly g: Game,
    private readonly p: Player
  ) {}

  clear(): void {
    this.stop();
    Object.assign(this.shape, REST);
    this.waited = 0;
    this.done.length = 0;
  }

  /** How far its feet are off the ground: what it has jumped, and what tipping it on to a corner does. */
  get lift(): number {
    const { up, lean, wide } = this.shape;
    return up + Math.abs(Math.sin(lean)) * footing(this.p, Math.sign(lean) * this.way) * wide;
  }

  /** This one, now. Also for testing. */
  start(bit: BitName): void {
    const { way }: Bit = BITS[bit];
    this.way = way?.(this.g, this.p) ?? this.p.face;
    [this.bit, this.t] = [bit, 0];
    this.done = [bit, ...this.done].slice(0, 2);
  }

  update(dt: number): void {
    this.thud = 0;
    if (this.left) this.waited += dt;
    else [this.waited, this.pause] = [0, this.breather()];
    this.pause -= dt;
    if (!this.waited || !this.safe) {
      this.stop();
      // A moment to be sure of it.
      this.pause = Math.max(this.pause, 0.35);
      this.drop(dt);
      return;
    }
    if (this.bit) this.act(BITS[this.bit], dt);
    else {
      this.drop(dt);
      if (this.pause <= 0) this.choose();
    }
  }

  // --- whether to -------------------------------------------------------------------------------------------------

  /** Standing there, and nobody has asked it for anything. */
  private get left(): boolean {
    const { g, p } = this;
    const { scene, input, gaze } = g;
    if (scene !== "title" && scene !== "fight" && scene !== "road" && scene !== "inside") return false;
    if (!p.ground || p.led !== null || p.tucked || gaze || p.stunned || p.dashing || p.blade.swing || p.string) return false;
    return Math.abs(p.vx) < 20 && !Object.values(input.held).some(Boolean);
  }

  /** Nothing coming, nothing about to, and he isn't saying anything. */
  private get safe(): boolean {
    const { g, p } = this;
    const { king, speech, court, solids } = g;
    if (p.pose.feeling.danger || p.invuln > 0 || (speech.word && !speech.word.title)) return false;
    if (g.scene !== "fight") return true;
    if (king.warning || king.pipes.length || !king.drifting || solids.hypercube.on) return false;
    if (g.shots.some((s) => s.mode !== "stuck") || solids.all.some((s) => s.mode === "moving" || s.mode === "leaving")) return false;
    // Whoever is about to do something counts, and so does whoever is near enough to.
    const near = (o: { x: number; y: number }) => Math.hypot(o.x - p.x, o.y - p.y) < 230;
    return !near(king) && ![...court.minions, ...solids.all].some((o) => o.tell > 0 || near(o));
  }

  /** Seconds of only standing there. Without that the rest would be fidgeting. In a proper fight there isn't as much time. */
  private breather(): number {
    const { scene, shield } = this.g;
    return scene === "fight" && !shield.lesson ? 0.8 + Math.random() * 1.6 : 3 + Math.random() * 3.4;
  }

  private choose(): void {
    const { g, p, waited, done } = this;
    const fight = g.scene === "fight";
    // It can tell when he is about to start. No sense beginning anything.
    if (fight && !g.shield.lesson && g.king.untilWarning < 0.9) return;
    const open = NAMES.filter((n) => {
      const { after, when, alone }: Bit = BITS[n];
      return waited > (fight ? after * 0.5 : after) && !(fight && alone) && !done.includes(n) && (when?.(g, p) ?? true);
    });
    // What there is to be said about where it is comes first, and then whatever it has only now got bored enough for.
    const weigh = (n: BitName): number => {
      const { after, when }: Bit = BITS[n];
      return n === "brave" ? 9 : when ? 2.5 : waited - after < 9 ? 2 : 0.5;
    };
    let at = Math.random() * open.reduce((s, n) => s + weigh(n), 0);
    const next = open.find((n) => (at -= weigh(n)) < 0);
    if (next) this.start(next);
  }

  // --- doing it ------------------------------------------------------------------------------------------------------

  private stop(): void {
    if (this.bit) this.pause = this.breather();
    this.bit = this.look = this.mood = this.eyes = null;
  }

  /** Whatever is left of it goes in a few frames, by the shortest way. */
  private drop(dt: number): void {
    const { shape } = this;
    const k = Math.exp(-55 * dt);
    shape.turn -= Math.round(shape.turn);
    shape.toss = 0;
    for (const q of PARTS) shape[q] = Math.abs(shape[q] - REST[q]) < 0.002 ? REST[q] : lerp(REST[q], shape[q], k);
  }

  private act({ drawings }: Bit, dt: number): void {
    const was = this.t;
    this.t += dt;
    const end = drawings[drawings.length - 1].at;
    if (this.t >= end + SETTLE) {
      Object.assign(this.shape, REST);
      this.stop();
      return;
    }
    const from: Shape = { ...REST };
    let [begun, look, mood]: [number, Look | undefined, MoodName | undefined] = [0, undefined, undefined];
    for (const d of drawings) {
      look = d.look ?? look;
      mood = d.mood ?? mood;
      if (was < d.at && this.t >= d.at) this.thud = d.thud ?? 0;
      if (this.t < d.at) {
        this.between(from, d, (this.t - begun) / (d.at - begun), d.ease);
        this.show(look, mood, d.eyes);
        return;
      }
      for (const q of PARTS) from[q] = d[q] ?? from[q];
      begun = d.at;
    }
    // And back to standing there.
    const { turn, toss } = from;
    this.between(from, { ...REST, turn, toss }, (this.t - end) / SETTLE);
    this.show(undefined, undefined, undefined);
  }

  private between(from: Shape, to: Partial<Shape>, t: number, ease?: "in" | "out"): void {
    const u = ease === "in" ? t * t : ease === "out" ? easeOut(t) : t * t * (3 - 2 * t);
    // What goes round goes round evenly.
    for (const q of PARTS) this.shape[q] = lerp(from[q], to[q] ?? from[q], q === "turn" || q === "toss" ? t : u);
  }

  private show(look: Look | undefined, mood: MoodName | undefined, eyes: Drawing["eyes"]): void {
    this.look = look ? this.towards(look) : null;
    this.mood = mood ?? null;
    this.eyes = eyes ?? null;
  }

  private towards(look: Look): { x: number; y: number } {
    const { g, p, way } = this;
    if (look === "you") return { x: 0, y: 0 };
    if (look === "corner") return { x: -0.8 * p.face, y: -0.85 };
    if (look === "blade") return { x: 0.35 * p.face, y: this.shape.toss % 1 ? -1.1 : 0.1 };
    if (typeof look !== "string") return { x: look[0] * way, y: look[1] };
    let at = g.focus;
    if (look === "bell") at = p.pose.feeling.wants ?? at;
    else if (look === "friends") {
      // One after another, along the thread.
      const { on, tail } = g.companions;
      const i = 2 + Math.min(on - 1, Math.floor((this.t / 1.7) * on));
      at = { x: tail.x[i], y: tail.y[i] };
    }
    const d = Math.hypot(at.x - p.x, at.y - p.y) || 1;
    return { x: (at.x - p.x) / d, y: (at.y - p.y) / d };
  }

  // --- for whoever draws it ----------------------------------------------------------------------------------------------

  /** Everything the right way round, with the shiver in it. */
  get lean(): number {
    return this.shape.lean * this.way;
  }
  get twist(): number {
    const { twist, shiver } = this.shape;
    return twist * this.way + (shiver > 0.002 ? shiver * Math.sin(this.g.time * 62) : 0);
  }
  get x(): number {
    const { x, lean } = this.shape;
    // Tipped over a corner that stays where it is, but not when it has jumped on to it.
    return x * this.way + (x ? 0 : this.lean * Math.abs(lean) * 8);
  }
  get turn(): number {
    return this.shape.turn * TAU * this.way;
  }
}
