import type { Slab } from "./arena";
import type { Game } from "./game";
import { FLOAT, BOUNCE, L, PLAYER as P, R, SPIKE_Y, T } from "./tuning";
import { audio } from "./audio";

export type Dir = "side" | "up" | "down";
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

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
  private stun = 0;
  private recoil = 0;
  private floats = 0;

  swing: { dir: Dir; face: number; t: number; hit: boolean; flip: boolean } | null = null;
  private swingCd = 0;
  private flip = false;

  // Presentation: a spring on the body's proportions, and a lean.
  sx = 1;
  sy = 1;
  private svx = 0;
  private svy = 0;
  lean = 0;
  dead = false;

  constructor(private readonly g: Game) {}

  place(x: number, y: number): void {
    this.x = this.px = x;
    this.y = this.py = y;
    this.vx = this.vy = 0;
    this.ground = null;
    this.dashT = this.dashCd = this.stun = this.recoil = this.floats = 0;
    this.swing = null;
    this.swingCd = 0;
    this.sx = this.sy = 1;
    this.svx = this.svy = 0;
    this.lean = 0;
    this.dead = false;
    this.refresh();
  }

  get dashing(): boolean {
    return this.dashT > 0;
  }

  get edgeCount(): number {
    return this.edges.filter(Boolean).length;
  }

  get airborne(): boolean {
    return !this.ground;
  }

  /** Give back the jump and the dash. Every strike does this. */
  refresh(): void {
    this.hasDouble = true;
    this.hasDash = true;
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
    this.springs(dt);
    if (this.dead) return;

    this.invuln = Math.max(0, this.invuln - dt);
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
      this.g.dropChain();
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

    if (this.stun > 0) {
      this.stun -= dt;
      this.vy += P.gravity * dt;
      this.vx *= 1 - 3 * dt;
      this.move(dt);
      return;
    }

    if (this.dashT > 0) {
      this.dashT -= dt;
      if (this.dashT <= 0) {
        this.vx = this.dashX * P.speed * 1.15;
        this.vy = this.dashY * (this.dashY < 0 ? 330 : 420);
      }
      this.trySwing();
      this.move(dt);
      return;
    }

    const ax = input.x;
    if (ax !== 0) this.face = ax;
    const rate = (ax !== 0 ? P.accel : P.decel) * (this.recoil > 0 ? 0.15 : 1);
    this.vx += (ax * P.speed - this.vx) * Math.min(1, rate * dt);

    const sliding = !this.ground && this.vy > 0 && this.wallT > 0 && ax !== 0 && ax === -this.wallN;
    let g: number = P.gravity;
    if (!this.ground && Math.abs(this.vy) < P.apexSpeed) g *= P.apexGravity;
    else if (this.vy > 0 && input.held.down) g *= P.fastFall;
    this.vy = Math.min(P.maxFall, this.vy + g * dt);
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
    this.hasDash = false;
    this.dashT = P.dashTime;
    this.dashCd = P.dashCooldown + P.dashTime;
    this.dashX = dx;
    this.dashY = dy;
    this.vx = dx * P.dashSpeed;
    this.vy = dy * P.dashSpeed;
    if (dy > 0) this.dropT = P.dashTime;
    if (Math.abs(dx) > Math.abs(dy)) this.squash(1.4, 0.68);
    else this.squash(0.7, 1.36);
    fx.streaks.push({ x0: this.x, y0: this.y, x1: this.x, y1: this.y, life: 1, color: this.g.theme.player });
    this.g.freeze(0.035);
    audio.dash();
  }

  private tryJump(): void {
    const { input } = this.g;
    if (this.vy >= 0) this.bounced = false;
    if (input.released.jump && this.vy < 0 && !this.bounced) this.vy *= P.jumpCut;
    if (input.held.down && this.ground && !this.ground.solid && input.take("jump")) {
      this.dropT = 0.2;
      this.vy = 180;
      this.ground = null;
      this.coyote = 0;
      return;
    }
    const can = this.coyote > 0 || this.wallT > 0 || this.hasDouble;
    if (!can || !input.take("jump")) return;
    const wasGround = this.coyote > 0;
    const wall = !wasGround && this.wallT > 0;
    const double = !wasGround && !wall;
    this.vy = -P.jump;
    if (wall) {
      this.vx = this.wallN * P.wallKick;
      this.wallT = 0;
    }
    if (double) {
      this.hasDouble = false;
      this.g.fx.ring(this.x, this.y + 20, 8, 34, this.g.theme.text, 3, 0.22);
    } else {
      this.g.dust(this.x - (wall ? this.wallN * 20 : 0), this.y + (wall ? 0 : 20), 5);
    }
    this.coyote = 0;
    this.ground = null;
    this.bounced = false;
    this.squash(0.8, 1.22);
    audio.jump(double);
  }

  /** While rising from a bounce, letting go of jump must not cut it short. */
  private bounced = false;

  // --- striking ---------------------------------------------------------------------------------------

  private trySwing(): void {
    const { input } = this.g;
    if (this.swingCd <= 0 && input.take("slash")) {
      let dir: Dir = "side";
      if (input.held.down && !this.ground) dir = "down";
      else if (input.held.up) dir = "up";
      else if (!this.g.anythingIn(this.reach("side", this.face))) {
        // Nobody should lose a melody to a missed direction: an idle swing finds what is in reach.
        if (!this.ground && this.g.anythingIn(this.reach("down", this.face))) dir = "down";
        else if (this.g.anythingIn(this.reach("up", this.face))) dir = "up";
      }
      this.flip = !this.flip;
      this.swing = { dir, face: this.face, t: 0, hit: false, flip: this.flip };
      this.swingCd = P.swingCooldown;
      if (dir === "side") this.squash(1.14, 0.9);
      else this.squash(0.9, 1.14);
      audio.swing();
    }
    if (this.swing && !this.swing.hit && this.swing.t <= P.swingTime) this.swing.hit = this.g.strike(this.reach(this.swing.dir, this.swing.face), this.swing.dir);
  }

  reach(dir: Dir, face: number): Box {
    const { x, y } = this;
    if (dir === "up") return { x0: x - 50, x1: x + 50, y0: y - 108, y1: y - 6 };
    if (dir === "down") return { x0: x - 46, x1: x + 46, y0: y + 6, y1: y + 94 };
    return face > 0 ? { x0: x + 2, x1: x + 112, y0: y - 46, y1: y + 46 } : { x0: x - 112, x1: x - 2, y0: y - 46, y1: y + 46 };
  }

  /** The blade met something. Bodies react before eyes do, so this is where the game is felt. */
  recoilFrom(dir: Dir, heavy: boolean): void {
    this.refresh();
    this.dashT = 0;
    if (dir === "down") {
      this.vy = -BOUNCE;
      this.bounced = true;
      this.floats = 0;
      this.squash(0.78, 1.26);
    } else if (!this.ground) {
      const lift = FLOAT[Math.min(this.floats, FLOAT.length - 1)];
      this.vy = Math.min(this.vy, -lift);
      this.bounced = true;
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
    if (this.dead || this.invuln > 0 || this.dashT > 0) return false;
    const { fx } = this.g;
    const dx = fromX - this.x;
    const dy = fromY - this.y;
    const order = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? [1, 0, 2, 3] : [3, 0, 2, 1]) : dy > 0 ? [2, 1, 3, 0] : [0, 1, 3, 2];
    this.g.dropChain();
    if (!this.g.unbreakable) {
      const i = order.find((e) => this.edges[e]);
      if (i !== undefined) this.edges[i] = false;
    }
    const away = dx === 0 ? -this.face : -Math.sign(dx);
    this.vx = away * 420;
    this.vy = -330;
    this.ground = null;
    this.stun = 0.18;
    this.invuln = P.invulnerable;
    this.swing = null;
    this.squash(1.25, 0.75);
    fx.burst(this.x, this.y, 12, this.g.theme.playerEdge, 460);
    fx.shake(12);
    this.g.freeze(0.11);
    audio.hurt();
    if (this.edgeCount === 0) this.g.playerDied();
    return true;
  }

  /** An octave mends one edge. */
  heal(): boolean {
    const i = this.edges.indexOf(false);
    if (i < 0) return false;
    this.edges[i] = true;
    this.mend[i] = 0;
    return true;
  }

  private spikes(): void {
    if (this.y + 20 < SPIKE_Y) return;
    const over = this.g.arena.groundAt(this.x);
    if (over !== null && over < SPIKE_Y) return;
    if (this.g.safeSpikes) {
      this.vy = -760;
      return;
    }
    this.hurt(this.x, this.y + 60);
    // Spikes always throw you back up, toward the middle, with everything you need to recover.
    this.vy = -820;
    this.vx = (500 - this.x) * 0.5;
    this.bounced = true;
    this.refresh();
  }

  // --- the body -------------------------------------------------------------------------------------------

  private springs(dt: number): void {
    const k = 340;
    const c = 20;
    const wall = this.onWall && !this.ground ? 0.12 : 0;
    this.svx += ((1 - wall - this.sx) * k - this.svx * c) * dt;
    this.svy += ((1 + wall - this.sy) * k - this.svy * c) * dt;
    this.sx += this.svx * dt;
    this.sy += this.svy * dt;
    const want = this.ground || this.onWall ? 0 : Math.max(-0.16, Math.min(0.16, this.vx * 0.0004));
    this.lean += (want - this.lean) * Math.min(1, 14 * dt);
  }

  private move(dt: number): void {
    const { slabs } = this.g.arena;
    const h = P.half;

    // Ride the slab underfoot.
    if (this.ground) this.y = this.ground.y + this.ground.dip - h;

    this.x += this.vx * dt;
    this.onWall = 0;
    for (const s of slabs) {
      if (!s.solid || this.y + h <= s.y + 6 || this.y - h >= s.y + s.h) continue;
      if (this.x + h > s.x && this.x - h < s.x + s.w) {
        this.x = this.x < s.x + s.w / 2 ? s.x - h : s.x + s.w + h;
        this.vx = 0;
      }
    }
    if (this.x - h <= L) {
      this.x = L + h;
      this.vx = Math.max(0, this.vx);
      if (!this.ground) this.onWall = -1;
    } else if (this.x + h >= R) {
      this.x = R - h;
      this.vx = Math.min(0, this.vx);
      if (!this.ground) this.onWall = 1;
    }

    const wasFeet = this.y + h;
    const fall = this.vy;
    this.y += this.vy * dt;
    if (this.y - h < T) {
      this.y = T + h;
      this.vy = Math.max(0, this.vy);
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
    if (ground) {
      this.y = ground.y + ground.dip - h;
      if (!this.ground) this.landed(ground, fall);
      this.vy = 0;
      this.bounced = false;
    }
    this.ground = ground;
  }

  private landed(s: Slab, speed: number): void {
    if (this.airT < 0.06) return;
    const hard = Math.min(1, speed / 700);
    this.squash(1 + 0.28 * hard, 1 - 0.26 * hard);
    if (!s.solid) s.dipV += 40 + 160 * hard;
    if (hard > 0.25) this.g.dust(this.x, this.y + 20, 3 + Math.round(hard * 5));
    audio.land(hard);
  }
}
