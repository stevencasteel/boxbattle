import { TAU } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import { anythingIn, strike } from "@/game/bells/strike";
import type { Slab } from "@/game/world/arena";
import type { Game } from "@/game/game";
import type { Bowstring } from "@/game/world/bowstrings";
import { FLOAT, BOUNCE, PLAYER as P, SPIKE_Y } from "@/game/tuning";
import { save } from "@/game/save";
import { climbOut } from "@/game/story/carton";
import { audio } from "@/audio/audio";

export type Dir = "side" | "up" | "down";

/** Edge order: top, right, bottom, left. Four edges, four hits. */
export type Edges = [boolean, boolean, boolean, boolean];

export class Player {
  x = 500;
  y = 500;
  px = 500;
  py = 500;
  vx = 0;
  vy = 0;
  face = 1;
  edges: Edges = [true, true, true, true];
  /** Seconds since each edge was mended, for the glint. */
  mend = [9, 9, 9, 9];

  ground: Slab | null = null;
  airT = 0;
  private coyote = 0;
  private wallT = 0;
  private wallN = 0;
  onWall = 0;
  private hasDouble = true;
  private hasDash = true;
  dashT = 0;
  private dashCd = 0;
  private dashX = 1;
  private dashY = 0;
  private dropT = 0;
  invuln = 0;
  /** The same, but nobody has hurt you: you have been blown somewhere, and it would be unkind. */
  private grace = 0;
  /** Seconds left of going where you were blown, and not where you would like to. */
  blown = 0;
  private stun = 0;
  private recoil = 0;
  private floats = 0;

  /** The string you are standing on. It moves you about until it lets go. */
  string: Bowstring | null = null;
  /** Thrown by one, and going where it was aimed until you do something about it. */
  flung = false;

  swing: { dir: Dir; face: number; t: number; hit: boolean; flip: boolean } | null = null;
  private swingCd = 0;
  private flip = false;

  // Presentation only. Nothing below changes where the body is or what it can do.
  sx = 1;
  sy = 1;
  private svx = 0;
  private svy = 0;
  lean = 0;
  /** A second jump is a somersault. */
  roll = 0;
  /** You are a sheet of card. How far the ends of it trail behind the middle, along and down. */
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
  private rollV = 0;
  private stride = 0;
  bob = 0;
  /** The eyes lead every movement; the body catches up. */
  lookX = 0.6;
  lookY = 0;
  /** 0 shut, 1 open, more when frightened. */
  open = 1;
  private blink = 2;
  private shut = 0;
  private idle = 0;
  /** Seconds left of looking at something in particular, and which way that is. */
  private eyeing = 0;
  private eyeX = 0;
  private eyeY = 0;
  /** Seconds left of being astonished. */
  private wide = 0;
  /** And of having them screwed up. */
  wince = 0;
  dead = false;
  /** Sitting in a box. The first thing you press gets you out of it. */
  tucked = false;
  /** Walking over there, because it is that part of the story. */
  led: number | null = null;

  constructor(private readonly g: Game) {}

  place(x: number, y: number): void {
    this.x = this.px = x;
    this.y = this.py = y;
    this.vx = this.vy = 0;
    this.ground = this.string = null;
    this.flung = false;
    this.dashT = this.dashCd = this.stun = this.recoil = this.floats = this.blown = this.grace = 0;
    this.swing = null;
    this.swingCd = 0;
    this.sx = this.sy = 1;
    this.svx = this.svy = 0;
    this.lean = this.roll = this.bob = 0;
    this.shut = this.idle = this.wide = this.wince = 0;
    this.curlX = this.curlY = this.ear = this.earV = this.curlVx = this.curlVy = 0;
    this.dead = this.tucked = false;
    this.led = null;
    this.refresh();
  }

  /** Put here with all four edges. */
  renew(x: number, y: number): void {
    this.place(x, y);
    this.edges = [true, true, true, true];
  }

  get dashing(): boolean {
    return this.dashT > 0;
  }

  get edgeCount(): number {
    return this.edges.filter(Boolean).length;
  }

