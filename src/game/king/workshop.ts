import { TAU } from "@/engine/math";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { SIZE } from "@/game/tuning";

/**
 * Where he goes between fights. All along the road there are cradles on ropes, a good way back from anything
 * you can touch, and he is always at the next one, making himself up into something. Going up he tries things
 * on. Going right he has got hold of a grindstone. You never catch him, and nothing in here can touch you.
 *
 * What there is at each is in this file, and what it all looks like is in art/king/workshop.ts.
 */

/** What he does at a bench, with whatever `with` says he has there. */
export type Job =
  /** One thing after another held up, slapped on, looked at, and thrown away. */
  | "try"
  /** And one that stays on. */
  | "keep"
  /** The tin comes off him a strip at a time. */
  | "peel"
  /** A tooth to a beat. */
  | "cut"
  | "polish"
  /** On an old picture of himself. */
  | "test"
  /** Whatever is left on the stone, thrown down the road at you. */
  | "fling";

export interface Bench {
  /** Where the middle of him is. */
  readonly x: number;
  readonly y: number;
  readonly job: Job;
  /** Which way his tools are from him. */
  readonly way: -1 | 1;
  /** Something to look at besides: a ladder with the ones he didn't like on its rungs. */
  readonly ladder?: number;
  /** How far down his rejects fall before something stops them, if anything does. */
  readonly catches?: number;
}

/** The things he tries. They get less like points, and then more like them. */
export type Oddment = "picket" | "pennant" | "slate" | "cone" | "vane";
const TRIES: readonly Oddment[] = ["pennant", "cone", "slate", "picket", "vane"];

const UP: readonly Bench[] = [
  { x: 836, y: 262, job: "try", way: -1 },
  { x: 176, y: -500, job: "try", way: 1 },
  { x: 176, y: -1448, job: "keep", way: 1, catches: -1326 },
  { x: 186, y: -2380, job: "try", way: 1, ladder: 3 },
  { x: 200, y: -2935, job: "try", way: 1 },
  { x: 182, y: -3962, job: "keep", way: 1, ladder: 5 },
  { x: 850, y: -4660, job: "try", way: -1 },
];

const RIGHT: readonly Bench[] = [
  { x: 1390, y: 372, job: "peel", way: -1 },
  { x: 2330, y: 372, job: "peel", way: -1 },
  { x: 3440, y: 372, job: "cut", way: -1 },
  { x: 4196, y: 384, job: "cut", way: -1 },
  { x: 5120, y: 372, job: "cut", way: -1 },
  { x: 5700, y: 372, job: "cut", way: -1 },
  { x: 6240, y: 372, job: "polish", way: -1 },
  { x: 6590, y: 350, job: "test", way: -1 },
  { x: 7440, y: 470, job: "fling", way: -1 },
];

const BENCHES: readonly (readonly Bench[])[] = [UP, RIGHT, [], []];
/** Teeth he has by the time he leaves each of the benches on the way across. */
const TEETH = [0, 0, 3, 5, 8, 10, 10, 10, 10];

/** Lodged in things, along the way up, from all the other times he has done this. */
export const LODGED: readonly { x: number; y: number; a: number; what: Oddment }[] = [
  { x: 48, y: -262, a: 0.5, what: "slate" },
  { x: 118, y: -1330, a: 2.6, what: "cone" },
  { x: 372, y: -1332, a: 3.5, what: "picket" },
  { x: 952, y: -1010, a: 3.4, what: "pennant" },
  { x: 560, y: -1926, a: 3.0, what: "vane" },
  { x: 846, y: -1928, a: 3.7, what: "slate" },
  { x: 50, y: -2130, a: -0.3, what: "picket" },
  { x: 330, y: -3166, a: 2.8, what: "pennant" },
  { x: 950, y: -3330, a: 2.7, what: "cone" },
  { x: 48, y: -4640, a: 0.4, what: "vane" },
];

/** One go at trying something on, in seconds: up off the plank, a look at it, on, a look at you, off, and away. */
export const TRY = { lift: 0.55, look: 1.25, slap: 1.4, doubt: 2.35, rip: 2.6, again: 3.3 } as const;

/** Something in the air, or stuck where it landed. */
export interface Reject {
  what: Oddment;
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  /** Down to here, and there it stays. */
  stop: number;
  stuck: boolean;
}

