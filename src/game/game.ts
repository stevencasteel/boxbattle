import { ACTS } from "./acts";
import { Arena, OPEN_FLOOR, type Bell, type Wheel } from "./arena";
import { audio } from "./audio";
import { BIRTH, bodies, ends, point, stepFoe, stepShot, stings, summon, orb, type Foe, type Shot } from "./foes";
import { Fx } from "./fx";
import { Input } from "./input";
import { King } from "./king";
import { BLOOD, RED, THEMES, mix, type RGB, type Theme } from "./palette";
import { PATHS, type Path } from "./path";
import { Player, type Box, type Dir } from "./player";
import { persist, save } from "./save";
import { skyline, type Mood } from "./score";
import { DT, FLOOR, L, LANES, MERCY_FLOOR, MERCY_NOTES, MERCY_STEP, PHASES, PLAYER, PHRASE, R, SIDE, SIZE, SPIKE_Y, SUN, T, laneMid } from "./tuning";
import { WORDMARK } from "./render/wordmark";
import { AFTER_FALL, ARRIVES, FOUR, HAD_FOUR, LISTENS, RETURNS, RULE, SO_IT_ENDS, WALK } from "./words";

/** `turn` is everything between a phrase and whatever comes after it: he is talking, you can't be hurt. */
export type Scene = "title" | "intro" | "fight" | "turn" | "path" | "dead" | "ending" | "home" | "done";

export interface Result {
  time: number;
  deaths: number;
  notes: number;
  best: number;
  record: boolean;
  first: boolean;
}

export interface Word {
  text: string;
  y: number;
  size: number;
  t: number;
  life: number;
  /** Display lettering for the king's name; otherwise it is speech. */
  title: boolean;
}

export interface Core {
  x: number;
  y: number;
  px: number;
  py: number;
  vy: number;
  sq: number;
  sqV: number;
  calm: number;
  landed: boolean;
  /** His eyes, which are the same as yours. */
  open: number;
  openTo: number;
  blink: number;
  lookX: number;
  lookY: number;
  vx: number;
  /** A step rather than a landing. */
  soft: boolean;
  size: number;
  /** Somewhere to be, other than beside you. */
  to: number | null;
}

/** Where on the way round we are, when we are not at a corner. */
export interface Road {
  path: Path;
  /** 0 up, 1 right, 2 down, 3 left. */
  side: number;
  /** Ledges reached. */
  leg: number;
}

type Script = Generator<void, void, void>;

const DOWNWARD = PATHS[2].themes[0];

function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}

const near = (x: number, y: number, r: number, b: Box): boolean => {
  const cx = Math.max(b.x0, Math.min(b.x1, x));
  const cy = Math.max(b.y0, Math.min(b.y1, y));
  return (cx - x) ** 2 + (cy - y) ** 2 <= r * r;
};

export class Game {
  readonly input = new Input();
  readonly fx = new Fx();
  readonly arena = new Arena();
  readonly player = new Player(this);
  readonly king = new King(this);
  shots: Shot[] = [];
  foes: Foe[] = [];

  scene: Scene = "title";
  paused = false;
  theme: Theme = THEMES.light;
  /** A theme change spreads as a circle; outside it is still the old one. */
  wipe: { x: number; y: number; r: number; from: Theme } | null = null;
  word: Word | null = null;
  /** The wall runs off the canvas and becomes the page, so its colour is shared with the document. */
  wall: RGB = THEMES.light.wall;

  /** Strikes since the player last stood on something. */
  chain = 0;
  /** Notes of this phrase, which is what the pipes show. */
  lit = 0;
  /** Notes you begin with. He is not a monster. */
  private kept = 0;
  /** Seven down. 0 to 1 as the square closes round him. */
  mark = 0;
  /** How tall each pipe stands: the shape of the riff. */
  readonly tops = skyline("title");
  private riff: Mood = "title";
  readonly glow = new Array<number>(LANES).fill(0);
  readonly pulse = new Array<number>(LANES).fill(0);
  /** The pipes are loose in their sockets: anything heavy sets them rocking, nearest first. */
  readonly jolt = new Array<number>(LANES).fill(0);
  private readonly joltV = new Array<number>(LANES).fill(0);
  private quakes: { x: number; t: number; amp: number }[] = [];
  /** Radius of the sun. It is as far away as he is. */
  sun: number = SUN.near;
  /** Pieces of him you have sent back to it. */
  private sparks = 0;
  private blaze = 0;

  time = 0;
  run = 0;
  /** Which phrase we are on. */
  act = 0;
  road: Road | null = null;
  /** The corner we are at, or the one we left. 0 to 3. */
  stop = 0;
  /** Pieces of him hung along the way down so far. */
  private shedN = 0;
  /** The road is still lying about, just out of the window. */
  private littered = false;
  /** What the window is looking at. It moves along the road and nowhere else. */
  readonly cam = { x: 0, y: 0, px: 0, py: 0 };
  /** The edges of what can be reached, and how deep the thorns lie. */
  bounds = { l: L, r: R, t: T, bed: SPIKE_Y };
  /** How far out the thorns at the bottom are, 0 to 1. */
  rise = 0;
  /** And where, even after they have gone. */
  thorny: number = SPIKE_Y;
  deaths = 0;
  private deathsHere = 0;
  /** Slips on this stretch of road. After a couple, it shows you the way. */
  slips = 0;
  /** Every note struck this run. */
  notes = 0;
  private foeTimer = 0;
  private waveN = 0;
  /** Seconds until each fixture is hung again. */
  private rehang: number[] = [];
  private hold = 0;
  private rate = 1;
  private slowT = 0;
  /** Lane shutters for the retry: 0 open, 1 shut. */
  shutter = 0;
  /** The title's eye: 0 closed, 1 open. */
  eye = 0;
  /** The king with everything taken off him. */
  core: Core | null = null;
  /** When both of them are looking at the same thing. */
  gaze: { x: number; y: number } | null = null;

  private show: Script | null = null;
  private seed = 1;
  private listeners = new Set<() => void>();
  result: Result | null = null;
  /** The QA harness drives the clock itself. */
  manual = false;
  redraw: () => void = () => {};

  constructor() {
    this.toTitle();
  }

  // --- small services ---------------------------------------------------------------------------------------