  /** How fast you can fall here. On the way down there is time to look around. */
  get maxFall(): number {
    return this.g.road?.side === 2 ? 520 : P.maxFall;
  }

  get airborne(): boolean {
    return !this.ground;
  }

  /** Give back the jump and the dash. Every strike does this. */
  refresh(): void {
    this.hasDouble = true;
    this.hasDash = true;
  }

  /** Down on a string. */
  nock(s: Bowstring): void {
    this.string = s;
    this.vx = this.vy = this.dashT = this.floats = this.roll = 0;
    this.coyote = this.wallT = 0;
    this.flung = false;
    this.refresh();
  }

  /** And off it again. */
  fling(vx: number, vy: number): void {
    this.string = null;
    this.vx = vx;
    this.vy = vy;
    this.floats = this.dashT = this.blown = 0;
    this.bounced = this.hang = this.flung = true;
    this.refresh();
    this.squash(0.62, 1.5);
    this.lean = Math.atan2(vx, -vy);
    if (Math.abs(vx) < 200) return;
    // Turning over and pulled out long at once would be a shape it isn't.
    this.squash(0.8, 1.26);
    this.face = Math.sign(vx);
    this.rollV = this.face;
    this.roll = -TAU * this.face;
  }

  squash(sx: number, sy: number): void {
    this.sx = sx;
    this.sy = sy;
    this.svx = this.svy = 0;
  }

