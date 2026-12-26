import { TAU, clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { PLAYER } from "@/game/tuning";
import { Feeling } from "./feeling";
import { Idling } from "./idling";
import type { Player } from "./player";

/**
 * How the player looks: squashed, leaning, bent like the sheet of card it is, and where its eyes are. It follows what
 * the body does. Nothing in here changes where the player is or what it can do.
 */
export class Pose {
  /** How wide and how tall, and how fast that is changing. */
  sx = 1;
  sy = 1;
  private svx = 0;
  private svy = 0;
  lean = 0;
  /** How far the top of it has gone sideways over its feet, and how fast. */
  twist = 0;
  private twistV = 0;
  /** Which way it was facing. */
  private faced = 1;
  /** How far it has come down so far, and seconds left of getting over the last time. */
  private drop = 0;
  private heavy = 0;
  /** How much of a somersault is still to come, in radians, and which way it turns. */
  roll = 0;
  private rollWay = 0;
  /** How far the ends of the sheet trail behind the middle, along and down. */
  curlX = 0;
  curlY = 0;
  private curlVx = 0;
  private curlVy = 0;
  /** How much of its edge can be seen, and on which side. */
  tipX = 0;
  tipY = 0;
  /** One corner that won't stay flat: 0 down, 1 right up. */
  ear = 0;
  private earV = 0;
  /** How far through a step it is, and how high that has lifted it. */
  private stride = 0;
  bob = 0;
  /** The eyes lead every movement; the body catches up. */
  lookX = 0.6;
  lookY = 0;
  /** 0 shut, 1 open, more when frightened. */
  open = 1;
  /** Seconds left of having them screwed up; and of being pleased. */
  wince = 0;
  glad = 0;
  readonly feeling: Feeling;
  /** What it finds to do, if you leave it alone. On top of everything else in here. */
  readonly idling: Idling;
  /** Seconds to the next blink. */
  private blink = 2;
  /** Seconds left of having them shut; and of being astonished. */
  private shut = 0;
  private wide = 0;
  /** Seconds spent doing nothing. */
  private idle = 0;
  /** Looking at something in particular: seconds left of it, and which way that is. */
  private glancing = 0;
  private glanceX = 0;
  private glanceY = 0;

  constructor(
    private readonly g: Game,
    private readonly p: Player
  ) {
    this.feeling = new Feeling(g, p);
    this.idling = new Idling(g, p);
  }

  reset(): void {
    this.squash(1, 1);
    this.lean = this.roll = this.bob = this.turned = 0;
    this.shut = this.idle = this.wide = this.wince = this.glad = 0;
    this.twist = this.twistV = this.drop = this.heavy = 0;
    this.feeling.clear();
    this.idling.clear();
    this.curlX = this.curlY = this.ear = this.earV = this.curlVx = this.curlVy = 0;
  }

  /** Turning over like a card, because you are: 1 is edge on, and 0 is flat again. `turnA` is the way it is going. */
  turned = 0;
  turnA = 0;

  // --- things that happen to it ---------------------------------------------------------------------------

  /** Pulled out of shape, to spring back. */
  squash(sx: number, sy: number): void {
    this.sx = sx;
    this.sy = sy;
    this.svx = this.svy = 0;
  }

  /** Through the page. For as long as the world holds still for it you are only the edge of yourself. */
  turnOver(): void {
    this.turned = 1;
    this.turnA = Math.atan2(this.p.vy, this.p.vx);
  }

  /** Over and over, this way. */
  tumble(way: number, turns = 1): void {
    this.rollWay = way;
    this.roll = -TAU * turns * way;
  }

  /** Look over there. */
  glance(x: number, y: number): void {
    const d = Math.hypot(x, y) || 1;
    this.glancing = 0.7;
    [this.glanceX, this.glanceY] = [x / d, y / d];
  }

  startle(): void {
    this.wide = 0.5;
  }

  /** That went well. */
  cheer(): void {
    this.glad = 0.55;
  }

  hurt(): void {
    this.glad = 0;
    this.squash(1.4, 0.62);
    this.wince = 0.34;
    this.shut = 0.45;
    this.roll = 0;
  }

  /**
   * Down on something, this hard: 0 to 1. Everything falls equally fast before long, so how flat it goes is by how far
   * it has come: hardly at all off a step, a little after a jump, and a good deal from the top of the room.
   * Gives back how far that was, from 0 to 1, for whatever else goes by it.
   */
  land(hard: number): number {
    const far = clamp(this.drop / 460) ** 0.7;
    const wide = 1 + 0.06 * hard + 0.31 * far;
    // As much of it as there was before.
    this.squash(wide, 1 / wide ** 0.92);
    this.heavy = 0.03 + 0.13 * far;
    if (this.drop > 300) this.wince = 0.16;
    this.twistV += this.p.vx * 0.0035 * hard;
    this.earV -= 14 * hard;
    this.curlVy += 170 * hard;
    return far;
  }

  /** Up off something, with this much spring in it: 0 to 1. */
  bounce(give: number): void {
    this.squash(1 - 0.22 * give, 1 + 0.26 * give);
    this.earV -= 4;
  }

  // --- a tick at a time -------------------------------------------------------------------------------------

  update(dt: number): void {
    const { p } = this;
    const pace = Math.min(1, Math.abs(p.vx) / PLAYER.speed);
    this.idle = pace > 0.1 || !p.ground || p.blade.swing ? 0 : this.idle + dt;
    this.drop = p.ground || p.vy <= 0 ? 0 : this.drop + p.vy * dt;
    this.idling.update(dt);
    this.feeling.update(dt, this.idle, this.idling.mood);
    this.bump(this.idling.thud);
    this.stretch(dt);
    this.turned = Math.max(0, this.turned - dt / 0.1);
    this.sway(dt, pace);
    this.balance(dt, this.step(dt, pace));
    if (this.roll) {
      this.roll += this.rollWay * 17 * dt;
      if (p.ground || this.roll * this.rollWay >= 0) this.roll = 0;
    }
    this.flex(dt);
    this.look(dt);
    this.blinks(dt);
  }

  /** Down on its own feet again, or a corner of it, for no better reason than that it felt like it. */
  private bump(hard: number): void {
    if (!hard) return;
    this.svy -= 3.4 * hard;
    this.svx += 2.8 * hard;
    this.earV -= 7 * hard;
    this.curlVy += 90 * hard;
  }

  /** At rest it breathes; falling or rising it draws out thin; on a wall it flattens. */
  private stretch(dt: number): void {
    const { p } = this;
    let [wide, tall] = [1, 1];
    if (p.onWall && !p.ground) [wide, tall] = [0.86, 1.13];
    else if (!p.ground) {
      const k = Math.min(1, Math.abs(p.vy) / 850) ** 2;
      [wide, tall] = [1 - 0.13 * k, 1 + 0.15 * k];
    } else if (this.idle > 0) {
      const breath = Math.sin(this.idle * 2.7) * 0.022;
      const { up, down } = this.g.input.held;
      // Down, it makes itself small; up, it stands on its toes; and frightened, it shrinks a little.
      const crouch = down ? 0.13 : up ? -0.05 : this.feeling.mood === "afraid" ? 0.06 : 0;
      const { shape } = this.idling;
      [wide, tall] = [(1 - breath + crouch * 0.8) * shape.wide, (1 + breath - crouch) * shape.tall];
    }
    // From high up it stays down for a moment, and then gets up.
    this.heavy = Math.max(0, this.heavy - dt);
    const [stiff, drag] = this.heavy > 0 ? [90, 18] : [300, 17];
    this.svx += ((wide - this.sx) * stiff - this.svx * drag) * dt;
    this.svy += ((tall - this.sy) * stiff - this.svy * drag) * dt;
    this.sx = Math.max(0.5, this.sx + this.svx * dt);
    this.sy = Math.max(0.5, this.sy + this.svy * dt);
  }

  /** The top of it goes after its eyes, away from what frightens it, and round a little late when it turns. */
  private sway(dt: number, pace: number): void {
    const { p, feeling } = this;
    let want = this.lookX * 0.045 * (1 - pace);
    if (feeling.danger) want = -Math.sign(feeling.danger.x - p.x) * 0.11;
    if (p.face !== this.faced) {
      this.faced = p.face;
      this.twistV -= p.face * 1.5;
      // Turning over, for a moment it is thinner.
      if (p.ground) this.svx -= 2.4;
    }
    this.twistV += ((want - this.twist) * 210 - this.twistV * 15) * dt;
    this.twist = clamp(this.twist + this.twistV * dt, -0.22, 0.22);
  }

  /** A square runs in little hops, corner to corner. Returns how far this one tips it. */
  private step(dt: number, pace: number): number {
    const { p } = this;
    let [bob, tip] = [0, 0];
    if (p.ground && pace > 0.12) {
      const was = Math.floor(this.stride);
      this.stride += (Math.abs(p.vx) * dt) / 62;
      bob = Math.abs(Math.sin(this.stride * Math.PI)) * 5.5 * pace;
      tip = Math.sin(this.stride * Math.PI) * 0.06 * pace;
      if (Math.floor(this.stride) !== was) {
        this.svy -= 1.9 * pace;
        this.svx += 1.5 * pace;
        this.g.dust(p.x - p.face * 14, p.y + 20, 1);
      }
    }
    this.bob += (bob - this.bob) * Math.min(1, 30 * dt);
    return tip;
  }

  /** Lean into a run, and back out of a turn; and what that scrapes off whatever it is touching. */
  private balance(dt: number, tip: number): void {
    const { g, p } = this;
    const ax = p.stunned ? 0 : g.input.x;
    let want = 0;
    if (p.ground) {
      want = ax * p.vx < -40 ? -Math.sign(p.vx) * 0.24 : p.vx * 0.00034 + tip;
      // Its head on one side; and right at the end of a ledge it isn't sure about this.
      if (this.idle > 0) want += this.feeling.tilt * (Math.sign(this.lookX) || 1) + this.brink * (0.05 + 0.035 * Math.sin(this.idle * 7));
    } else if (!p.onWall) want = clamp(p.vx * 0.0005, -0.2, 0.2);
    this.lean += (want - this.lean) * Math.min(1, 16 * dt);
    if (p.ground && ax * p.vx < -80 && Math.random() < 0.4) g.dust(p.x + Math.sign(p.vx) * 16, p.y + 20, 1);
    if (p.onWall && p.vy > 40 && Math.random() < 0.2)
      g.fx.burst(p.x + p.onWall * 20, p.y - 14, 1, g.backdrop.theme.slab, 90, -Math.PI / 2, 0.6, 300);
  }

  /** Standing with nothing under one side of it: which side, or 0. */
  private get brink(): number {
    const { ground, x } = this.p;
    if (!ground || ground.solid) return 0;
    return x > ground.x + ground.w - 9 ? 1 : x < ground.x + 9 ? -1 : 0;
  }

  /** What a sheet of card does about being moved: bends, shows its edge, and lifts at one corner. */
  private flex(dt: number): void {
    const { p } = this;
    this.curlVx += ((clamp(-p.vx * 0.0062, -6.5, 6.5) - this.curlX) * 420 - this.curlVx * 17) * dt;
    this.curlVy += ((clamp(-p.vy * 0.0048, -6.5, 6.5) - this.curlY) * 420 - this.curlVy * 17) * dt;
    this.curlX += this.curlVx * dt;
    this.curlY += this.curlVy * dt;
    // It turns its face the way it is going, so the edge you see is the one behind.
    const k = 1 - Math.exp(-14 * dt);
    this.tipX += (clamp(-p.vx * 0.012 - this.lookX * 1.4, -6, 6) - this.tipX) * k;
    this.tipY += (clamp(3 - p.vy * 0.006, -2, 5) - this.tipY) * k;
    const up = p.dashing
      ? 1
      : p.ground
        ? this.idling.shape.ear + 0.05 * Math.sin(this.idle * 1.3)
        : Math.min(0.85, 0.12 + Math.max(0, p.vy) / 900 + Math.abs(p.vx) / 2600);
    this.earV += ((up - this.ear) * 300 - this.earV * 13) * dt;
    this.ear = clamp(this.ear + this.earV * dt, 0, 1.1);
  }

  /** At what it is doing, at whatever is coming, or, given a moment, at him. */
  private look(dt: number): void {
    const { g, p } = this;
    const { feeling } = this;
    const { swing } = p.blade;
    this.glancing = Math.max(0, this.glancing - dt);
    let [x, y] = [p.face * 0.75, clamp(p.vy / 420, -1, 1) * 0.9];
    if (this.glancing > 0) [x, y] = [this.glanceX, this.glanceY];
    else {
      if (p.onWall) x = -p.onWall;
      if (swing) [x, y] = swing.dir === "side" ? [p.face, 0] : [p.face * 0.4, swing.dir === "up" ? -1 : 1];
      const { up, down } = g.input.held;
      const free = !swing && !p.dashing;
      const at = g.gaze ?? (free ? feeling.mind(this.idle) : null);
      if (at) {
        const d = Math.hypot(at.x - p.x, at.y - p.y) || 1;
        [x, y] = [(at.x - p.x) / d, (at.y - p.y) / d];
      }
      if (this.idle > 0 && !g.gaze && !feeling.danger) {
        if (this.brink) [x, y] = [this.brink * 0.6, 1];
        if (up || down) y = down ? 1 : -1;
        if (this.idling.look) ({ x, y } = this.idling.look);
      }
    }
    this.lookX += (x - this.lookX) * Math.min(1, 20 * dt);
    this.lookY += (y - this.lookY) * Math.min(1, 20 * dt);
  }

  private blinks(dt: number): void {
    const { p } = this;
    const { swing } = p.blade;
    this.blink -= dt;
    if (this.blink < -0.1) this.blink = 1.2 + Math.random() * 3.4;
    this.shut = Math.max(0, this.shut - dt);
    this.wide = Math.max(0, this.wide - dt);
    this.wince = Math.max(0, this.wince - dt);
    this.glad = Math.max(0, this.glad - dt);
    let open = 1;
    if (p.edgeCount === 1 || (p.vy > 620 && !p.ground)) open = 1.25;
    if (swing && swing.t < 0.14) open = 0.72;
    const { eyes } = this.idling;
    if (this.shut > 0 || this.blink < 0 || eyes === "shut") open = 0.12;
    if (this.wide > 0 || eyes === "wide") open = 1.45;
    if (eyes === "glad") this.glad = Math.max(this.glad, 0.03);
    this.open += (open - this.open) * Math.min(1, 34 * dt);
  }
}
