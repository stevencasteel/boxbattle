import { Dice } from "@/engine/dice";
import { TAU, turnTo } from "@/engine/math";
import type { Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { SIZE } from "@/game/tuning";
import type { At } from "@/game/world/wards";
import { Pose, toward } from "./acting";
import { BENCHES, TEETH, TRIES, picture, type Bench, type Oddment } from "./benches";
import { cutPicture, roundFor, sharpen } from "./grinding";
import { ASIDES, Notice } from "./noticing";
import { carry, tryOn, type Held, type Parting } from "./trying";

/**
 * Where he goes between fights. All along the road there are cradles on ropes, a good way back from anything
 * you can touch, and he is always at the next one, making himself up into something. Going up he tries things
 * on. Going right he has got hold of a grindstone. You never catch him, and nothing in here can touch you.
 *
 * What there is at each is in benches.ts, what goes through his mind there in trying.ts and grinding.ts, what he makes of
 * you in noticing.ts, and what it all looks like in art/king/workshop.ts. This is the work itself, and his hands.
 */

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

/** The colours of what comes off on the stone, and off the picture. */
const TIN = [164, 169, 182] as const;
const CARD = [213, 154, 108] as const;
const MOST_SPARKS = 90;
/** He is a good way back. */
const SMALL = 0.84;

export class Workshop {
  /** Which bench he is at, and how long you have been able to see him there. */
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
  /** Beats of the band, since he got hold of a stone. */
  beats = 0;
  private wasBeat = 0;

  /** How he is standing, and what he has in his hands. */
  readonly pose: Pose;
  held: Held | null = null;
  /** Once he has tried himself out on something he has no reason to stay. */
  finished = false;
  /** He has touched the stone, and lived. */
  bold = false;
  /** The tooth he did last. */
  edge = 0;
  /** Up against the stone; and, for a wheel, how fast he is going round. */
  private pressing = false;
  private whirling = 0;
  private toSpin = 0;
  /** How many he has tried on, and what he has kept, which won't be the same thing twice. */
  private tried = 0;
  /** What he is going through, a tick at a time, and anything that has broken in on it. */
  private act: Script | null = null;
  private aside: Script | null = null;
  private readonly notice: Notice;
  /** Which of several things he feels like doing. Nothing hangs on it, and nobody else throws these. */
  private readonly dice = new Dice(5);
  /** Seconds since he set off for this one. */
  private going = 0;

  constructor(readonly g: Game) {
    this.pose = new Pose(g.king);
    this.notice = new Notice(this);
  }

  get benches(): readonly Bench[] {
    return BENCHES[this.g.road?.side ?? 3];
  }

  get bench(): Bench | undefined {
    return this.benches[this.at];
  }

  /** Which side of him his tools are. */
  get way(): number {
    return this.bench?.way ?? 1;
  }

  /** How sure of himself he is, 0 to 1. It goes up all along the way. */
  get nerve(): number {
    const along = Math.max(0, this.at) / Math.max(1, this.benches.length - 1);
    return this.g.road?.side ? 0.55 + 0.45 * along : 0.4 * along;
  }

  clear(): void {
    if (this.at >= 0) {
      this.letGo();
      this.laugh(0);
    }
    this.at = -1;
    this.t = this.far = this.heat = this.turnV = this.parted = this.tried = this.edge = this.whirling = 0;
    this.rejects.length = this.sparks.length = 0;
    this.held = this.act = this.aside = null;
    this.finished = this.bold = this.pressing = false;
    this.pose.rest();
    this.notice.clear();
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
    const { king } = this.g;
    if (!bench || (!this.t && !this.arrived(bench))) {
      this.goOn(dt);
      return;
    }
    // He doesn't begin until there is somebody to see it.
    if (!this.t && !this.seen(bench)) return;
    this.t += dt;
    this.work(bench);
    this.pose.apply(bench.way, this.pressing || this.whirling > 0, SMALL);
    king.toX = bench.x + bench.way * this.pose.x;
    king.toY = bench.y + this.pose.y;
    if (this.held) carry(this.held, this.pose.lean, king.r, dt);
  }

  /** On to the next, if you have nearly got to this one. */
  private walk(): void {
    const { king, road, player: p } = this.g;
    const { dx, dy, long } = road!.plan;
    const near = (b: Bench) => (b.x - p.x) * dx + (b.y - p.y) * dy < 60 || Math.hypot(b.x - p.x, b.y - p.y) < 230;
    let at = this.benches.findIndex((b) => !near(b));
    if (at < 0) at = this.benches.length;
    if (this.finished && at <= this.at) at = this.at + 1;
    if (at < this.at && this.benches[at + 1]?.job === "fling") at = this.at;
    if (at !== this.at) this.leave(at);
    const b = this.bench ?? { x: 500 + dx * (long - (dx ? 0 : 340)), y: dy ? 380 + dy * long : 420 };
    king.toX = b.x;
    king.toY = b.y;
    king.body.sizeTo = SMALL;
  }

  /** You nearly had him. Whatever he was holding, he isn't. */
  private leave(at: number): void {
    const { king } = this.g;
    if (this.held) this.part("over");
    if (this.t) this.pose.start(0, 0, -2.6);
    this.at = at;
    this.t = this.going = 0;
    this.finished = this.pressing = false;
    this.whirling = 0;
    this.act = null;
    this.pose.rest();
    this.notice.settle();
    this.dice.reseed(Math.floor(this.g.time * 60) + at);
    this.letGo();
    king.body.spinSpeed = 0;
    this.far = Math.max(this.far, Math.min(at, this.benches.length - 1));
    this.dress();
  }

  /** He is his own again. */
  private letGo(): void {
    const { body, face } = this.g.king;
    body.steer = body.stretchTo = face.look = null;
    body.limbsTo = 1;
  }

  /** On his way. He looks where he is going, and then, once, at you. */
  private goOn(dt: number): void {
    this.going += dt;
    if (this.aside) {
      if (this.aside.next().done) this.aside = null;
    } else if (this.going > 0.4 && this.going < 1) this.pose.look(this.nerve < 0.5 ? "careful" : "smug");
    else this.pose.look("easy", this.onward);
    this.pose.wear();
  }

  private arrived(b: Bench): boolean {
    const { king } = this.g;
    return Math.hypot(king.x - b.x, king.y - b.y) <= 60;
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

  private work(b: Bench): void {
    if (!this.act) this.act = this.begin(b);
    const { king } = this.g;
    const prompt = this.notice.update(DT);
    // One thing at a time. He never lets anything get in the way of cutting himself in half.
    if (prompt && !this.aside && b.job !== "test") this.aside = this.break(ASIDES[prompt](this));
    if (this.aside) {
      if (this.aside.next().done) this.aside = null;
    } else this.act.next();
    if (this.road?.side) this.grind(b);
    if (this.whirling) king.body.spinSpeed += (this.whirling - king.body.spinSpeed) * 0.05;
    else king.body.spinSpeed = 0;
  }

  private get road() {
    return this.g.road;
  }

  private begin(b: Bench): Script {
    const { side } = this.road!;
    if (b.job === "test") return cutPicture(this, b);
    if (side) return sharpen(this, this.at);
    return tryOn(this, this.at, b.job === "keep", b.job === "keep" && !this.spare);
  }

  /** Stop, do this, and go back to exactly what he was at. */
  private *break(first: Script): Script {
    const back = this.pose.save();
    const { pressing, whirling, at } = this;
    this.pose.rest();
    this.press(false);
    // Clear of the stone, whichever way round he had got to.
    if (this.road?.side) [this.pose.x, this.pose.round] = [-10, this.g.king.body.spin];
    yield* first;
    // He has gone on to the next one since.
    if (this.at !== at) {
      this.pose.rest();
      return;
    }
    back();
    this.pressing = pressing;
    this.whirling = whirling;
  }

  // --- what he can see, from where he is -----------------------------------------------------------------------------

  /** The way to a place, and how far, by him. */
  from({ x, y }: { x: number; y: number }): At {
    const { king } = this.g;
    return toward(x - king.x, y - king.y);
  }

  /** Whatever is in his hands, or has just left them. */
  readonly atHeld = (): At => {
    const { held: h, way } = this;
    if (h) return toward(h.x * way, h.y);
    const q = this.rejects[this.rejects.length - 1];
    return q ? this.from(q) : [way, 0.4];
  };
  readonly atPile = (): At => toward(this.way, 0.6);
  readonly atStone = (): At => (this.bench ? this.from(this.contact(this.bench)) : [0, 0]);
  readonly atEdge = (): At => this.along(this.edge);
  /** The one he has just kept. */
  readonly atNew = (): At => this.along(this.newest);
  readonly onward = (): At => {
    const { dx, dy } = this.g.road!.plan;
    return [dx, dy];
  };

  private along(i: number): At {
    const a = this.g.king.body.limbAngle(i);
    return [Math.cos(a), Math.sin(a)];
  }

  /** Which of his teeth he has cut so far. */
  get teeth(): number[] {
    const { limbs } = this.g.king.body;
    return limbs.flatMap((l, i) => (l.out && i < limbs.length - 1 ? [i] : []));
  }

  private get newest(): number {
    return this.teeth[this.teeth.length - 1] ?? 0;
  }

  // --- what he can do about it ---------------------------------------------------------------------------------------

  whim(): number {
    return this.dice.roll();
  }

  /** A sound, if you are there to hear it. */
  say(sound: (x: number) => void): void {
    const b = this.bench;
    if (b && this.seen(b)) sound(b.x - this.g.cam.x);
  }

  /** All shoulders. */
  laugh(s: number): void {
    this.g.king.face.gloat = s;
  }

  /** The next of the things he has to try. */
  next(): Oddment {
    return TRIES[(this.at * 2 + this.tried++) % TRIES.length];
  }

  /** A flick at one of his points. The new one, unless you say. */
  prod(i = this.newest): void {
    const l = this.g.king.body.limbs[i];
    if (l) l.bv += 9;
  }

  /** Is there anything still to go on him? */
  private get spare(): boolean {
    return this.g.king.body.limbs.slice(4, -1).some((l) => !l.out);
  }

  /** This one can stay. */
  keep(): void {
    const l = this.g.king.body.limbs.slice(4, -1).find((q) => !q.out);
    this.held = null;
    if (!l) return;
    l.out = true;
    l.len = 0.8;
    l.v = 6;
  }

  /** And this one can't. All of them end up down the side of the road, where there is nobody. */
  part(how: Parting): void {
    const { held: h, bench: b, way } = this;
    const { king } = this.g;
    this.held = null;
    if (!h) return;
    const out = king.x < 500 ? -1 : 1;
    const [vx, vy] = {
      over: [b?.catches ? 40 + Math.random() * 90 : 62 + Math.random() * 30, -330],
      hurled: [250 + Math.random() * 60, -430],
      dropped: [b?.catches ? 30 : 46, -60],
    }[how];
    if (this.rejects.length > 7) this.rejects.shift();
    this.rejects.push({
      what: h.what,
      x: king.x + way * h.x,
      y: king.y + h.y,
      // From the far side of him it has farther to go.
      vx: out * (vx + (how === "dropped" ? 0 : Math.max(0, h.x - 50) * 1.4)),
      vy,
      a: way > 0 ? h.a : Math.PI - h.a,
      va: out * { over: 3 + Math.random() * 3, hurled: 11, dropped: 1.3 }[how],
      stop: b?.catches ?? Infinity,
      stuck: false,
    });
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
      Object.assign(q, { y: q.stop, stuck: true, a: Math.PI / 2 + turnTo(0, q.a) * 0.12 });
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

  // --- at the stone --------------------------------------------------------------------------------------------------

  /** Where he meets the stone. */
  contact(b: Bench): { x: number; y: number } {
    return { x: b.x + b.way * 78, y: b.y + 14 };
  }

  /** On to the stone, or off it. */
  press(on: boolean): void {
    if (on && !this.pressing) this.toSpin = this.g.king.body.spin;
    if (!on && this.pressing) this.pose.round = this.g.king.body.spin;
    this.pressing = on;
    const { job } = this.bench ?? {};
    this.whirling = on && (job === "polish" || job === "fling") ? 9 : 0;
  }

  /** Round and round, this fast, with no stone. */
  whirl(speed: number): void {
    this.whirling = speed;
  }

  /** Once round, for show. */
  twirl(): void {
    this.g.king.body.spin -= this.way * TAU * 0.6;
  }

  /** The way round he has to be to have point `i` pointing `a`. */
  showing(i: number, a: number): number {
    const { body } = this.g.king;
    return roundFor(body.spin, body.limbAngle(i), a, this.way);
  }

  /** Only just touching it. */
  touch(n = 5): void {
    const { bench: b } = this;
    if (!b) return;
    this.heat = 0.8;
    this.spray(b, n, 0);
    this.say((x) => audio.workshop.sharpen(x, 0));
  }

  /** Dust, off the end of the tooth he has just done. */
  puff(): void {
    const { king, fx } = this.g;
    const [c, s] = this.along(this.edge);
    const d = king.r * 1.1;
    fx.burst(king.x + c * d, king.y + s * d, 9, TIN, 150, Math.atan2(s - 0.3, c), 0.5, 260);
  }

  private grind(b: Bench): void {
    const { king, time } = this.g;
    const beat = audio.band.beat ?? Math.floor(time / 0.4);
    const struck = beat !== this.wasBeat;
    this.wasBeat = beat;
    if (struck) this.beats++;
    if (!this.pressing) return;
    const fine = Math.min(1, this.far / 6);
    const whirring = this.whirling > 0;
    if (!whirring) king.body.spin += turnTo(king.body.spin, this.toSpin + this.pose.lean * b.way * 0.4) * 0.24;
    if (!struck) {
      if (this.heat > 0.3) this.spray(b, whirring ? 1 : 2, fine);
      return;
    }
    if (b.job === "cut") this.tooth();
    else if (b.job === "peel") this.peel(b);
    this.heat = 1;
    king.body.sizeV += 0.5;
    this.spray(b, 9, fine);
    this.say((x) => audio.workshop.sharpen(x, fine));
  }

  /** The next one round to the stone, and it comes away a tooth. */
  private tooth(): void {
    const { king } = this.g;
    const due = king.body.limbs.findIndex((l) => !l.out);
    const done = this.teeth;
    const i = due >= 0 && due < TEETH[this.at] ? due : done[this.beats % done.length];
    this.edge = i;
    this.toSpin = this.showing(i, 0);
    const l = king.body.limbs[i];
    if (!l.out) {
      l.out = true;
      l.v = 9;
    }
  }

  /** Round by a corner; and every other time, a strip of it curls up and drops off. */
  private peel(b: Bench): void {
    const { king, fx } = this.g;
    this.toSpin = king.body.spin + Math.PI / 4;
    this.edge = (this.edge + 1) % 4;
    if (this.beats % 3) return;
    const { x, y } = this.contact(b);
    fx.scrap(x, y, Math.PI / 2 - b.way * 0.6, 220, 26, TIN);
    fx.scrap(x, y, Math.PI / 2 - b.way * 0.2, 160, 16, TIN);
    this.say(audio.workshop.dropTin);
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

  /** Through the picture. */
  slice(b: Bench): void {
    this.parted = 0.001;
    this.heat = 1;
    const { x, y } = picture(b);
    for (let i = 0; i < 9; i++) this.g.fx.scrap(x, y, Math.random() * TAU, 260, 10, CARD);
    this.say(audio.workshop.cut);
  }

  private seen(b: Bench): boolean {
    const { cam } = this.g;
    return b.x > cam.x - 40 && b.x < cam.x + SIZE + 40 && b.y > cam.y - 60 && b.y < cam.y + SIZE + 60;
  }
}