  update(dt: number): void {
    const { input } = this.g;
    this.px = this.x;
    this.py = this.y;
    for (let i = 0; i < 4; i++) this.mend[i] += dt;
    if (this.dead) return;
    if (this.tucked) {
      const { jump, slash, dash, left, right } = input.held;
      if (!(jump || slash || dash || left || right)) return;
      climbOut(this.g);
    }
    this.animate(dt);

    this.invuln = Math.max(0, this.invuln - dt);
    this.grace = Math.max(0, this.grace - dt);
    this.blown = this.ground ? 0 : Math.max(0, this.blown - dt);
    this.swingCd = Math.max(0, this.swingCd - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.recoil = Math.max(0, this.recoil - dt);
    this.dropT = Math.max(0, this.dropT - dt);
    if (this.swing) {
      this.swing.t += dt;
      if (this.swing.t > 0.2) this.swing = null;
    }

    if (this.ground) {
      this.coyote = P.coyote;
      this.refresh();
      this.floats = 0;
      this.airT = 0;
      // No grace. The floor is the floor.
      this.g.melody.land();
    } else {
      this.coyote -= dt;
      this.airT += dt;
    }
    if (this.onWall) {
      this.wallT = P.wallCoyote;
      this.wallN = -this.onWall;
      this.refresh();
    } else {
      this.wallT -= dt;
    }

    if (this.string) {
      this.string.hold(dt);
      return;
    }

    if (this.stun > 0) {
      this.stun -= dt;
      this.vy += P.gravity * dt;
      this.vx *= 1 - 3 * dt;
      this.move(dt);
      return;
    }

    if (this.dashT > 0) {
      this.dashT -= dt;
      if (this.dashT < 0.08 && this.dashT + dt >= 0.08) this.g.wind.push(this.x, this.y, this.vx * 0.7, this.vy * 0.7, 170);
      if (this.dashT <= 0) {
        this.vx = this.dashX * P.speed * 1.15;
        this.vy = this.dashY * (this.dashY < 0 ? 470 : 600);
      }
      this.trySwing();
      this.move(dt);
      return;
    }

    const off = this.led === null ? 0 : this.led - this.x;
    const ax = this.led === null ? input.x : Math.abs(off) < 14 ? 0 : Math.sign(off);
    if (ax !== 0) this.face = ax;
    const rate = (ax !== 0 ? P.accel : P.decel) * (this.blown > 0 ? 0.04 : this.recoil > 0 ? 0.15 : 1);
    if (!this.flung) this.vx += (ax * P.speed - this.vx) * Math.min(1, rate * dt);
    else if (ax * this.vx < P.speed) this.vx += ax * P.steer * dt;

    const sliding = !this.ground && this.vy > 0 && this.wallT > 0 && ax !== 0 && ax === -this.wallN;
    let g: number = P.gravity;
    // Holding jump, or on the way up from a bounce, you hang at the top. Holding down never drops you faster:
    // down is how you aim.
    if (!this.ground && Math.abs(this.vy) < P.apexSpeed && (input.held.jump || this.hang)) g *= P.apexGravity;
    this.vy = Math.min(this.maxFall, this.vy + g * dt);
    if (sliding) this.vy = Math.min(this.vy, P.wallSlide);

    if (input.take("dash")) this.tryDash(ax);
    if (this.dashT <= 0) this.tryJump();
    this.trySwing();
    this.move(dt);
    this.spikes();
  }

  private tryDash(ax: number): void {
    if (!this.hasDash || this.dashCd > 0) return;
    const { input, fx } = this.g;
    let dx = ax;
    let dy = (input.held.down ? 1 : 0) - (input.held.up ? 1 : 0);
    if (dx === 0 && dy === 0) dx = this.face;
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    this.hasDash = this.flung = false;
    this.blown = 0;
    this.dashT = P.dashTime;
    this.dashCd = P.dashCooldown + P.dashTime;
    this.dashX = dx;
    this.dashY = dy;
    this.vx = dx * P.dashSpeed;
    this.vy = dy * P.dashSpeed;
    if (dy > 0) this.dropT = P.dashTime;
    if (Math.abs(dx) > Math.abs(dy)) this.squash(1.4, 0.68);
    else this.squash(0.7, 1.36);
    fx.streaks.push({ x0: this.x, y0: this.y, x1: this.x, y1: this.y, life: 1, color: this.g.backdrop.theme.player });
    this.roll = 0;
    this.g.clock.freeze(0.035);
    this.g.wind.push(this.x - dx * 40, this.y - dy * 40, dx * 900, dy * 900, 200);
    audio.player.dash();
  }

  private tryJump(): void {
    const { input } = this.g;
    if (this.vy >= 0) this.bounced = false;
    if (input.released.jump && this.vy < 0 && !this.bounced) this.vy *= P.jumpCut;
    if (input.held.down && this.ground && !this.ground.solid && input.take("jump")) {
      this.dropT = 0.2;
      this.vy = 260;
      this.ground = null;
      this.coyote = 0;
      return;
    }
    const can = this.coyote > 0 || this.wallT > 0 || this.hasDouble;
    if (!can || !input.take("jump")) return;
    const wasGround = this.coyote > 0;
    const wall = !wasGround && this.wallT > 0;
    const double = !wasGround && !wall;
    this.vy = double ? -P.double : -P.jump;
    this.blown = 0;
    this.hang = false;
    // A second jump goes on the way you were being thrown.
    if (!double) this.flung = false;
    if (wall) {
      this.vx = this.wallN * P.wallKick;
      this.recoil = 0.13;
      this.wallT = 0;
    }
    if (double) {
      this.hasDouble = false;
      this.rollV = this.face;
      this.roll = -TAU * this.face;
      this.g.fx.ring(this.x, this.y + 20, 8, 34, this.g.backdrop.theme.text, 3, 0.22);
    } else {
      this.g.dust(this.x - (wall ? this.wallN * 20 : 0), this.y + (wall ? 0 : 20), 5);
    }
    this.coyote = 0;
    this.ground = null;
    this.bounced = false;
    this.squash(0.8, 1.22);
    audio.player.jump(double);
  }

  /** While rising from a bounce, letting go of jump must not cut it short. */
  private bounced = false;
  /** Rising or falling from a bounce, which floats at the top whether or not jump is held. */
  private hang = false;

  // --- striking ---------------------------------------------------------------------------------------

  private trySwing(): void {
    const { input } = this.g;
    if (this.swingCd <= 0 && input.take("slash")) {
      let dir: Dir = "side";
      if (input.held.down && !this.ground) dir = "down";
      else if (input.held.up) dir = "up";
      else {
        // Nobody should lose a melody to a missed direction: a swing with no direction held finds what is in
        // reach, and in the air anything you are over is something to bounce on.
        const side = anythingIn(this.g, this.reach("side", this.face));
        if (!this.ground && anythingIn(this.g, this.beneath(), true)) dir = "down";
        else if (side) dir = "side";
        else if (!this.ground && anythingIn(this.g, this.reach("down", this.face))) dir = "down";
        else if (anythingIn(this.g, this.reach("up", this.face))) dir = "up";
      }
      this.flip = !this.flip;
      this.swing = { dir, face: this.face, t: 0, hit: false, flip: this.flip };
      this.swingCd = P.swingCooldown;
      if (dir === "side") this.squash(1.2, 0.86);
      else this.squash(0.86, 1.2);
      audio.player.swing();
    }
    if (this.swing && !this.swing.hit && this.swing.t <= P.swingTime)
      this.swing.hit = strike(this.g, this.reach(this.swing.dir, this.swing.face), this.swing.dir);
  }

  reach(dir: Dir, face: number): Box {
    const { x, y } = this;
    if (dir === "up") return { x0: x - 50, x1: x + 50, y0: y - 108, y1: y - 6 };
    // Wider than it looks. You needn't be over the middle of a thing to bounce off it.
    if (dir === "down") return { x0: x - 54, x1: x + 54, y0: y + 6, y1: y + 94 };
    return face > 0 ? { x0: x + 2, x1: x + 112, y0: y - 46, y1: y + 46 } : { x0: x - 112, x1: x - 2, y0: y - 46, y1: y + 46 };
  }

  /** Close under your feet, and more below you than beside you. */
  private beneath(): Box {
    return { x0: this.x - 30, x1: this.x + 30, y0: this.y + 34, y1: this.y + 94 };
  }

  /** The blade met something. Bodies react before eyes do, so this is where the game is felt. */
  /** `give` is how much spring there is in it: 1, unless it is a bell that has had no time to settle. */
  recoilFrom(dir: Dir, heavy: boolean, give = 1): void {
    this.refresh();
    this.dashT = 0;
    this.flung = false;
    if (dir === "down") {
      this.vy = -BOUNCE * give;
      this.bounced = this.hang = true;
      this.floats = 0;
      this.squash(1 - 0.22 * give, 1 + 0.26 * give);
      this.g.wind.push(this.x, this.y + 50, 0, 520 * give, 150);
      this.earV -= 4;
    } else if (!this.ground) {
      const lift = FLOAT[Math.min(this.floats, FLOAT.length - 1)];
      this.vy = Math.min(this.vy, -lift);
      this.bounced = this.hang = true;
      this.floats++;
    }
    if (dir === "side") {
      this.vx = -this.face * (heavy ? 230 : 150);
      this.recoil = 0.1;
    }
  }

  // --- being struck -------------------------------------------------------------------------------------

  /** Returns true if it landed. The edge that breaks is the one that faced the blow. */
  hurt(fromX: number, fromY: number): boolean {
    if (this.dead || this.invuln > 0 || this.grace > 0 || this.dashT > 0) return false;
    const { fx } = this.g;
    const dx = fromX - this.x;
    const dy = fromY - this.y;
    const order = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? [1, 0, 2, 3] : [3, 0, 2, 1]) : dy > 0 ? [2, 1, 3, 0] : [0, 1, 3, 2];
    this.g.melody.land();
    this.g.melody.stumble();
    if (!save.unbreakable && !this.g.road) {
      const i = order.find((e) => this.edges[e]);
      if (i !== undefined) this.edges[i] = false;
    }
    const away = dx === 0 ? -this.face : -Math.sign(dx);
    this.vx = away * 420;
    this.vy = -470;
    this.ground = this.string = null;
    this.flung = false;
    this.stun = 0.18;
    this.invuln = P.invulnerable;
    this.swing = null;
    this.squash(1.4, 0.62);
    this.wince = 0.34;
    this.shut = 0.45;
    this.roll = 0;
    fx.burst(this.x, this.y, 12, this.g.backdrop.theme.playerEdge, 460);
    fx.shake(12);
    this.g.clock.freeze(0.11);
    audio.player.hurt();
    this.g.falls.hurt();
    return true;
  }

