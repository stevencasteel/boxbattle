import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { WORN, has } from "@/game/inside/worn";
import { save } from "@/game/save";
import { climbOut } from "@/game/story/carton";
import { BOUNCE, FLOAT, PLAYER as P, SPIKE_Y } from "@/game/tuning";
import type { Bowstring } from "@/game/world/hazards/bowstring";
import { Blade, type Dir } from "./blade";
import { Body } from "./body";
import { Dash } from "./dash";
import { Pose } from "./pose";

/** Which of them is still whole: top, right, bottom, left. Four edges, four hits. */
export type Edges = [boolean, boolean, boolean, boolean];

/** The edges in the order they break, for a blow from `dx, dy` away: the one that faced it first. */
const facing = (dx: number, dy: number): readonly number[] =>
  Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? [1, 0, 2, 3] : [3, 0, 2, 1]) : dy > 0 ? [2, 1, 3, 0] : [0, 1, 3, 2];

/**
 * You. This is what the buttons do and what being struck does: running, jumping, dashing, being thrown and being hurt.
 * What stops you is in body.ts, the dash in dash.ts, what you strike with in blade.ts, and what you look like in pose.ts.
 */
export class Player extends Body {
  /** 1 for right, -1 for left. */
  face = 1;
  readonly dash: Dash;
  readonly blade: Blade;
  readonly pose: Pose;

  edges: Edges = [true, true, true, true];
  /** Seconds since each edge was mended, for the glint. */
  mend = [9, 9, 9, 9];
  /** Seconds left of not being hurt again. */
  invuln = 0;
  /** The same, but nobody has hurt you: you have been blown somewhere, and it would be unkind. */
  private grace = 0;
  dead = false;
  /** Not here to be seen, nor asked anything. It isn't the same as having come apart. */
  away = false;

  /** How far you have come down since you were last on your way up. */
  fallen = 0;
  /** Seconds since your feet were on something. */
  airT = 0;
  /** Seconds left in which you may still jump as if you were on the ground, or on the wall you have just left. */
  private coyote = 0;
  private wallT = 0;
  /** Which way that wall throws you. */
  private wallAway = 0;
  private hasDouble = true;
  /** While rising from a bounce, letting go of jump must not cut it short. */
  private bounced = false;
  /** Rising or falling from a bounce, which floats at the top whether or not jump is held. */
  private hang = false;
  /** Side strikes in a row, in the air. Each holds you up a little less. */
  private floats = 0;
  /** Seconds left of falling through ledges. */
  private dropT = 0;

  /** Seconds left of having no say in it, after a blow; */
  private stun = 0;
  /** of having little, after a strike or a jump off a wall; */
  private recoil = 0;
  /** and of going where you were blown, and not where you would like to. */
  blown = 0;
  /** The string you are standing on. It moves you about until it lets go. */
  string: Bowstring | null = null;
  /** Thrown by one, and going where it was aimed until you do something about it. */
  flung = false;

  /** Sitting in a box. The first thing you press gets you out of it. */
  tucked = false;
  /** Walking over there, because it is that part of the story. */
  led: number | null = null;

  constructor(g: Game) {
    super(g);
    this.dash = new Dash(g, this);
    this.blade = new Blade(g, this);
    this.pose = new Pose(g, this);
  }

  place(x: number, y: number): void {
    this.x = this.px = x;
    this.y = this.py = y;
    this.vx = this.vy = 0;
    this.ground = this.string = null;
    this.flung = false;
    this.stun = this.recoil = this.floats = this.blown = this.grace = 0;
    this.dash.reset();
    this.blade.reset();
    this.pose.reset();
    this.dead = this.tucked = this.away = false;
    this.fallen = 0;
    this.led = null;
    this.refresh();
  }

  /** Put here with all four edges. */
  renew(x: number, y: number): void {
    this.place(x, y);
    this.edges = [true, true, true, true];
  }

  get dashing(): boolean {
    return this.dash.on;
  }

  get stunned(): boolean {
    return this.stun > 0;
  }

  get airborne(): boolean {
    return !this.ground;
  }