/** Off the stone. Only light. */
export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const MOST_SPARKS = 90;

export class Workshop {
  /** Which bench he is at, and how long he has been there. */
  at = -1;
  t = 0;
  /** The farthest along he has been. Falling off the road doesn't undo any of his work. */
  far = 0;
  rejects: Reject[] = [];
  sparks: Spark[] = [];
  /** How hard he is pressing on the stone, 0 to 1, and how far round it has gone. */
  heat = 0;
  turn = 0;
  private turnV = 0;
  /** Halves of the picture he tested himself on, coming apart: 0, whole, to 1. */
  parted = 0;
  private beats = 0;
  private wasBeat = 0;
  private toSpin = 0;

  constructor(private readonly g: Game) {}

  get benches(): readonly Bench[] {
    return BENCHES[this.g.road?.side ?? 3];
  }

  get bench(): Bench | undefined {
    return this.benches[this.at];
  }

  /** What he has in his hands. */
  get holding(): Oddment {
    const n = Math.floor(this.t / TRY.again);
    return TRIES[(this.at * 2 + n) % TRIES.length];
  }

  /** How far through this one he is, in seconds. */
  get go(): number {
    return this.bench?.job === "keep" ? Math.min(this.t, TRY.doubt) : this.t % TRY.again;
  }

  clear(): void {
    this.at = -1;
    this.t = this.far = this.heat = this.turnV = this.parted = 0;
    this.rejects.length = this.sparks.length = 0;
  }

  /** There already. For testing. */
  settle(): void {
    if (this.benches.length) this.walk();
    const { king } = this.g;
    [king.x, king.y] = [king.px, king.py] = [king.toX, king.toY];
    king.vx = king.vy = 0;
  }

  shift(dx: number, dy: number): void {
    for (const q of [...this.rejects, ...this.sparks]) {
      q.x += dx;
      q.y += dy;
    }
  }

  update(dt: number): void {
    this.fall(dt);
    this.turnV += ((this.heat > 0.05 ? 13 : 0) - this.turnV) * (1 - Math.exp(-1.6 * dt));
    this.turn += this.turnV * dt;
    this.heat *= Math.exp(-7 * dt);
    if (this.parted > 0) this.parted = Math.min(1, this.parted + dt / 1.1);
    if (!this.g.road || this.g.road.side > 1) return;
    this.walk();
    const { bench } = this;
    if (!bench) return;
    const { king } = this.g;
    // Not until he has got there.
    if (!this.t && Math.hypot(king.x - bench.x, king.y - bench.y) > 60) return;
    const was = this.t;
    this.t += dt;
    this.work(bench, was);
  }

  /** On to the next, if you have nearly got to this one. */
  private walk(): void {
    const { king, road, player: p } = this.g;
    const { dx, dy, long } = road!.plan;
    const near = (b: Bench) => (b.x - p.x) * dx + (b.y - p.y) * dy < 60 || Math.hypot(b.x - p.x, b.y - p.y) < 230;
    let at = this.benches.findIndex((b) => !near(b));
    if (at < 0) at = this.benches.length;
    // Once he has tried himself out on something he has no reason to stay.
    if (this.bench?.job === "test" && at <= this.at && this.t > 3) at = this.at + 1;
    if (at < this.at && this.benches[at + 1]?.job === "fling") at = this.at;
    if (at !== this.at) {
      this.at = at;
      this.t = 0;
      this.far = Math.max(this.far, Math.min(at, this.benches.length - 1));
      this.dress();
    }
    const b = this.bench ?? { x: 500 + dx * (long - (dx ? 0 : 340)), y: dy ? 380 + dy * long : 420 };
    king.toX = b.x;
    king.toY = b.y;
    king.body.sizeTo = 0.84;
  }

  /** What he has got on by now. From a little way along he is already most of the way to who you will meet next. */
  private dress(): void {
    const { king, road, fight } = this.g;
    if (this.far < 2) return;
    if (king.fight !== fight) {
      const { spin } = king.body;
      king.setFight(fight, 1, false);
      king.body.spin = spin;
    }
    const last = king.body.limbs.length - 1;
    king.body.limbs.forEach((l, i) => {
      const on = i === last || (road!.side ? i < TEETH[this.far - 1] : i < 4 || i - 4 < this.kept);
      if (on && !l.out) [l.out, l.len] = [true, 1];
    });
  }