  /** Look over there. */
  glance(x: number, y: number): void {
    const d = Math.hypot(x, y) || 1;
    this.eyeing = 0.7;
    [this.eyeX, this.eyeY] = [x / d, y / d];
  }

  /** Off your feet, and down over there. It doesn't hurt. */
  blow(x: number, y: number, up: number): void {
    this.refresh();
    this.dashT = this.stun = this.recoil = 0;
    this.swing = null;
    this.ground = this.string = null;
    this.bounced = true;
    this.hang = this.flung = false;
    this.vy = -up;
    // How long until that is underfoot, going by the way things fall here.
    const drop = Math.max(0, y - P.half - this.y + up ** 2 / (2 * P.gravity));
    const t = up / P.gravity + Math.sqrt((2 * drop) / P.gravity) * 1.06;
    this.vx = Math.max(-900, Math.min(900, ((x - this.x) / t) * 1.7));
    this.blown = t;
    this.grace = t + 0.5;
    this.wide = 0.5;
    this.squash(1.35, 0.7);
    this.rollV = Math.sign(this.vx) || 1;
    this.roll = -Math.PI * 4 * this.rollV;
  }

  /** A broken shield mends one edge. */
  heal(): boolean {
    const i = this.edges.indexOf(false);
    if (i < 0) return false;
    this.edges[i] = true;
    this.mend[i] = 0;
    this.squash(1.3, 1.3);
    return true;
  }

