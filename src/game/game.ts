import { Arena, OPEN_FLOOR, PHASE_LAYOUTS, type Bell } from "./arena";
import { audio } from "./audio";
import { spawnFoe, stepFoe, stepShot, SPAWN_TIME, type Foe, type Shot } from "./foes";
import { Fx } from "./fx";
import { Input } from "./input";
import { King } from "./king";
import { BLOOD, BONE, PHASE_THEMES, RED, THEMES, mix, type RGB, type Theme } from "./palette";
import { Player, type Box, type Dir } from "./player";
import { persist, save } from "./save";
import { DT, FLOOR, LANES, LANE_W, MERCY_FLOOR, MERCY_STEP, NOTE_DAMAGE, OCTAVE_DAMAGE, PHASES, SPIKE_Y, laneMid, laneX } from "./tuning";
import { WORDMARK } from "./render/wordmark";

export type Scene = "title" | "intro" | "fight" | "break" | "dead" | "ending" | "done";

export interface Result {
  time: number;
  deaths: number;
  chain: number;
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

type Script = Generator<void, void, void>;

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
  lit = 0;
  readonly glow = new Array<number>(LANES).fill(0);
  readonly pulse = new Array<number>(LANES).fill(0);
  private blaze = 0;

  time = 0;
  run = 0;
  deaths = 0;
  private deathsHere = 0;
  longest = 0;
  private foeTimer = 0;
  private hold = 0;
  private rate = 1;
  /** Lane shutters for the retry: 0 open, 1 shut. */
  shutter = 0;
  /** The title's eye: 0 closed, 1 open. */
  eye = 0;
  /** The king with everything taken off him. */
  core: { x: number; y: number; px: number; py: number; vy: number; sq: number; calm: number; landed: boolean } | null = null;
  readonly shed = new Set<number>();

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

  /** Spikes only bite during the fight. */
  get safeSpikes(): boolean {
    return this.scene !== "fight";
  }

  freeze(s: number): void {
    this.hold = Math.max(this.hold, s);
  }

  dust(x: number, y: number, n: number): void {
    this.fx.burst(x, y, n, this.theme.slab, 200, -Math.PI / 2, 1.3, 500);
  }

  private say(text: string, life = 2.2, size = 54, y = 230, title = false): void {
    this.word = { text, y, size, t: 0, life, title };
  }

