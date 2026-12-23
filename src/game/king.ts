import type { Game } from "./game";
import { audio } from "./audio";
import { ACTS, type Move } from "./acts";
import { MANNERS, type Manner } from "./manner";
import { FORMS, LATE, type Form } from "./form";
import { brain, limbAt } from "./moves";
import { wait, type Script } from "./script";
import { Strand } from "./strand";
import { DT, LANE_W, PHASES, laneX } from "./tuning";
import type { RGB } from "./palette";
import type { At } from "./ward";

/** The way something is about to go, and how wide it is. */
export interface Way {
  pts: readonly (readonly [number, number])[];
  w: number;
}

/**
 * Everything amber on screen. Whatever he is going to do next, you are shown all of it first, as wide as it
 * will be. It fills up from his end (`t`, 0 to 1); part of the way through it stops moving, with a click, and
 * when it is full he goes.
 */
export interface Warning {
  ways: readonly Way[];
  t: number;
  locked: boolean;
}

/** An organ pipe about to sound, or sounding. */
export interface Pipe {
  lane: number;
  t: number;
  warn: number;
  fire: number;
}

/** One of his points. Each is on its own springs, so he never moves all at once. */
export interface Limb {
  len: number;
  v: number;
  bend: number;
  bv: number;
  /** Has it grown yet? */
  out: boolean;
  /** Thrown, or lost. */
  away: boolean;
  /** Come half off, and hanging by a bit of tape: 0 or 1. */
  slack: number;
}

/** A face to pull. Without anywhere to look, he looks at you. */
export interface Look {
  /** Shut is 1. */
  lid: number;
  tilt?: number;
  pupil?: number;
  at?: At;
  /** Going round and round, this fast. */
  roll?: number;
}

/** A scrap of something that has come loose, on the end of a thread, and where on him it is caught. */
export interface Scrap {
  strand: Strand;
  /** Round him, and out from the middle as a share of his radius. */
  a: number;
  d: number;
}