  /** The thorns along the bottom of everything. */
  private spikes(): void {
    if (this.y + 20 < this.g.bounds.bed) return;
    const over = this.g.road ? null : this.g.arena.groundAt(this.x);
    if (over !== null && over < SPIKE_Y) return;
    if (this.g.safeSpikes) {
      this.vy = -1090;
      return;
    }
    this.hurt(this.x, this.y + 60);
    // Spikes always throw you back up, toward the middle, with everything you need to recover.
    this.vy = -1165;
    this.vx = (500 - this.x) * 0.5;
    this.bounced = true;
    this.refresh();
  }

  // --- the body -------------------------------------------------------------------------------------------

  private animate(dt: number): void {
    const { g } = this;
    const pace = Math.min(1, Math.abs(this.vx) / P.speed);
    const ax = this.stun > 0 ? 0 : g.input.x;
    this.idle = pace > 0.1 || !this.ground || this.swing ? 0 : this.idle + dt;

    // At rest it breathes; falling or rising it draws out thin; on a wall it flattens.
    let tx = 1;
    let ty = 1;
    if (this.onWall && !this.ground) [tx, ty] = [0.86, 1.13];
    else if (!this.ground) {
      const k = Math.min(1, Math.abs(this.vy) / 850) ** 2;
      [tx, ty] = [1 - 0.13 * k, 1 + 0.15 * k];
    } else if (this.idle > 0) {
      const breath = Math.sin(this.idle * 2.7) * 0.022;
      [tx, ty] = [1 - breath, 1 + breath];
    }
    const k = 360;
    const c = 16;
    this.svx += ((tx - this.sx) * k - this.svx * c) * dt;
    this.svy += ((ty - this.sy) * k - this.svy * c) * dt;
    this.sx = Math.max(0.5, this.sx + this.svx * dt);
    this.sy = Math.max(0.5, this.sy + this.svy * dt);

    // A square runs in little hops, corner to corner.
    let bob = 0;
    let tip = 0;
    if (this.ground && pace > 0.12) {
      const was = Math.floor(this.stride);
      this.stride += (Math.abs(this.vx) * dt) / 62;
      const foot = Math.floor(this.stride);
      bob = Math.abs(Math.sin(this.stride * Math.PI)) * 5.5 * pace;
      tip = Math.sin(this.stride * Math.PI) * 0.06 * pace;
      if (foot !== was) {
        this.svy -= 1.9 * pace;
        this.svx += 1.5 * pace;
        g.dust(this.x - this.face * 14, this.y + 20, 1);
      }
    }
    this.bob += (bob - this.bob) * Math.min(1, 30 * dt);

    // Lean into a run, back out of a turn.
    let want = 0;
    if (this.ground) want = ax * this.vx < -40 ? -Math.sign(this.vx) * 0.24 : this.vx * 0.00034 + tip;
    else if (!this.onWall) want = Math.max(-0.2, Math.min(0.2, this.vx * 0.0005));
    this.lean += (want - this.lean) * Math.min(1, 16 * dt);
    if (this.ground && ax * this.vx < -80 && Math.random() < 0.4) g.dust(this.x + Math.sign(this.vx) * 16, this.y + 20, 1);
    if (this.onWall && this.vy > 40 && Math.random() < 0.2)
      g.fx.burst(this.x + this.onWall * 20, this.y - 14, 1, g.backdrop.theme.slab, 90, -Math.PI / 2, 0.6, 300);

    if (this.roll) {
      this.roll += this.rollV * 17 * dt;
      if (this.ground || this.roll * this.rollV >= 0) this.roll = 0;
    }

    this.card(dt);

    // Where it is looking: at what it is doing, or, given a moment, at him.
    let lx = this.face * 0.75;
    let ly = Math.max(-1, Math.min(1, this.vy / 420)) * 0.9;
    if (this.onWall) lx = -this.onWall;
    if (this.swing) [lx, ly] = this.swing.dir === "side" ? [this.face, 0] : [this.face * 0.4, this.swing.dir === "up" ? -1 : 1];
    this.eyeing = Math.max(0, this.eyeing - dt);
    if (this.eyeing > 0) [lx, ly] = [this.eyeX, this.eyeY];
    const at = this.eyeing > 0 ? null : (g.gaze ?? (this.idle > 0.5 ? g.focus : null));
    if (at) {
      const d = Math.hypot(at.x - this.x, at.y - this.y) || 1;
      lx = (at.x - this.x) / d;
      ly = (at.y - this.y) / d;
    }
    this.lookX += (lx - this.lookX) * Math.min(1, 20 * dt);
    this.lookY += (ly - this.lookY) * Math.min(1, 20 * dt);

    this.blink -= dt;
    if (this.blink < -0.1) this.blink = 1.2 + Math.random() * 3.4;
    this.shut = Math.max(0, this.shut - dt);
    let open = 1;
    if (this.edgeCount === 1 || (this.vy > 620 && !this.ground)) open = 1.25;
    if (this.swing && this.swing.t < 0.14) open = 0.55;
    if (this.shut > 0 || this.blink < 0) open = 0.12;
    this.wide = Math.max(0, this.wide - dt);
    this.wince = Math.max(0, this.wince - dt);
    if (this.wide > 0) open = 1.45;
    this.open += (open - this.open) * Math.min(1, 34 * dt);
  }