  private setTheme(to: Theme, x: number, y: number): void {
    this.wipe = { x, y, r: 0, from: this.theme };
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
    if (this.scene === "fight") this.run += DT;
    this.input.tick();
    this.show?.next();
    this.arena.update(DT);
    this.player.update(DT);
    this.king.update(DT);

    for (const s of this.shots) stepShot(this, s, DT);
    for (const f of this.foes) stepFoe(this, f, DT);
    this.shots = this.shots.filter((s) => s.alive);
    this.foes = this.foes.filter((f) => f.alive);
    if (this.scene === "fight") {
      this.muster();
      this.contacts();
    }
    this.stepFlyers();
    this.stepCore();
    this.fx.update(DT);
    this.wall = mix(this.wall, this.theme.wall, 1 - Math.exp(-5 * DT));

    this.blaze = Math.max(0, this.blaze - DT);
    if (this.blaze === 0 && this.lit === LANES) this.lit = 0;
    for (let i = 0; i < LANES; i++) {
      const on = i < this.lit ? 1 : 0;
      this.glow[i] += (on - this.glow[i]) * (1 - Math.exp(-(on ? 24 : 7) * DT));
      this.pulse[i] *= Math.exp(-7 * DT);
    }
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

  // --- the melody ----------------------------------------------------------------------------------------------

  anythingIn(b: Box): boolean {
    if (this.king.live && near(this.king.x, this.king.y, this.king.r * 0.9, b)) return true;
    if (this.foes.some((f) => f.age > SPAWN_TIME && near(f.x, f.y, f.r, b))) return true;
    return this.arena.bells.some((c) => this.bellIn(c, b));
  }

  private bellIn(c: Bell, b: Box): boolean {
    return !c.falling && c.rest <= 0 && c.born > 0.6 && b.x1 > c.x - c.w / 2 && b.x0 < c.x + c.w / 2 && b.y1 > c.y - c.h / 2 && b.y0 < c.y + c.h / 2;
  }

  /** The blade's box this tick. One swing is one note, however much it meets. */
  strike(box: Box, dir: Dir): boolean {
    const { king, player: p, fx } = this;
    const hitKing = king.live && near(king.x, king.y, king.r * 0.9, box);
    const foes = this.foes.filter((f) => f.alive && f.age > SPAWN_TIME && near(f.x, f.y, f.r + 4, box));
    const bells = this.arena.bells.filter((b) => this.bellIn(b, box));
    const shots = this.shots.filter((s) => s.alive && near(s.x, s.y, s.r + 4, box));

    if (!hitKing && !foes.length && !bells.length && !shots.length) {
      // The spikes will hold you up, but they don't sing.
      if (dir === "down" && box.y1 > SPIKE_Y && this.arena.groundAt(p.x) === null) {
        p.recoilFrom("down", false);
        fx.burst(p.x, SPIKE_Y, 5, BLOOD, 220, -Math.PI / 2, 0.9);
        audio.land(1);
        return true;
      }
      return false;
    }

    const flying = p.airborne;
    if (flying) this.chain++;
    const n = flying ? this.chain : 1;
    const i = (n - 1) % LANES;
    if (flying) {
      this.longest = Math.max(this.longest, this.chain);
      this.lit = i + 1;
      this.blaze = i === LANES - 1 ? 0.5 : 0;
    }
    this.pulse[i] = 1;
    audio.setChain(this.lit);

    const out = dir === "down" ? Math.PI / 2 : dir === "up" ? -Math.PI / 2 : p.face > 0 ? 0 : Math.PI;
    const damage = flying ? NOTE_DAMAGE[i] : 1;
    const main = hitKing ? king : (foes[0] ?? bells[0] ?? shots[0]);
    const size = hitKing ? king.r : 18;
    const cx = Math.max(box.x0, Math.min(box.x1, main.x)) - Math.cos(out) * size * 0.4;
    const cy = Math.max(box.y0, Math.min(box.y1, main.y)) - Math.sin(out) * size * 0.4;

    for (const s of shots) {
      s.alive = false;
      fx.burst(s.x, s.y, 4, RED, 240, out);
    }
    for (const f of foes) {
      f.hp -= Math.max(1, damage);
      f.flash = 0.09;
      f.vx += Math.cos(out) * 260;
      f.vy += Math.sin(out) * 260;
      if (f.hp <= 0) this.slay(f, out);
    }
    for (const b of bells) {
      b.ring = 1;
      b.swing = 0;
      b.rest = b.letter ? 0.2 : 1.1;
    }
    if (bells.length && !bells[0].letter) fx.ring(bells[0].x, bells[0].y, 20, 62, this.theme.text, 3, 0.4);
    if (hitKing) {
      king.struck(Math.cos(out), Math.sin(out), damage);
      fx.shake(3 + i * 0.7, Math.cos(out), Math.sin(out));
    }
    fx.burst(cx, cy, hitKing ? 7 + i : 5, this.theme.text, 420, out + Math.PI, 0.9);
    if (this.scene !== "title") fx.ring(cx, cy, 6, 30 + i * 3, this.theme.text, 4, 0.16);
    audio.note(n, main.x, hitKing ? "king" : foes.length ? "mote" : bells.length ? "bell" : "shot");
    p.recoilFrom(dir, hitKing);
    this.freeze(hitKing ? 0.045 + i * 0.006 : 0.03);

    if (flying && i === LANES - 1) this.octave();
    if (hitKing) this.wound(damage);
    if (this.scene === "title" && this.eye > 0.6 && bells.some((b) => b.letter === "O")) this.begin();
    return true;
  }

  /** Eight notes without touching the ground: the pipes empty themselves into the king. */
  private octave(): void {
    const { fx, player: p } = this;
    audio.octave();
    fx.flash = 0.55;
    fx.ring(p.x, p.y, 20, 420, this.theme.text, 14, 0.6);
    fx.shake(9);
    this.freeze(0.14);
    if (p.heal()) audio.heal();
    this.pulse.fill(1);
    this.clearShots();
    if (this.king.live) {
      for (let i = 0; i < LANES; i++) {
        const y = pipeTop(i);
        fx.flyers.push({ x: laneMid(i), y, sx: laneMid(i), sy: y, t: 0, delay: 0.1 + i * 0.045, bend: (i - 3.5) * 40 });
      }
    }
  }

  private stepFlyers(): void {
    const { king, fx } = this;
    for (const f of fx.flyers) {
      if (f.delay > 0) {
        f.delay -= DT;
        continue;
      }
      f.t = Math.min(1, f.t + DT / 0.32);
      const e = f.t * f.t;
      f.x = f.sx + (king.x - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
      f.y = f.sy + (king.y - f.sy) * e - Math.sin(f.t * Math.PI) * 60;
      if (f.t >= 1 && king.live) {
        king.struck(0, 0, 2);
        fx.burst(king.x, king.y, 4, this.theme.lit, 480);
        this.wound(OCTAVE_DAMAGE / LANES);
      }
    }
    fx.flyers = fx.flyers.filter((f) => f.t < 1);
  }

  /** Both feet on the ground. The song stops. */
  dropChain(): void {
    if (this.chain === 0) return;
    if (this.blaze <= 0) {
      audio.dropped(this.chain);
      this.lit = 0;
    }
    this.chain = 0;
    audio.setChain(0);
  }

  // --- the fight ---------------------------------------------------------------------------------------------------

  private muster(): void {
    this.foeTimer -= DT;
    if (this.foeTimer > 0) return;
    const p = PHASES[this.king.phase];
    const count = (k: Foe["kind"]) => this.foes.filter((f) => f.kind === k).length;
    if (count("mote") < p.motes) spawnFoe(this, "mote");
    else if (count("spitter") < p.spitters) spawnFoe(this, "spitter");
    else return;
    this.foeTimer = 2.6;
  }

  private slay(f: Foe, out: number): void {
    f.alive = false;
    this.foeTimer = Math.max(this.foeTimer, 1.8);
    this.fx.burst(f.x, f.y, 10, RED, 380, out, 1);
    this.fx.ring(f.x, f.y, f.r, f.r * 2.2, RED, 5, 0.25);
  }

  private contacts(): void {
    const { player: p, king } = this;
    if (p.dead) return;
    const h = 13;
    const box: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
    if (king.live && near(king.x, king.y, king.r * 0.74, box) && p.hurt(king.x, king.y)) return;
    const pipe = king.pipeHits(box.x0, box.x1);
    if (pipe && p.hurt(p.x, p.y - 60)) return;
    for (const f of this.foes) if (f.age > SPAWN_TIME && near(f.x, f.y, f.r * 0.72, box) && p.hurt(f.x, f.y)) return;
    for (const s of this.shots) {
      if (near(s.x, s.y, s.r * 0.75, box) && p.hurt(s.x, s.y)) {
        s.alive = false;
        return;
      }
    }
  }

  private clearShots(): void {
    for (const s of this.shots) this.fx.burst(s.x, s.y, 2, RED, 200);
    this.shots.length = 0;
  }

  private clearFoes(): void {
    for (const f of this.foes) this.fx.burst(f.x, f.y, 7, RED, 300);
    this.foes.length = 0;
  }

  private wound(damage: number): void {
    const { king } = this;
    if (!king.live || this.scene !== "fight") return;
    king.hp -= damage;
    if (king.hp > 0) return;
    king.hp = 0;
    this.deathsHere = 0;
    this.show = king.phase < PHASES.length - 1 ? this.breakPhase() : this.fall();
  }

  // --- scenes ---------------------------------------------------------------------------------------------------------

  toTitle(): void {
    this.setPaused(false);
    this.show = null;
    this.reset();
    this.snapTheme(THEMES.light);
    this.arena.slabs.length = 0;
    this.arena.morph(OPEN_FLOOR, true);
    this.arena.bells = WORDMARK.letters.map((l) => ({ x: l.x + l.s / 2, y: l.y + l.s / 2, w: l.s, h: l.s, letter: l.c, ring: 0, swing: 0, rest: 0, born: 1, falling: null }));
    this.player.place(OPEN_FLOOR.start.x, OPEN_FLOOR.start.y);
    this.player.edges = [true, true, true, true];
    this.eye = 0;
    audio.setMood("title");
    this.go("title");
  }

  private reset(): void {
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    this.king.quiet();
    this.king.here = this.king.live = false;
    this.wipe = null;
    this.word = null;
    this.core = null;
    this.shed.clear();
    this.chain = this.lit = 0;
    this.glow.fill(0);
    this.pulse.fill(0);
    this.run = this.deaths = this.deathsHere = this.longest = 0;
    this.shutter = 0;
    this.rate = 1;
    this.hold = 0;
    this.result = null;
    audio.setChain(0);
  }

  /** From the title: the eye is struck and he wakes up. */
  begin(): void {
    if (this.scene !== "title") return;
    this.show = this.intro();
    this.go("intro");
  }

  /** From the results: straight back in. */
  again(): void {
    this.reset();
    this.snapTheme(THEMES.light);
    this.player.edges = [true, true, true, true];
    this.show = this.intro();
    this.go("intro");
  }

  private *intro(): Script {
    const { king, arena, fx } = this;
    audio.bell();
    audio.setMood("still");
    fx.shake(12);
    this.freeze(0.2);
    for (const b of arena.bells) {
      if (b.letter) b.falling = { vx: (b.x - 500) * 0.9 + (Math.random() - 0.5) * 120, vy: -240 - Math.random() * 260, a: 0, va: (Math.random() - 0.5) * 7 };
    }
    this.setTheme(PHASE_THEMES[0], 500, WORDMARK.eyeY);
    king.setPhase(0, 1);
    king.here = true;
    king.x = king.px = 500;
    king.y = king.py = WORDMARK.eyeY;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 400;
    king.s = 0.15;
    yield* wait(0.9);
    // The bells come down once he has finished talking.
    arena.morph(PHASE_LAYOUTS[0], false, 3);
    this.say("APHELION", 2.5, 104, 205, true);
    yield* wait(1.5);
    this.say(PHASES[0].line, 1.9);
    yield* wait(1);
    audio.setMood("one");
    this.chain = 0;
    this.lit = 0;
    this.longest = 0;
    this.foeTimer = 4;
    this.go("fight");
    king.wake();
  }

  private *breakPhase(): Script {
    const { king, fx, player, arena } = this;
    const next = king.phase + 1;
    king.live = false;
    king.quiet();
    this.go("break");
    audio.break();
    audio.setMood("still");
    this.freeze(0.24);
    fx.flash = 1;
    fx.shake(16);
    this.clearShots();
    this.clearFoes();
    fx.burst(king.x, king.y, 40, RED, 760, null, 1, 700);
    fx.ring(king.x, king.y, king.r, 520, BONE, 16, 0.7);
    player.invuln = 4;
    while (player.heal());
    king.tx = 500;
    king.ty = 330;
    king.sTo = 0.7;
    yield* wait(0.9);
    this.setTheme(PHASE_THEMES[next], king.x, king.y);
    arena.morph(PHASE_LAYOUTS[next], false, 1.9);
    king.setPhase(next, 1);
    king.s = 1.9;
    audio.slam();
    fx.shake(10);
    this.say(PHASES[next].line, 2.1, 60);
    yield* wait(1.9);
    audio.setMood(next === 1 ? "two" : "three");
    this.foeTimer = 1.5;
    player.invuln = Math.min(player.invuln, 1);
    this.go("fight");
    king.wake();
  }

  /** He comes apart one side at a time, and what is left is what he used to be. */
  private *fall(): Script {
    const { king, fx, arena, player } = this;
    king.live = false;
    king.quiet();
    this.go("ending");
    audio.setMood("still");
    audio.break();
    this.freeze(0.5);
    fx.flash = 1;
    fx.shake(16);
    this.clearShots();
    this.clearFoes();
    player.invuln = 99;
    // Come to rest somewhere the player will have to choose to walk to.
    king.tx = player.x > 500 ? 280 : 720;
    king.ty = 380;
    king.spinV = 0.12;
    arena.morph(OPEN_FLOOR, false);
    yield* wait(1.5);
    for (let i = 0; i < king.points; i++) {
      this.shed.add(i);
      const a = king.spin + (i / king.points) * Math.PI * 2 - Math.PI / 2;
      fx.shards.push({ x: king.x + Math.cos(a) * king.r * 0.85, y: king.y + Math.sin(a) * king.r * 0.85, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120 - 60, a, va: (Math.random() - 0.5) * 5, len: 40, wide: 24, g: 900, life: 2.4, max: 2.4, color: RED });
      king.s = 0.92;
      audio.shed(i);
      yield* wait(Math.max(0.13, 0.42 - i * 0.03));
    }
    yield* wait(0.7);
    this.setTheme(THEMES.light, king.x, king.y);
    fx.ring(king.x, king.y, 20, 300, RED, 8, 0.7);
    king.here = false;
    this.core = { x: king.x, y: king.y, px: king.x, py: king.y, vy: -120, sq: 1, calm: 0, landed: false };
    while (!this.core.landed) yield;
    yield* wait(1.1);
    this.say("Four.", 1.7, 60, 330);
    yield* wait(2);
    this.say("I had four.", 4, 60, 330);
    // Walk over to him. Or don't; he will understand.
    for (let t = 0; t < 14 && Math.abs(player.x - this.core.x) > 62; t += DT) yield;
    audio.resolve();
    if (this.word) this.word.life = this.word.t + 0.5;
    for (let i = 0; i < LANES; i++) {
      this.lit = i + 1;
      this.blaze = 99;
      this.pulse[i] = 1;
      yield* wait(0.26);
    }
    yield* wait(1.6);
    this.finish();
  }

  private stepCore(): void {
    const c = this.core;
    if (!c) return;
    c.px = c.x;
    c.py = c.y;
    c.sq += (1 - c.sq) * Math.min(1, 10 * DT);
    if (this.lit > 0) c.calm = Math.min(1, c.calm + DT * 0.7);
    if (c.landed) {
      // Two squares can stand together, but not in the same place.
      const p = this.player;
      const dx = p.x - c.x;
      if (p.y > FLOOR - 58 && Math.abs(dx) < 52) {
        p.x = c.x + (dx < 0 ? -52 : 52);
        p.vx = 0;
      }
      return;
    }
    c.vy += 1100 * DT;
    c.y += c.vy * DT;
    if (c.y >= FLOOR - 20) {
      c.y = FLOOR - 20;
      if (c.vy > 260) {
        c.sq = 0.6;
        audio.thud();
        this.dust(c.x, FLOOR, 8);
        c.vy *= -0.28;
      } else c.landed = true;
    }
  }

  private finish(): void {
    const record = !save.unbreakable && (save.bestTime === null || this.run < save.bestTime);
    const first = save.wins === 0;
    save.wins++;
    if (record) save.bestTime = this.run;
    save.bestChain = Math.max(save.bestChain, this.longest);
    persist();
    this.result = { time: this.run, deaths: this.deaths, chain: this.longest, best: save.bestTime ?? this.run, record, first };
    this.go("done");
  }

  playerDied(): void {
    if (this.scene !== "fight") return;
    const { player: p, fx, king } = this;
    p.dead = true;
    this.deaths++;
    this.deathsHere++;
    this.dropChain();
    king.quiet();
    king.live = false;
    audio.setMood("still");
    audio.shatter();
    this.freeze(0.22);
    fx.shake(14);
    // The square comes apart into its four edges.
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 - Math.PI / 2;
      fx.shards.push({ x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210 - 160, a: a + Math.PI / 2, va: (Math.random() - 0.5) * 9, len: 38, wide: 7, g: 1000, life: 1.1, max: 1.1, color: this.theme.player });
    }
    fx.burst(p.x, p.y, 16, this.theme.player, 420);
    this.show = this.retry();
    this.go("dead");
  }

  /** No menu, no score screen: the shutters fall, and you are back at the phase you had reached. */
  private *retry(): Script {
    const { king, player, arena } = this;
    yield* wait(0.65);
    for (let t = 0; t < 0.36; t += DT) {
      this.shutter = t / 0.36;
      yield;
    }
    this.shutter = 1;
    const layout = PHASE_LAYOUTS[king.phase];
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    arena.morph(layout, true);
    player.place(layout.start.x, layout.start.y);
    player.edges = [true, true, true, true];
    player.invuln = 1.2;
    king.setPhase(king.phase, Math.max(MERCY_FLOOR, 1 - this.deathsHere * MERCY_STEP));
    king.x = king.px = 500;
    king.y = king.py = 300;
    king.vx = king.vy = 0;
    king.tx = 500;
    king.ty = 400;
    king.s = 1;
    this.word = null;
    yield* wait(0.1);
    for (let t = 0; t < 0.36; t += DT) {
      this.shutter = 1 - t / 0.36;
      yield;
    }
    this.shutter = 0;
    audio.setMood((["one", "two", "three"] as const)[king.phase]);
    this.foeTimer = 1.5;
    this.go("fight");
    king.wake();
  }

  /** Jump to the start of a phase. For testing. */
  debugPhase(i: number): void {
    this.reset();
    this.snapTheme(PHASE_THEMES[i]);
    this.arena.slabs.length = 0;
    this.arena.morph(PHASE_LAYOUTS[i], true);
    this.player.place(PHASE_LAYOUTS[i].start.x, PHASE_LAYOUTS[i].start.y);
    this.player.edges = [true, true, true, true];
    this.king.setPhase(i, 1);
    this.king.here = true;
    this.king.x = this.king.px = 500;
    this.king.y = this.king.py = 330;
    this.king.s = 1;
    this.show = null;
    this.foeTimer = 1;
    this.go("fight");
    this.king.wake();
  }

  destroy(): void {
    this.input.destroy();
  }
}

/** Organ pipes: lowest note tallest on the left would be honest, but a rising line reads as rising. */
export const pipeTop = (i: number): number => 640 - i * 62;
export const pipeX = (i: number): number => laneX(i) + 5;
export const PIPE_W = LANE_W - 10;
