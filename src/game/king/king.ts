import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { inBox } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { LANE_W, PHASES, PLAYER, laneX } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { Airs } from "./airs";
import { Body, type Limb } from "./body";
import { CrookedPoint } from "./crooked";
import { Face } from "./face";
import { FORMS } from "./forms";
import { MANNERS, type Manner } from "./manners";
import { Mind } from "./mind";
import { Movement } from "./movement";

/** Seconds, at the most, that somebody he has arrived on top of is given to get off him. */
const MERCY = 0.5;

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

/**
 * The king: where he is, what he is showing you, and what is done to him. His body, face, mind and movement each keep
 * their own state. What he attacks with is in attacks/, and how well he does it, fight by fight, in manners.ts.
 */
export class King {
  x = 500;
  y = -200;
  px = 500;
  py = -200;
  vx = 0;
  vy = 0;
  /** Where he is going, for as long as he is `drifting`, which is whenever no attack is moving him. */
  toX = 500;
  toY = 400;
  drifting = true;
  r = 70;

  readonly body = new Body(this);
  readonly face = new Face(this);
  readonly mind = new Mind(this);
  readonly movement = new Movement(this);
  /** Only for drawing. Nothing in the game may ask. */
  readonly airs = new Airs(this);
  private readonly crooked = new CrookedPoint(this);

  /** On screen at all. */
  here = false;
  /** Can be struck and can hurt. */
  live = false;
  /** Which fight he is dressed for, and which corner of the world that is in: 0, 1 or 2. */
  fight = 0;
  corner = 0;
  /** How quickly he goes about everything. */
  tempo = 1;
  /** Getting over something. Nobody was ever hurt by him then. */
  winded = false;
  /** Seconds left of showing that he was hit. */
  flash = 0;

  // What he is showing you.
  warning: Warning | null = null;
  pipes: Pipe[] = [];
  /** Hanging by a thread, from here. */
  thread: { x: number; y: number } | null = null;
  /** How much of it has gone round him instead: 0 to 1. */
  tangle = 0;
  /** Seconds, at the least, before he will next be showing you something. */
  untilWarning = 0;

  /** On his way to where an attack starts, and seconds left of not hurting anybody because of it. */
  private going = false;
  private spare = 0;

  constructor(readonly g: Game) {}

  /** Dress him for a fight. `ease` is how much slower he goes for somebody who keeps falling. */
  setFight(fight: number, ease: number, grown = true): void {
    const { corner, pace } = FIGHTS[fight];
    // In the same corner of the world he changes in front of you, a point at a time.
    this.body.become(FORMS[fight], grown && this.here && fight === this.fight + 1 && this.corner === corner, grown);
    this.fight = fight;
    this.corner = corner;
    this.r = PHASES[corner].radius;
    this.tempo = pace * ease;
    this.untilWarning = 0;
    this.crooked.clear();
    this.mind.clear();
    this.movement.clear();
    this.face.clear();
    this.airs.clear();
    this.quiet();
  }

