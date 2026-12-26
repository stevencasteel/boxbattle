import type { Dice } from "@/engine/dice";
import type { Script } from "@/engine/script";
import { wait } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { BOUT } from "@/game/tuning";
import type { Room } from "../room";
import type { Side } from "../side";
import type { Bite, Met } from "../things/thing";
import type { Omen } from "./omen";
import { nearest, partIn, type Part } from "./parts";
import type { Figure } from "./poses";

export type BossId = "punch" | "shears" | "compass" | "blot" | "stamp" | "hand";

/** What everybody looks like standing still. The rest of a pose is their own. */
export const FIGURE: Figure = {
  x: 500,
  y: 300,
  face: -1,
  tilt: 0,
  sx: 1,
  sy: 1,
  lookX: 0,
  lookY: 0,
  open: 1,
  hurt: 0,
  wind: 0,
  gone: 0,
  side: "front",
};

/**
 * Somebody to fight. Each is a file of their own that says how they move and what they do, one thing after another, as a
 * script; what they have left, and what losing it does to them, is here. They are drawn from their pose and nothing else.
 *
 * Their rules: one big thing at a time. All of it shown in amber first, on its side of the page. Afterwards a moment when they
 * can be got at. Whatever they do can be got out of the way of by moving, or by going through, and never only by one of them.
 */
export abstract class Boss<P extends Figure = Figure> {
  abstract readonly id: BossId;
  /** As it is put up when they arrive. */
  abstract readonly name: string;
  /** How many sections of it they have, and how much there is in each: a blow from the ground is 1, and from the air 2. */
  abstract readonly bars: number;
  abstract readonly each: number;
  abstract readonly pose: P;

  /** The middle of them, now and a tick ago. */
  x = 500;
  y = 300;
  px = 500;
  py = 300;
  vx = 0;
  vy = 0;

  hp = 1;
  hpMax = 1;
  /** What the bar showed a moment ago. */
  hpWas = 1;
  /** Seconds since they lost a section. */
  snapped = 99;
  /** They can hurt and be hurt. */
  live = false;
  /** On their knees. They hurt nobody. */
  reeling = false;
  omens: Omen[] = [];
  /** How quickly they go about it. Less, for somebody who keeps falling. */
  tempo = 1;
  /** And how quick they are to begin with, beside the others. */
  readonly pace: number = 1;

  private doing: Script | null = null;
  private svx = 0;
  private svy = 0;

  constructor(
    protected readonly g: Game,
    protected readonly room: Room
  ) {}

  /** What of them can be struck, on this side of the page: nothing, if they aren't there. */
  abstract body(side: Side): Part[];
  /** What of them hurts at this moment: the red of them. */
  abstract edges(side: Side): Part[];
  /** Coming in, before the fight: out of sight first, and then in. Whatever it leaves behind is how the fight begins. */
  abstract enter(): Script;
  /** What they do, over and over, for as long as they are let. */
  protected abstract mind(): Script;
  /** Put back to how the fight begins, at once. */
  protected abstract settle(): void;
  /** Every tick, after they have moved: their pose, from where they are. */
  protected abstract hold(dt: number): void;
  /** Beaten. Coming to pieces, or whatever it is they do; `pose.gone` is there for that. */
  *fall(): Script {
    for (let t = 0; t < 1; t += DT / 1.6) {
      this.pose.gone = t;
      yield;
    }
    this.pose.gone = 1;
  }

  /** Where they are to somebody on this side of the page, if that isn't where they are. */
  seenAt?(side: Side): { x: number; y: number };

  /** You have fallen on the thorns about there: see that there is something to come down on. */
  under?(x: number): void;

  /** What comes of having beaten them, if it isn't only their face. */
  after?(): Script;

  protected get dice(): Dice {
    return this.g.dice;
  }

  /** How many sections are gone. */
  get stage(): number {
    return Math.min(this.bars - 1, this.bars - Math.ceil(this.hp / this.each - 1e-6));
  }

  /** From the beginning, with everything they have. `tempo` is how quickly they will go about it. */
  begin(tempo: number): void {
    this.hp = this.hpMax = this.hpWas = this.bars * this.each;
    this.snapped = 99;
    this.tempo = tempo * this.pace;
    this.omens = [];
    this.reeling = false;
    Object.assign(this.pose, { gone: 0, hurt: 0, wind: 0, sx: 1, sy: 1, tilt: 0 });
    this.settle();
    [this.px, this.py] = [this.x, this.y];
    this.hold(0);
  }

  wake(): void {
    this.live = true;
    this.doing = this.mind();
  }

  /** Stop, whatever it was. */
  quiet(): void {
    this.doing = null;
    this.omens = [];
    this.pose.wind = 0;
    this.live = false;
  }