  /** Gameplay randomness is seeded so a run can be replayed; decoration uses Math.random. */
  rand(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  reseed(n: number): void {
    this.seed = n | 0;
  }

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private tell(): void {
    for (const fn of this.listeners) fn();
  }

  private go(scene: Scene): void {
    this.scene = scene;
    this.tell();
  }

  setPaused(p: boolean): void {
    if (this.paused === p) return;
    this.paused = p;
    this.input.clear();
    this.input.enabled = !p;
    this.tell();
  }

  get red(): RGB {
    return RED;
  }

  get unbreakable(): boolean {
    return save.unbreakable;
  }

  /** Nothing bites while anyone is talking, nor on the first climb, where a fall costs you the climb. */
  get safeSpikes(): boolean {
    if (this.scene === "path") return this.road?.side === 0 && this.road.leg === 0;
    return this.scene !== "fight";
  }

  /** How far round the square we are: 0 to 4. */
  get lap(): number {
    if (this.scene === "title") return 0;
    if (!this.road) return this.stop;
    const { path, side } = this.road;
    const { x, y } = this.player;
    return side + Math.max(0, Math.min(1, ((x - 500) * path.dx + (y - (path.dy > 0 ? 500 : 880)) * path.dy) / SIDE));
  }

  freeze(s: number): void {
    this.hold = Math.max(this.hold, s);
  }

  /** Time runs thick for a moment, then catches up with itself. */
  private slow(rate: number, s: number): void {
    this.rate = Math.min(this.rate, rate);
    this.slowT = Math.max(this.slowT, s);
  }

  /** A blow to the room, spreading out from x. */
  quake(x: number, amp: number): void {
    this.quakes.push({ x, t: 0, amp });
  }

  /** What there is to look at. */
  get focus(): { x: number; y: number } {
    if (this.core) return this.core;
    if (this.king.here) return this.king;
    return this.scene === "title" ? { x: 500, y: WORDMARK.eyeY } : this.sunAt;
  }

  /** The sun hangs in the window, not in the world. */
  private get sunAt(): { x: number; y: number } {
    return { x: SUN.x + this.cam.x, y: SUN.y + this.cam.y };
  }

  dust(x: number, y: number, n: number): void {
    this.fx.burst(x, y, n, this.theme.slab, 200, -Math.PI / 2, 1.3, 500);
  }

  private say(text: string, life = 2.2, size = 54, y = 230, title = false): void {
    this.word = { text, y, size, t: 0, life, title };
  }

  private setTheme(to: Theme, x: number, y: number): void {
    if (to === this.theme) return;
    this.wipe = { x: x - this.cam.x, y: y - this.cam.y, r: 0, from: this.theme };
    this.theme = to;
  }

  private snapTheme(to: Theme): void {
    this.wipe = null;
    this.theme = to;
    this.wall = to.wall;
  }

  // --- the frame ---------------------------------------------------------------------------------------------

  private acc = 0;
  /** Returns how far between ticks the picture should be drawn. */
  advance(dt: number): number {
    this.input.poll();
    if (this.paused) return 1;
    this.fx.settle(dt);
    if (this.hold > 0) {
      this.hold -= dt;
      return 1;
    }
    if (this.slowT > 0) this.slowT -= dt;
    else this.rate += (1 - this.rate) * (1 - Math.exp(-8 * dt));
    this.acc = Math.min(this.acc + dt * this.rate, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT;
      this.tick();
      if (this.hold > 0) {
        this.acc = 0;
        return 1;
      }
    }
    return this.acc / DT;
  }

  tick(): void {
    this.time += DT;
    if (this.scene === "fight" || this.scene === "path") this.run += DT;
    this.input.tick();
    this.show?.next();
    this.arena.update(DT);
    for (const b of this.arena.landed) {
      this.fx.shake(b.w > 100 ? 5 : 3, 0, 1);
      this.dust(b.x, b.y + b.h / 2, 4);
      audio.land(b.w > 100 ? 1 : 0.5);
    }
    this.player.update(DT);
    if (this.player.dashing && !this.player.dead) {
      const { x, y, sx, sy } = this.player;
      this.fx.ghosts.push({ x, y, sx, sy, life: 1 });
    }
    this.king.update(DT);

    for (const s of this.shots) stepShot(this, s, DT);
    for (const f of this.foes) stepFoe(this, f, DT);
    this.shots = this.shots.filter((s) => s.alive);
    this.foes = this.foes.filter((f) => f.alive);
    if (this.scene === "fight") this.muster();
    if (this.scene === "fight" || this.scene === "path") this.contacts();
    if (this.road) this.travel(this.road);
    this.stepCam();
    this.stepFlyers();
    this.stepCore();
    this.fx.update(DT);
    this.wall = mix(this.wall, this.theme.wall, 1 - Math.exp(-5 * DT));

    this.blaze = Math.max(0, this.blaze - DT);
    if (this.blaze === 0 && this.lit === LANES) this.lit = 0;
    const seven = this.scene === "fight" && this.lit === PHRASE - 1;
    this.mark += ((seven ? 1 : 0) - this.mark) * (1 - Math.exp(-(seven ? 9 : 16) * DT));
    const line = skyline(this.riff);
    for (let i = 0; i < LANES; i++) {
      this.tops[i] += (line[i] - this.tops[i]) * (1 - Math.exp(-(3 + i * 0.35) * DT));
      const on = i < this.lit ? 1 : 0;
      this.glow[i] += (on - this.glow[i]) * (1 - Math.exp(-(on ? 24 : 7) * DT));
      this.pulse[i] *= Math.exp(-7 * DT);
      for (const q of this.quakes) {
        const d = Math.abs(laneMid(i) - q.x) / 1500;
        if (d >= q.t && d < q.t + DT) this.joltV[i] += 620 * q.amp * Math.exp(-d * 2.4);
      }
      this.joltV[i] += (-300 * this.jolt[i] - 9 * this.joltV[i]) * DT;
      this.jolt[i] += this.joltV[i] * DT;
    }
    if (this.bounds.bed < Infinity) this.thorny = this.bounds.bed;
    const out = this.bounds.bed < Infinity && this.scene !== "title" && this.scene !== "done" ? 1 : 0;
    this.rise += (out - this.rise) * (1 - Math.exp(-5 * DT));
    for (const q of this.quakes) q.t += DT;
    this.quakes = this.quakes.filter((q) => q.t < 0.8);
    this.sun += (this.sunSize() - this.sun) * (1 - Math.exp(-2.6 * DT));
    if (this.word && (this.word.t += DT) > this.word.life) this.word = null;
    if (this.wipe) {
      this.wipe.r += (500 + this.wipe.r * 3.2) * DT;
      if (this.wipe.r > 1500) this.wipe = null;
    }
    if (this.scene === "title") this.eye += ((this.chain > 0 || this.eye > 0.5 ? 1 : 0) - this.eye) * Math.min(1, 8 * DT);
    for (const s of this.fx.streaks) {
      if (this.player.dashing) {
        s.x1 = this.player.x;
        s.y1 = this.player.y;
        s.life = 1;
      }
    }
  }

  private sunSize(): number {
    if (this.scene === "title" || this.scene === "done" || this.scene === "home") return SUN.near;
    if (this.scene === "intro" && !this.king.here) return SUN.near;
    const at = [...PHASES.map((p) => p.sun), 132, SUN.near];
    const i = Math.floor(this.lap);
    // On the way down it is you who brings it back.
    if (i === 2 && this.road) return at[2] + (at[3] - at[2]) * Math.min(1, this.sparks / 8);
    return at[i] + ((at[i + 1] ?? at[i]) - at[i]) * (this.lap - i);
  }

  /** The tune the pipes are standing in. */
  private play(m: Mood, after = 0): void {
    this.riff = m;
    audio.enter(m, after);
  }

  // --- the melody ----------------------------------------------------------------------------------------------

  anythingIn(b: Box): boolean {
    if (this.king.live && near(this.king.x, this.king.y, this.king.r * 0.9, b)) return true;
    if (this.foes.some((f) => f.age > BIRTH && bodies(f).some(([x, y]) => near(x, y, f.r, b)))) return true;
    if (this.shots.some((s) => s.kind === "point" && s.mode !== "struck" && near(s.x, s.y, s.r, b))) return true;
    return this.arena.bells.some((c) => this.bellIn(c, b)) || this.arena.wheels.some((w) => near(w.x, w.y, w.r, b));
  }

  private bellIn(c: Bell, b: Box): boolean {
    return !c.falling && c.rest <= 0 && c.born > 0.6 && c.lift < 20 && b.x1 > c.x - c.w / 2 && b.x0 < c.x + c.w / 2 && b.y1 > c.y - c.h / 2 && b.y0 < c.y + c.h / 2;
  }

  /** The blade's box this tick. One swing is one note, however much it meets. */
  strike(box: Box, dir: Dir): boolean {
    const { king, player: p, fx } = this;
    const hitKing = king.live && near(king.x, king.y, king.r * 0.9, box);
    const foes = this.foes.filter((f) => f.alive && f.age > BIRTH && bodies(f).some(([x, y]) => near(x, y, f.r + 4, box)));
    const bells = this.arena.bells.filter((b) => this.bellIn(b, box));
    const wheels = this.arena.wheels.filter((w) => near(w.x, w.y, w.r + 4, box));
    const shots = this.shots.filter((s) => s.alive && s.mode !== "struck" && near(s.x, s.y, s.r + (s.kind === "point" ? 12 : 6), box));

    if (!hitKing && !foes.length && !bells.length && !wheels.length && !shots.length) {
      // Thorns will hold you up, but they don't sing.
      const bed = box.y1 > this.bounds.bed && (this.road || this.arena.groundAt(p.x) === null);
      if (dir === "down" && (bed || this.arena.pricks(box.x0 + 14, box.y0, box.x1 - 14, box.y1, 0))) {
        p.recoilFrom("down", false);
        fx.burst(p.x, Math.min(p.y + 70, this.bounds.bed), 5, BLOOD, 220, -Math.PI / 2, 0.9);
        audio.land(1);
        return true;
      }
      return false;
    }

    const flying = p.airborne;
    const fighting = this.scene === "fight";
    const held = fighting && this.lit === PHRASE - 1 && !hitKing;
    if (flying) {
      this.chain++;
      this.notes++;
      if (!held) this.lit = (this.lit % PHRASE) + 1;
      this.blaze = this.lit === PHRASE ? 0.5 : 0;
    }
    const i = flying ? this.lit - 1 : 0;
    this.pulse[i] = 1;
    audio.setChain(this.lit);

    const out = dir === "down" ? Math.PI / 2 : dir === "up" ? -Math.PI / 2 : p.face > 0 ? 0 : Math.PI;
    const damage = 1 + (i >> 1);
    const points = shots.filter((s) => s.kind === "point");
    const main = hitKing ? king : (points[0] ?? foes[0] ?? bells[0] ?? wheels[0] ?? shots[0]);
    const size = hitKing ? king.r : 18;
    const cx = Math.max(box.x0, Math.min(box.x1, main.x)) - Math.cos(out) * size * 0.4;
    const cy = Math.max(box.y0, Math.min(box.y1, main.y)) - Math.sin(out) * size * 0.4;

    for (const s of shots) {
      if (s.kind === "point") {
        // It is yours now.
        s.mode = "struck";
        s.age = 0;
        s.vx = Math.cos(out) * 900;
        s.vy = Math.sin(out) * 900;
        fx.ring(s.x, s.y, 14, 74, this.theme.player, 6, 0.28);
        fx.shake(6, Math.cos(out), Math.sin(out));
        continue;
      }
      s.alive = false;
      fx.burst(s.x, s.y, 4, RED, 240, out);
    }
    for (const f of foes) {
      f.flash = 0.09;
      f.sqV += dir === "side" ? -7 : 9;
      f.vx += Math.cos(out) * 260;
      f.vy += Math.sin(out) * 260;
      if (f.kind === "shell" && f.mode === 0) {
        f.mode = 1;
        f.t = 0;
        audio.clank();
        continue;
      }
      f.hp -= damage;
      if (f.hp <= 0) this.slay(f, out);
    }
    for (const b of bells) {
      b.ring = 1;
      b.av += (b.letter ? 2.6 : 0.34) * (dir === "side" ? p.face : b.x > p.x ? 1 : -1);
      b.sqV = dir === "side" ? -4.5 : 4.5;
      // On the road you may stay on one as long as you like, and wait for your moment. In a fight you have to move.
      b.rest = b.spent = b.letter ? 0.2 : b.of === "road" ? 0.3 : 1.1;
    }
    for (const w of wheels) this.spark(w, out);
    if (bells.length && !bells[0].letter) fx.ring(bells[0].x, bells[0].y, 20, 62, this.theme.text, 3, 0.4);
    if (!hitKing || !flying) king.calm();
    if (hitKing) {
      if (flying && this.lit < PHRASE) king.crowd();
      king.struck(Math.cos(out), Math.sin(out), damage);
      fx.shake(3 + i * 0.7, Math.cos(out), Math.sin(out));
    }
    fx.burst(cx, cy, hitKing ? 7 + i : 5, this.theme.text, 420, out + Math.PI, 0.9);
    if (this.scene !== "title") fx.ring(cx, cy, 6, 30 + i * 3, this.theme.text, 4, 0.16);
    if (flying && !held) this.fly(cx, cy, i);
    const round = Math.floor(Math.max(0, this.chain - 1) / PHRASE);
    audio.note(i, round, main.x - this.cam.x, hitKing ? "king" : points.length || wheels.length ? "point" : foes.length ? "mote" : bells.length ? "bell" : "shot");
    p.recoilFrom(dir, hitKing);
    this.anchor = { x: p.x, y: main.y - 60 };
    this.freeze(hitKing ? 0.045 + i * 0.006 : points.length ? 0.075 : wheels.length ? 0.045 : 0.03);

    if (flying && !held && fighting && this.lit === PHRASE - 1) audio.ready();
    if (flying && this.lit === PHRASE) {
      if (fighting) this.complete();
      else this.mend();
    }
    if ((this.scene === "title" || this.scene === "done") && this.eye > 0.6 && bells.some((b) => b.letter === "O")) this.begin();
    return true;
  }

  /** A note leaves for its pipe. Pipes are in the window, so it is too. */
  private fly(x: number, y: number, i: number): void {
    const [sx, sy] = [x - this.cam.x, y - this.cam.y];
    this.fx.flyers.push({ x: sx, y: sy, sx, sy, t: 0, delay: 0, bend: (sx - laneMid(i)) * 0.25, lane: i });
  }

  private spark(w: Wheel, out: number): void {
    w.kick = 1;
    this.fx.burst(w.x, w.y, 6, this.theme.text, 520, out + Math.PI, 1.1);
    this.fx.shake(5, Math.cos(out), Math.sin(out));
  }

  /** A whole phrase, on the way somewhere: one edge back, and carry on. */
  private mend(): void {
    const { fx, player: p } = this;
    audio.mend();
    fx.ring(p.x, p.y, 20, 240, this.theme.lit, 10, 0.5);
    fx.shake(5);
    this.freeze(0.06);
    this.pulse.fill(1);
    if (p.heal()) audio.heal();
  }

  /** A whole phrase, and he was the end of it. Whatever this place was, it is over. */
  private complete(): void {
    const { fx, king, player: p } = this;
    const { corner } = ACTS[this.act];
    audio.phrase();
    this.blaze = 99;
    fx.flash = 0.8;
    fx.ring(p.x, p.y, 20, 420, this.theme.text, 14, 0.6);
    fx.ring(king.x, king.y, king.r, 560, this.theme.lit, 16, 0.8);
    fx.shake(14);
    this.freeze(0.2);
    this.slow(0.22, 0.32);
    this.quake(king.x, 1.2);
    this.pulse.fill(1);
    for (let i = 0; i < LANES; i++) {
      const y = this.tops[i];
      fx.flyers.push({ x: laneMid(i), y, sx: laneMid(i), sy: y, t: 0, delay: 0.1 + i * 0.045, bend: (i - 3.5) * 40, lane: null });
    }
    king.live = false;
    king.quiet();
    this.clearShots();
    this.clearFoes();
    p.invuln = 9;
    while (p.heal());
    this.deathsHere = this.kept = 0;
    const next = ACTS[++this.act];
    this.go("turn");
    this.show = !next ? this.collapse() : next.corner === corner ? this.change() : this.flee();
  }

  /** One of his own points, sent home. */
  returned(s: Shot): void {
    const { king, fx } = this;
    const a = Math.atan2(s.vy, s.vx);
    fx.burst(s.x, s.y, 18, this.theme.player, 620, a + Math.PI, 1);
    if (!king.live) {
      // Nobody to give it back to but the light.
      this.sparks++;
      fx.ring(s.x, s.y, 30, 260, this.theme.text, 6, 0.5);
      return;
    }
    king.struck(Math.cos(a), Math.sin(a), 5);
    king.stagger();
    fx.shake(12, Math.cos(a), Math.sin(a));
    fx.ring(king.x, king.y, king.r * 0.6, king.r * 2.6, this.theme.player, 9, 0.35);
    this.freeze(0.09);
    audio.returned();
    // It counts, too.
    if (this.lit < PHRASE - 1 && this.player.airborne) {
      this.lit++;
      this.pulse[this.lit - 1] = 1;
      this.fly(king.x, king.y, this.lit - 1);
      audio.setChain(this.lit);
      if (this.lit === PHRASE - 1) audio.ready();
    }
  }

  private stepFlyers(): void {
    const { king, fx } = this;
    for (const f of fx.flyers) {
      if (f.delay > 0) {
        f.delay -= DT;
        continue;
      }
      const home = f.lane !== null;
      f.t = Math.min(1, f.t + DT / (home ? 0.22 : 0.32));
      const e = f.t * f.t;
      if (home) {
        const i = f.lane as number;
        f.x = f.sx + (laneMid(i) - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
        f.y = f.sy + (this.tops[i] - f.sy) * e - Math.sin(f.t * Math.PI) * 50;
        if (f.t >= 1) {
          this.joltV[i] += 190;
          this.pulse[i] = Math.max(this.pulse[i], 0.55);
          fx.burst(f.x + this.cam.x, f.y + this.cam.y, 3, this.theme.lit, 200, -Math.PI / 2, 0.9);
        }
        continue;
      }
      f.x = f.sx + (king.x - this.cam.x - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
      f.y = f.sy + (king.y - this.cam.y - f.sy) * e - Math.sin(f.t * Math.PI) * 60;
      if (f.t >= 1) {
        king.struck(0, 0, 2);
        fx.burst(king.x, king.y, 4, this.theme.lit, 480);
      }
    }
    fx.flyers = fx.flyers.filter((f) => f.t < 1);
  }

  /** Both feet on the ground. The song stops. */
  dropChain(): void {
    if (this.chain === 0) return;
    this.king.calm();
    if (this.blaze <= 0) {
      audio.dropped(this.lit);
      this.lit = this.scene === "fight" ? this.kept : 0;
    }
    this.chain = 0;
    audio.setChain(this.scene === "fight" ? this.kept : 0);
  }

  // --- the fight ---------------------------------------------------------------------------------------------------

  /** The court comes on in acts: never the next until this one is finished with. */
  private muster(): void {
    const { court } = ACTS[this.act];
    court.fixtures.forEach((call, i) => {
      this.rehang[i] = (this.rehang[i] ?? 0) - DT;
      if (this.rehang[i] <= 0 && !this.foes.some((f) => f.kind === call[0] && f.lane === call[1])) {
        summon(this, call);
        this.rehang[i] = 9;
      }
    });
    this.foeTimer -= DT;
    if (this.foeTimer > 0 || this.king.pipes.length || this.foes.some((f) => f.kind !== "plumb")) return;
    for (const call of court.waves[this.waveN]) summon(this, call);
    this.waveN = this.waveN + 1 < court.waves.length ? this.waveN + 1 : court.from;
    this.foeTimer = 1.5;
  }

  private slay(f: Foe, out: number): void {
    f.alive = false;
    this.foeTimer = Math.max(this.foeTimer, 2.2);
    if (f.kind === "plumb") this.rehang = this.rehang.map(() => 9);
    for (const [x, y] of f.kind === "twins" ? ends(f) : [[f.x, f.y]]) {
      this.fx.burst(x, y, 8, RED, 380, out, 1);
      this.fx.chunk(x, y, out + (Math.random() - 0.5) * 0.5, 520, f.r * 1.9, f.r * 1.7, RED);
      this.fx.ring(x, y, f.r, f.r * 2.4, RED, 5, 0.25);
    }
  }

  private contacts(): void {
    const { player: p, king } = this;
    if (p.dead) return;
    const h = 13;
    const box: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
    for (const w of this.arena.wheels) if (near(w.x, w.y, w.r * 0.84, box) && p.hurt(w.x, w.y)) return;
    // Thorns only bite what is coming at them. Brushing past on the way out is free.
    const thorn = this.arena.pricks(p.x - 17, p.y - 17, p.x + 17, p.y + 17, 10);
    const into = thorn && { u: p.vy >= 0, d: p.vy <= 0, l: p.vx >= 0, r: p.vx <= 0 }[thorn.way];
    if (thorn && into && p.hurt(thorn.way === "l" ? p.x + 40 : thorn.way === "r" ? p.x - 40 : p.x, thorn.way === "u" ? p.y + 60 : thorn.way === "d" ? p.y - 60 : p.y)) return;
    if (king.live && !king.fleeing && near(king.x, king.y, king.r * 0.74, box) && p.hurt(king.x, king.y)) return;
    const pipe = king.pipeHits(box.x0, box.x1);
    if (pipe && p.hurt(p.x, p.y - 60)) return;
    for (const f of this.foes) if (stings(f, p.x, p.y, h) && p.hurt(f.x, f.y)) return;
    for (const s of this.shots) {
      if (s.mode === "struck") continue;
      if (near(s.x, s.y, s.r * 0.75, box) && p.hurt(s.x, s.y)) {
        // His points go on their way; they are still his.
        if (s.kind !== "point") s.alive = false;
        return;
      }
    }
  }

  private clearShots(): void {
    for (const s of this.shots) this.fx.burst(s.x, s.y, 2, RED, 200);
    this.shots.length = 0;
    this.king.recall();
  }

  private clearFoes(): void {
    for (const f of this.foes) this.fx.burst(f.x, f.y, 7, RED, 300);
    this.foes.length = 0;
  }

  // --- the way round ----------------------------------------------------------------------------------------------------

  /** Open the frame on one side, and put a road there. */
  private lay(side: number): void {
    const path = PATHS[side];
    const { dx, dy } = path;
    this.arena.pave(path, side < 2 ? ACTS[this.act].layout : OPEN_FLOOR);
    if (side === 3) this.arena.stand(WORDMARK.letters, -SIDE, "next");
    this.road = { path, side, leg: 0 };
    this.bounds = { l: L + Math.min(0, dx * SIDE), r: R + Math.max(0, dx * SIDE), t: T + Math.min(0, dy * SIDE), bed: side < 2 ? SPIKE_Y : Infinity };
    this.shedN = this.slips = 0;
    this.chain = this.lit = this.blaze = 0;
    this.play(path.mood);
  }

  private travel(r: Road): void {
    const { path, side } = r;
    const { player: p, king } = this;
    const ahead = (q: { x: number; y: number }) => (q.x - p.x) * path.dx + (q.y - p.y) * path.dy;
    if (this.scene === "path") {
      const rest = path.rests[r.leg];
      if (rest && (p.ground?.id === `rest${r.leg}` || ahead(rest) < -240)) this.reach(r);
      for (const s of path.streams ?? []) {
        const t = this.arena.t + s.ph;
        if (s.leg === r.leg && ahead(s) > 230 && Math.floor(t / s.every) !== Math.floor((t - DT) / s.every)) this.drop(s, 0);
      }
    }
    // Nothing he throws gets as far as a ledge. You can stand there and watch how they come.
    const home = path.rests[r.leg - 1];
    if (home && path.dx)
      for (const s of this.shots) {
        if (s.kind !== "orb" || (s.x - home.x) * path.dx > home.w / 2 + 50) continue;
        s.alive = false;
        this.fx.burst(s.x, s.y, 3, RED, 160);
      }
    if (side === 0 && r.leg > 0) {
      // The thorns come up after you.
      const { bounds: b } = this;
      b.bed = Math.max(path.rests[r.leg - 1].y + 190, Math.min(b.bed, this.cam.y + SIZE + 40) - 700 * DT);
    }
    if (side < 2) {
      const [last] = path.perches.slice(-1);
      const at = path.perches.find((q) => ahead(q) > 330) ?? last;
      king.tx = at.x;
      king.ty = at.y;
      king.sTo = 0.8;
    } else if (side === 2) this.tumble(path);

    const { x, y } = p;
    const there = [y < FLOOR - 30 - SIDE, x > SIDE + L + 36, !!p.ground && y > SIDE + 800, x < 760 - SIDE][side];
    if (there && !p.dead) this.arrive(r);
  }

  private drop(s: { x: number; y: number; vx: number; vy: number }, age: number): void {
    const v = Math.hypot(s.vx, s.vy);
    this.shots.push({ ...orb(s.x + s.vx * age, s.y + s.vy * age, Math.atan2(s.vy, s.vx), v), r: 15, age: 1 });
  }

  /** Whatever hangs or falls along this stretch, as if it had always been there. */
  private stock(r: Road): void {
    this.shots.length = 0;
    for (const s of r.path.streams ?? []) {
      if (s.leg !== r.leg) continue;
      const since = (this.arena.t + s.ph) % s.every;
      const home = r.path.rests[r.leg - 1];
      const far = Math.abs(s.vx ? (s.x - home.x - home.w / 2 - 50) / s.vx : (home.y - s.y) / s.vy);
      for (let t = since; t < far; t += s.every) this.drop(s, t);
    }
    r.path.shed?.slice(0, this.shedN).forEach((q, i) => this.shots.push({ ...point(q.x, q.y, 0, 0, i, "loose"), age: 0.2 }));
  }

  /** A ledge. Breathe. */
  private reach(r: Road): void {
    const { player: p } = this;
    const rest = r.path.rests[r.leg];
    this.deathsHere = this.slips = 0;
    r.leg++;
    // What is behind you is only something to be confused by.
    this.arena.leave((b) => (b.x - rest.x) * r.path.dx + (b.y - rest.y) * r.path.dy < -40);
    if (r.path.streams?.some((s) => s.leg === r.leg)) this.stock(r);
    this.setTheme(r.path.themes[r.leg] ?? this.theme, rest.x, rest.y);
    this.fx.ring(rest.x, rest.y, 20, 200, this.theme.text, 5, 0.5);
    if (p.heal()) audio.heal();
    else audio.tick();
    const line = r.path.lines[r.leg - 1];
    if (line) this.say(line, 2.3, 50, 215);
  }

  /** He falls ahead of you, and comes apart as he goes. */
  private tumble(path: Path): void {
    const { king, player: p, fx } = this;
    if (!king.here) return;
    king.free = false;
    king.awe = 1;
    king.vx = (500 + Math.sin(this.time * 2.3) * 150 - king.x) * 3;
    king.vy = Math.max(0, Math.min(1000, (p.y + 400 - king.y) * 6));
    king.spinV = 2.2;
    const shed = path.shed ?? [];
    const next = shed[this.shedN];
    if (next && king.y > next.y - 30) {
      const { x, y, a } = king.lose(this.shedN + 1);
      this.shots.push({ ...point(next.x, next.y, a, 0, this.shedN, "loose") });
      fx.burst(x, y, 6, RED, 260, a);
      fx.ring(next.x, next.y, 60, 20, RED, 5, 0.3);
      audio.shed(this.shedN);
      this.shedN++;
    } else if (!next) this.square(king.x, king.y);
  }

  /** How fast anything can fall here. On the way down there is time to look around. */
  get falling(): number {
    return this.road?.side === 2 ? 520 : PLAYER.maxFall;
  }

  /** What is left when you take everything off. */
  private square(x: number, y: number): void {
    const { king, fx } = this;
    fx.ring(x, y, 20, 260, RED, 8, 0.6);
    fx.burst(x, y, 12, RED, 340);
    king.here = false;
    king.awe = 0;
    this.core = { x, y, px: x, py: y, vx: 0, vy: 200, sq: 0.5, sqV: 0, calm: 0, landed: false, soft: false, open: 0, openTo: 0, blink: 3, lookX: 0, lookY: 0.4, size: 40, to: null };
    audio.pop();
  }

  private arrive(r: Road): void {
    const { dx, dy } = r.path;
    this.heave(-dx * SIDE, -dy * SIDE);
    this.road = null;
    this.stop = r.side + 1;
    this.littered = true;
    this.bounds = { l: L, r: R, t: T, bed: r.side < 2 ? SPIKE_Y : Infinity };
    this.shots.length = 0;
    if (r.side < 2) {
      this.go("turn");
      this.show = this.corner();
    } else if (r.side === 2) {
      this.go("ending");
      this.show = this.ending();
    } else this.show = this.asleep();
  }

  /** Corners are all the same place. It is the rest of the world that moves. */
  private heave(dx: number, dy: number): void {
    const { player, king, core, fx, cam } = this;
    for (const o of [player, king, core, cam]) {
      if (!o) continue;
      o.x += dx;
      o.px += dx;
      o.y += dy;
      o.py += dy;
    }
    king.tx += dx;
    king.ty += dy;
    for (const o of [...fx.shards, ...fx.rings, ...fx.ghosts]) {
      o.x += dx;
      o.y += dy;
    }
    fx.streaks.length = 0;
    this.arena.shift(dx, dy);
  }

  /** The window follows along the road and nowhere else. It never zooms, and it never turns. */
  private anchor = { x: 0, y: 0 };
  private stepCam(): void {
    const { cam, player: p, road } = this;
    cam.px = cam.x;
    cam.py = cam.y;
    let x = 0;
    let y = 0;
    if (road) {
      const { dx, dy } = road.path;
      // Hold on the last thing they stood on or bounced off, not on them: a window that bobs is a window you
      // can't aim through. It only follows the body itself when that is about to leave.
      if (p.ground) this.anchor = { x: p.x, y: p.y };
      const a = this.anchor;
      if (dx) x = dx > 0 ? Math.max(0, Math.min(SIDE, p.x - 360)) : Math.min(0, Math.max(-SIDE, p.x - 600));
      if (dy < 0) y = Math.min(0, Math.max(-SIDE, Math.max(p.y - 760, Math.min(p.y - 260, a.y - 690))));
      if (dy > 0) y = Math.max(0, Math.min(SIDE, p.y - 300));
    }
    const k = 1 - Math.exp(-(road ? 7 : 4.5) * DT);
    cam.x += (x - cam.x) * k;
    cam.y += (y - cam.y) * k;
    if (road || !this.littered) return;
    if (Math.hypot(cam.x, cam.y) < 0.6) {
      cam.x = cam.y = 0;
      this.littered = false;
      this.arena.sweep();
    }
  }

  // --- scenes ---------------------------------------------------------------------------------------------------------

  toTitle(): void {
    this.setPaused(false);
    this.show = null;
    this.reset();
    this.snapTheme(THEMES.light);
    this.arena.morph(OPEN_FLOOR, true);
    this.arena.spell(WORDMARK.letters);
    this.sun = SUN.near;
    this.player.place(OPEN_FLOOR.start.x, OPEN_FLOOR.start.y);
    this.player.edges = [true, true, true, true];
    this.eye = 0;
    this.play("title");
    this.go("title");
  }

  private reset(): void {
    this.arena.clear();
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    this.king.quiet();
    this.king.here = this.king.live = false;
    this.wipe = null;
    this.word = null;
    this.core = null;
    this.gaze = null;
    this.road = null;
    this.littered = false;
    this.cam.x = this.cam.y = this.cam.px = this.cam.py = 0;
    this.bounds = { l: L, r: R, t: T, bed: SPIKE_Y };
    this.rise = 0;
    this.act = this.stop = this.kept = this.sparks = this.shedN = this.mark = 0;
    this.quakes.length = 0;
    this.jolt.fill(0);
    this.joltV.fill(0);
    this.waveN = 0;
    this.rehang = [];
    this.slowT = 0;
    this.chain = this.lit = this.blaze = 0;
    this.glow.fill(0);
    this.pulse.fill(0);
    this.run = this.deaths = this.deathsHere = this.notes = 0;
    this.shutter = 0;
    this.rate = 1;
    this.hold = 0;
    this.result = null;
    audio.setChain(0);
  }

  /** The eye is struck, and he wakes up. Every time. */
  begin(): void {
    if (this.scene !== "title" && this.scene !== "done") return;
    if (this.scene === "done") {
      const { x, y, face } = this.player;
      this.reset();
      this.arena.morph(OPEN_FLOOR, true);
      this.arena.stand(WORDMARK.letters, 0, "here");
      this.player.place(x, y);
      this.player.face = face;
      this.player.edges = [true, true, true, true];
      this.snapTheme(THEMES.light);
    }
    this.show = this.intro(500, WORDMARK.eyeY);
    this.go("intro");
  }

  private line(corner: number): string {
    return (save.wins > 0 ? RETURNS : ARRIVES)[corner];
  }

  private *intro(x: number, y: number): Script {
    const { king, arena, fx } = this;
    const [act] = ACTS;
    audio.bell();
    audio.still();
    fx.shake(12);
    this.freeze(0.2);
    for (const b of arena.bells) {
      if (b.letter) b.falling = { vx: (b.x - 500) * 0.9 + (Math.random() - 0.5) * 120, vy: -240 - Math.random() * 260, va: (Math.random() - 0.5) * 7 };
    }
    this.setTheme(act.theme, x, y);
    king.setAct(0, 1, false);
    king.here = true;
    king.x = king.px = x;
    king.y = king.py = y;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 390;
    king.s = 0.2;
    king.sTo = 0.72;
    king.awe = 0.7;
    yield* wait(0.62);
    // One point at a time, up to five; then all of them together.
    king.sTo = 1;
    yield* king.unfurl(0.13);
    fx.shake(9);
    fx.ring(king.x, king.y, king.r, 330, this.theme.text, 10, 0.5);
    this.quake(500, 0.8);
    audio.slam();
    this.riff = act.mood;
    // The bells come down once he has finished talking.
    arena.morph(act.layout, false, 2.6);
    this.say("APHELION", 2.1, 104, 205, true);
    yield* wait(1.35);
    king.gloat = 0.9;
    this.say(this.line(0), 1.9);
    yield* wait(1.1);
    this.notes = 0;
    this.engage(4);
    yield* wait(1.1);
    if (this.scene === "fight") this.say(RULE, 4.2, 38, 205);
  }

  /** On the beat, and you are both allowed to hurt each other again. */
  private engage(company: number): void {
    const { player: p, king } = this;
    this.play(ACTS[this.act].mood);
    this.foeTimer = company;
    this.waveN = 0;
    this.rehang = [];
    this.blaze = 0;
    this.chain = 0;
    this.lit = this.kept;
    audio.setChain(this.lit);
    p.invuln = Math.min(p.invuln, 1);
    this.go("fight");
    king.wake();
  }

  /** The phrase lands, and he has to stop and hear it ring. */
  private *reel(): Script {
    const { king } = this;
    audio.still();
    king.tx = 500;
    king.ty = 400;
    king.dizzy = 0.5;
    king.sTo = 0.8;
    yield* wait(0.5);
    king.awe = 1.3;
    this.say(LISTENS[this.act - 1], 1.9, 56, 215);
    yield* wait(1);
  }

  /** Same corner, another room entirely. */
  private *change(): Script {
    const { king, fx, arena } = this;
    const act = ACTS[this.act];
    yield* this.reel();
    this.setTheme(act.theme, king.x, king.y);
    arena.morph(act.layout, false, 0.7);
    king.setAct(this.act, 1);
    king.s = 0.6;
    king.flourish();
    fx.ring(king.x, king.y, king.r, 520, this.theme.text, 14, 0.7);
    fx.shake(12);
    this.quake(500, 1);
    audio.slam();
    this.play(act.mood);
    this.blaze = 0;
    yield* wait(1);
    this.engage(1.8);
  }

  /** He goes through the wall. What he leaves is a way out. */
  private *flee(): Script {
    const { king, fx } = this;
    const { corner: side } = ACTS[this.act - 1];
    const { dx, dy, themes } = PATHS[side];
    yield* this.reel();
    king.free = false;
    king.awe = 0;
    for (let t = 0; t < 0.42; t += DT) {
      king.vx = -dx * 260 * t;
      king.vy = -dy * 260 * t;
      king.sTo = 0.8 - t * 0.3;
      yield;
    }
    king.sTo = 1;
    king.vx = dx * 1900;
    king.vy = dy * 1900;
    king.spinV = 12;
    audio.rush();
    while (king.x < R - 30 && king.y > T + 30) yield;
    fx.shake(16);
    this.freeze(0.09);
    audio.slam();
    this.quake(king.x, 1.2);
    fx.burst(king.x, king.y, 26, this.theme.slab, 620, Math.atan2(-dy, -dx), 1.3);
    for (let i = 0; i < 7; i++) fx.chunk(king.x + (Math.random() - 0.5) * 160 * Math.abs(dy), king.y + (Math.random() - 0.5) * 160 * Math.abs(dx), Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 2, 420, 46, 34, this.theme.slab);
    fx.ring(king.x, king.y, 30, 380, this.theme.text, 14, 0.6);
    this.lay(side);
    this.setTheme(themes[0], king.x, king.y);
    this.player.invuln = 0.6;
    king.free = true;
    king.spinV = 0.35;
    this.go("path");
  }

  /** Another corner, two more points or four. */
  private *corner(): Script {
    const { king, fx, player: p } = this;
    const act = ACTS[this.act];
    audio.still();
    p.invuln = 9;
    while (p.heal());
    king.free = true;
    king.tx = 500;
    king.ty = 380;
    king.awe = 0.5;
    yield* wait(0.55);
    // He holds his breath.
    king.sTo = 0.6;
    for (let t = 0; t < 0.4; t += DT) {
      king.x += (Math.random() - 0.5) * 7 * (t / 0.4);
      yield;
    }
    this.setTheme(act.theme, king.x, king.y);
    this.riff = act.mood;
    king.setAct(this.act, 1, false);
    king.awe = 0.35;
    king.s = 0.6;
    audio.slam();
    fx.shake(10);
    this.quake(500, 1);
    yield* king.unfurl(act.corner === 1 ? 0.075 : 0.055);
    king.gloat = 1;
    this.say(this.line(act.corner), 2, 60);
    yield* wait(1.1);
    this.engage(2.5);
  }

  /** The last phrase. He lets go, and so does the floor. */
  private *collapse(): Script {
    const { king, fx, arena, player: p } = this;
    audio.still();
    audio.break();
    king.tx = 500;
    king.ty = 400;
    king.spinV = 0.12;
    king.awe = 99;
    arena.morph({ slabs: [], bells: [], start: OPEN_FLOOR.start }, false);
    yield* wait(0.9);
    this.say(LISTENS[this.act - 1], 1.7, 60, 215);
    for (let t = 0; t < 1; t += DT) {
      king.sTo = 1 - t * 0.2;
      king.x += (Math.random() - 0.5) * 8 * t;
      yield;
    }
    const { x, y, a } = king.lose(0);
    fx.chunk(x, y, a, 420, 44, 30, RED);
    audio.shed(0);
    yield* wait(0.45);
    king.free = false;
    king.vx = 0;
    king.vy = -260;
    while (king.y < SPIKE_Y) {
      king.vy += 2600 * DT;
      yield;
    }
    audio.slam();
    fx.shake(16, 0, 1);
    this.quake(king.x, 1.4);
    fx.burst(king.x, SPIKE_Y, 26, BLOOD, 700, -Math.PI / 2, 1.1);
    // And there is nothing under you either.
    this.lay(2);
    this.setTheme(DOWNWARD, king.x, SPIKE_Y);
    p.invuln = 0.8;
    this.go("path");
  }

  /** Four of them, and four of you. */
  private *ending(): Script {
    const { player: p, king, arena } = this;
    if (!this.core) this.square(king.x, Math.min(king.y, 700));
    const c = this.core!;
    this.setTheme(THEMES.light, p.x, p.y);
    audio.still();
    p.invuln = 99;
    while (p.heal());
    while (!c.landed) yield;
    yield* wait(0.9);
    // The first thing he sees is himself.
    c.openTo = 1;
    yield* wait(0.75);
    this.say(FOUR, 1.7, 60, 330);
    yield* wait(1.1);
    c.lookX = Math.sign(p.x - c.x) || 1;
    c.lookY = 0;
    yield* wait(0.9);
    this.say(HAD_FOUR, 3, 60, 330);
    // Walk over to him. Or don't; he will understand.
    for (let t = 0; t < 12 && Math.abs(p.x - c.x) > 66; t += DT) {
      c.lookX = Math.sign(p.x - c.x);
      yield;
    }
    c.sqV = -7;
    c.calm = 0.01;
    yield* wait(0.5);
    // The last side of the square. It goes the way he came from.
    while (Math.abs(this.cam.y) > 0) yield;
    if (arena.wheels.length) arena.sweep();
    this.gaze = { x: 40, y: 700 };
    this.lay(3);
    this.go("home");
    yield* wait(0.9);
    this.gaze = null;
    for (const [i, line] of WALK.entries()) {
      while (500 - p.x < 560 + i * 900) yield;
      this.say(line, 2.8, 54, 330);
    }
    for (;;) yield;
  }

  /** The room is just as it was, except for the hole in the O. */
  private *asleep(): Script {
    const c = this.core!;
    const { player: p, fx } = this;
    c.to = 500;
    for (let t = 0; t < 6 && Math.abs(c.x - 500) > 6; t += DT) yield;
    this.gaze = { x: 500, y: WORDMARK.eyeY };
    yield* wait(0.8);
    this.say(SO_IT_ENDS, 2.4, 54, 250);
    yield* wait(1.9);
    audio.still();
    c.sq = 0.6;
    yield* wait(0.18);
    audio.jump(true);
    const [x0, y0] = [c.x, c.y];
    for (let t = 0; t < 1; t += DT / 0.62) {
      c.landed = true;
      c.x = x0 + (500 - x0) * t;
      c.y = y0 + (WORDMARK.eyeY - y0) * t - Math.sin(t * Math.PI) * 120;
      c.size = 40 - 14 * t;
      c.sq = 1 + Math.sin(t * Math.PI) * 0.3;
      yield;
    }
    this.core = null;
    this.eye = 1;
    fx.ring(500, WORDMARK.eyeY, 20, 180, RED, 6, 0.5);
    fx.shake(4, 0, 1);
    for (const b of this.arena.bells) if (b.letter) b.sqV = 3.5;
    this.lit = 0;
    for (let i = 0; i < LANES; i++) {
      this.lit = i + 1;
      this.blaze = 99;
      this.pulse[i] = 1;
      this.joltV[i] += 260;
      audio.resolve(i);
      // You both look up as it climbs.
      this.gaze = { x: laneMid(i), y: this.tops[i] };
      yield* wait(i === LANES - 1 ? 1.2 : 0.24);
    }
    this.gaze = null;
    p.invuln = 0;
    this.finish();
  }

  private stepCore(): void {
    const c = this.core;
    if (!c) return;
    const { player: p, fx } = this;
    c.px = c.x;
    c.py = c.y;
    c.sqV += ((1 - c.sq) * 300 - c.sqV * 13) * DT;
    c.sq = Math.max(0.4, c.sq + c.sqV * DT);
    if (c.calm > 0) c.calm = Math.min(1, c.calm + DT * 0.3);
    c.blink -= DT;
    if (c.blink < -0.11) c.blink = 1.8 + Math.random() * 3;
    c.open += ((c.blink < 0 ? 0.1 : c.openTo) - c.open) * Math.min(1, (c.openTo && c.open < 0.7 && c.blink > 0 ? 7 : 26) * DT);
    const at = this.gaze ?? (this.scene === "home" ? (Math.sin(this.time * 0.7) > 0.2 ? p : this.sunAt) : null);
    if (at) {
      const d = Math.hypot(at.x - c.x, at.y - c.y) || 1;
      c.lookX += ((at.x - c.x) / d - c.lookX) * 10 * DT;
      c.lookY += ((at.y - c.y) / d - c.lookY) * 10 * DT;
    }
    const floor = FLOOR - 20 + (this.road?.side === 2 ? SIDE : 0);
    if (this.scene === "home" && c.size === 40) {
      // He keeps up. He is out of practice.
      const want = c.to ?? p.x + 78;
      c.vx += (Math.max(-390, Math.min(390, (want - c.x) * 5)) - c.vx) * 9 * DT;
      c.x += c.vx * DT;
      if (c.landed && Math.abs(c.vx) > 60) {
        const eager = p.airborne && this.chain > 1;
        c.landed = false;
        c.soft = !eager;
        c.vy = eager ? -470 : -150;
        c.sqV = 2.4;
      }
    }
    if (c.landed) {
      // Two squares can stand together, but not in the same place.
      const dx = p.x - c.x;
      if (this.scene !== "home" && p.y > floor - 38 && Math.abs(dx) < 52) {
        p.x = c.x + (dx < 0 ? -52 : 52);
        p.vx = 0;
      }
      return;
    }
    // On the way down he stays just ahead of you.
    c.vy = this.road?.side === 2 ? Math.max(200, Math.min(1000, (p.y + 430 - c.y) * 5)) : c.vy + 1100 * DT;
    c.y += c.vy * DT;
    if (c.y < floor) return;
    c.y = floor;
    if (!c.soft && c.vy > 190) {
      c.sq = 0.58;
      c.sqV = 0;
      fx.shake(4, 0, 1);
      audio.thud();
      this.dust(c.x, floor + 20, 8);
      if (this.scene !== "home") {
        c.vy *= -0.28;
        return;
      }
    }
    c.sqV = Math.min(c.sqV, -2);
    c.landed = true;
  }

  private finish(): void {
    const record = !save.unbreakable && (save.bestTime === null || this.run < save.bestTime);
    const first = save.wins === 0;
    save.wins++;
    if (record) save.bestTime = this.run;
    persist();
    this.result = { time: this.run, deaths: this.deaths, notes: this.notes, best: save.bestTime ?? this.run, record, first };
    this.play("title");
    this.go("done");
  }

  /** An edge has gone. In a fight you go on without it; on the road you go back to the last ledge. */
  playerHurt(): void {
    const { player: p } = this;
    if (this.scene === "path") this.slip();
    else if (this.scene === "fight" && p.edgeCount === 0) this.fall();
  }

  /** On the road a mistake costs you the last few seconds and nothing else. */
  private slip(): void {
    this.slips++;
    this.shatter(true);
    this.show = this.putBack();
    this.go("dead");
  }

  /** Quickly. Nobody learns anything from waiting. */
  private *putBack(): Script {
    const { player: p, cam } = this;
    const r = this.road!;
    yield* wait(0.24);
    yield* this.shut(true);
    const at = r.leg ? r.path.rests[r.leg - 1] : r.path.from;
    p.place(at.x, r.leg ? at.y - 21 : at.y);
    p.invuln = 0.5;
    this.anchor = { x: p.x, y: p.y };
    for (const b of this.arena.bells) b.rest = 0;
    this.fx.clear();
    this.stock(r);
    // Look where they are going to be, before they can.
    for (let i = 0; i < 90; i++) this.stepCam();
    cam.px = cam.x;
    cam.py = cam.y;
    this.go("path");
    yield* this.shut(false);
  }

  private *shut(closing: boolean): Script {
    const s = this.road ? 0.14 : 0.36;
    for (let t = 0; t < s; t += DT) {
      this.shutter = closing ? t / s : 1 - t / s;
      yield;
    }
    this.shutter = closing ? 1 : 0;
  }

  /** The square comes apart into its four edges. */
  private shatter(quick = false): void {
    const { player: p, fx } = this;
    p.dead = true;
    this.deaths++;
    this.deathsHere++;
    this.dropChain();
    audio.shatter();
    this.freeze(quick ? 0.09 : 0.26);
    if (!quick) this.slow(0.35, 0.3);
    fx.shake(quick ? 8 : 14);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
      fx.shards.push({ x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 - 160, a: a + Math.PI / 2, va: (Math.random() - 0.5) * 9, len: 38, wide: 7, g: 1000, life: 1.1, max: 1.1, color: this.theme.player });
    }
    fx.burst(p.x, p.y, 16, this.theme.player, 420);
  }

  private fall(): void {
    const { king } = this;
    this.shatter();
    king.quiet();
    king.live = false;
    king.gloat = 1.1;
    audio.still();
    this.show = this.retry();
    this.go("dead");
  }

  /** No menu, no score screen: the shutters fall, and you are back at the start of the phrase. */
  private *retry(): Script {
    const { king, player, arena } = this;
    const { layout, corner } = ACTS[this.act];
    yield* wait(0.65);
    yield* this.shut(true);
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    arena.morph(layout, true);
    player.place(layout.start.x, layout.start.y);
    player.edges = [true, true, true, true];
    player.invuln = 1.2;
    king.setAct(this.act, Math.max(MERCY_FLOOR, 1 - this.deathsHere * MERCY_STEP));
    king.x = king.px = 500;
    king.y = king.py = 300;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 400;
    king.s = 1;
    // Each fall leaves one more note of the phrase where you can reach it.
    this.kept = Math.min(MERCY_NOTES, this.deathsHere - 1);
    this.lit = this.kept;
    this.word = null;
    const lines = AFTER_FALL[corner];
    const n = this.deathsHere - 1;
    this.say(lines[n < lines.length ? n : lines.length - 2 + (n % 2)], 2.1, 46);
    yield* wait(0.1);
    yield* this.shut(false);
    this.engage(2.5);
  }

  /** Jump to the start of an act. For testing. */
  debugAct(i: number): void {
    const act = ACTS[i];
    this.reset();
    this.act = i;
    this.stop = act.corner;
    this.rise = 1;
    this.riff = act.mood;
    this.snapTheme(act.theme);
    this.arena.morph(act.layout, true);
    this.player.place(act.layout.start.x, act.layout.start.y);
    this.player.edges = [true, true, true, true];
    const { king } = this;
    king.setAct(i, 1);
    king.here = true;
    king.x = king.px = 500;
    king.y = king.py = 330;
    king.vx = king.vy = 0;
    king.s = 1;
    this.sun = PHASES[act.corner].sun;
    this.show = null;
    this.engage(1);
  }

  /** Jump on to one of the roads, at one of its ledges. For testing. */
  debugRoad(side: number, leg = 0): void {
    const before = [0, 2, 5][side];
    this.debugAct(before);
    const { king, player: p } = this;
    king.live = false;
    king.quiet();
    this.act = before + 1;
    if (side === 2) {
      king.lose(0);
      this.arena.clear();
    }
    this.lay(side);
    const r = this.road!;
    this.snapTheme(r.path.themes[0]);
    this.show = null;
    this.go("path");
    p.place(r.path.from.x, r.path.from.y);
    for (let i = 0; i < leg; i++) this.reach(r);
    if (leg) p.place(r.path.rests[leg - 1].x, r.path.rests[leg - 1].y - 21);
    if (side === 2 && leg) {
      // He is always just below you, and what he has already lost stays where he lost it.
      king.x = king.px = 500;
      king.y = king.py = p.y + 300;
      for (const q of r.path.shed ?? []) if (q.y < king.y) king.lose(++this.shedN);
      this.stock(r);
    }
    p.invuln = 0.5;
    for (let i = 0; i < 90; i++) this.stepCam();
  }

  destroy(): void {
    this.input.destroy();
  }
}