/** Turning no more than he does when he isn't doing anything. */
const IDLE = 0.35;
/** A box somebody else put together: never quite upright. */
const CROOKED = -0.075;
/** Seconds between one of his points changing into the next thing and the one after it, and before the first. */
const CHANGE = { gap: 0.036, wait: 0.05 };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class King {
  x = 500;
  y = -200;
  px = 500;
  py = -200;
  vx = 0;
  vy = 0;
  /** Where he drifts to when nothing else is moving him. */
  tx = 500;
  ty = 400;
  free = true;
  /** Which corner he is at, and so how many points he has: 0, 1 or 2. */
  phase = 0;
  act = 0;
  r = 70;
  limbs: Limb[] = [];
  /** More of these every time he is mended. */
  scraps: Scrap[] = [];
  spin = 0;
  /** Exactly how fast he turns, when it matters which way up he ends; null leaves it to how he is made. */
  steer: number | null = null;
  /** How fast what he is doing would turn him. How much of that he does is up to how he is made: see `turn`. */
  spinV = IDLE;
  /** How fast he is really turning. */
  private turning = 0;
  /** What he is made into; and what he was made into before that, while he is still changing. */
  form: Form = FORMS[0];
  was: Form = FORMS[0];
  /** Seconds since he began to be this. */
  formed = 9;

  // The body: overall size, and stretch along an axis. All springs, so everything he does carries through.
  s = 1;
  sv = 0;
  sTo = 1;
  axis = 0;
  st = 0;
  private stV = 0;
  /** What his stretch is held at; null lets speed decide. */
  stTo: number | null = null;
  limbTo = 1;

  // The face.
  lid = 0.12;
  tilt = 0;
  pupil = 1;
  lookX = 0;
  lookY = 0;
  private blink = 2;
  /** Seconds left of looking at what you have behind you, when he thinks you aren't watching. */
  private glance = 0;
  private wince = 0;
  dizzy = 0;
  awe = 0;
  gloat = 0;
  /** What he is in the middle of has hold of his face. */
  look: Look | null = null;

  flash = 0;
  here = false;
  /** Can be struck and can hurt. */
  live = false;
  warning: Warning | null = null;
  /** Hanging by a thread, from here. */
  thread: { x: number; y: number } | null = null;
  /** How much of it has gone round him instead: 0 to 1. */
  tangle = 0;
  pipes: Pipe[] = [];
  private script: Script | null = null;
  last: Move | "" = "";
  tempo = 1;
  /** Getting over something. Nobody was ever hurt by him then. */
  spent = false;
  /** Going straight on into something else. */
  flowing = false;
  /** Time since he last took a hit. */
  since = 9;

  constructor(readonly g: Game) {}

  setAct(act: number, ease: number, grown = true): void {
    const i = ACTS[act].corner;
    const p = PHASES[i];
    // In the same corner of the world he changes in front of you, a point at a time.
    const same = grown && this.here && act === this.act + 1 && this.phase === i;
    this.form = FORMS[act];
    this.was = same ? FORMS[act - 1] : this.form;
    this.formed = same ? 0 : 9;
    this.spin = Math.atan2(Math.sin(this.spin), Math.cos(this.spin));
    this.act = act;
    this.phase = i;
    this.flowing = false;
    this.clear = 0;
    this.grip = 1;
    this.r = p.radius;
    this.tempo = ACTS[act].pace * ease;
    this.last = "";
    // A whole new sheet comes through from behind the old one, corner first.
    this.limbs = this.form.limbs.map((l) => ({ len: grown && !(same && l.sheet) ? 1 : 0, v: 0, bend: 0, bv: 0, out: grown, away: false, slack: 0 }));
    this.scraps = Array.from({ length: 2 + Math.min(4, this.g.faces.n) }, (_, j) => ({ strand: new Strand(this.x, this.y, 4 + (j % 2) * 2, 9, 0.965), a: j * 2.4 + 0.5, d: 0.74 + (j % 3) * 0.09 }));
    this.dizzy = this.awe = this.gloat = this.wince = 0;
    this.quiet();
  }

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.px += dx;
    this.tx += dx;
    this.y += dy;
    this.py += dy;
    this.ty += dy;
    for (const b of this.scraps) b.strand.shift(dx, dy);
  }

  /** Stop everything he was doing. */
  quiet(): void {
    this.script = null;
    this.warning = null;
    this.pipes.length = 0;
    this.settle();
    for (const s of this.g.shots) if (s.mode === "orbit") s.mode = "home";
  }

  settle(): void {
    this.free = true;
    this.thread = null;
    this.steer = null;
    this.look = null;
    this.tangle = 0;
    this.spent = false;
    this.sTo = this.limbTo = 1;
    this.stTo = null;
    this.spinV = IDLE * (this.spinV < 0 ? -1 : 1);
  }

  wake(): void {
    this.live = true;
    this.script = brain(this, true);
  }

  angle(i: number): number {
    const to = this.form.limbs[i].a;
    const from = this.was.limbs[i].a;
    const over = Math.atan2(Math.sin(from - to), Math.cos(from - to));
    return this.spin + to + over * (1 - clamp(this.formed / 0.3, 0, 1)) ** 2;
  }

  /** Has this point changed into the next thing yet? */
  changed(i: number): boolean {
    return this.formed >= CHANGE.wait + i * CHANGE.gap;
  }

  /** Something off him, for scattering about. */
  bit(i = Math.floor(Math.random() * 9)): RGB {
    return this.form.bits[i % this.form.bits.length];
  }

  get manner(): Manner {
    return MANNERS[this.act];
  }

  /** How much longer he takes over things than he would if you had never fallen. */
  get slower(): number {
    return ACTS[this.act].pace / this.tempo;
  }

  /** Which of his points there is most of. It goes first when he falls over. */
  readonly heavy = 4;

  /** The way round nearest to `near` that has him flat on one side. */
  flat(near = this.spin): number {
    const side = Math.PI / 2;
    return Math.round(near / side) * side;
  }

  /** Turn so as to be that way round in `s` seconds. */
  bring(to: number, s: number): void {
    this.steer = (to - this.spin) / Math.max(s, DT);
  }

  /** Settle on whichever side is nearest the ground. */
  square(grip = 14): void {
    this.steer = (this.flat() - this.spin) * grip;
  }

  // --- what is done to him ----------------------------------------------------------------------------------

  struck(dx: number, dy: number, damage: number): void {
    this.flash = 0.07;
    this.since = 0;
    this.wince = 0.16;
    this.sv -= 1.2 + damage * 0.2;
    if (dx || dy) {
      this.axis = Math.atan2(dy, dx);
      this.stV -= 3.4 + damage * 0.5;
    }
    // The near points crumple; the far ones are thrown out by it.
    this.limbs.forEach((l, i) => {
      const d = Math.cos(this.angle(i)) * -dx + Math.sin(this.angle(i)) * -dy;
      l.v += d > 0 ? -d * 9 : -d * 4;
      l.bv += (Math.cos(this.angle(i)) * dy - Math.sin(this.angle(i)) * dx) * 5;
    });
    if (this.free) {
      this.vx += dx * 90 * this.manner.flinch;
      this.vy += dy * 90 * this.manner.flinch;
    }
  }

  /**
   * He won't stand there and be played like a drum. A few in a row and he is off across the room, and
   * whatever comes between here and there is the middle of the tune.
   */
  private crowded = 0;
  private darting = 0;
  crowd(): void {
    if (this.dizzy > 0) return;
    if (++this.crowded < [4, 4, 3, 3, 3, 2][this.act] || !this.free || this.pipes.length) return;
    this.crowded = 0;
    this.g.mutter("drummed", 6);
    this.darting = 0.9;
    const p = this.g.player;
    const far = [...this.haunts].sort((a, b) => Math.abs(b[0] - p.x) - Math.abs(a[0] - p.x))[0];
    this.tx = far[0];
    this.ty = far[1];
    this.vx = (this.tx - this.x) * 4.5;
    this.vy = -260;
    this.spinV = 9 * Math.sign(this.vx || 1);
    audio.rush();
  }

  /** Behind a shield he keeps out of the way of the bells. Without one he has to come down. */
  get haunts(): readonly At[] {
    const { spots, aloof } = ACTS[this.act];
    const { lesson, post } = this.g;
    if (lesson) return [this.g.exposed ? [post[0], spots[1][1]] : post];
    return this.g.exposed ? spots : aloof;
  }

  /** Getting away from you, or over something, or with his shield down and not coming at you. You can't hurt yourself on him then. */
  get harmless(): boolean {
    return this.spent || this.g.lesson || this.darting > 0 || this.g.solids.grand.on || (this.g.exposed && this.free);
  }

  /** Left alone for a moment. */
  calm(): void {
    this.crowded = 0;
  }

  /** A thrown point has come home. */
  regain(i: number, hard: boolean): void {
    const l = this.limbs[i];
    if (!l) return;
    l.away = false;
    l.len = 0.1;
    l.v = hard ? 14 : 8;
  }

  /** All of them, at once. */
  recall(): void {
    for (const l of this.limbs) if (l.away) l.away = false;
  }

  /** Whatever he was doing, he isn't any more. Hit by one of his own points, or with his shield gone. */
  stagger(s = 1.3): void {
    if (!this.live) return;
    this.quiet();
    this.dizzy = s;
    this.spinV = 7;
    this.crowded = 0;
    this.script = this.then(function* (k) {
      // Low enough to get at.
      k.ty = k.act ? Math.min(620, Math.max(k.ty, 480)) : 795;
      if (!k.act) k.slump();
      for (let t = 0; t < s; t += DT) {
        k.spinV *= 0.965;
        yield;
      }
    });
  }

  /** All the air has gone out of him. */
  slump(): void {
    this.axis = Math.PI / 2;
    this.stTo = -0.2;
    this.limbTo = 0.82;
  }

  /** Looking at that instead of you, which gives away what he is afraid of. */
  heed(at: { x: number; y: number }, s: number): void {
    this.minding = { at, t: s };
  }
  private minding: { at: { x: number; y: number }; t: number } | null = null;

  /** Seconds left of being too angry to be anything else. */
  fury = 0;
  /** How far he has come apart in the middle, and how fast. What is in there is not for looking at. */
  gape = 0;
  private gapeV = 0;

  /** A whole section of him gone. As big as he can be, and then he isn't there to be hit. */
  roar(from: number): void {
    this.quiet();
    this.dizzy = this.darting = 0;
    this.fury = 0.5;
    this.gapeV = 16;
    const torn = this.limbs[limbAt(this, from, new Set())];
    if (torn) torn.slack = 1;
    this.s = 1.2;
    this.flash = 0.12;
    this.script = this.then(function* (k) {
      k.free = false;
      k.vx = k.vy = 0;
      k.sTo = 1.5;
      k.limbTo = 1.5;
      k.spinV = -3 * Math.sign(k.spinV);
      yield* wait(0.17);
      // In behind it as it shuts.
      k.sTo = 0.7;
      k.limbTo = 0.5;
      k.spinV *= -5;
      yield* wait(0.27);
      // And that goes back where it was, and he would rather you hadn't seen.
      if (torn) {
        torn.slack = 0;
        torn.v = 13;
        audio.cap(k.x);
      }
      k.flourish();
      k.settle();
      // Up out of the way, to be furious in private.
      [k.tx, k.ty] = k.haunts[Math.floor(k.g.rand() * k.haunts.length)];
      yield* wait(1.3);
    });
  }

  /** Seconds, at the least, before he will next be showing you something. */
  clear = 0;
  /** Seconds until that crooked one slips; or, below nothing, how long it has been hanging. */
  private grip = 3;

  /**
   * With one bar left in the last fight, the first thing he ever taped on starts to go. He shoves it back in the
   * middle of whatever he is doing. It never happens while he is showing you something: that has to be about you.
   */
  private slipping(dt: number): void {
    const l = this.limbs[this.limbs.length - 1];
    this.clear = Math.max(0, this.clear - dt);
    if (this.act < ACTS.length - 1 || !this.live || this.g.hp > ACTS[this.act].hp || l.away) return;
    const hanging = 0.6;
    if (this.grip > 0 && this.clear < hanging + 0.1) return;
    this.grip -= dt;
    if (this.grip > 0) return;
    l.slack = Math.min(1, -this.grip / 0.35);
    if (this.grip > -hanging && !this.warning) return;
    l.slack = 0;
    l.v = 13;
    this.sv -= 1.2;
    this.grip = 1 + Math.random() * 1.5;
    audio.cap(this.x);
  }

  /** The last blow. He only stops. */
  hush(): void {
    this.quiet();
    this.vx *= 0.1;
    this.vy *= 0.1;
    this.spinV *= 0.12;
    this.awe = 1.2;
    [this.tx, this.ty] = [this.x, this.y];
  }

  /** He pulls himself in, and it closes round him. */
  guard(): void {
    if (!this.live) return;
    this.quiet();
    this.dizzy = 0;
    this.script = this.then(function* (k) {
      k.sTo = 0.72;
      k.limbTo = 0.5;
      k.spinV = 6 * Math.sign(k.spinV);
      yield* wait(0.34);
      k.flourish();
      k.settle();
      yield* wait(0.25);
    });
  }

  private *then(first: (k: King) => Script): Script {
    yield* first(this);
    this.settle();
    yield* brain(this, false);
  }

  /** His points come out one after another, each a step up the scale. He may be keeping the last of them for later. */
  *unfurl(gap: number, kept = 0): Script {
    for (let i = 0; i < this.limbs.length - kept; i++) {
      const l = this.limbs[i];
      l.out = true;
      l.v = 15;
      this.sv += 0.9;
      audio.grow(i);
      yield* wait(gap);
    }
    yield* wait(0.12);
    this.flourish();
  }

  /** The one he has been saving. On, with the flat of his hand. */
  slap(): void {
    const l = this.limbs[this.limbs.length - 1];
    l.out = true;
    l.v = 22;
    this.axis = this.angle(this.limbs.length - 1);
    this.stV -= 6;
    this.sv -= 1.5;
    audio.grow(this.limbs.length - 1);
    audio.land(1);
  }

  flourish(): void {
    for (const l of this.limbs) l.v += 6;
    this.sv += 3;
  }

  /** One point falls off him for good. Returns where it was. */
  lose(i: number): { x: number; y: number; a: number } {
    const a = this.angle(i);
    const l = this.limbs[i];
    l.away = true;
    l.len = 0;
    this.sv -= 2.4;
    this.axis = a;
    this.stV += 2.2;
    this.wince = 0.12;
    const { root, reach } = this.form.limbs[i];
    const d = (this.r * (root + reach)) / 2;
    return { x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d, a };
  }

  update(dt: number): void {
    this.px = this.x;
    this.py = this.y;
    if (!this.here) return;
    this.flash = Math.max(0, this.flash - dt);
    this.since += dt;
    this.wince = Math.max(0, this.wince - dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.awe = Math.max(0, this.awe - dt);
    this.gloat = Math.max(0, this.gloat - dt);
    this.fury = Math.max(0, this.fury - dt);
    this.gapeV += (-150 * this.gape - 12 * this.gapeV) * dt;
    this.gape = clamp(this.gape + this.gapeV * dt, 0, 1);

    this.script?.next();
    this.slipping(dt);
    // Whatever he starts next, he means it.
    this.darting = this.free && !this.warning ? Math.max(0, this.darting - dt) : 0;
    if (this.free) {
      if (this.darting > 0) {
        this.spinV += (0.35 * Math.sign(this.spinV) - this.spinV) * 4 * dt;
      }
      const bob = Math.sin(this.g.time * 1.9) * 12;
      this.vx += ((this.tx - this.x) * 9 - this.vx * 5) * dt;
      // He keeps out from behind his own words.
      const { word: w, scene } = this.g;
      const under = w && !w.title && scene === "fight" && w.y < 200 && Math.abs(this.x - w.x) < w.hw + this.r * 1.6 ? w.y + w.hh + this.r * 1.9 : 0;
      this.vy += ((Math.max(under, this.ty) + bob - this.y) * 9 - this.vy * 5) * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.body(dt);
    this.face(dt);
    for (const p of this.pipes) p.t += dt;
    this.pipes = this.pipes.filter((p) => p.t < p.warn + p.fire + 0.16);
  }

  private body(dt: number): void {
    this.turn(dt);
    this.change(dt);
    this.sv += ((this.sTo - this.s) * 260 - this.sv * 15) * dt;
    this.s += this.sv * dt;
    const v = Math.hypot(this.vx, this.vy);
    let to = this.stTo;
    if (to === null) {
      to = Math.min(0.34, v / 4000);
      if (v > 160) this.axis = Math.atan2(this.vy, this.vx);
    }
    // Laughing is all shoulders.
    if (this.gloat > 0) {
      this.axis = Math.PI / 2;
      to = Math.sin(this.gloat * 26) * 0.09 * Math.min(1, this.gloat);
    }
    this.stV += ((to - this.st) * 330 - this.stV * 15) * dt;
    this.st = clamp(this.st + this.stV * dt, -0.5, 0.6);

    for (const b of this.scraps) {
      const [x, y] = [this.x + Math.cos(b.a + this.spin) * this.r * b.d * this.s, this.y + Math.sin(b.a + this.spin) * this.r * b.d * this.s];
      const { strand: q } = b;
      // Put somewhere else altogether, they had better come too.
      if (Math.hypot(x - q.x[0], y - q.y[0]) > 150) q.shift(x - q.x[0], y - q.y[0]);
      q.step(x, y, dt, this.g.air, 1100);
    }

    const last = this.limbs.length - 1;
    this.limbs.forEach((l, i) => {
      const a = this.angle(i);
      const { pull, damp, drag: loose } = i === last ? LATE : this.form.fixing;
      // Drag: a point trails behind whichever way he is going, and behind his turning.
      const across = -Math.sin(a) * this.vx + Math.cos(a) * this.vy;
      let drag = clamp((-across * 0.0007 - this.turning * 0.025) * loose, -0.5, 0.5);
      // Hanging off, it hangs down.
      if (l.slack) drag = 1.05 * l.slack * Math.sign(Math.cos(a) || 1);
      l.bv += ((drag - l.bend) * pull - l.bv * (l.slack ? 5 : damp)) * dt;
      l.bend += l.bv * dt;
      const breath = Math.sin(this.g.time * 2.3 + i * 1.7) * 0.03;
      const len = l.out && !l.away ? this.limbTo + breath : 0;
      l.v += ((len - l.len) * (i === last ? 130 : 300) - l.v * (i === last ? 8 : 12)) * dt;
      l.len = Math.max(-0.1, l.len + l.v * dt);
    });
  }

  /** How he gets himself round, which is the first thing you would know him by from a long way off. */
  private turn(dt: number): void {
    if (this.steer !== null) {
      this.turning = this.steer;
      this.spin += this.turning * dt;
      return;
    }
    const { carry, idle } = this.form;
    const way = this.spinV < 0 ? -1 : 1;
    const effort = Math.max(0, Math.abs(this.spinV) - IDLE) * way;
    if (carry === "tip") {
      // Like somebody walking a wardrobe across a room: up on one corner, and down on to the other.
      this.stride += (Math.abs(this.vx) * dt) / 46;
      const rock = Math.sin(this.stride) * Math.min(0.2, Math.abs(this.vx) / 1500) + Math.sin(this.g.time * 1.3) * 0.03;
      const reel = this.dizzy > 0 ? Math.sin(this.g.time * 8) * 0.26 * Math.min(1, this.dizzy) : 0;
      const to = CROOKED + rock + reel + clamp(effort * 0.05 + this.vx * 0.00025, -0.5, 0.5);
      this.turning += ((to - this.spin) * 120 - this.turning * 9) * dt;
    } else if (carry === "lop") {
      // His heavy side goes down with a flop, and is a long time coming up.
      const falling = Math.cos(this.spin) * way;
      const before = Math.sin(this.spin);
      this.turning = way * idle * (1 + 1.5 * Math.max(-0.45, falling)) + effort;
      if (!effort && before > 0.96 && this.flopped < 0) {
        this.sv -= 1.5;
        this.flopped = 1;
        for (const l of this.limbs) l.bv += way * 2.4;
      }
      if (before < 0) this.flopped = -1;
    } else if (carry === "roll") {
      this.turning += (way * idle + (this.vx / this.r) * 0.9 * (effort ? 0 : 1) + effort - this.turning) * Math.min(1, 14 * dt);
    } else this.turning = way * idle + effort;
    this.spin += this.turning * dt;
  }
  private stride = 0;
  private flopped = -1;

  /** From one form to the next: every point in turn, with a kick. */
  private change(dt: number): void {
    const before = this.limbs.map((_, i) => this.changed(i));
    this.formed += dt;
    this.limbs.forEach((l, i) => {
      if (before[i] || !this.changed(i)) return;
      l.v += 8;
      l.bv += 3;
    });
  }

  private face(dt: number): void {
    const { player: p } = this.g;
    this.blink -= dt;
    if (this.blink < -0.11) this.blink = 1.4 + Math.random() * 3.2;
    const planning = this.warning !== null || this.pipes.some((q) => q.t < q.warn);
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const d = Math.hypot(dx, dy) || 1;

    const { idle, plan } = this.manner;
    const look = this.look ?? (planning ? plan : idle);
    let { lid, tilt = 0, pupil = 1 } = look;
    if (look === plan) tilt *= Math.sign(dx);
    if (this.gloat > 0) [lid, tilt] = [0.5, 0];
    if (this.dizzy > 0) [lid, tilt, pupil] = [0.1, 0, 0.7];
    if (this.awe > 0) [lid, tilt, pupil] = [-0.1, 0, 0.62];
    if (this.fury > 0) [lid, tilt, pupil] = [-0.2, 0, 0.4];
    if (this.awe <= 0 && this.fury <= 0 && (this.wince > 0 || this.blink < 0)) lid = 0.97;
    const k = Math.min(1, 26 * dt);
    this.lid += (lid - this.lid) * k;
    this.tilt += (tilt - this.tilt) * k * 0.6;
    this.pupil += (pupil - this.pupil) * k * 0.6;

    // More often, and for longer, the more of them there are.
    const { on, end } = this.g.faces;
    this.glance = Math.max(0, this.glance - dt);
    if (on && !this.glance && this.free && !planning && Math.random() < dt * (0.05 + on * 0.045)) this.glance = 0.5 + on * 0.12;
    if (planning || this.look || this.fury > 0 || this.gloat > 0) this.glance = 0;
    if (this.glance > 0) {
      // They are close behind you, so he has to make rather a thing of it.
      const [ex, ey] = [end[0] - p.x, end[1] - p.y];
      const e = Math.hypot(ex, ey) || 1;
      this.stare([dx / d + (1.5 * ex) / e, dy / d + 0.7 + (1.2 * ey) / e], [0.3, 0, 1.12], dt);
      return;
    }

    if (this.minding && (this.minding.t -= dt) <= 0) this.minding = null;
    if (this.minding && !planning && this.dizzy <= 0) {
      const { at } = this.minding;
      const e = Math.hypot(at.x - this.x, at.y - this.y) || 1;
      this.stare([(1.25 * (at.x - this.x)) / e, (1.25 * (at.y - this.y)) / e], [-0.05, 0, 0.72], dt);
      return;
    }

    const giddy = this.dizzy > 0 ? 13 : (look.roll ?? 0);
    const [lx, ly] = giddy ? [Math.cos(this.g.time * giddy), Math.sin(this.g.time * giddy)] : (look.at ?? [dx / d, dy / d]);
    // The eye goes first, and the body follows.
    this.lookX += (lx - this.lookX) * Math.min(1, 14 * dt);
    this.lookY += (ly - this.lookY) * Math.min(1, 14 * dt);
  }

  private stare([x, y]: [number, number], [lid, tilt, pupil]: [number, number, number], dt: number): void {
    const d = Math.hypot(x, y) || 1;
    const k = Math.min(1, 10 * dt);
    this.lookX += (x / d - this.lookX) * k;
    this.lookY += (y / d - this.lookY) * k;
    if (this.blink >= 0) this.lid += (lid - this.lid) * k;
    this.tilt += (tilt - this.tilt) * k;
    this.pupil += (pupil - this.pupil) * k;
  }

  // --- the mind -----------------------------------------------------------------------------------------

  /** Is a sounding pipe over this stretch of x? */
  pipeHits(x0: number, x1: number): Pipe | null {
    for (const p of this.pipes) {
      if (p.t < p.warn || p.t > p.warn + p.fire * 0.8) continue;
      if (x1 > laneX(p.lane) + 10 && x0 < laneX(p.lane) + LANE_W - 10) return p;
    }
    return null;
  }
}