  /** Seconds, at the speed they are going. */
  protected *rest(s: number): Script {
    yield* wait(s / this.tempo);
  }

  /** Show this for `s` seconds, filling up; `each` tick of it, from 0 to 1. It is gone again when it is full. */
  protected *warn(shapes: Omen["shape"][], s: number, side: Omen["side"], each: (u: number) => void = () => {}, front = false): Script {
    const mine = shapes.map((shape): Omen => ({ side, t: 0, shape, over: front }));
    this.omens.push(...mine);
    for (let t = 0; t < 1; t += (DT * this.tempo) / s) {
      for (const o of mine) o.t = t;
      this.pose.wind = t;
      each(t);
      yield;
    }
    this.pose.wind = 0;
    each(1);
    this.omens = this.omens.filter((o) => !mine.includes(o));
  }

  /** Pulled out of shape, to spring back. */
  squash(sx: number, sy: number): void {
    [this.pose.sx, this.pose.sy] = [sx, sy];
    this.svx = this.svy = 0;
  }

  update(dt: number): void {
    [this.px, this.py] = [this.x, this.y];
    this.snapped += dt;
    this.hpWas += (this.hp - this.hpWas) * (1 - Math.exp(-3.2 * dt));
    this.doing?.next();
    const { pose } = this;
    pose.hurt = Math.max(0, pose.hurt - dt / 0.14);
    this.svx += ((1 - pose.sx) * 260 - this.svx * 15) * dt;
    this.svy += ((1 - pose.sy) * 260 - this.svy * 15) * dt;
    pose.sx += this.svx * dt;
    pose.sy += this.svy * dt;
    // They watch you, unless they have something better to do.
    const { player: p } = this.g;
    const d = Math.hypot(p.x - this.x, p.y - this.y) || 1;
    const k = 1 - Math.exp(-9 * dt);
    pose.lookX += ((p.x - this.x) / d - pose.lookX) * k;
    pose.lookY += ((p.y - this.y) / d - pose.lookY) * k;
    this.hold(dt);
    [pose.x, pose.y] = [this.x, this.y];
  }

  touch(b: Box, side: Side): Bite | null {
    if (!this.live || this.reeling) return null;
    const it = this.edges(side).find((p) => partIn(p, b));
    return it ? nearest(it, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2) : null;
  }

  inReach(b: Box, side: Side): boolean {
    return this.live && this.body(side).some((p) => partIn(p, b));
  }

  strike(b: Box, side: Side, _dir?: Dir): Met | null {
    if (!this.live) return null;
    const it = this.body(side).find((p) => partIn(p, b));
    return it ? { ...nearest(it, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2), give: 1, sound: "king" } : null;
  }

  /** Hit this hard, from that way. Returns whether that was the end of a section of them. */
  wound(n: number, ox: number, oy: number): boolean {
    const was = this.stage;
    this.hp = Math.max(0, this.hp - n);
    this.pose.hurt = 1;
    this.svx += Math.abs(ox) * -1.6 + Math.abs(oy) * 1.1;
    this.svy += Math.abs(oy) * -1.6 + Math.abs(ox) * 1.1;
    this.flinch(ox, oy);
    return this.hp <= 0 || this.stage > was;
  }

  /** Moved by it, if they are somebody who would be. */
  protected flinch(_ox: number, _oy: number): void {}

  /** A section of them has gone. They drop whatever they were doing, and for a moment they are only somebody who is hurt. */
  stagger(): void {
    this.snapped = 0;
    this.omens = [];
    this.pose.wind = 0;
    this.doing = this.reel();
  }

  /** Struck in the middle of getting ready, by something that puts them off it. Returns whether it has: they have to have been getting ready. */
  cutShort(s: number): boolean {
    if (!this.live || this.reeling || !this.omens.length) return false;
    this.omens = [];
    this.pose.wind = 0;
    const { doing } = this;
    this.doing = this.reel(s);
    doing?.return?.();
    return true;
  }

  /** Never mind whatever they were doing: this, and then go on. */
  protected instead(s: Script): void {
    this.omens = [];
    this.pose.wind = 0;
    const { doing } = this;
    const then = function* (this: Boss<P>): Script {
      yield* s;
      this.doing = this.mind();
    };
    this.doing = then.call(this);
    // It may have been holding something up.
    doing?.return?.();
  }

  private *reel(s: number = BOUT.reel): Script {
    this.reeling = true;
    yield* this.sag(s);
    this.reeling = false;
    this.doing = this.mind();
  }

  /** How they take it. They have to be able to be got at for as long as it lasts, on both sides of the page. */
  protected *sag(s: number): Script {
    yield* wait(s);
  }
}