  get edgeCount(): number {
    return this.edges.filter(Boolean).length;
  }

  /** Coming down as slowly as paper does. */
  get drifting(): boolean {
    return this.g.input.held.jump && has(this.g, "lid") && !this.ground && this.vy >= 0;
  }

  /** How fast you can fall here. On the way down there is time to look around. */
  get maxFall(): number {
    if (this.drifting) return this.blade.swing ? WORN.hang : WORN.drift;
    return this.g.road?.side === 2 ? 520 : P.maxFall;
  }

  /** Give back the jump and the dash. Every strike does this. */
  refresh(): void {
    this.hasDouble = this.dash.ready = true;
  }

  // --- a tick at a time ---------------------------------------------------------------------------------------

  update(dt: number): void {
    this.px = this.x;
    this.py = this.y;
    for (let i = 0; i < 4; i++) this.mend[i] += dt;
    if (this.dead || this.away) return;
    if (this.tucked) {
      const { jump, slash, dash, left, right } = this.g.input.held;
      if (!(jump || slash || dash || left || right)) return;
      if (this.g.inside.out.on) {
        this.g.inside.out.hop();
        return;
      }
      climbOut(this.g);
    }
    this.pose.update(dt);
    this.count(dt);
    this.blade.update(dt);
    this.touchDown(dt);

    if (this.string) this.string.hold(dt);
    else if (this.stun > 0) this.reel(dt);
    else if (this.dashing) {
      this.dash.update(dt);
      // A jump asked for on the way waits for the end of it. A dash is longer than a press would last.
      this.g.input.keep("jump");
      this.blade.use();
      this.travel(dt);
    } else this.run(dt);
  }

  /** Everything that wears off by itself. */
  private count(dt: number): void {
    this.invuln = Math.max(0, this.invuln - dt);
    this.grace = Math.max(0, this.grace - dt);
    this.blown = this.ground ? 0 : Math.max(0, this.blown - dt);
    this.dash.cool(dt);
    this.recoil = Math.max(0, this.recoil - dt);
    this.dropT = Math.max(0, this.dropT - dt);
  }

  /** The floor gives you everything back, and so does a wall; and how long since either. */
  private touchDown(dt: number): void {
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
    if (this.onWall && !this.prickly) {
      this.wallT = P.wallCoyote;
      this.wallAway = -this.onWall;
      this.refresh();
    } else {
      this.wallT -= dt;
    }
  }

  /** In the box, a wall with thorns on it is not a wall that you can kick off, however quickly you go into it. */
  private get prickly(): boolean {
    const { inside, arena } = this.g;
    return inside.on && !!arena.pricks(this.x - 21, this.y - 12, this.x + 21, Math.min(this.y + 12, inside.page.wet(this.x)), 2);
  }

  private reel(dt: number): void {
    this.stun -= dt;
    this.vy += P.gravity * dt;
    this.vx *= 1 - 3 * dt;
    this.travel(dt);
  }

  /** Running and falling, and anything you may ask for while you do. */
  private run(dt: number): void {
    const { input } = this.g;
    let ax = this.wanted();
    if (ax !== 0) this.face = ax;
    // Still leaning on a key from before a fall, you go as far as the edge and no farther: you haven't seen it yet.
    if (input.stale(ax) && this.ground && this.brink(ax)) ax = 0;
    const rate = (ax !== 0 ? P.accel : P.decel) * (this.blown > 0 ? 0.04 : this.recoil > 0 ? 0.15 : 1);
    if (!this.flung) this.vx += (ax * P.speed - this.vx) * Math.min(1, rate * dt);
    else if (ax * this.vx < P.speed) this.vx += ax * P.steer * dt;

    const sliding = !this.ground && this.vy > 0 && this.wallT > 0 && ax !== 0 && ax === -this.wallAway;
    // Holding jump, or on the way up from a bounce, you hang at the top. Holding down never drops you faster:
    // down is how you aim.
    const light = !this.ground && Math.abs(this.vy) < P.apexSpeed && (input.held.jump || this.hang);
    this.vy = Math.min(this.maxFall, this.vy + P.gravity * (light ? P.apexGravity : 1) * dt);
    if (sliding) this.vy = Math.min(this.vy, P.wallSlide);

    // Only taken once it can be used, so a press made a moment early waits, as a jump does.
    if (this.dash.can && input.take("dash")) this.startDash(ax);
    if (!this.dashing) this.tryJump();
    this.blade.use();
    this.travel(dt);
    this.spikes();
  }