  /** What a sheet of card does about being moved: bends, shows its edge, and lifts at one corner. */
  private card(dt: number): void {
    const [cx, cy] = [-this.vx * 0.0062, -this.vy * 0.0048].map((v) => Math.max(-6.5, Math.min(6.5, v)));
    this.curlVx += ((cx - this.curlX) * 420 - this.curlVx * 17) * dt;
    this.curlVy += ((cy - this.curlY) * 420 - this.curlVy * 17) * dt;
    this.curlX += this.curlVx * dt;
    this.curlY += this.curlVy * dt;
    // It turns its face the way it is going, so the edge you see is the one behind.
    const k = 1 - Math.exp(-14 * dt);
    this.tipX += (Math.max(-6, Math.min(6, -this.vx * 0.012 - this.lookX * 1.4)) - this.tipX) * k;
    this.tipY += (Math.max(-2, Math.min(5, 3 - this.vy * 0.006)) - this.tipY) * k;
    const up =
      this.dashT > 0
        ? 1
        : this.ground
          ? 0.1 + 0.05 * Math.sin(this.idle * 1.3)
          : Math.min(0.85, 0.12 + Math.max(0, this.vy) / 900 + Math.abs(this.vx) / 2600);
    this.earV += ((up - this.ear) * 300 - this.earV * 13) * dt;
    this.ear = Math.max(0, Math.min(1.1, this.ear + this.earV * dt));
  }

