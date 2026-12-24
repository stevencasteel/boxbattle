import { clamp } from "@/engine/math";
import { Rope } from "@/engine/rope";
import { DT } from "@/engine/time";
import type { RGB } from "@/game/palette";
import { FORMS, LATE, type Form } from "./forms";
import type { King } from "./king";

/**
 * The king's body: his points, how he turns, and how he squashes and stretches. All of it is on springs, so
 * everything he does carries through. What he looks like is worked out from this in art/king.
 */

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
  /** Held out past the others, ready to be thrown: that much longer again. */
  cock: number;
}

/** A scrap of something that has come loose, on the end of a thread, and where on him it is caught. */
export interface Scrap {
  strand: Rope;
  /** Round him, and out from the middle as a share of his radius. */
  a: number;
  d: number;
}

/** Turning no more than he does when he isn't doing anything. */
export const IDLE = 0.35;
/** A box somebody else put together: never quite upright. */
const CROOKED = -0.075;
/** Seconds between one of his points changing into the next thing and the one after it, before the first, and to move across. */
const CHANGE = { gap: 0.036, wait: 0.05, move: 0.3 };

export class Body {
  limbs: Limb[] = [];
  /** More of these every time he is mended. */
  scraps: Scrap[] = [];
  /** What he is made into; and what he was made into before that, while he is still changing. */
  form: Form = FORMS[0];
  formerly: Form = FORMS[0];
  /** Seconds since he began to be this. */
  private formAge = 9;

  /** Which way round he is. */
  spin = 0;
  /** How fast what he is doing would turn him. How much of that he does is up to how he is made: see `turn`. */
  spinSpeed = IDLE;
  /** Exactly how fast he turns, when it matters which way up he ends; null leaves it to how he is made. */
  steer: number | null = null;
  /** How fast he is really turning. */
  private turning = 0;
  /** How far he has walked, corner to corner; and whether his heavy side has gone down since it was last up. */
  private stride = 0;
  private flopped = false;

  /** How big he is, 1 being as he should; how fast that is changing; and what it is on its way to. */
  size = 1;
  sizeV = 0;
  sizeTo = 1;
  /** How much longer he is than he should be along `stretchAxis`. Less than nothing is squashed. */
  stretch = 0;
  private stretchV = 0;
  stretchAxis = 0;
  /** What his stretch is held at; null lets speed decide. */
  stretchTo: number | null = null;
  /** How long all of his points are trying to be. */
  limbsTo = 1;
  /** How far he has come apart in the middle, and how fast. What is in there is not for looking at. */
  gape = 0;
  private gapeV = 0;

  /** Which of his points there is most of. It goes first when he falls over. */
  readonly heavyLimb = 4;

  constructor(private readonly k: King) {}

  /**
   * Make him into this. In front of you (`inTurn`) it goes a point at a time. `grown` is whether he has all of
   * his points yet.
   */
  become(form: Form, inTurn: boolean, grown: boolean): void {
    const { x, y, g } = this.k;
    this.formerly = inTurn ? this.form : form;
    this.form = form;
    this.formAge = inTurn ? 0 : 9;
    this.spin = Math.atan2(Math.sin(this.spin), Math.cos(this.spin));
    // A whole new sheet comes through from behind the old one, corner first.
    this.limbs = form.limbs.map((l) => ({
      len: grown && !(inTurn && l.sheet) ? 1 : 0,
      v: 0,
      bend: 0,
      bv: 0,
      out: grown,
      away: false,
      slack: 0,
      cock: 0,
    }));
    this.scraps = Array.from({ length: 2 + Math.min(4, g.companions.n) }, (_, j) => ({
      strand: new Rope(x, y, 4 + (j % 2) * 2, 9, 0.965),
      a: j * 2.4 + 0.5,
      d: 0.74 + (j % 3) * 0.09,
    }));
  }

  shift(dx: number, dy: number): void {
    for (const b of this.scraps) b.strand.shift(dx, dy);
  }

  /** Hold nothing in particular. */
  relax(): void {
    this.steer = null;
    this.sizeTo = this.limbsTo = 1;
    this.stretchTo = null;
    this.cock();
    this.spinSpeed = IDLE * (this.spinSpeed < 0 ? -1 : 1);
  }

  /** Put these points out ahead of the rest, this far; and no others. With nothing said, none of them. */
  cock(which?: ReadonlySet<number>, much = 0): void {
    this.limbs.forEach((l, i) => (l.cock = which?.has(i) ? much : 0));
  }

  // --- which way round he is -------------------------------------------------------------------------------