  /** How many of the things he tried on the way up have stayed on, before this bench. */
  private get kept(): number {
    return this.benches.slice(0, this.far).filter((b) => b.job === "keep").length;
  }

  private work(b: Bench, was: number): void {
    const { king } = this.g;
    king.face.lookX += (b.way * 0.9 - king.face.lookX) * 0.3;
    king.face.lookY += (0.5 - king.face.lookY) * 0.3;
    if (b.job === "try" || b.job === "keep") this.fit(b, was);
    else {
      this.grind(b);
      if (b.job === "test") this.test(b, was);
    }
  }

  // --- on the way up -------------------------------------------------------------------------------------------

  private fit(b: Bench, was: number): void {
    const { king } = this.g;
    const cycle = b.job === "keep" ? 1e9 : TRY.again;
    const [t0, t1] = [was % cycle, this.t % cycle];
    const now = (s: number) => t0 < s && t1 >= s;
    king.body.spin += wrap(-king.body.spin) * 0.12;
    king.body.spinSpeed = 0;
    const x = b.x - this.g.cam.x;
    const seen = this.seen(b);
    if (now(TRY.slap)) {
      king.body.sizeV += 2.2;
      king.body.stretchAxis = 0;
      if (seen) audio.workshop.slap(x, 0.6);
      if (b.job === "keep") this.keep();
    }
    // Well? He would like to know what you think.
    if (t1 > TRY.slap + 0.2 && t1 < TRY.doubt) this.lookAtYou();
    if (b.job === "keep") {
      if ((now(TRY.doubt) || now(TRY.doubt + 0.5)) && seen) audio.workshop.tape(x);
      if (this.t > TRY.doubt + 1) this.lookAtYou();
      return;
    }
    if (now(TRY.rip) || (t1 < t0 && t0 < TRY.rip)) {
      king.body.sizeV -= 1.4;
      if (seen) audio.workshop.tape(x);
      this.toss(b);
    }
  }

  private lookAtYou(): void {
    const { king, player: p } = this.g;
    const d = Math.hypot(p.x - king.x, p.y - king.y) || 1;
    king.face.lookX += ((p.x - king.x) / d - king.face.lookX) * 0.35;
    king.face.lookY += ((p.y - king.y) / d - king.face.lookY) * 0.35;
  }

  private keep(): void {
    const { limbs } = this.g.king.body;
    const l = limbs.slice(4, -1).find((q) => !q.out);
    if (!l) return;
    l.out = true;
    l.len = 0.8;
    l.v = 6;
  }

  /** Over his shoulder, down the side of the road, where there is nobody. */
  private toss(b: Bench): void {
    const { x, y } = this.fitted(b);
    const out = b.x < 500 ? -1 : 1;
    if (this.rejects.length > 7) this.rejects.shift();
    this.rejects.push({
      what: this.holding,
      x,
      y,
      vx: out * (b.catches ? -40 - Math.random() * 90 : 62 + Math.random() * 30),
      vy: -330,
      a: 0,
      va: out * (3 + Math.random() * 3),
      stop: b.catches ?? Infinity,
      stuck: false,
    });
  }

  /** Where on him the thing he is trying goes. */
  fitted(b: Bench): { x: number; y: number; a: number } {
    const { king: k } = this.g;
    const a = b.way > 0 ? -0.5 : Math.PI + 0.5;
    const d = k.r * 0.86;
    return { x: k.x + Math.cos(a) * d, y: k.y + Math.sin(a) * d, a };
  }