  /** Which way you are asking to go: -1, 0 or 1. */
  private wanted(): number {
    if (this.led === null) return this.g.input.x;
    const off = this.led - this.x;
    return Math.abs(off) < 14 ? 0 : Math.sign(off);
  }

  /** Move, and see what that has put an end to. */
  private travel(dt: number): void {
    const flying = !this.ground;
    const speed = this.vy;
    this.fallen = this.vy > 0 && flying ? this.fallen + this.vy * dt : 0;
    this.move(dt, this.dropT > 0);
    if (this.bumped && this.dash.rising) this.dash.stop();
    if (this.onWall) this.flung = false;
    if (!this.ground) return;
    this.hang = this.flung = this.bounced = false;
    if (flying) this.land(this.ground.solid, speed);
    this.vy = 0;
  }

  private land(solid: boolean, speed: number): void {
    if (this.airT < 0.06) return;
    const { g } = this;
    const hard = Math.min(1, speed / 700);
    const far = this.pose.land(hard);
    if (hard > 0.4) for (const d of [-1, 1]) g.wind.push(this.x + d * 50, this.y, d * 420 * hard, -120 * hard, 130);
    if (!solid) this.ground!.dipV += 40 + 160 * hard;
    // Out from under both sides of it, and not up over its face.
    if (hard > 0.25) for (const d of [-1, 1]) g.dust(this.x + d * 22, this.y + 20, 2 + Math.round(hard + far * 3));
    audio.player.land(hard, far);
  }

  // --- what you can ask for -------------------------------------------------------------------------------------

  private startDash(ax: number): void {
    if (!this.dash.start(ax)) return;
    if (this.g.inside.on) this.g.inside.through();
    this.flung = false;
    this.blown = 0;
    if (this.dash.falling) this.dropT = P.dashTime;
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
    const kind = this.coyote > 0 ? "ground" : this.wallT > 0 ? "wall" : this.hasDouble ? "double" : null;
    if (!kind || !input.take("jump")) return;
    this.jump(kind);
  }

  private jump(from: "ground" | "wall" | "double"): void {
    const { g } = this;
    this.blown = 0;
    this.hang = this.bounced = false;
    this.pose.squash(0.8, 1.22);
    if (from === "double") {
      // It goes on the way you were being thrown.
      this.vy = -P.double;
      this.hasDouble = false;
      this.pose.tumble(this.face);
      g.fx.ring(this.x, this.y + 20, 8, 34, g.backdrop.theme.text, 3, 0.22);
    } else {
      this.vy = -P.jump;
      this.flung = false;
      if (from === "wall") {
        this.vx = this.wallAway * P.wallKick;
        this.recoil = 0.13;
        this.wallT = 0;
        g.dust(this.x - this.wallAway * 20, this.y, 5);
      } else g.dust(this.x, this.y + 20, 5);
    }
    this.coyote = 0;
    this.ground = null;
    audio.player.jump(from === "double");
  }

  // --- what is done to you ----------------------------------------------------------------------------------------

  /**
   * The blade met something. Bodies react before eyes do, so this is where the game is felt. `give` is how much
   * spring there is in it: 1, unless it is a bell that has had no time to settle.
   */
  recoilFrom(dir: Dir, heavy: boolean, give = 1): void {
    this.refresh();
    this.dash.stop();
    this.flung = false;
    if (dir === "down") {
      this.vy = -BOUNCE * give;
      this.bounced = this.hang = true;
      this.floats = 0;
      this.pose.bounce(give);
      this.g.wind.push(this.x, this.y + 50, 0, 520 * give, 150);
    } else if (!this.ground) {
      const lift = FLOAT[Math.min(this.floats, FLOAT.length - 1)];
      this.vy = Math.min(this.vy, -lift);
      this.bounced = this.hang = true;
      // With the HAND's face on, and the jump held, one is as good as the last.
      if (!(this.g.input.held.jump && has(this.g, "lid"))) this.floats++;
    }
    if (dir === "side") {
      this.vx = -this.face * (heavy ? 230 : 150);
      this.recoil = 0.1;
    }
  }