  /** Which way out from him point `i` is. */
  limbAngle(i: number): number {
    const to = this.form.limbs[i].a;
    if (this.formAge >= CHANGE.move) return this.spin + to;
    const from = this.formerly.limbs[i].a;
    const over = Math.atan2(Math.sin(from - to), Math.cos(from - to));
    return this.spin + to + over * (1 - clamp(this.formAge / CHANGE.move, 0, 1)) ** 2;
  }

  /** Has this point changed into the next thing yet? */
  limbChanged(i: number): boolean {
    return this.formAge >= CHANGE.wait + i * CHANGE.gap;
  }

  /** The point that is nearest this way and still attached, or -1. */
  limbToward(a: number, taken?: ReadonlySet<number>): number {
    let best = -1;
    let near = 9;
    this.limbs.forEach((l, i) => {
      const off = this.limbAngle(i) - a;
      const d = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
      // Never the crooked one, which is the last. He couldn't say why.
      if (!l.away && !taken?.has(i) && i < this.limbs.length - 1 && d < near) [near, best] = [d, i];
    });
    return best;
  }

  /** The way round nearest to `near` that has him flat on one side. */
  flatAngle(near = this.spin): number {
    const side = Math.PI / 2;
    return Math.round(near / side) * side;
  }

  /** Turn so as to be that way round in `s` seconds. */
  turnTo(to: number, s: number): void {
    this.steer = (to - this.spin) / Math.max(s, DT);
  }

  /** Settle on whichever side is nearest the ground. */
  settleFlat(grip = 14): void {
    this.steer = (this.flatAngle() - this.spin) * grip;
  }

  // --- what happens to it ----------------------------------------------------------------------------------

  /** Hit, from this way. The near points crumple; the far ones are thrown out by it. */
  struck(dx: number, dy: number, damage: number): void {
    this.sizeV -= 1.2 + damage * 0.2;
    if (dx || dy) {
      this.stretchAxis = Math.atan2(dy, dx);
      this.stretchV -= 3.4 + damage * 0.5;
    }
    this.limbs.forEach((l, i) => {
      const a = this.limbAngle(i);
      const d = Math.cos(a) * -dx + Math.sin(a) * -dy;
      l.v += d > 0 ? -d * 9 : -d * 4;
      l.bv += (Math.cos(a) * dy - Math.sin(a) * dx) * 5;
    });
  }

  /** All the air has gone out of him. */
  sag(): void {
    this.stretchAxis = Math.PI / 2;
    this.stretchTo = -0.2;
    this.limbsTo = 0.82;
  }

  /** Every point out, and caught again. */
  flare(): void {
    for (const l of this.limbs) l.v += 6;
    this.sizeV += 3;
  }

  /** He comes open down the middle, and shuts. */
  tearOpen(): void {
    this.gapeV = 16;
  }

  /** This point isn't on him any more. */
  detach(i: number): void {
    this.limbs[i].away = true;
    this.limbs[i].len = 0;
  }

  /** A thrown point has come home. */
  catchLimb(i: number, hard: boolean): void {
    const l = this.limbs[i];
    if (!l) return;
    l.away = false;
    l.len = 0.1;
    l.v = hard ? 14 : 8;
  }

  /** All of them, at once. */
  recallLimbs(): void {
    for (const l of this.limbs) l.away = false;
  }