  get manner(): Manner {
    return MANNERS[this.fight];
  }

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.px += dx;
    this.toX += dx;
    this.y += dy;
    this.py += dy;
    this.toY += dy;
    this.body.shift(dx, dy);
  }

  /** Put here, standing still. */
  place(x: number, y: number): void {
    this.x = this.px = x;
    this.y = this.py = y;
    this.vx = this.vy = 0;
    this.body.size = 1;
  }

  /** The fight is on. */
  wake(): void {
    this.live = true;
    this.mind.start();
  }

  /** Stop everything he was doing. */
  quiet(): void {
    this.mind.stop();
    this.airs.end();
    this.movement.leave();
    this.warning = null;
    this.pipes.length = 0;
    this.settle();
    for (const s of this.g.shots) if (s.mode === "orbit") s.mode = "home";
  }

  /** Let go of whatever an attack had hold of. */
  settle(): void {
    this.drifting = true;
    this.thread = null;
    this.tangle = 0;
    this.winded = false;
    this.going = false;
    this.spare = 0;
    this.face.look = null;
    this.body.relax();
  }

  /** Moving into place, with nothing amber to say so yet. */
  setOff(): void {
    this.going = true;
    this.spare = MERCY;
  }

  /** There. He means it again, as soon as he isn't on top of anybody, and at the latest when the amber stops moving. */
  arrive(): void {
    this.going = false;
  }

  /** Getting into place, getting away from you, or over something, or with his shield down and not coming at you. You can't hurt yourself on him then. */
  get harmless(): boolean {
    const { shield, solids } = this.g;
    return (
      this.spare > 0 || this.winded || shield.lesson || this.movement.darting || solids.hypercube.on || (shield.exposed && this.drifting)
    );
  }

  private get onPlayer(): boolean {
    const { x, y } = this.g.player;
    const h = PLAYER.hurtHalf;
    return inBox(this.x, this.y, this.r * 0.74, { x0: x - h, x1: x + h, y0: y - h, y1: y + h });
  }

  /** Is a sounding pipe over this stretch of x? */
  pipeHits(x0: number, x1: number): boolean {
    return this.pipes.some(
      ({ lane, t, warn, fire }) => t >= warn && t <= warn + fire * 0.8 && x1 > laneX(lane) + 10 && x0 < laneX(lane) + LANE_W - 10
    );
  }

  // --- what is done to him ----------------------------------------------------------------------------------

  /** Hit, from this way. Not `felt` is off his shield: it moves him, and that is all. */
  struck(dx: number, dy: number, damage: number, felt = true): void {
    if (felt) {
      this.flash = 0.07;
      this.face.wince(0.16);
    }
    this.body.struck(dx, dy, damage);
    if (!this.drifting) return;
    this.vx += dx * 90 * this.manner.flinch;
    this.vy += dy * 90 * this.manner.flinch;
  }

  /** Whatever he was doing, he isn't any more. Hit by one of his own points, or with his shield gone. */
  stagger(s = 1.3): void {
    if (!this.live) return;
    this.quiet();
    this.face.dizzy = s;
    this.body.spinSpeed = 7;
    this.movement.forget();
    this.mind.interrupt(this.reel(s));
  }

  private *reel(s: number): Script {
    const { body, manner } = this;
    // Low enough to get at. If he was going round, he drops to the far end of it, and hangs there.
    if (!this.g.shield.exposed || !this.movement.circle(true)) this.toY = manner.sags ? 795 : Math.min(620, Math.max(this.toY, 480));
    if (manner.sags) body.sag();
    // Seeing stars, he is no danger to anybody.
    this.setOff();
    if (this.g.shield.exposed) this.airs.begin(s, true);
    for (let t = 0; t < s; t += DT) {
      body.spinSpeed *= 0.965;
      yield;
    }
    this.arrive();
  }

  /** A whole section of him gone, from this side. As big as he can be, and then he isn't there to be hit. */
  roar(from: number): void {
    const { body } = this;
    this.quiet();
    this.movement.stop();
    this.face.rage(0.5);
    body.tearOpen();
    const torn: Limb | undefined = body.limbs[body.limbToward(from)];
    if (torn) torn.slack = 1;
    body.size = 1.2;
    this.flash = 0.12;
    this.mind.interrupt(this.swell(torn));
  }

  private *swell(torn: Limb | undefined): Script {
    const { body, movement, g } = this;
    this.drifting = false;
    this.vx = this.vy = 0;
    body.sizeTo = body.limbsTo = 1.5;
    body.spinSpeed = -3 * Math.sign(body.spinSpeed);
    yield* wait(0.17);
    // In behind it as it shuts.
    body.sizeTo = 0.7;
    body.limbsTo = 0.5;
    body.spinSpeed *= -5;
    yield* wait(0.27);
    // And that goes back where it was, and he would rather you hadn't seen.
    if (torn) {
      torn.slack = 0;
      torn.v = 13;
      audio.bells.clonk(this.x);
    }
    body.flare();
    this.settle();
    // Up out of the way, to be furious in private.
    const { spots } = movement;
    if (!movement.circle()) [this.toX, this.toY] = spots[Math.floor(g.dice.roll() * spots.length)];
    // It hurt, and it shows.
    this.face.dizzy = 1;
    // Not in the first fight, where bells ring quickly and he has little enough time to do anything.
    yield* wait(this.fight ? 1.9 : 1.3);
  }

  /** He pulls himself in, and his shield closes round him. */
  guard(): void {
    if (!this.live) return;
    this.quiet();
    this.face.dizzy = 0;
    this.mind.interrupt(this.close());
  }

  private *close(): Script {
    const { body } = this;
    body.sizeTo = 0.72;
    body.limbsTo = 0.5;
    body.spinSpeed = 6 * Math.sign(body.spinSpeed);
    yield* wait(0.34);
    body.flare();
    this.settle();
    yield* wait(0.25);
  }

  /** The last blow. He only stops. */
  stop(): void {
    this.quiet();
    this.vx *= 0.1;
    this.vy *= 0.1;
    this.body.spinSpeed *= 0.12;
    this.face.awe = 1.2;
    [this.toX, this.toY] = [this.x, this.y];
  }

  // --- every tick -------------------------------------------------------------------------------------------

  update(dt: number): void {
    this.px = this.x;
    this.py = this.y;
    if (!this.here) return;
    this.flash = Math.max(0, this.flash - dt);
    this.face.wearOff(dt);
    this.mind.update();
    if (this.spare > 0 && !this.going) this.spare = this.warning?.locked || !this.onPlayer ? 0 : this.spare - dt;
    this.untilWarning = Math.max(0, this.untilWarning - dt);
    this.crooked.update(dt);
    this.movement.update(dt);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.body.update(dt);
    this.face.update(dt);
    this.airs.update(dt);
    if (!this.pipes.length) return;
    for (const p of this.pipes) p.t += dt;
    this.pipes = this.pipes.filter((p) => p.t < p.warn + p.fire + 0.16);
  }
}