  private fall(dt: number): void {
    const { cam } = this.g;
    for (const q of this.rejects) {
      if (q.stuck) continue;
      q.vy = Math.min(620, q.vy + 900 * dt);
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.a += q.va * dt;
      if (q.y < q.stop) continue;
      // Head first, among the thorns.
      Object.assign(q, { y: q.stop, stuck: true, a: Math.PI / 2 + wrap(q.a) * 0.12 });
    }
    this.rejects = this.rejects.filter((q) => q.y < cam.y + SIZE + 900);
    for (const s of this.sparks) {
      s.vy += 620 * dt;
      s.vx *= 1 - 0.7 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  // --- and across ------------------------------------------------------------------------------------------------

  /** Where he meets the stone. */
  contact(b: Bench): { x: number; y: number } {
    return { x: b.x + b.way * 78, y: b.y + 14 };
  }

  private grind(b: Bench): void {
    const { king, time } = this.g;
    const beat = audio.band.beat ?? Math.floor(time / 0.4);
    const struck = beat !== this.wasBeat;
    this.wasBeat = beat;
    if (struck) this.beats++;
    const fine = Math.min(1, this.far / 6);
    const whirring = b.job === "polish" || b.job === "test" || b.job === "fling";
    if (whirring) {
      king.body.spinSpeed += (9 - king.body.spinSpeed) * 0.03;
    } else {
      king.body.spinSpeed = 0;
      king.body.spin += wrap(this.toSpin - king.body.spin) * 0.24;
    }
    if (b.job === "test") return;
    if (!struck) {
      if (this.heat > 0.3) this.spray(b, whirring ? 1 : 2, fine);
      return;
    }
    if (b.job === "cut") this.tooth(b);
    else if (b.job === "peel") this.peel(b);
    this.heat = 1;
    king.body.sizeV += 0.5;
    this.spray(b, 9, fine);
    if (this.seen(b)) audio.workshop.sharpen(b.x - this.g.cam.x, fine);
  }

  /** The next one round to the stone, and it comes away a tooth. */
  private tooth(b: Bench): void {
    const { king } = this.g;
    const due = king.body.limbs.findIndex((l) => !l.out);
    const i = due >= 0 && due < TEETH[this.at] ? due : this.beats % (king.body.limbs.length - 1);
    this.toSpin = king.body.spin + wrap((b.way > 0 ? 0 : Math.PI) - king.body.limbAngle(i));
    const l = king.body.limbs[i];
    if (!l.out) {
      l.out = true;
      l.v = 9;
    }
  }

  /** Round by a corner; and every other time, a strip of it curls up and drops off. */
  private peel(b: Bench): void {
    const { king, fx, cam } = this.g;
    this.toSpin = king.body.spin + Math.PI / 4;
    if (this.beats % 3) return;
    const { x, y } = this.contact(b);
    fx.scrap(x, y, Math.PI / 2 - b.way * 0.6, 220, 26, TIN);
    fx.scrap(x, y, Math.PI / 2 - b.way * 0.2, 160, 16, TIN);
    if (this.seen(b)) audio.workshop.dropTin(b.x - cam.x);
  }

  /** Long arcs, off the top of the stone and away down the road. */
  private spray(b: Bench, n: number, fine: number): void {
    const { x, y } = this.contact(b);
    for (let i = 0; i < n && this.sparks.length < MOST_SPARKS; i++) {
      const a = -0.95 + Math.random() * 0.75;
      const v = 260 + Math.random() * 420;
      this.sparks.push({ x, y, vx: b.way * Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * (0.35 + 0.3 * fine) });
    }
  }

  /** Back, and through it, and he doesn't look round. */
  private test(b: Bench, was: number): void {
    const { king, fx, cam } = this.g;
    const at = (s: number) => was < s && this.t >= s;
    king.body.spinSpeed += (15 - king.body.spinSpeed) * 0.05;
    if (this.t > 0.7 && this.t < 1.15) king.toX = b.x + 34;
    if (this.t >= 1.15 && this.t < 1.6) king.toX = b.x + b.way * 130;
    if (!at(1.42)) return;
    this.parted = 0.001;
    this.heat = 1;
    const { x, y } = picture(b);
    for (let i = 0; i < 9; i++) fx.scrap(x, y, Math.random() * TAU, 260, 10, CARD);
    audio.workshop.cut(b.x - cam.x);
  }

  private seen(b: Bench): boolean {
    const { cam } = this.g;
    return b.x > cam.x - 40 && b.x < cam.x + SIZE + 40 && b.y > cam.y - 60 && b.y < cam.y + SIZE + 60;
  }
}

const TIN = [164, 169, 182] as const;
const CARD = [213, 154, 108] as const;

/** Where the picture stands that he tries himself out on. */
export const picture = (b: Bench): { x: number; y: number } => ({ x: b.x + b.way * 124, y: b.y + 6 });