  /** One point falls off him for good. Returns where it was. */
  loseLimb(i: number): { x: number; y: number; a: number } {
    const { x, y, r, face } = this.k;
    const a = this.limbAngle(i);
    this.detach(i);
    this.sizeV -= 2.4;
    this.stretchAxis = a;
    this.stretchV += 2.2;
    face.wince(0.12);
    const { root, reach } = this.form.limbs[i];
    const d = (r * (root + reach)) / 2;
    return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, a };
  }

  /** Something off him, for scattering about. */
  scrapColor(i = Math.floor(Math.random() * 9)): RGB {
    return this.form.bits[i % this.form.bits.length];
  }

  // --- every tick ------------------------------------------------------------------------------------------

  update(dt: number): void {
    const { vx, vy, face } = this.k;
    this.gapeV += (-150 * this.gape - 12 * this.gapeV) * dt;
    this.gape = clamp(this.gape + this.gapeV * dt, 0, 1);
    this.turn(dt);
    this.change(dt);
    this.sizeV += ((this.sizeTo - this.size) * 260 - this.sizeV * 15) * dt;
    this.size += this.sizeV * dt;
    const v = Math.hypot(vx, vy);
    let to = this.stretchTo;
    if (to === null) {
      to = Math.min(0.34, v / 4000);
      if (v > 160) this.stretchAxis = Math.atan2(vy, vx);
    }
    // Laughing is all shoulders.
    if (face.gloat > 0) {
      this.stretchAxis = Math.PI / 2;
      to = Math.sin(face.gloat * 26) * 0.09 * Math.min(1, face.gloat);
    }
    this.stretchV += ((to - this.stretch) * 330 - this.stretchV * 15) * dt;
    this.stretch = clamp(this.stretch + this.stretchV * dt, -0.5, 0.6);
    this.trail(dt);
    this.limbs.forEach((l, i) => this.spring(l, i, dt));
  }

  private trail(dt: number): void {
    const { x: cx, y: cy, r, g } = this.k;
    for (const { a, d, strand: q } of this.scraps) {
      const x = cx + Math.cos(a + this.spin) * r * d * this.size;
      const y = cy + Math.sin(a + this.spin) * r * d * this.size;
      // Put somewhere else altogether, they had better come too.
      if (Math.hypot(x - q.x[0], y - q.y[0]) > 150) q.shift(x - q.x[0], y - q.y[0]);
      q.step(x, y, dt, g.wind, 1100);
    }
  }

  private spring(l: Limb, i: number, dt: number): void {
    const { vx, vy, g } = this.k;
    const last = i === this.limbs.length - 1;
    const a = this.limbAngle(i);
    const { pull, damp, drag: loose } = last ? LATE : this.form.fixing;
    // Drag: a point trails behind whichever way he is going, and behind his turning.
    const across = -Math.sin(a) * vx + Math.cos(a) * vy;
    let drag = clamp((-across * 0.0007 - this.turning * 0.025) * loose, -0.5, 0.5);
    // Hanging off, it hangs down.
    if (l.slack) drag = 1.05 * l.slack * Math.sign(Math.cos(a) || 1);
    l.bv += ((drag - l.bend) * pull - l.bv * (l.slack ? 5 : damp)) * dt;
    l.bend += l.bv * dt;
    const breath = Math.sin(g.time * 2.3 + i * 1.7) * 0.03;
    const len = l.out && !l.away ? this.limbsTo + l.cock + breath : 0;
    l.v += ((len - l.len) * (last ? 130 : 300) - l.v * (last ? 8 : 12)) * dt;
    l.len = Math.max(-0.1, l.len + l.v * dt);
  }

  /** How he gets himself round, which is the first thing you would know him by from a long way off. */
  private turn(dt: number): void {
    if (this.steer !== null) {
      this.turning = this.steer;
      this.spin += this.turning * dt;
      return;
    }
    const { vx, r, g, face } = this.k;
    const { carry, idle } = this.form;
    const way = this.spinSpeed < 0 ? -1 : 1;
    const effort = Math.max(0, Math.abs(this.spinSpeed) - IDLE) * way;
    if (carry === "tip") {
      // Like somebody walking a wardrobe across a room: up on one corner, and down on to the other.
      this.stride += (Math.abs(vx) * dt) / 46;
      const rock = Math.sin(this.stride) * Math.min(0.2, Math.abs(vx) / 1500) + Math.sin(g.time * 1.3) * 0.03;
      const reel = face.dizzy > 0 ? Math.sin(g.time * 8) * 0.26 * Math.min(1, face.dizzy) : 0;
      const to = CROOKED + rock + reel + clamp(effort * 0.05 + vx * 0.00025, -0.5, 0.5);
      this.turning += ((to - this.spin) * 120 - this.turning * 9) * dt;
    } else if (carry === "lop") {
      // His heavy side goes down with a flop, and is a long time coming up.
      const falling = Math.cos(this.spin) * way;
      const before = Math.sin(this.spin);
      this.turning = way * idle * (1 + 1.5 * Math.max(-0.45, falling)) + effort;
      if (!effort && before > 0.96 && !this.flopped) {
        this.sizeV -= 1.5;
        this.flopped = true;
        for (const l of this.limbs) l.bv += way * 2.4;
      }
      if (before < 0) this.flopped = false;
    } else if (carry === "roll") {
      this.turning += (way * idle + (vx / r) * 0.9 * (effort ? 0 : 1) + effort - this.turning) * Math.min(1, 14 * dt);
    } else this.turning = way * idle + effort;
    this.spin += this.turning * dt;
  }

  /** From one form to the next: every point in turn, with a kick. */
  private change(dt: number): void {
    const was = this.formAge;
    this.formAge += dt;
    // All of that is long over.
    if (was > 1) return;
    this.limbs.forEach((l, i) => {
      if (was >= CHANGE.wait + i * CHANGE.gap || !this.limbChanged(i)) return;
      l.v += 8;
      l.bv += 3;
    });
  }
}