  /** You are in something that floats you: up, faster and faster, as far as this. It gives you everything back. */
  buoy(push: number, most: number, dt: number): void {
    this.refresh();
    this.vy = Math.min(this.vy, Math.max(-most, this.vy - (P.gravity + push) * dt));
    this.bounced = this.hang = true;
    this.flung = false;
    this.floats = 0;
    this.ground = null;
  }

  /** Down on a string. */
  nock(s: Bowstring): void {
    this.string = s;
    this.vx = this.vy = this.floats = 0;
    this.dash.stop();
    this.pose.roll = 0;
    this.coyote = this.wallT = 0;
    this.flung = false;
    this.refresh();
  }

  /** And off it again. */
  fling(vx: number, vy: number): void {
    this.string = null;
    this.vx = vx;
    this.vy = vy;
    this.floats = this.blown = 0;
    this.dash.stop();
    this.bounced = this.hang = this.flung = true;
    this.refresh();
    this.pose.squash(0.62, 1.5);
    this.pose.lean = Math.atan2(vx, -vy);
    if (Math.abs(vx) < 200) return;
    // Turning over and pulled out long at once would be a shape it isn't.
    this.pose.squash(0.8, 1.26);
    this.face = Math.sign(vx);
    this.pose.tumble(this.face);
  }

  /** Off your feet, and down over there. It doesn't hurt. */
  blow(x: number, y: number, up: number): void {
    this.refresh();
    this.stun = this.recoil = 0;
    this.dash.stop();
    this.blade.swing = null;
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
    this.pose.startle();
    this.pose.squash(1.35, 0.7);
    this.pose.tumble(Math.sign(this.vx) || 1, 2);
  }

  /** Struck from over there. Returns true if it landed. The edge that breaks is the one that faced the blow. */
  hurt(fromX: number, fromY: number): boolean {
    if (this.dead || this.invuln > 0 || this.grace > 0 || this.dashing) return false;
    const { g } = this;
    const dx = fromX - this.x;
    g.melody.land();
    g.melody.stumble();
    if (!g.road && g.scene !== "inside") {
      const i = facing(dx, fromY - this.y).find((e) => this.edges[e]);
      if (save.unbreakable) g.run.spared = true;
      else if (i !== undefined) this.edges[i] = false;
    }
    this.vx = 420 * (dx === 0 ? -this.face : -Math.sign(dx));
    this.vy = -470;
    this.ground = this.string = null;
    this.flung = false;
    this.stun = 0.18;
    this.invuln = P.invulnerable;
    this.blade.swing = null;
    this.pose.hurt();
    // Out of the edge that was hit, and not across your face: that is the picture the world holds still on.
    const at = Math.atan2(fromY - this.y, dx);
    g.fx.burst(this.x + Math.cos(at) * 28, this.y + Math.sin(at) * 28, 12, g.backdrop.theme.playerEdge, 460, at, 1.3);
    g.fx.shake(12);
    g.clock.freeze(0.11);
    audio.player.hurt();
    g.falls.hurt();
    return true;
  }

  /** Mends one edge, if one is broken. */
  heal(): boolean {
    const i = this.edges.indexOf(false);
    if (i < 0) return false;
    this.edges[i] = true;
    this.mend[i] = 0;
    this.pose.squash(1.3, 1.3);
    this.pose.cheer();
    return true;
  }

  /** The thorns along the bottom of everything. */
  private spikes(): void {
    const { bounds, road, arena, safeSpikes } = this.g;
    if (this.y + 20 < bounds.bed) return;
    const floor = road ? null : arena.groundAt(this.x);
    if (floor !== null && floor < SPIKE_Y) return;
    if (safeSpikes) {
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
}