  private move(dt: number): void {
    const { slabs } = this.g.arena;
    const h = P.half;

    // Ride the slab underfoot, wherever it is going.
    if (this.ground) {
      this.ground.loaded = true;
      this.x += this.ground.dx;
      this.y = this.ground.y + this.ground.dip - h;
    }

    const { l, r, t } = this.g.bounds;
    this.x += this.vx * dt;
    this.onWall = 0;
    for (const s of slabs) {
      if (!s.solid || this.y + h <= s.y + 6 || this.y - h >= s.y + s.h - 2) continue;
      if (this.x + h >= s.x && this.x - h <= s.x + s.w) {
        const side = this.x < s.x + s.w / 2 ? 1 : -1;
        this.x = side > 0 ? s.x - h : s.x + s.w + h;
        this.vx = side > 0 ? Math.min(0, this.vx) : Math.max(0, this.vx);
        if (!this.ground) this.onWall = side;
      }
    }
    if (this.x - h <= l) {
      this.x = l + h;
      this.vx = Math.max(0, this.vx);
      if (!this.ground) this.onWall = -1;
    } else if (this.x + h >= r) {
      this.x = r - h;
      this.vx = Math.min(0, this.vx);
      if (!this.ground) this.onWall = 1;
    }

    const wasFeet = this.y + h;
    const wasHead = this.y - h;
    const fall = this.vy;
    this.y += this.vy * dt;
    let roof = t;
    if (this.vy < 0) {
      for (const s of slabs) {
        const under = s.y + s.h;
        if (s.solid && this.x + h - 2 > s.x && this.x - h + 2 < s.x + s.w && wasHead >= under - 4 && this.y - h < under)
          roof = Math.max(roof, under);
      }
    }
    if (this.y - h < roof && roof > t) {
      // Clipped the corner of something overhead: slip round it rather than stop dead.
      for (let i = 2; i <= P.corner; i += 2) {
        const side = [-i, i].find((d) => this.vx * d >= 0 && this.clear(this.x + d));
        if (side === undefined) continue;
        this.x += side;
        roof = t;
        break;
      }
    }
    if (this.y - h < roof) {
      this.y = roof + h;
      this.vy = Math.max(0, this.vy);
      if (this.dashT > 0 && this.dashY < 0) this.dashT = 0;
    }
    let ground: Slab | null = null;
    if (this.vy >= 0) {
      for (const s of slabs) {
        if (!s.solid && (this.dropT > 0 || s.w < 20)) continue;
        if (this.x + h - 4 <= s.x || this.x - h + 4 >= s.x + s.w) continue;
        const top = s.y + s.dip;
        if (this.y + h >= top - 0.5 && wasFeet <= top + (s.solid ? 26 : 10)) {
          if (!ground || top < ground.y) ground = s;
        }
      }
    }
    if (this.onWall) this.flung = false;
    if (ground) {
      this.hang = this.flung = false;
      this.y = ground.y + ground.dip - h;
      if (!this.ground) this.landed(ground, fall);
      this.vy = 0;
      this.bounced = false;
    }
    this.ground = ground;
  }

  /** Nothing solid where the square would be, `x` along. */
  private clear(x: number): boolean {
    const h = P.half - 2;
    return !this.g.arena.slabs.some((s) => s.solid && x + h > s.x && x - h < s.x + s.w && this.y + h > s.y && this.y - h < s.y + s.h);
  }

  private landed(s: Slab, speed: number): void {
    if (this.airT < 0.06) return;
    const hard = Math.min(1, speed / 700);
    this.squash(1 + 0.42 * hard, 1 - 0.38 * hard);
    if (speed > 800) this.wince = 0.13;
    this.earV -= 14 * hard;
    this.curlVy += 170 * hard;
    if (hard > 0.4) for (const d of [-1, 1]) this.g.wind.push(this.x + d * 50, this.y, d * 420 * hard, -120 * hard, 130);
    if (!s.solid) s.dipV += 40 + 160 * hard;
    if (hard > 0.25) this.g.dust(this.x, this.y + 20, 3 + Math.round(hard * 5));
    audio.player.land(hard);
  }
}
