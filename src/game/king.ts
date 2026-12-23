import type { Game } from "./game";
import { audio } from "./audio";
import { point, stake, wave, type Shot } from "./shots";
import { ACTS, type Move } from "./acts";
import { Strand } from "./strand";
import { DT, FLOOR, L, LANES, LANE_W, PHASES, R, T, laneMid, laneX } from "./tuning";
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

/** A scrap of something that has come loose, on the end of a thread, and where on him it is caught. */
export interface Scrap {
  strand: Strand;
  /** Round him, and out from the middle as a share of his radius. */
  a: number;
  d: number;
}

type Script = Generator<void, void, void>;

function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * His chords, spelled as lanes: three of the eight notes you are playing, always. What you dodge is
 * what you hear. No two neighbours share a note, so a lane that has just sounded is always the next
 * safe place to stand.
 */
const TRIADS = [
  [0, 2, 4],
  [3, 5, 7],
  [1, 4, 6],
  [0, 3, 5],
  [2, 4, 6],
  [1, 3, 5],
] as const;

/** The ones where he comes at you himself. */
const CHARGES: ReadonlySet<Move> = new Set<Move>(["swing", "swings", "skip", "skips", "roll", "slam", "lunge", "lunges", "feint"]);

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
  private act = 0;
  r = 70;
  limbs: Limb[] = [];
  /** More of these every time he is mended. */
  scraps: Scrap[] = [];
  spin = 0;
  spinV = 0.35;

  // The body: overall size, and stretch along an axis. All springs, so everything he does carries through.
  s = 1;
  private sv = 0;
  sTo = 1;
  axis = 0;
  st = 0;
  private stV = 0;
  /** What his stretch is held at; null lets speed decide. */
  private stTo: number | null = null;
  private limbTo = 1;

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

  flash = 0;
  here = false;
  /** Can be struck and can hurt. */
  live = false;
  warning: Warning | null = null;
  /** Hanging by a thread, from here. */
  thread: { x: number; y: number } | null = null;
  pipes: Pipe[] = [];
  private script: Script | null = null;
  private last: Move | "" = "";
  tempo = 1;
  /** Time since he last took a hit. */
  since = 9;

  constructor(private readonly g: Game) {}

  setAct(act: number, ease: number, grown = true): void {
    const i = ACTS[act].corner;
    const p = PHASES[i];
    this.act = act;
    this.phase = i;
    this.r = p.radius;
    this.tempo = ACTS[act].pace * ease;
    this.last = "";
    this.limbs = Array.from({ length: p.points }, () => ({ len: grown ? 1 : 0, v: 0, bend: 0, bv: 0, out: grown, away: false, slack: 0 }));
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

  private settle(): void {
    this.free = true;
    this.thread = null;
    this.sTo = this.limbTo = 1;
    this.stTo = null;
    this.spinV = 0.35 * (this.spinV < 0 ? -1 : 1);
  }

  wake(): void {
    this.live = true;
    this.script = this.brain(true);
  }

  angle(i: number): number {
    return this.spin + (i / this.limbs.length) * TAU - Math.PI / 2;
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
      this.vx += dx * 90;
      this.vy += dy * 90;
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
  private get haunts(): readonly At[] {
    const { spots, aloof } = ACTS[this.act];
    return this.g.exposed ? spots : aloof;
  }

  /** Getting away from you, or with his shield down and not coming at you. You can't hurt yourself on him then. */
  get harmless(): boolean {
    return this.darting > 0 || (this.g.exposed && this.free);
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
      k.ty = Math.min(620, Math.max(k.ty, 480));
      for (let t = 0; t < s; t += DT) {
        k.spinV *= 0.965;
        yield;
      }
    });
  }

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
    const torn = this.limbs[this.limbAt(from, new Set())];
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
    yield* this.brain(false);
  }

  /** His points come out one after another, each a step up the scale. */
  *unfurl(gap: number): Script {
    for (let i = 0; i < this.limbs.length; i++) {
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
    return { x: this.x + Math.cos(a) * this.r * 0.95, y: this.y + Math.sin(a) * this.r * 0.95, a };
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
    this.spin += this.spinV * dt;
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

    this.limbs.forEach((l, i) => {
      const a = this.angle(i);
      // Drag: a point trails behind whichever way he is going, and behind his turning.
      const across = -Math.sin(a) * this.vx + Math.cos(a) * this.vy;
      let drag = clamp(-across * 0.0007 - this.spinV * 0.025, -0.42, 0.42);
      // Hanging off, it hangs down.
      if (l.slack) drag = 1.05 * Math.sign(Math.cos(a) || 1);
      l.bv += ((drag - l.bend) * 190 - l.bv * (l.slack ? 5 : 9)) * dt;
      l.bend += l.bv * dt;
      const breath = Math.sin(this.g.time * 2.3 + i * 1.7) * 0.035;
      const len = l.out && !l.away ? this.limbTo + breath : 0;
      l.v += ((len - l.len) * 300 - l.v * 12) * dt;
      l.len = Math.max(-0.1, l.len + l.v * dt);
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

    let lid = 0.14;
    let tilt = 0;
    let pupil = 1;
    if (planning) [lid, tilt, pupil] = [0.34, Math.sign(dx) * 0.34, 0.86];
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
    if (planning || this.fury > 0 || this.gloat > 0) this.glance = 0;
    if (this.glance > 0) {
      // They are close behind you, so he has to make rather a thing of it.
      const [ex, ey] = [end[0] - p.x, end[1] - p.y];
      const e = Math.hypot(ex, ey) || 1;
      this.stare([dx / d + (1.5 * ex) / e, dy / d + 0.7 + (1.2 * ey) / e], [0.3, 0, 1.12], dt);
      return;
    }

    const roll = this.dizzy > 0 ? this.g.time * 13 : 0;
    const lx = roll ? Math.cos(roll) : dx / d;
    const ly = roll ? Math.sin(roll) : dy / d;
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

  private readonly moves: Record<Move, () => Script> = {
    swing: () => this.swing(1),
    swings: () => this.swing(2),
    skip: () => this.skip(2),
    skips: () => this.skip(3),
    roll: () => this.roll(),
    stakes: () => this.stakes(3),
    slam: () => this.slam(),
    lunge: () => this.lunge(1),
    lunges: () => this.lunge(this.act < 5 ? 2 : 3),
    organ: () => this.organ(4, 0.78),
    chorale: () => this.organ(3, 0.86),
    toss: () => this.toss(2, 2),
    volley: () => this.volley(3),
    feint: () => this.feint(),
    halo: () => this.halo(),
  };

  private *brain(first: boolean): Script {
    const { moves, fury, meek } = ACTS[this.act];
    // The first time you ever meet him he gives you a moment to look around.
    yield* this.rest(first ? (this.act ? 0.8 : 2.4) : 0.35);
    for (;;) {
      if (meek && this.g.exposed) {
        yield* this.rest(1.4);
        continue;
      }
      // He opens each act with what is new about it, then never repeats himself.
      let pick = moves[0];
      if (!first) {
        const others = (this.g.bloodied ? [...moves, ...fury] : moves).filter((n) => n !== this.last);
        pick = others[Math.floor(this.g.rand() * others.length)] ?? pick;
      }
      first = false;
      this.last = pick;
      // How near he ever got.
      let near = 999;
      const { player: p } = this.g;
      for (const s = this.moves[pick](); !s.next().done; ) {
        near = Math.min(near, Math.hypot(p.x - this.x, p.y - this.y));
        yield;
      }
      if (CHARGES.has(pick) && near > 270) this.g.mutter("missed");
      this.warning = null;
      this.settle();
      yield* this.rest(PHASES[this.phase].rest);
    }
  }

  /** Drift somewhere the player can get at him. This is their turn. */
  private *rest(s: number): Script {
    const spots = this.haunts;
    const p = this.g.player;
    // With nothing between him and you he would rather not stand about.
    if (this.g.exposed) s *= 0.75;
    const open = spots.filter(([x]) => Math.abs(x - this.tx) > 60 && Math.abs(x - p.x) > 110);
    const [x, y] = open.length ? open[Math.floor(this.g.rand() * open.length)] : spots[1];
    this.tx = x;
    this.ty = y;
    if (Math.random() < 0.2) this.g.mutter(Math.random() < 0.5 ? "settles" : "shut", 1.2);
    yield* wait(s / this.tempo);
  }

  /** Show them. `ways` is asked again until it is fixed, `lock` of the way through; and he leans into it throughout. */
  private *warn(s: number, ways: () => readonly Way[], lean?: (t: number) => void, lock = 0.62): Script {
    const span = s / this.tempo;
    audio.warn(this.phase);
    let now = ways();
    for (let t = 0; t < span; t += DT) {
      const u = t / span;
      const locked = u >= lock;
      if (locked && !this.warning?.locked && t > 0) {
        audio.lock();
        // A last little gathering-in.
        this.sv -= 1.6;
        for (const l of this.limbs) l.v -= 4;
      }
      if (!locked) now = ways();
      lean?.(u);
      this.warning = { ways: now, t: u, locked };
      yield;
    }
    this.warning = null;
  }

  /** Off, along whatever that was. */
  private launch(a: number): void {
    const { fx, theme, air } = this.g;
    air.push(this.x, this.y, Math.cos(a) * 1100, Math.sin(a) * 1100, 300);
    // Everything that isn't stuck down is left behind for a moment.
    this.limbs.forEach((l, i) => {
      const across = Math.sin(this.angle(i) - a);
      l.bv += across * 9;
      l.v -= Math.cos(this.angle(i) - a) * 3;
    });
    const [x, y] = [this.x - Math.cos(a) * this.r * 0.6, this.y - Math.sin(a) * this.r * 0.6];
    fx.burst(x, y, 9, theme.text, 420, a + Math.PI, 0.8);
    fx.ring(this.x, this.y, this.r * 0.7, this.r * 1.7, this.g.red, 7, 0.26);
  }

  /** Be there by the end of this tick. */
  private carry(x: number, y: number): void {
    this.vx = (x - this.x) / DT;
    this.vy = (y - this.y) / DT;
  }

  /** Go and stand somewhere, and take no longer about it than this. */
  private *to(x: number, y: number, s: number): Script {
    this.free = true;
    this.tx = x;
    this.ty = y;
    for (let t = 0; t < s / this.tempo && Math.hypot(this.x - x, this.y - y) > 26; t += DT) yield;
  }

  /** How high up his middle is when he is sitting on whatever is at this x. Spikes don't bother him. */
  private seat(x: number): number {
    return (this.g.arena.groundAt(x) ?? FLOOR + 26) - this.r * 0.72;
  }

  /** He has hit something. Everybody notices. */
  private land(hard: number): void {
    const { g } = this;
    this.axis = Math.PI / 2;
    this.st = -0.46 * hard;
    for (const l of this.limbs) {
      l.v += 8 * hard;
      l.bv += (Math.random() - 0.5) * 14 * hard;
    }
    g.fx.shake(14 * hard, 0, 1);
    // A scrap or two off him, and the air out from under.
    for (const d of [-1, 1]) {
      g.air.push(this.x + d * 90, this.y, d * 900 * hard, -260 * hard, 300);
      g.fx.scrap(this.x + d * this.r * 0.6, this.y, d > 0 ? -0.7 : -2.4, 520 * hard, 9, g.red);
    }
    g.quake(this.x, hard);
    audio.slam();
    if (g.arena.groundAt(this.x) !== null) g.dust(this.x, this.y + this.r * 0.72, Math.round(16 * hard));
  }

  /** The end of any effort: everything flung outward, then caught. */
  private burst(): void {
    this.sv += 4.5;
    this.sTo = this.limbTo = 1;
    for (const l of this.limbs) l.v += 9;
  }

  private rim(a: number): [number, number] {
    return [this.x + Math.cos(a) * this.r * 0.8, this.y + Math.sin(a) * this.r * 0.8];
  }

  /**
   * He hangs himself from the ceiling and swings across, from one side to the other. The corners are safe, and
   * so is above him, and so for that matter is on top of him.
   */
  private *swing(times: number): Script {
    const { g } = this;
    const [reach, wide, pivot] = [560, 0.69, 254];
    const on = (a: number): [number, number] => [500 + Math.sin(a) * reach, pivot + Math.cos(a) * reach];
    let from = this.x < 500 ? -wide : wide;
    yield* this.to(...on(from), 1);
    this.thread = { x: 500, y: T };
    for (let n = 0; n < times; n++) {
      this.free = false;
      const start = from;
      const pts = Array.from({ length: 25 }, (_, i) => on(start * (1 - i / 12)));
      const back = Math.sign(start);
      yield* this.warn(
        n ? 0.6 : 1.05,
        () => [{ pts, w: this.r * 1.5 }],
        (t) => {
          // Drawn back a little farther than he need be, like anything on a string.
          const [x, y] = on(start + back * 0.07 * Math.sin(t * Math.PI * 0.5));
          this.carry(this.x + (x - this.x) * 0.2, this.y + (y - this.y) * 0.2);
          this.axis = Math.atan2(pivot - this.y, 500 - this.x);
          this.stTo = 0.16 * t;
          this.spinV = -5 * t * back;
        },
        0.7,
      );
      const s = 1.42 / this.tempo;
      this.launch(start < 0 ? 0.9 : Math.PI - 0.9);
      this.stTo = null;
      audio.swoop(s);
      for (let t = DT; t < s; t += DT) {
        // A pendulum: slow, quick, slow.
        const a = start * Math.cos((Math.PI * t) / s);
        this.carry(...on(a));
        this.spinV = -7 * Math.sin((Math.PI * t) / s) * -back;
        g.arena.brush(this.x, this.y, this.r + 26, this.vx);
        if (Math.abs(a) < 0.3 && g.arena.groundAt(this.x) !== null && Math.random() < 0.4) g.dust(this.x, FLOOR, 2);
        yield;
      }
      from = -start;
    }
    this.vx = this.vy = 0;
    this.thread = null;
    this.settle();
    yield* wait(0.35 / this.tempo);
  }

  /** He has been watching you. He comes after you the way you go about, a bounce at a time, and the last is a heavy one. */
  private *skip(times: number, tired = true): Script {
    const { g } = this;
    this.free = true;
    for (let n = 0; n < times; n++) {
      const last = n === times - 1;
      let to = 0;
      let pts: [number, number][] = [];
      const from = [this.x, this.y];
      const plan = () => {
        from[0] = this.x;
        from[1] = this.y;
        to = clamp(g.player.x, L + this.r, R - this.r);
        // Never only up and down.
        if (Math.abs(to - from[0]) < 120) to = from[0] + 120 * (from[0] > R - 220 ? -1 : from[0] < L + 220 ? 1 : Math.sign(to - from[0]) || 1);
        const end = this.seat(to);
        const up = Math.max(170, Math.min(from[1] - (T + this.r * 0.8), 300 - Math.max(0, end - from[1]) * 0.4));
        pts = Array.from({ length: 19 }, (_, i) => {
          const u = i / 18;
          return [from[0] + (to - from[0]) * u, from[1] + (end - from[1]) * u - up * 4 * u * (1 - u)];
        });
        return [{ pts, w: this.r * 1.5 }];
      };
      this.free = false;
      yield* this.warn(
        n ? 0.5 : 0.85,
        plan,
        (t) => {
          this.vx *= 0.8;
          this.vy *= 0.8;
          // Down, before up.
          this.axis = Math.PI / 2;
          this.stTo = -0.34 * t;
          this.limbTo = 1 - 0.25 * t;
        },
        0.5,
      );
      const s = 0.62 / this.tempo;
      this.launch(-Math.PI / 2);
      audio.spring();
      this.stTo = null;
      this.st = 0.4;
      this.limbTo = 1.06;
      this.spinV = 8 * (Math.sign(to - from[0]) || 1);
      for (let t = DT; t < s; t += DT) {
        const u = (t / s) * 18;
        const i = Math.min(17, Math.floor(u));
        this.carry(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (u - i), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (u - i));
        yield;
      }
      this.carry(...pts[18]);
      yield;
      this.vx = this.vy = 0;
      this.spinV = 0;
      this.stTo = 0;
      this.limbTo = 1;
      this.land(last && tired ? 0.9 : 0.6);
      if (last && tired) {
        g.freeze(0.05);
        if (g.arena.groundAt(this.x) !== null) for (const d of [-1, 1]) g.shots.push(wave(this.x + d * this.r * 0.7, d));
        yield* wait([1.2, 1, 0.85][this.phase] / this.tempo);
      }
    }
    if (tired) this.settle();
  }

  /** Into the corner, round and round on the spot, and then along the floor to the far wall. He makes a very good wheel. */
  private *roll(): Script {
    const { g } = this;
    const pad = this.r * 0.8;
    const way = this.x < 500 ? 1 : -1;
    const y = FLOOR + 6 - this.r * 0.72;
    yield* this.to(way > 0 ? L + pad : R - pad, y, 1);
    const [a, b] = way > 0 ? [L + pad, R - pad] : [R - pad, L + pad];
    this.free = false;
    let beat = 0;
    yield* this.warn(
      0.95,
      () => [{ pts: [[a, y], [b, y]], w: this.r * 1.5 }],
      (t) => {
        this.carry(this.x + (a - way * 8 * t - this.x) * 0.25, this.y + (y - this.y) * 0.25);
        this.axis = Math.PI / 2;
        this.stTo = -0.14 * t;
        this.spinV = way * (3 + 19 * t * t);
        beat += DT * (4 + 14 * t);
        if (beat < 1) return;
        beat = 0;
        audio.rumble(t * 0.5);
        if (g.arena.groundAt(this.x) !== null) g.fx.burst(this.x - way * 20, FLOOR, 4, g.theme.text, 260 + 240 * t, Math.PI / 2 + way * 1.35, 0.4);
      },
      0.7,
    );
    this.launch(way > 0 ? 0 : Math.PI);
    this.stTo = 0.1;
    this.axis = 0;
    const top = 700 * this.tempo;
    let v = 240;
    for (;;) {
      v = Math.min(top, v + 1500 * DT);
      const x = this.x + way * v * DT;
      if ((b - x) * way <= 0) break;
      // Over the boards, and over the gaps between them.
      this.carry(x, y + (g.arena.groundAt(x) === null ? -14 : Math.abs(Math.sin(x * 0.06)) * -5));
      this.spinV = (way * v) / (this.r * 0.8);
      g.arena.brush(this.x, this.y, this.r + 26, this.vx);
      beat += DT * 13;
      if (beat >= 1) {
        beat = 0;
        audio.rumble(1);
        if (g.arena.groundAt(x) !== null) g.fx.burst(x - way * this.r * 0.4, FLOOR, 4, g.theme.text, 380, Math.PI / 2 + way * 1.3, 0.5);
      }
      yield;
    }
    this.vx = this.vy = 0;
    this.axis = 0;
    this.st = -0.44;
    this.stTo = 0;
    this.spinV = -way * 5;
    g.fx.shake(12, way, 0);
    g.fx.burst(way > 0 ? R : L, this.y, 11, g.theme.slab, 420, way > 0 ? Math.PI : 0, 1);
    g.quake(this.x, 0.8);
    g.freeze(0.05);
    audio.slam();
    // Which has made him giddy.
    this.dizzy = Math.max(this.dizzy, 0.9);
    yield* wait([1.1, 0.95, 0.8][this.phase] / this.tempo);
  }

  /**
   * His points come down through the ceiling, one after another, on a beat. Each shows you where. They stay in
   * the floor for a while, and then they are yours to climb on, or to send back.
   */
  private *stakes(count: number): Script {
    const { g } = this;
    yield* this.to(500, 250, 0.6);
    this.sTo = 0.86;
    this.limbTo = 0.7;
    yield* wait(0.25 / this.tempo);
    const lane = clamp(Math.floor((g.player.x - L) / LANE_W), 0, LANES - 1);
    // The first where you are, and then out to either side, never two next to each other.
    const lanes = [0, 2, -2, 4, -4, 6, -6].map((d) => lane + d).filter((i) => i >= 0 && i < LANES).slice(0, count);
    const beat = 0.5 / this.tempo;
    this.burst();
    const mine: Shot[] = [];
    for (const [n, i] of lanes.entries()) {
      const taken = this.limbs.findIndex((l) => !l.away);
      if (taken < 0) break;
      this.limbs[taken].away = true;
      this.limbs[taken].len = 0;
      const q = stake(laneMid(i), 1.1 / this.tempo, taken);
      mine.push(q);
      g.shots.push(q);
      g.fx.streaks.push({ x0: this.x, y0: this.y - this.r * 0.8, x1: laneMid(i), y1: T, life: 1, color: g.red });
      this.sv += 1.6;
      this.vy += 90;
      if (n === 0) audio.toss();
      audio.warn(i);
      yield* wait(beat);
    }
    // He can't do much without them.
    this.ty = 420;
    this.g.mutter("stuck", 4);
    for (let t = 0; t < 2.6 && mine.some((q) => q.alive); t += DT) yield;
  }

  /**
   * Rise, hang over the player, fall. He sticks where he lands, which is an invitation. The ground runs away
   * from him on both sides.
   */
  private *slam(): Script {
    const { g } = this;
    const { player } = g;
    this.free = true;
    this.stTo = null;
    this.ty = 210;
    for (let t = 0; t < 0.55 / this.tempo; t += DT) {
      this.tx = clamp(player.x, L + this.r, R - this.r);
      yield;
    }
    this.free = false;
    const x = clamp(player.x, L + this.r, R - this.r);
    const end = this.seat(x);
    yield* this.warn(
      0.62,
      () => [{ pts: [[x, 180], [x, end]], w: this.r * 1.5 }],
      (t) => {
        this.vx = (x - this.x) * 14;
        // He draws himself up and gathers before he lets go.
        this.vy = (180 - 34 * t - this.y) * 10;
        this.axis = Math.PI / 2;
        this.stTo = -0.24 * t;
        this.limbTo = 1 - 0.3 * t;
      },
      0.7,
    );
    this.launch(Math.PI / 2);
    this.vx = 0;
    this.vy = 700;
    this.stTo = 0.42;
    this.limbTo = 1.1;
    audio.rush();
    while (this.y + this.vy * DT < end) {
      this.vy = Math.min(2100, this.vy + 9000 * DT);
      yield;
    }
    this.y = end;
    this.vy = 0;
    this.stTo = 0;
    this.limbTo = 1;
    this.land(1);
    g.freeze(0.06);
    if (g.arena.groundAt(this.x) !== null) for (const d of [-1, 1]) g.shots.push(wave(this.x + d * this.r * 0.7, d));
    this.spinV = 0;
    yield* wait([1.25, 1.05, 0.9][this.phase] / this.tempo);
    this.settle();
  }

  /** Look at the player, settle on the line, go. */
  private *lunge(times: number): Script {
    const { g } = this;
    for (let n = 0; n < times; n++) {
      this.free = false;
      let a = 0;
      const pad = this.r * 0.75;
      const aim = () => {
        a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
        // As far as the first wall, or as far as he can get.
        const [c, q] = [Math.cos(a), Math.sin(a)];
        const wall = (o: number, d: number, lo: number, hi: number) => (d > 0.001 ? (hi - o) / d : d < -0.001 ? (lo - o) / d : 9999);
        const far = Math.max(60, Math.min(775, wall(this.x, c, L + pad, R - pad), wall(this.y, q, T + pad, FLOOR - pad)));
        return [{ pts: [[this.x, this.y], [this.x + c * far, this.y + q * far]] as [number, number][], w: this.r * 1.5 }];
      };
      yield* this.warn(n === 0 ? 0.78 : 0.56, aim, (t) => {
        // Back, back, and flat, like something pulled on a string.
        this.vx = -Math.cos(a) * 120 * t;
        this.vy = -Math.sin(a) * 120 * t;
        this.axis = a;
        this.stTo = -0.26 * t;
        this.limbTo = 1 - 0.25 * t;
      });
      this.launch(a);
      const v = 1250;
      this.vx = Math.cos(a) * v;
      this.vy = Math.sin(a) * v;
      this.stTo = null;
      this.st = 0.3;
      this.limbTo = 1.08;
      this.spinV = 14 * (Math.cos(a) < 0 ? -1 : 1);
      audio.rush();
      for (let t = 0; t < 0.62; t += DT) {
        const nx = this.x + this.vx * DT;
        const ny = this.y + this.vy * DT;
        if (nx < L + pad || nx > R - pad || ny < T + pad || ny > FLOOR - pad) {
          g.fx.shake(10, Math.cos(a), Math.sin(a));
          g.fx.burst(clamp(nx, L, R), clamp(ny, T, FLOOR), 9, g.theme.slab, 360, a + Math.PI, 1);
          g.quake(this.x, 0.6);
          // Flat against whatever stopped him.
          this.axis = ny > FLOOR - pad || ny < T + pad ? Math.PI / 2 : 0;
          this.st = -0.42;
          audio.slam();
          break;
        }
        yield;
      }
      this.vx *= -0.16;
      this.vy *= -0.16;
      this.stTo = 0;
      this.spinV = 1.4 * Math.sign(this.spinV);
      yield* wait((n < times - 1 ? 0.24 : 0.6) / this.tempo);
    }
  }

  /** He goes to the loft and plays: triads, one on each beat, each heard as it is seen. */
  private *organ(chords: number, beat: number): Script {
    this.tx = 500;
    this.ty = 200;
    yield* wait(0.45 / this.tempo);
    const from = Math.floor(this.g.rand() * TRIADS.length);
    const step = beat / this.tempo;
    for (let i = 0; i < chords; i++) {
      const lanes = TRIADS[(from + i) % TRIADS.length];
      for (const lane of lanes) this.pipes.push({ lane, t: 0, warn: step, fire: 0.3 });
      audio.warn(lanes[0]);
      // He conducts: up on the breath, down on the beat, leaning toward the chord.
      this.sTo = 0.88;
      this.limbTo = 0.72;
      this.ty = 168;
      this.tx = 500 + (laneMid(lanes[1]) - 500) * 0.16;
      yield* wait(step);
      this.burst();
      this.vy = 420;
      this.ty = 200;
      this.axis = Math.PI / 2;
      this.st = -0.2;
      this.g.fx.shake(6, 0, 1);
      for (const lane of lanes) this.g.quake(laneMid(lane), 0.4);
      audio.chord(lanes);
      yield* wait(0.12);
    }
    yield* wait(0.3);
  }

  /** A bounce, to get above you, and before you have had time to be pleased about that, straight at you. */
  private *feint(): Script {
    yield* this.skip(1, false);
    this.spinV = 1;
    yield* wait(0.08 / this.tempo);
    yield* this.lunge(1);
  }

  /** The limb that points nearest this way and is still attached. */
  private limbAt(a: number, taken: ReadonlySet<number>): number {
    let best = -1;
    let near = 9;
    this.limbs.forEach((l, i) => {
      const d = Math.abs(Math.atan2(Math.sin(this.angle(i) - a), Math.cos(this.angle(i) - a)));
      if (!l.away && !taken.has(i) && d < near) [near, best] = [d, i];
    });
    return best;
  }

  /** How far a point goes before it turns round. */
  private throwing(a: number, far = this.r + 415): Way {
    return { pts: [[this.x + Math.cos(a) * this.r, this.y + Math.sin(a) * this.r], [this.x + Math.cos(a) * far, this.y + Math.sin(a) * far]], w: 46 };
  }

  /** One at a time, each at you, on the beat. Anyone who can count can send them all back. */
  private *volley(count: number): Script {
    const { g } = this;
    const mine: Shot[] = [];
    for (let n = 0; n < count; n++) {
      let a = 0;
      let far = 0;
      yield* this.warn(
        n ? 0.7 : 0.9,
        () => {
          a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          // Just past you, wherever you are.
          far = clamp(Math.hypot(g.player.y - this.y, g.player.x - this.x) + 60, 330, 720);
          return [this.throwing(a, far)];
        },
        (t) => {
          this.axis = a;
          this.stTo = -0.2 * t;
        },
        0.55,
      );
      const i = this.limbAt(a, new Set());
      if (i < 0) break;
      this.limbs[i].away = true;
      this.limbs[i].len = 0;
      const q = point(...this.rim(a), a, (far - this.r * 0.8) * 3.05, i, "out");
      mine.push(q);
      g.shots.push(q);
      this.stTo = null;
      this.st = 0.26;
      this.sv += 3;
      this.vx -= Math.cos(a) * 220;
      this.vy -= Math.sin(a) * 220;
      audio.toss();
      yield* wait(0.1 / this.tempo);
    }
    for (let t = 0; t < 1.6 && mine.some((q) => q.alive); t += DT) yield;
  }

  /** He throws parts of himself. They come back, and so can you make them. */
  private *toss(count: number, rounds: number): Script {
    const { g } = this;
    for (let n = 0; n < rounds; n++) {
      const angles = new Array<number>(count).fill(0);
      const spin = this.spinV;
      yield* this.warn(
        n === 0 ? 0.8 : 0.6,
        () => {
          const a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          for (let i = 0; i < count; i++) angles[i] = a + (i - (count - 1) / 2) * 0.6;
          return angles.map((b) => this.throwing(b));
        },
        (t) => {
          this.axis = (angles[0] + angles[count - 1]) / 2;
          this.stTo = -0.2 * t;
          this.spinV = -3 * t * Math.sign(spin);
        },
      );
      const taken = new Set<number>();
      const flung: Shot[] = [];
      for (const a of angles) {
        const i = this.limbAt(a, taken);
        if (i < 0) continue;
        taken.add(i);
        this.limbs[i].away = true;
        this.limbs[i].len = 0;
        flung.push(point(...this.rim(a), a, 1250, i, "out"));
      }
      g.shots.push(...flung);
      this.stTo = null;
      this.st = 0.28;
      this.spinV = 9 * Math.sign(spin);
      this.sv += 3;
      audio.toss();
      for (let t = 0; t < 3 && flung.some((s) => s.alive); t += DT) {
        this.spinV += (0.35 * Math.sign(spin) - this.spinV) * 3 * DT;
        yield;
      }
      this.spinV = spin;
      yield* wait(0.18 / this.tempo);
    }
  }

  /** Half of him steps off and circles. The ring breathes: in is a wall, out is a door. */
  private *halo(): Script {
    const { g } = this;
    this.tx = 500;
    this.ty = 470;
    this.limbTo = 0.7;
    // As far out as they will go.
    const rim = () => [{ pts: Array.from({ length: 33 }, (_, i): [number, number] => [this.x + Math.cos((i / 32) * TAU) * (this.r * 0.9 + 184), this.y + Math.sin((i / 32) * TAU) * (this.r * 0.9 + 184)]), w: 42 }];
    yield* this.warn(1, rim, undefined, 0.75);
    const way = this.spinV < 0 ? -1 : 1;
    const mine: Shot[] = [];
    this.burst();
    for (let i = 0; i < 10; i += 2) {
      const a = this.angle(i);
      this.limbs[i].away = true;
      this.limbs[i].len = 0;
      const s = point(...this.rim(a), a, 0, i, "orbit");
      mine.push(s);
      g.shots.push(s);
    }
    audio.toss();
    const base = this.angle(0);
    const span = 4.6;
    for (let t = 0; t < span; t += DT) {
      const u = t * this.tempo;
      const open = Math.min(1, t / 0.4) * (0.5 - 0.5 * Math.cos(u * 2.2));
      const reach = this.r * 0.9 + 26 + open * 158;
      this.tx += clamp(g.player.x - this.tx, -45, 45) * DT;
      this.ty += clamp(Math.min(600, g.player.y) - this.ty, -30, 30) * DT;
      mine.forEach((s, i) => {
        if (s.mode !== "orbit") return;
        const a = base + way * u * 1.4 + (i / mine.length) * TAU;
        s.px = s.x;
        s.py = s.y;
        s.x = this.x + Math.cos(a) * reach;
        s.y = this.y + Math.sin(a) * reach;
      });
      if (!mine.some((s) => s.alive)) break;
      yield;
    }
    for (const s of mine) if (s.mode === "orbit") s.mode = "home";
    for (let t = 0; t < 1.5 && mine.some((s) => s.alive); t += DT) yield;
  }

  /** Is a sounding pipe over this stretch of x? */
  pipeHits(x0: number, x1: number): Pipe | null {
    for (const p of this.pipes) {
      if (p.t < p.warn || p.t > p.warn + p.fire * 0.8) continue;
      if (x1 > laneX(p.lane) + 10 && x0 < laneX(p.lane) + LANE_W - 10) return p;
    }
    return null;
  }
}
