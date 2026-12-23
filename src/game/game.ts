import { ACTS, type Act } from "./acts";
import { Arena, OPEN_FLOOR, type Bell, type Slab, type Wheel } from "./arena";
import { audio } from "./audio";
import { Air } from "./air";
import { Faces } from "./faces";
import { BIRTH, COURTS, bodies, drop, perch, springIn, stepFoe, stings, struck, summon, type Foe } from "./foes";
import { Hazards } from "./hazards";
import { Kin } from "./kin";
import { orb, point, stepShot, type Shot } from "./shots";
import { Fx } from "./fx";
import { Input } from "./input";
import { King } from "./king";
import { BLOOD, BONE, RED, THEMES, mix, type RGB, type Theme } from "./palette";
import { PATHS, tally, type Lock, type Path } from "./path";
import { Player, type Box, type Dir } from "./player";
import { nextOf, persist, save } from "./save";
import type { Mood } from "./score";
import { DT, FAR, FIGHT, FLOOR, L, MAX_NOTES, MERCY_FLOOR, MERCY_HUSH, MERCY_NOTES, MERCY_STEP, MERCY_WHOLE, PHASES, PLAYER, PHRASE, R, REST, SIZE, SPIKE_Y, SUN, T } from "./tuning";
import { LEFT, NUMBER, PETALS, perNote, rack, spots, ward, type Ward } from "./ward";
import { WORDMARK } from "./render/wordmark";
import { AFTER_FALL, AGAIN, ARRIVES, FOUR, HAD_FOUR, HUSH, LISTENS, MUTTERS, NOW, ON_THE_ROAD, RETURNS, ROAD_AGAIN, RULE, SO_IT_ENDS, WALK, type Mutter } from "./words";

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
  x: number;
  y: number;
  size: number;
  t: number;
  life: number;
  /** Display lettering for the king's name; otherwise it is speech. */
  title: boolean;
  /** It is on a strip of paper, on two threads, and this is how far that has swung. */
  a: number;
  av: number;
  /** Half of how much room it takes up. */
  hw: number;
  hh: number;
  /** Pulled up out of somebody's way, 0 to 1; and how long it has been, in all. */
  up: number;
  late: number;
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
/** The tune, on the first day and the last. */
const EIGHT = ward("pipes", 8, "sky");

/** The thing in the scene that fills up as you play: where its pieces are, and how each of them is. */
export interface Organ {
  ward: Ward;
  spots: [number, number][];
  /** Where the window would have to be to see it square on, and how far off that it is now. */
  home: { x: number; y: number };
  dx: number;
  dy: number;
  /** On the road it is as far away as the farthest of the scenery, and goes by with it. */
  far: boolean;
  glow: number[];
  /** 0 before it has arrived, 1 in place. */
  in: number;
}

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
  /** Everything that hangs is moved by this. */
  readonly air = new Air();
  readonly hazards = new Hazards(this);
  readonly kin = new Kin(this);
  readonly faces = new Faces(this);
  shots: Shot[] = [];
  foes: Foe[] = [];

  scene: Scene = "title";
  paused = false;
  theme: Theme = THEMES.light;
  /** Seconds this place has been here. */
  staged = 99;
  /** A theme change spreads as a circle; outside it is still the old one. */
  wipe: { x: number; y: number; r: number; from: Theme } | null = null;
  word: Word | null = null;
  /** The wall runs off the canvas and becomes the page, so its colour is shared with the document. */
  wall: RGB = THEMES.light.wall;

  /** Strikes since the player last stood on something. */
  chain = 0;
  /** The pieces that are alight, in the order they were rung. */
  rung: number[] = [];
  /** Bells since then, in one go, that had nothing left to open. */
  private over = 0;
  /** Bells that have been given a note, this time round. */
  private sung = 0;
  /** Plates that are off to begin with. He is not a monster. */
  private kept = 0;
  /** Seconds spent standing on something, which is what plates need to mend. */
  private rested = 0;
  /** What it takes, and what in the scene is counting. The one before it is still on its way out. */
  organ: Organ = { ward: EIGHT, spots: spots(EIGHT, "title"), home: { x: 0, y: 0 }, dx: 0, dy: 0, far: false, glow: perNote(), in: 1 };
  organWas: Organ | null = null;
  readonly pulse = perNote();
  /** All of it is loose in its sockets: anything heavy sets it rocking, nearest first. */
  readonly jolt = perNote();
  private readonly joltV = perNote();
  /** Seconds left in which he can be hurt, and out of how many. */
  open = 0;
  private openFor = 1;
  /** How solid the shield is: 0 gone, 1 whole. */
  shield = 0;
  /** Shields broken in this fight. */
  shields = 0;
  hp = 0;
  hpMax = 1;
  /** What the bar showed a moment ago. */
  hpWas = 0;
  /** Seconds since he lost a section of it. */
  snapped = 99;
  /** Has it been explained yet? */
  private told = 0;
  /** What he would like to say under his breath, for how long he will go on wanting to, and what he has had his turn at. */
  private owed: { key: Mutter; t: number } | null = null;
  private readonly muttered = new Set<Mutter>();
  /** Seconds since he said anything, and since he muttered. */
  private silent = 0;
  private hushed = 99;
  /** Seconds you have been standing about, and how many of his court he has seen go. */
  private stood = 0;
  private seen = 0;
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
  /** And what each of them lights. */
  private shedMarks: readonly (readonly number[])[] = [];
  /** The road is still lying about, just out of the window. */
  private littered = false;
  /** What the window is looking at. It moves along the road and nowhere else. */
  readonly cam = { x: 0, y: 0, px: 0, py: 0 };
  /** How much of the road has been folded away behind us, so that the scenery doesn't notice when we arrive. */
  readonly gone = { x: 0, y: 0 };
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
  /** How many of his court have been knocked back into shape. */
  saved = 0;
  private foeTimer = 0;
  private waveN = 0;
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
    return side + Math.max(0, Math.min(1, ((x - 500) * path.dx + (y - (path.dy > 0 ? 500 : 880)) * path.dy) / path.long));
  }

  /** Stopped dead on a blow. */
  get held(): boolean {
    return this.hold > 0.05;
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

  get ward(): Ward {
    return this.organ.ward;
  }

  /** Bells so far towards opening whatever is shut. */
  get lit(): number {
    return this.rung.length;
  }

  /** Is this piece alight? While he is open they are only a clock. */
  alight(i: number): boolean {
    return this.open > 0 || this.unlocked ? i < this.shown : this.rung.includes(i);
  }

  /** The one that will fall quiet next, if you go on standing there. */
  get waning(): number {
    return this.rested > 0.2 ? this.rung[this.rung.length - 1] : -1;
  }

  /** Has he lost a bar of it yet? */
  get bloodied(): boolean {
    return this.hp <= this.hpMax - ACTS[this.act].hp;
  }

  /** Nothing between you and him. */
  get exposed(): boolean {
    return this.open > 0;
  }

  /** What is shut on this stretch of road, if anything is. */
  get lock(): Lock | null {
    return this.road ? (this.road.path.locks[this.road.leg] ?? null) : null;
  }

  private get unlocked(): boolean {
    const { lock } = this;
    return !!lock?.opens && this.arena.opened.has(lock.opens);
  }

  /** Pieces alight. While he is open they go out one by one, and that is how long you have. */
  get shown(): number {
    const { n } = this.ward;
    if (this.open > 0) return Math.ceil((n * this.open) / this.openFor);
    return this.unlocked ? n : this.lit;
  }

  /** Something new to fill. The old one goes back where it came from. */
  private raise(w: Ward, mood: Mood, instant = false): void {
    if (w === this.organ.ward && !instant) return;
    this.organWas = instant ? null : this.organ;
    const { road } = this;
    const at = spots(w, mood);
    const home = { x: 0, y: 0 };
    if (road) {
      // Square on half way along the stretch. Closer together, too, so that none of it is ever out of sight.
      const { rests, from } = road.path;
      const [a, b] = [this.seeFrom(rests[road.leg - 1] ?? from), this.seeFrom(rests[road.leg] ?? from)];
      home.x = (a.x + b.x) / 2;
      home.y = (a.y + b.y) / 2;
      const slip = [Math.abs(a.x - b.x), Math.abs(a.y - b.y)].map((d) => 1 - Math.min(0.4, (d * FAR) / 2 / 440));
      // A wheel is one thing, and stays round.
      if (w.shape !== "rose") for (const q of at) {
        q[0] = 500 + (q[0] - 500) * slip[0];
        q[1] = 430 + (q[1] - 430) * slip[1];
      }
    }
    this.organ = { ward: w, spots: at, home, dx: 0, dy: 0, far: !!road, glow: perNote(), in: instant ? 1 : 0 };
    this.sung = 0;
    this.rung = [];
    this.rested = 0;
    this.pulse.fill(0);
    this.jolt.fill(0);
    this.joltV.fill(0);
  }

  /** How much of the band is playing. */
  private hum(): void {
    // As far as you have got, if you are playing; and half of that while you aren't.
    const far = this.unlocked ? PHRASE : (PHRASE * this.lit) / this.ward.n;
    audio.setChain(this.exposed ? PHRASE : Math.round(this.chain ? far : far / 2));
    audio.solo(this.scene === "fight" && this.exposed);
  }

  /** The sun hangs in the window, not in the world. */
  private get sunAt(): { x: number; y: number } {
    return { x: SUN.x + this.cam.x, y: SUN.y + this.cam.y };
  }

  dust(x: number, y: number, n: number): void {
    this.fx.burst(x, y, n, this.theme.slab, 200, -Math.PI / 2, 1.3, 500);
  }

  private say(text: string, life = 2.2, size = 48, y = 230, title = false): void {
    const [hw, hh] = [text.length * size * 0.25 + 36, size * 0.75];
    this.word = { text, x: 500, y, size, t: 0, life, title, a: 0, av: (Math.random() < 0.5 ? -1 : 1) * 0.35, hw, hh, up: 0, late: 0 };
    if (!title && this.scene !== "ending" && this.scene !== "home") this.findRoom(this.word);
    this.silent = 0;
  }

  /** Nothing he says is worth covering a bell for, or a thorn, or you, or himself. Hang it where there is a space. */
  private findRoom(w: Word): void {
    const { cam, player: p, king, road, arena } = this;
    // On a road the window is about to move.
    const at = road ? this.seeFrom(road.path.rests[road.leg - 1] ?? road.path.from) : cam;
    const { hw, hh } = w;
    const round = (x: number, y: number, r: number) => ({ x, y, w: r, h: r });
    const things = [
      round(p.x, p.y, 60),
      ...arena.bells.filter((b) => !b.going).map((b) => (b.to ? round(b.to[0], b.to[1], 36) : round(b.x, b.y, 36))),
      ...arena.wheels.map((q) => round(q.x, q.y, q.r + 20)),
      ...arena.thorns.map((t) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2, w: t.w / 2, h: t.h / 2 })),
      // He will be about, up there, behind his shield.
      ...(road ? [] : ACTS[Math.min(this.act, ACTS.length - 1)].aloof.map(([x, y]) => round(x, y, king.r * 1.6))),
    ];
    const cost = ([x, y]: readonly [number, number]) =>
      things.reduce((s, q) => s + Math.max(0, hw + q.w - Math.abs(q.x - at.x - x)) * Math.max(0, hh + q.h - Math.abs(q.y - at.y - y)), 0) + Math.abs(y - w.y) * 2 + Math.abs(x - 500);
    const side = Math.max(0, 440 - hw);
    const places = [w.y, 104, 160, 330, 430, ...(road ? [540, 640, 800] : [])].flatMap((y) => [0, -side / 2, side / 2, -side, side].map((d) => [500 + d, y] as const));
    [w.x, w.y] = places.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  }

  /** Is anything behind it that somebody would want to see? */
  private crowding(w: Word): boolean {
    const { cam, player: p, king, scene } = this;
    if (scene !== "fight" && scene !== "path") return false;
    const over = (x: number, y: number, r: number) => Math.abs(x - cam.x - w.x) < w.hw + r && Math.abs(y - cam.y - w.y) < w.hh + r;
    if (over(p.x, p.y, 34)) return true;
    return scene === "fight" && ((!king.free && over(king.x, king.y, king.r)) || this.shots.some((s) => over(s.x, s.y, 24)));
  }

  /** Something small, if he gets a moment. Anybody may prompt him; he does each of them once at the most in a run. */
  mutter(key: Mutter, patience = 3): void {
    if (!this.muttered.has(key) && (this.owed?.t ?? 0) < patience) this.owed = { key, t: patience };
  }

  /** He only does it with his shield up, nothing planned, and nobody else talking. */
  private murmur(): void {
    const { king, player: p, owed } = this;
    this.silent += DT;
    this.hushed += DT;
    if (this.saved > this.seen) this.mutter("turned", 6);
    this.seen = this.saved;
    this.stood = this.scene === "fight" && p.ground && Math.abs(p.vx) < 20 ? this.stood + DT : 0;
    if (this.stood > 5) this.mutter("still");
    if (!owed) return;
    owed.t -= DT;
    if (owed.t <= 0) {
      this.owed = null;
      return;
    }
    const busy = this.exposed || this.snapped < 2 || king.warning || king.pipes.length || this.word || this.silent < 3 || this.hushed < 9;
    if (busy || (this.scene !== "fight" && this.scene !== "path") || (!this.act && this.told < 3)) return;
    this.owed = null;
    this.muttered.add(owed.key);
    this.hushed = 0;
    const n = king.limbs.length;
    const text = nextOf(owed.key, MUTTERS[owed.key]).replace("{points}", NUMBER[n].toLowerCase()).replace("{less}", NUMBER[n - 1]);
    const x = this.road ? 500 : Math.max(230, Math.min(770, king.tx));
    this.word = { text, x, y: 82, size: 30, t: 0, life: 2.4, title: false, a: 0, av: 0.3, hw: text.length * 7.5 + 36, hh: 22, up: 0, late: 0 };
  }

  private setTheme(to: Theme, x: number, y: number): void {
    if (to === this.theme) return;
    this.wipe = { x: x - this.cam.x, y: y - this.cam.y, r: 0, from: this.theme };
    this.theme = to;
    this.staged = 0;
    // Home doesn't leap out at anybody.
    if (to !== THEMES.light) audio.popup();
  }

  private snapTheme(to: Theme): void {
    this.staged = 99;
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
    this.staged += DT;
    this.snapped += DT;
    this.air.update(DT);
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
    this.hazards.update(DT);
    this.kin.update(DT);
    this.faces.update(DT);
    if (this.scene === "fight") this.muster();
    if (this.scene === "fight" || this.scene === "path") this.contacts();
    if (this.road) this.travel(this.road);
    this.stepCam();
    this.stepFlyers();
    this.stepCore();
    this.fx.update(DT);
    this.wall = mix(this.wall, this.theme.wall, 1 - Math.exp(-5 * DT));

    this.blaze = Math.max(0, this.blaze - DT);
    if (this.blaze === 0 && this.lit === this.ward.n && this.scene !== "fight" && !this.lock?.opens) this.rung = [];
    if (this.scene === "fight") {
      this.duel();
      this.mending();
    }
    this.lights();
    if (this.bounds.bed < Infinity) this.thorny = this.bounds.bed;
    const out = this.bounds.bed < Infinity && this.scene !== "title" && this.scene !== "done" ? 1 : 0;
    this.rise += (out - this.rise) * (1 - Math.exp(-5 * DT));
    for (const q of this.quakes) q.t += DT;
    this.quakes = this.quakes.filter((q) => q.t < 0.8);
    this.sun += (this.sunSize() - this.sun) * (1 - Math.exp(-2.6 * DT));
    if (this.word) {
      const { word: w } = this;
      const [blow] = this.air.at(w.x + this.cam.x, w.y + this.cam.y);
      w.av += (-26 * w.a - 1.6 * w.av - blow * 0.0011) * DT;
      w.a += w.av * DT;
      const inTheWay = !w.title && this.crowding(w);
      w.up += ((inTheWay ? 1 : 0) - w.up) * (1 - Math.exp(-(inTheWay ? 20 : 7) * DT));
      // Nobody can read it up there, so that time doesn't count. Within reason.
      if (w.up > 0.4 && w.late < 2.5) w.late += DT;
      else w.t += DT;
      if (w.t > w.life) this.word = null;
    }
    this.murmur();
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

  /** The clock on him: his shield is coming back, and when it does it is a different one. */
  private duel(): void {
    this.hpWas += (this.hp - this.hpWas) * (1 - Math.exp(-3.2 * DT));
    this.shield += ((this.exposed ? 0 : 1) - this.shield) * (1 - Math.exp(-(this.exposed ? 30 : 9) * DT));
    // Once he has his breath back.
    if (this.snapped >= 0.8 && this.snapped - DT < 0.8) this.count();
    if (!this.exposed) {
      if (this.snapped >= 0.8) this.recite();
      return;
    }
    const was = this.shown;
    this.open -= DT;
    if (this.open > 0) {
      if (this.shown < was) audio.quiet(this.shown, this.ward.n);
      return;
    }
    const { king, fx } = this;
    this.reshield(0);
    king.guard();
    fx.ring(king.x, king.y, 330, king.r * 1.5, this.ward.hue, 12, 0.45);
    this.count();
  }

  /** How many there are of them now. He always says. */
  private count(): void {
    if (this.told === 2) {
      this.told = 3;
      this.say(AGAIN, 2, 54, 215);
    } else this.say(`${NUMBER[this.ward.n]}.`, 1.3, 64, 215);
  }

  /** A different shield, and the bells that will take it apart. */
  private reshield(delay: number): void {
    this.open = 0;
    this.shields++;
    const { wards, mood } = ACTS[this.act];
    this.raise(wards[this.shields % wards.length], mood);
    this.arena.hang(rack(this.ward, mood), false, delay);
    this.rung = this.headStart();
    audio.guard(this.ward.n, this.snapped === 0, this.hp <= ACTS[this.act].hp);
    this.hum();
  }

  /** Seconds since this shield came up; and since the last of its tune was played. */
  private heard = 0;
  private lost = 0;
  private wanted: Bell | undefined;

  /**
   * If there is a tune in this one, the thing itself plays it through first, each piece and the bell that is
   * its own. After that it is up to you; and if you hesitate, the next one puts its hand up.
   */
  private recite(): void {
    const { tune, due } = this;
    if (!tune.length) return;
    const was = this.heard;
    this.heard += DT;
    const fresh = due === tune[0];
    tune.forEach((b, k) => {
      const at = 0.8 + k * 0.52;
      const [i] = b.marks;
      if (fresh && was < at && this.heard >= at) {
        audio.cue(k, this.ward.n, b.x);
        this.pulse[i] = 1;
        this.joltV[i] += 190;
        b.ring = 0.8;
        b.sqV = 3;
      }
      if (fresh && this.heard > at && this.heard < at + 0.42) this.organ.glow[i] = 1;
      const told = this.rung.includes(i) || (b === due && this.lost > 0.9);
      b.tag += ((told ? 1 : 0) - b.tag) * (1 - Math.exp(-11 * DT));
    });
    if (due !== this.wanted || this.heard < 0.8 + tune.length * 0.52) this.lost = 0;
    this.wanted = due;
    this.lost += DT;
  }

  /** Rung before you begin, for somebody who has fallen a few times. The ones farthest out, and of a tune the start. */
  private headStart(): number[] {
    const { n } = this.ward;
    const across = rack(this.ward, ACTS[this.act].mood).flatMap((h) => h.marks.map((i) => ({ i, nth: h.nth ?? 0 })));
    const outer = Array.from({ length: n }, (_, j) => across[j % 2 ? n - 1 - (j >> 1) : j >> 1]);
    const rung = outer
      .sort((a, b) => a.nth - b.nth)
      .slice(0, Math.min(this.kept, n >> 1))
      .map((q) => q.i);
    for (const b of this.arena.bells) {
      const done = b.marks.filter((i) => rung.includes(i));
      b.tone = Math.max(-1, ...done.map((i) => rung.indexOf(i)));
      if (b.count) b.beads = b.marks.length - done.length;
      // Nothing left to do about that one.
      if (done.length && done.length === b.marks.length) [b.hat, b.guard] = [null, false];
    }
    this.sung = rung.length;
    this.heard = 0;
    return rung;
  }

  /** Stand on something, and what you have rung falls quiet again, the last of it first. */
  private mending(): void {
    const { hush } = this;
    if (!hush || !this.player.ground || this.exposed || this.lit <= Math.min(this.kept, this.ward.n >> 1)) {
      this.rested = 0;
      return;
    }
    this.rested += DT;
    if (this.rested < hush[0] + hush[1]) return;
    this.rested -= hush[1];
    this.quieten();
  }

  /** Not everywhere, and not for somebody who has fallen here enough times already. */
  private get hush(): Act["hush"] {
    return this.deathsHere >= MERCY_HUSH ? null : ACTS[this.act].hush;
  }

  private quieten(): void {
    const i = this.rung.pop();
    const b = this.arena.bells.find((q) => q.marks.includes(i!));
    if (b?.count) b.beads++;
    audio.quiet(b && b.tone >= 0 ? b.tone : this.lit, this.ward.n);
    this.hum();
  }

  /** The lights, coming and going, and whatever has shaken them. */
  private lights(): void {
    const { organ, organWas: old } = this;
    const { n } = organ.ward;
    organ.in += (1 - organ.in) * (1 - Math.exp(-3.4 * DT));
    if (old) {
      old.in -= DT * 1.5;
      if (old.in <= 0) this.organWas = null;
    }
    for (let i = 0; i < MAX_NOTES; i++) {
      const on = this.alight(i) ? 1 : 0;
      organ.glow[i] += (on - organ.glow[i]) * (1 - Math.exp(-(on ? 24 : 7) * DT));
      this.pulse[i] *= Math.exp(-7 * DT);
      for (const q of this.quakes) {
        const d = Math.abs((organ.spots[i % n][0] ?? 500) - q.x) / 1500;
        if (d >= q.t && d < q.t + DT) this.joltV[i] += 620 * q.amp * Math.exp(-d * 2.4);
      }
      this.joltV[i] += (-300 * this.jolt[i] - 9 * this.joltV[i]) * DT;
      this.jolt[i] += this.joltV[i] * DT;
    }
    // And the draught of it, up off the floor and out to both sides.
    for (const q of this.quakes) {
      if (q.t > 0) continue;
      for (const way of [-1, 1]) this.air.push(q.x + this.cam.x + way * 60, 820 + this.cam.y, way * 1700 * q.amp, -700 * q.amp, 1000);
    }
  }

  private sunSize(): number {
    if (this.scene === "title" || this.scene === "done" || this.scene === "home") return SUN.near;
    if (this.scene === "intro" && !this.king.here) return SUN.near;
    const at = [...PHASES.map((p) => p.sun), 132, SUN.near];
    const i = Math.floor(this.lap);
    // On the way down it is you who brings it back.
    if (i === 2 && this.road) return at[2] + (at[3] - at[2]) * Math.min(1, this.sparks / 10);
    return at[i] + ((at[i + 1] ?? at[i]) - at[i]) * (this.lap - i);
  }

  // --- the melody ----------------------------------------------------------------------------------------------

  /** Is there anything here to strike? A floor that breaks only counts from above. */
  anythingIn(b: Box, below = false): boolean {
    if (below && this.drumIn(b)) return true;
    if (this.king.live && near(this.king.x, this.king.y, this.king.r * 0.9, b)) return true;
    if (this.foes.some((f) => f.age > BIRTH && bodies(f).some(([x, y]) => near(x, y, f.r, b)))) return true;
    if (this.shots.some((s) => s.kind === "point" && s.mode !== "struck" && near(s.x, s.y, s.r, b))) return true;
    return this.hazards.anythingIn(b) || this.arena.bells.some((c) => this.bellIn(c, b)) || this.arena.wheels.some((w) => near(w.x, w.y, w.r, b));
  }

  private bellIn(c: Bell, b: Box): boolean {
    const top = c.hat?.on ? 16 : 0;
    return !c.falling && c.born > 0.6 && c.lift < 20 && b.x1 > c.x - c.w / 2 && b.x0 < c.x + c.w / 2 && b.y1 > c.y - c.h / 2 - top && b.y0 < c.y + c.h / 2;
  }

  private drumIn(b: Box): Slab | undefined {
    return this.arena.slabs.find((s) => s.hits > 0 && b.x1 > s.x && b.x0 < s.x + s.w && b.y1 > s.y && b.y0 < s.y + s.h);
  }

  /** Light the piece this belongs to, if there is anything shut and it hasn't been lit already. Which one, or -1. */
  private toll(marks: readonly number[]): number {
    const { scene } = this;
    if (scene === "fight" ? this.exposed : scene === "path" ? this.unlocked : scene !== "title" && scene !== "home" && scene !== "done") return -1;
    const i = marks.find((k) => !this.rung.includes(k)) ?? -1;
    if (i < 0) return -1;
    this.rung.push(i);
    this.pulse[i] = 1;
    return i;
  }

  /** Why it won't ring for this, if it won't: somebody has hold of it, it has its hat on, or it isn't its turn. */
  private mute(b: Bell): "held" | "hat" | "turn" | null {
    if (b.held) return "held";
    if (b.hat?.on) return "hat";
    return b.nth && b !== this.due && this.scene === "fight" && !this.exposed && !this.rung.includes(b.marks[0]) ? "turn" : null;
  }

  /** The next of the tune, if there is any of it left to play. */
  private get due(): Bell | undefined {
    return this.tune.find((b) => !this.rung.includes(b.marks[0]));
  }

  private get tune(): Bell[] {
    return this.arena.bells.filter((b) => b.nth && !b.going).sort((a, b) => a.nth - b.nth);
  }

  /** It held you up, all the way, and that is all it did. Or that was its hat. */
  private balk(b: Bell, why: "held" | "hat" | "turn", dir: Dir): void {
    const { fx, player: p, air } = this;
    const { hat } = b;
    b.sqV = dir === "side" ? -2.5 : 2.5;
    if (why === "hat" && hat && dir !== "down") {
      this.doff(b, dir === "up" ? (b.x < p.x ? -120 : 120) : p.face * 460, dir === "up" ? -520 : -300);
      b.av += 0.2 * p.face;
      fx.ring(b.x, b.y - 24, 16, 70, this.ward.hue, 5, 0.28);
      air.push(b.x, b.y, p.face * 500, -200, 160);
      return;
    }
    audio.deny(b.x - this.cam.x);
    b.no = why === "turn" ? 0.55 : 0;
    if (!hat || why !== "hat") return;
    hat.sqV = 13;
    hat.av += b.x > p.x ? 7 : -7;
  }

  /** Off, and away up its thread. */
  private doff(b: Bell, vx: number, vy: number): void {
    const { hat } = b;
    if (!hat?.on) return;
    Object.assign(hat, { on: false, x: b.x, y: b.y - 26, vx, vy, av: Math.sign(vx) * 13, t: 0 });
    audio.cap(b.x - this.cam.x);
  }

  /**
   * Rung by somebody else, without you. It counts, but it never takes the last plate off: that is yours to do.
   * Whether it did anything.
   */
  chime(b: Bell): boolean {
    if (b.held || this.scene !== "fight" || this.exposed) return false;
    if (b.hat?.on) {
      this.doff(b, 240, -420);
      return true;
    }
    if (this.mute(b) || this.lit >= this.ward.n - 1) return false;
    const i = this.toll(b.marks);
    if (i < 0) return false;
    this.answer(b);
    b.ring = 1;
    b.sqV = 3;
    this.fly(b.x, b.y, i);
    this.chip(i);
    this.sound(true, b, 1, b.x);
    this.hum();
    return true;
  }

  /** The blade's box this tick. One swing is one note, however much it meets. */
  strike(box: Box, dir: Dir): boolean {
    const { king, player: p, fx } = this;
    const hitKing = king.live && near(king.x, king.y, king.r * 0.9, box);
    const foes = this.foes.filter((f) => f.alive && f.age > BIRTH && bodies(f).some(([x, y]) => near(x, y, f.r + 4, box)));
    const met = this.arena.bells.filter((b) => this.bellIn(b, box));
    const mutes = met.map((b) => this.mute(b));
    const bells = met.filter((_, i) => !mutes[i]);
    const wheels = this.arena.wheels.filter((w) => near(w.x, w.y, w.r + 4, box));
    const shots = this.shots.filter((s) => s.alive && s.mode !== "struck" && s.mode !== "hang" && near(s.x, s.y, s.r + (s.kind === "point" ? 12 : 6), box));

    const drum = dir === "down" && !hitKing ? this.drumIn(box) : undefined;
    const snag = this.hazards.strike(box, dir);

    if (!hitKing && !foes.length && !met.length && !wheels.length && !shots.length && !drum && !snag) {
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
    const { exposed } = this;
    const { n } = this.ward;
    if (flying) this.chain++;
    // Everything holds you up. Only what has a piece of its own lights it.
    const i = Math.max(0, this.chain - 1) % PHRASE;
    if (this.lit >= n && !fighting && this.scene !== "path") this.rung = [];
    const tolled = [
      ...bells.map((b) => ({ x: b.x, y: b.y, i: this.toll(b.marks), b })),
      ...(drum ? [{ x: p.x, y: drum.y, i: this.toll(drum.marks) }] : []),
      ...shots.map((s) => ({ x: s.x, y: s.y, i: s.mode === "loose" ? this.toll(this.shedMarks[s.index] ?? []) : -1 })),
    ].filter((q) => q.i >= 0);
    const done = tolled.length > 0 && this.lit === n;
    // Before they are tired out by this one.
    const give = foes.length ? Math.max(...foes.map((f) => springIn(f, dir))) : hitKing || wheels.length || shots.length || drum || snag || !bells.length ? 1 : Math.max(...bells.map((b) => this.spring(b)));
    this.hum();

    const out = dir === "down" ? Math.PI / 2 : dir === "up" ? -Math.PI / 2 : p.face > 0 ? 0 : Math.PI;
    const hurts = hitKing && fighting && exposed;
    const points = shots.filter((s) => s.kind === "point");
    const main = hitKing ? king : (points[0] ?? foes[0] ?? bells[0] ?? met[0] ?? wheels[0] ?? shots[0] ?? snag ?? { x: p.x, y: drum!.y });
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
    for (const f of foes) if (struck(this, f, dir, out, box)) this.slay(f, out);
    for (const b of bells) {
      b.ring = 1;
      b.av += (b.letter ? 2.6 : 0.34) * (dir === "side" ? p.face : b.x > p.x ? 1 : -1);
      b.tipV += (dir === "side" ? p.face : b.x > p.x ? 1 : -1) * 2.6;
      b.clapV -= Math.sign(b.tipV) * 5;
      b.sqV = dir === "side" ? -4.5 : 4.5;
      if (b.sway) b.push = 0.3;
      // On the road you may stay on one as long as you like, and wait for your moment. In a fight you have to move.
      const rest = b.letter ? REST.letter : b.of === "road" ? REST.road : REST.fight;
      b.rest = b.spent = Math.min(REST.most, b.rest * 0.8 + rest);
      this.answer(b);
    }
    // One thing at a time: if anything rang, that is what you hear.
    if (!bells.length) met.forEach((b, i) => this.balk(b, mutes[i]!, dir));
    if (drum) this.crack(drum);
    for (const w of wheels) this.spark(w, out);
    if (bells.length && !bells[0].letter) fx.ring(bells[0].x, bells[0].y, 20, 62, this.theme.text, 3, 0.4);
    if (!hitKing || !flying) king.calm();
    if (hitKing) {
      if (flying && !done) king.crowd();
      king.struck(Math.cos(out), Math.sin(out), hurts ? 6 : flying ? 1.5 : 0.4);
      fx.shake(hurts ? 8 : 3 + Math.min(4, i * 0.6), Math.cos(out), Math.sin(out));
      if (fighting && !hurts) {
        // Off the shield. It will hold you up, and that is all it will do.
        fx.ring(king.x, king.y, king.r * 1.45, king.r * 1.75, this.ward.hue, 5, 0.22);
      }
    }
    if (fighting) for (const q of tolled) this.chip(q.i);
    fx.burst(cx, cy, hitKing ? 7 + i : 5, this.theme.text, 420, out + Math.PI, 0.9);
    if (this.scene !== "title") fx.ring(cx, cy, 6, 30 + i * 3, this.theme.text, 4, 0.16);
    for (const q of tolled) this.fly(q.x, q.y, q.i);
    this.sound(tolled.length > 0, bells.find((b) => tolled.some((q) => "b" in q && q.b === b)) ?? bells[0], give, main.x - this.cam.x);
    if (hitKing) {
      if (!hurts) audio.knock(fighting ? "shield" : "king", main.x - this.cam.x);
    } else if (points.length || wheels.length || snag) audio.knock("steel", main.x - this.cam.x);
    else if (foes.length || (shots.length && !tolled.length)) audio.knock(foes.length ? "mote" : "shot", main.x - this.cam.x);
    p.recoilFrom(dir, hitKing, give);
    this.anchor = { x: p.x, y: main.y - 60 };
    this.freeze(hurts ? 0.075 : hitKing ? 0.045 : drum ? 0.05 : points.length ? 0.075 : wheels.length ? 0.045 : 0.03);

    if (hurts) this.wound(flying ? FIGHT.air : FIGHT.ground, out);
    if (done) {
      if (fighting) this.breach();
      else if (this.lock?.opens) this.unlock(this.lock);
      else {
        this.blaze = 0.5;
        this.mend();
      }
    }
    if ((this.scene === "done" || (this.scene === "title" && this.eye > 0.6)) && bells.some((b) => b.letter === "O")) this.begin();
    return true;
  }

  /**
   * Bells are the only things with notes in them. A new one is the next note up, and that is its note from
   * then on, however often you come back to it. One with several strikes in it goes up at each, and keeps the last.
   */
  private sound(tolled: boolean, b: Bell | undefined, give: number, x: number): void {
    if (!tolled && !b) return;
    this.notes++;
    // With nothing left to open they just go on up, for the way out.
    const n = b && !b.marks.length ? PHRASE : this.ward.n;
    const fresh = tolled ? !b || b.tone < 0 || b.marks.length > 1 : b!.tone < 0;
    const k = !fresh ? b!.tone : tolled ? Math.min(n - 1, this.sung++) : this.over++ % PHRASE;
    if (b) b.tone = k;
    audio.ring(k, n, x, tolled || fresh, give);
  }

  /** How much of a bounce there is in a bell: all of it, once it has had its rest. */
  private spring(b: Bell): number {
    if (b.rest <= 0 || b.letter || b.of === "road") return 1;
    return Math.max(REST.least, 1 - 0.55 * Math.min(1, b.rest / REST.fight));
  }

  /** A note leaves for its place in the scene. That is in the window, so the note is too. */
  private fly(x: number, y: number, i: number): void {
    const [sx, sy] = [x - this.cam.x, y - this.cam.y];
    this.fx.flyers.push({ x: sx, y: sy, sx, sy, t: 0, delay: 0, bend: (sx - this.organ.spots[i][0] - this.organ.dx) * 0.25, lane: i });
  }

  /** One plate off him. */
  private chip(i: number): void {
    const { king, fx, ward: w } = this;
    const a = king.spin * 0.4 + ((i + 0.5) / w.n) * Math.PI * 2 - Math.PI / 2;
    const [x, y] = [king.x + Math.cos(a) * king.r * 1.6, king.y + Math.sin(a) * king.r * 1.6];
    fx.chunk(x, y, a, 380, 30, 18, w.hue);
    fx.burst(x, y, 4, w.hue, 260, a, 0.8);
    audio.chip();
  }

  /** A bell on the road has been struck, and some of those are waiting to be. */
  private answer(b: Bell): void {
    const did = this.arena.ring(b);
    if (did === "gives") {
      this.arena.open(b.gives!);
      this.fx.ring(b.x, b.y, 24, 130, this.ward.hue, 6, 0.4);
      this.fx.burst(b.x, b.y, 8, this.ward.hue, 360);
    } else if (did === "runs") audio.zip(b.x - this.cam.x);
    else if (did === "beads" && b.beads) {
      // The outermost layer goes, a petal at a time, and there is the next one.
      const hue = LEFT[b.beads];
      const n = PETALS[b.beads];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.3;
        this.fx.chunk(b.x + Math.cos(a) * 30, b.y + Math.sin(a) * 30, a, 260 + (i % 3) * 70, 22, 17, hue);
      }
      this.fx.ring(b.x, b.y, 30, 96, hue, 6, 0.3);
      this.fx.shake(3, 0, 1);
      audio.husk(b.x - this.cam.x);
    }
  }

  /** A floor that will not take much more of this. */
  private crack(s: Slab): void {
    const { player: p, fx } = this;
    s.hits--;
    s.dipV += 220;
    fx.burst(p.x, s.y, 8, this.theme.slab, 420, -Math.PI / 2, 1.2);
    fx.shake(5, 0, 1);
    audio.drum(s.hits, p.x - this.cam.x);
    // The lowest layer of it.
    if (s.hits) for (let x = s.x + 20; x < s.x + s.w; x += 38) fx.chunk(x, s.y + s.h + s.hits * 11, Math.PI / 2 + (Math.random() - 0.5), 60 + Math.random() * 160, 30, 12, LEFT[s.hits]);
    if (s.hits) return;
    this.arena.slabs = this.arena.slabs.filter((q) => q !== s);
    // And whatever was running about on it.
    this.arena.wheels = this.arena.wheels.filter((w) => {
      const rode = Math.abs(w.y + w.r - s.y) < 20 && w.x > s.x && w.x < s.x + s.w;
      if (rode) {
        fx.burst(w.x, w.y, 10, RED, 520);
        for (let i = 0; i < 3; i++) fx.chunk(w.x, w.y, Math.PI * (0.2 + i * 0.3), 420, 40, 26, RED);
      }
      return !rode;
    });
    for (let x = s.x + 24; x < s.x + s.w; x += 46) fx.chunk(x, s.y + s.h / 2, Math.PI / 2 + (Math.random() - 0.5) * 1.6, 180 + Math.random() * 260, 46, 32, this.theme.slab);
    fx.ring(p.x, s.y, 30, 260, this.theme.text, 8, 0.4);
    fx.shake(12, 0, 1);
    this.freeze(0.07);
    audio.slam();
  }

  /**
   * Something heavy has gone through a floor of paper, `half` either side of x. The first hole in each lights
   * a piece, the same as breaking one would. Was there any paper there?
   */
  pierce(x: number, y: number, half: number): boolean {
    const [x0, x1] = [x - half, x + half];
    const torn = this.arena.slabs.filter((s) => s.id === "sheet" && Math.abs(s.y - y) < 30 && s.x < x1 && s.x + s.w > x0);
    if (!torn.length) return false;
    const i = this.toll(torn[0].marks);
    const left = torn.flatMap((s) => {
      const cut = (a: number, b: number): Slab => ({ ...s, x: a, tx: a, w: b - a, tw: b - a });
      return [cut(s.x, x0), cut(x1, s.x + s.w)].filter((q) => q.w > 24);
    });
    this.arena.slabs = [...this.arena.slabs.filter((s) => !torn.includes(s)), ...left];
    if (i < 0) return true;
    this.fly(x, y, i);
    this.sound(true, undefined, 1, x - this.cam.x);
    this.hum();
    if (this.lit === this.ward.n && this.lock?.opens) this.unlock(this.lock);
    return true;
  }

  /** The last of the bells, and what was shut is not. */
  private unlock({ opens, at, ward: w }: Lock): void {
    const { fx, player: p } = this;
    this.arena.open(opens!);
    audio.mend();
    audio.slide();
    fx.ring(p.x, p.y, 20, 240, w.hue, 10, 0.5);
    if (at) {
      fx.ring(at.x, at.y, 30, 330, w.hue, 12, 0.6);
      for (let i = 0; i < w.n; i++) {
        const a = ((i + 0.5) / w.n) * Math.PI * 2 - Math.PI / 2;
        fx.chunk(at.x + Math.cos(a) * 40, at.y + Math.sin(a) * 40, a, 300, 24, 16, w.hue);
      }
    }
    fx.shake(8);
    this.quake(500, 0.6);
    this.freeze(0.07);
    this.pulse.fill(1);
  }

  private spark(w: Wheel, out: number): void {
    w.kick = 1;
    this.fx.burst(w.x, w.y, 6, this.theme.text, 520, out + Math.PI, 1.1);
    this.fx.shake(5, Math.cos(out), Math.sin(out));
  }

  /** A whole phrase, for its own sake. */
  private mend(): void {
    const { fx, player: p } = this;
    audio.mend();
    fx.ring(p.x, p.y, 20, 240, this.ward.hue, 10, 0.5);
    fx.shake(5);
    this.freeze(0.06);
    this.pulse.fill(1);
  }

  /** The last plate. For a few seconds he is only a king. */
  private breach(): void {
    const { fx, king, player: p, ward: w } = this;
    this.open = this.openFor = FIGHT.reel + ACTS[this.act].open;
    this.shield = 0;
    audio.breach();
    this.hum();
    this.pulse.fill(1);
    fx.flash = 0.45;
    fx.ring(king.x, king.y, king.r * 1.4, 460, w.hue, 16, 0.6);
    fx.ring(king.x, king.y, king.r, 260, this.theme.text, 8, 0.4);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      fx.chunk(king.x + Math.cos(a) * king.r * 1.5, king.y + Math.sin(a) * king.r * 1.5, a, 420 + Math.random() * 300, 24 + Math.random() * 22, 18, i % 3 ? w.hue : this.theme.text);
    }
    fx.shake(14);
    this.quake(king.x, 0.9);
    this.freeze(0.17);
    this.slow(0.3, 0.26);
    this.clearShots();
    king.stagger(FIGHT.reel);
    if (this.chain >= w.n) this.mutter("aloft", 25);
    // Something back for your trouble; and all of it, if you are new to this, or have had enough of it already.
    let healed = p.heal();
    while ((!this.act || this.deathsHere >= MERCY_WHOLE) && p.heal()) healed = true;
    if (healed) audio.heal();
    if (this.told === 1) {
      this.told = 2;
      this.say(NOW, 2.4, 42, 205);
    }
  }

  private wound(d: number, out: number): void {
    const { fx, king } = this;
    const bar = ACTS[this.act].hp;
    const least = (Math.ceil(this.hp / bar) - 1) * bar;
    this.hp = Math.max(least, this.hp - d);
    audio.wound(d > 1);
    fx.burst(king.x, king.y, 6 + d * 3, RED, 520, out, 0.8);
    if (this.hp > least) return;
    if (!this.hp) {
      this.complete();
      return;
    }
    this.snap(out);
  }

  /**
   * A whole section of him gone, and that is the end of it: he is shut again before you could have swung. He
   * goes up like a paper bag, and you go with it, to somewhere you can stand.
   */
  private snap(out: number): void {
    const { fx, king, player: p } = this;
    this.snapped = 0;
    // It is losing that makes him hurry, not how long you take about it.
    king.tempo += FIGHT.haste;
    if (p.heal()) audio.heal();
    this.clearShots();
    this.reshield(0.5);
    this.shield = 1;
    king.roar(out + Math.PI);
    audio.roar();
    this.kin.cower(1.4);
    audio.slam();
    const [x, y] = this.refuge();
    // Out from under him sooner than up through him.
    p.blow(x, y, p.y > king.y + 30 ? 560 : PLAYER.jump);
    fx.flash = 0.3;
    fx.shock(king.x, king.y, king.r, 620);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
      fx.scrap(king.x + Math.cos(a) * king.r, king.y + Math.sin(a) * king.r, a, 500 + Math.random() * 700, 8 + Math.random() * 16, i % 3 ? RED : BONE);
    }
    this.gust(king.x, king.y, 1500);
    fx.shake(16);
    this.quake(king.x, 1.1);
    this.freeze(0.16);
    this.slow(0.4, 0.14);
  }

  /** Air, away from here, on every side. */
  private gust(x: number, y: number, v: number): void {
    for (let i = 0; i < 6; i++) {
      const [c, s] = [Math.cos((i / 6) * Math.PI * 2), Math.sin((i / 6) * Math.PI * 2)];
      this.air.push(x + c * 210, y + s * 210, c * v, s * v, 330);
    }
  }

  /** The nearest thing to stand on that isn't underneath him. */
  private refuge(): [number, number] {
    const { player: p, king } = this;
    const way = Math.sign(p.x - king.x) || -p.face;
    const spots = this.arena.slabs.filter((s) => s.of === "here" && !s.leaving).map((s): [number, number] => {
      const pad = Math.min(44, s.w / 2);
      return [Math.max(s.x + pad, Math.min(s.x + s.w - pad, king.x + way * 330)), s.y];
    });
    const cost = ([x, y]: [number, number]) => Math.abs(x - p.x) + Math.abs(y - p.y) * 0.5 + Math.max(0, 280 - (x - king.x) * way) * 3;
    return spots.sort((a, b) => cost(a) - cost(b))[0] ?? [p.x, p.y];
  }

  /** He has had enough. Whatever this place was, it is over. */
  private complete(): void {
    const { fx, king, player: p } = this;
    const { corner } = ACTS[this.act];
    audio.phrase();
    this.open = 0;
    this.rung = Array.from({ length: this.ward.n }, (_, i) => i);
    this.shield = 0;
    // The rest of him went with a bang. This just stops.
    fx.flash = 0.22;
    fx.ring(king.x, king.y, king.r * 1.2, 300, this.theme.text, 3, 0.9);
    this.freeze(0.3);
    this.slow(0.16, 0.5);
    king.hush();
    this.pulse.fill(1);
    this.organ.spots.forEach(([x, y], i) => fx.flyers.push({ x, y, sx: x, sy: y, t: 0, delay: 0.1 + i * 0.045, bend: (x - 500) * 0.35, lane: null }));
    king.live = false;
    king.quiet();
    this.clearShots();
    this.clearFoes();
    p.invuln = 9;
    while (p.heal());
    this.faces.win(king.x, king.y);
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
    this.mutter("returned", 5);
    king.struck(Math.cos(a), Math.sin(a), 5);
    king.stagger();
    fx.shake(12, Math.cos(a), Math.sin(a));
    fx.ring(king.x, king.y, king.r * 0.6, king.r * 2.6, this.theme.player, 9, 0.35);
    this.freeze(0.09);
    audio.returned();
    // Behind a shield it only makes him see stars, which is as good a time as any to ring something.
    if (this.exposed) this.wound(FIGHT.point, a);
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
        const { spots: at, dx, dy } = this.organ;
        const [hx, hy] = at[i] ? [at[i][0] + dx, at[i][1] + dy] : [500, 400];
        f.x = f.sx + (hx - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
        f.y = f.sy + (hy - f.sy) * e - Math.sin(f.t * Math.PI) * 50;
        if (f.t >= 1) {
          this.joltV[i] += 190;
          this.pulse[i] = Math.max(this.pulse[i], 0.55);
          fx.burst(f.x + this.cam.x, f.y + this.cam.y, 3, this.ward.hue, 200, -Math.PI / 2, 0.9);
        }
        continue;
      }
      f.x = f.sx + (king.x - this.cam.x - f.sx) * e + Math.sin(f.t * Math.PI) * f.bend;
      f.y = f.sy + (king.y - this.cam.y - f.sy) * e - Math.sin(f.t * Math.PI) * 60;
      if (f.t >= 1) {
        king.struck(0, 0, 2);
        fx.burst(king.x, king.y, 4, this.ward.hue, 480);
      }
    }
    fx.flyers = fx.flyers.filter((f) => f.t < 1);
  }

  /** Both feet on the ground. The song stops. */
  dropChain(): void {
    if (this.chain === 0) return;
    this.king.calm();
    if (this.scene !== "fight" && this.scene !== "path" && this.blaze <= 0) {
      audio.dropped(this.lit, this.ward.n);
      this.rung = [];
    }
    this.chain = this.over = 0;
    this.hum();
  }

  /** Knocked out of it. Where bells can fall quiet at all, that costs you the last of them. */
  stumble(): void {
    if (this.scene !== "fight" || this.exposed || !this.hush) return;
    if (this.lit > Math.min(this.kept, this.ward.n >> 1)) this.quieten();
  }

  // --- the fight ---------------------------------------------------------------------------------------------------

  /** The court comes on in acts: never the next until this one is finished with. */
  private muster(): void {
    const court = COURTS[this.act];
    if (!this.exposed) for (const b of this.arena.bells) if (b.guard && !b.going && b.born >= 1 && !b.to && !this.foes.some((f) => f.bell === b)) perch(this, b);
    this.foeTimer -= DT;
    if (!court.waves.length || this.foeTimer > 0 || this.king.pipes.length || this.foes.some((f) => f.kind !== "crane")) return;
    for (const call of court.waves[this.waveN]) summon(this, call);
    this.waveN = (this.waveN + 1) % court.waves.length;
    this.foeTimer = court.lull;
  }

  /** Not killed. Let out. */
  slay(f: Foe, out: number): void {
    f.alive = false;
    if (f.kind !== "crane") this.foeTimer = Math.max(this.foeTimer, COURTS[this.act]?.lull ?? 0);
    drop(f, true);
    this.kin.free(f);
    this.fx.burst(f.x, f.y, 7, RED, 380, out, 1);
    this.fx.ring(f.x, f.y, f.r, f.r * 2.4, RED, 5, 0.25);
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
    if (king.live && !king.harmless && near(king.x, king.y, king.r * 0.74, box) && p.hurt(king.x, king.y)) return;
    const bite = this.hazards.touch(box);
    if (bite && p.hurt(bite.x, bite.y)) return;
    const pipe = king.pipeHits(box.x0, box.x1);
    if (pipe && p.hurt(p.x, p.y - 60)) return;
    for (const f of this.foes) if (stings(f, p.x, p.y, h) && p.hurt(f.x, f.y)) return;
    for (const s of this.shots) {
      // Yours, or not down yet, or stuck fast.
      if (s.mode === "struck" || s.mode === "hang" || s.mode === "stuck") continue;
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

  /** He has let go of all of them at once. */
  private clearFoes(): void {
    for (const f of this.foes) this.slay(f, -Math.PI / 2);
    this.foes.length = 0;
  }

  // --- the way round ----------------------------------------------------------------------------------------------------

  /** Is any of this near enough to the window to matter? */
  sees(b: Box): boolean {
    const { x, y } = this.cam;
    return b.x1 > x - 200 && b.x0 < x + SIZE + 200 && b.y1 > y - 200 && b.y0 < y + SIZE + 200;
  }

  /** Open the frame on one side, and put a road there. */
  private lay(side: number): void {
    const path = PATHS[side];
    const { dx, dy, long } = path;
    // The sheets of the scenery only come round again every four thousand. No corner has any that go by, so
    // that is where to begin again from nothing.
    if (side < 3) this.gone.x = this.gone.y = 0;
    this.hazards.set(path.hazards ?? []);
    const act = side < 2 ? ACTS[this.act] : null;
    this.arena.pave(path, act?.layout ?? OPEN_FLOOR, act ? rack(act.wards[0], act.mood) : []);
    // A floor of paper isn't for breaking. Not by you.
    this.arena.slabs.filter((s) => s.id === "drum").forEach((s, i) => {
      if (path.drums?.[i].paper) Object.assign(s, { id: "sheet", hits: 0 });
    });
    this.shedMarks = tally(path).shed;
    if (side === 3) this.arena.stand(WORDMARK.letters, -long, "next");
    if (side === 3) this.kin.gather();
    this.road = { path, side, leg: 0 };
    this.bounds = { l: L + Math.min(0, dx * long), r: R + Math.max(0, dx * long), t: T + Math.min(0, dy * long), bed: side < 2 ? SPIKE_Y : Infinity };
    this.shedN = this.slips = 0;
    this.chain = this.blaze = this.open = this.shield = 0;
    this.raise(path.locks[0].ward, path.mood);
    audio.enter(path.mood);
    this.hum();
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
    const there = [y < FLOOR - 30 - path.long, x > path.long + L + 36, !!p.ground && y > path.long + 800, x < 760 - path.long][side];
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
    // It is possible to go straight past a ledge before it has appeared. You will want it there if you fall.
    const { opens } = r.path.locks[r.leg];
    if (opens && !this.arena.opened.has(opens)) this.arena.open(opens);
    r.leg++;
    // What is behind you is only something to be confused by.
    this.arena.leave((b) => (b.x - rest.x) * r.path.dx + (b.y - rest.y) * r.path.dy < -40);
    if (r.path.streams?.some((s) => s.leg === r.leg)) this.stock(r);
    this.setTheme(r.path.themes[r.leg] ?? this.theme, rest.x, rest.y);
    if (this.lock) this.raise(this.lock.ward, r.path.mood);
    this.fx.ring(rest.x, rest.y, 20, 200, this.theme.text, 5, 0.5);
    if (p.heal()) audio.heal();
    else audio.tick();
    const line = (save.wins ? ROAD_AGAIN : ON_THE_ROAD)[r.side][r.leg - 1];
    if (line) this.say(line, 2.3, 38, 88);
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
    const { dx, dy, long } = r.path;
    this.gone.x += dx * long;
    this.gone.y += dy * long;
    this.heave(-dx * long, -dy * long);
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
    for (const o of [player, core, cam]) {
      if (!o) continue;
      o.x += dx;
      o.px += dx;
      o.y += dy;
      o.py += dy;
    }
    for (const o of [...fx.shards, ...fx.rings, ...fx.ghosts, ...fx.scraps]) {
      o.x += dx;
      o.y += dy;
    }
    fx.streaks.length = 0;
    for (const o of [king, this.arena, this.air, this.hazards, this.kin, this.faces]) o.shift(dx, dy);
    for (const o of [this.organ, this.organWas]) {
      if (!o) continue;
      o.home.x += dx;
      o.home.y += dy;
    }
  }

  /** The window follows along the road and nowhere else. It never zooms, and it never turns. */
  private anchor = { x: 0, y: 0 };
  /** Where the window goes on the road, for somebody at `q` who last touched something at `foot`. */
  private seeFrom(q: { x: number; y: number }, foot = q.y): { x: number; y: number } {
    const { dx, dy, long } = this.road!.path;
    let [x, y] = [0, 0];
    if (dx) x = dx > 0 ? Math.max(0, Math.min(long, q.x - 360)) : Math.min(0, Math.max(-long, q.x - 600));
    if (dy < 0) y = Math.min(0, Math.max(-long, Math.max(q.y - 760, Math.min(q.y - 260, foot - 690))));
    if (dy > 0) y = Math.max(0, Math.min(long, q.y - 300));
    return { x, y };
  }

  private stepCam(): void {
    const { cam, player: p, road } = this;
    cam.px = cam.x;
    cam.py = cam.y;
    let x = 0;
    let y = 0;
    if (road) {
      // Hold on the last thing they stood on or bounced off, not on them: a window that bobs is a window you
      // can't aim through. It only follows the body itself when that is about to leave.
      if (p.ground) this.anchor = { x: p.x, y: p.y };
      else if (p.string) this.anchor = p.string.mid;
      ({ x, y } = this.seeFrom(p, this.anchor.y));
    }
    const k = 1 - Math.exp(-(road ? 7 : 4.5) * DT);
    cam.x += (x - cam.x) * k;
    cam.y += (y - cam.y) * k;
    for (const o of [this.organ, this.organWas]) {
      if (!o) continue;
      o.dx = (o.home.x - cam.x) * FAR;
      o.dy = (o.home.y - cam.y) * FAR;
    }
    if (road || !this.littered) return;
    if (Math.hypot(cam.x, cam.y) < 0.6) {
      cam.x = cam.y = 0;
      this.littered = false;
      this.arena.sweep();
      this.hazards.set(ACTS[this.act]?.hazards ?? []);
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
    if (save.wins) this.faces.carton.stand(884, 58, false);
    audio.enter("title");
    this.go("title");
  }

  private reset(): void {
    this.arena.clear();
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    for (const o of [this.air, this.hazards, this.kin, this.faces]) o.clear();
    this.gone.x = this.gone.y = this.saved = 0;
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
    this.act = this.stop = this.kept = this.sparks = this.shedN = this.told = 0;
    this.quakes.length = 0;
    this.open = this.shield = this.shields = 0;
    this.raise(EIGHT, "title", true);
    this.snapped = 99;
    this.owed = null;
    this.muttered.clear();
    this.stood = this.seen = 0;
    this.waveN = 0;
    this.slowT = 0;
    this.chain = this.blaze = 0;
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
    const { faces } = this;
    // The first time, asleep in the O. After that, wherever he has got to.
    let bed: [number, number] = [500, WORDMARK.eyeY];
    if (this.scene === "done") {
      if (this.player.tucked) this.climbOut();
      const { x, y, face } = this.player;
      const { x: at, size } = faces.carton;
      bed = faces.carton.mouth;
      this.reset();
      this.arena.morph(OPEN_FLOOR, true);
      this.arena.stand(WORDMARK.letters, 0, "here");
      this.player.place(x, y);
      this.player.face = face;
      this.player.edges = [true, true, true, true];
      this.snapTheme(THEMES.light);
      faces.carton.stand(at, size, false);
    }
    faces.take();
    this.show = this.intro(...bed);
    this.go("intro");
  }

  private line(corner: number): string {
    if (!save.wins) return ARRIVES[corner];
    const n = save.wins;
    return RETURNS[Math.min(n, RETURNS.length) - 1][corner].replace("{n}", NUMBER[n] ?? String(n));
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
    this.raise(act.wards[0], act.mood);
    arena.morph(act.layout, false);
    // The bells come down once he has finished talking.
    arena.hang(rack(act.wards[0], act.mood), false, 2.6);
    this.say("APHELION", 2.1, 104, 205, true);
    yield* wait(1.35);
    king.gloat = 0.9;
    this.say(this.line(0), 1.9);
    yield* wait(1.1);
    this.notes = 0;
    this.engage(4);
    yield* wait(1.1);
    if (this.scene !== "fight" || this.exposed) return;
    this.told = 1;
    this.say(RULE, 4.6, 38, 425);
  }

  /** On the beat, and you are both allowed to hurt each other again. */
  private engage(company: number): void {
    const { player: p, king } = this;
    audio.enter(ACTS[this.act].mood);
    this.king.guard();
    this.foeTimer = company;
    this.waveN = 0;
    this.blaze = this.chain = this.open = this.shields = this.rested = 0;
    const { bars, hp, wards, mood } = ACTS[this.act];
    this.raise(wards[0], mood);
    this.hpMax = bars * hp;
    this.hp = this.hpWas = this.deathsHere >= MERCY_WHOLE ? Math.ceil(this.hp / hp) * hp : this.hpMax;
    this.rung = this.headStart();
    this.arena.body = p;
    this.hum();
    p.invuln = Math.min(p.invuln, 1);
    if (!this.littered) this.hazards.set(ACTS[this.act].hazards ?? []);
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
    arena.morph(act.layout, false);
    arena.hang(rack(act.wards[0], act.mood), false, 0.7);
    king.setAct(this.act, 1);
    king.s = 0.6;
    king.flourish();
    fx.ring(king.x, king.y, king.r, 520, this.theme.text, 14, 0.7);
    fx.shake(12);
    this.quake(500, 1);
    audio.slam();
    audio.enter(act.mood);
    this.raise(act.wards[0], act.mood);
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
    this.raise(act.wards[0], act.mood);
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
    if (act.corner !== 1) return;
    // The rules have changed, and it is only fair to say so.
    yield* wait(1.2);
    if (!this.exposed) this.say(HUSH, 3.6, 38, 425);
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
    arena.morph({ slabs: [], start: OPEN_FLOOR.start }, false);
    arena.hang([], false);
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
    this.raise(EIGHT, "home");
    this.blaze = 99;
    yield* wait(0.5);
    for (let i = 0; i < PHRASE; i++) {
      this.rung = Array.from({ length: i + 1 }, (_, k) => k);
      this.blaze = 99;
      this.pulse[i] = 1;
      this.joltV[i] += 260;
      audio.resolve(i);
      // You both look up as it climbs.
      const [x, y] = this.organ.spots[i];
      this.gaze = { x, y };
      yield* wait(i === PHRASE - 1 ? 1.2 : 0.24);
    }
    this.gaze = null;
    p.invuln = 0;
    yield* this.afterwards();
    this.finish();
  }

  /** And then there is this. Once you have seen it you needn't again. */
  private *afterwards(): Script {
    const { faces, player: p, input } = this;
    const scene = this.six();
    for (const a of ["jump", "slash", "dash"] as const) input.take(a);
    while (!scene.next().done && !(save.wins && (input.take("jump") || input.take("slash") || input.take("dash")))) yield;
    this.core = this.gaze = null;
    this.eye = 0;
    if (!faces.carton.you.in) {
      faces.clear();
      faces.carton.stand(330, 94, true);
    }
    p.place(faces.carton.x, FLOOR - 20);
    p.tucked = true;
    p.invuln = 0;
  }

  /** What they were for. */
  private *six(): Script {
    const { faces, player: p, fx } = this;
    const { carton: box, tail } = faces;
    yield* wait(0.5);
    p.led = 690;
    faces.untie();
    this.gaze = { x: tail.x[4], y: tail.y[4] };
    yield* wait(0.5);
    this.gaze = { x: box.x, y: FLOOR - 40 };
    yield* wait(0.35);
    // That is a noise he knows.
    const c: Core = (this.core = { x: 500, y: WORDMARK.eyeY, px: 500, py: WORDMARK.eyeY, vx: 0, vy: 0, sq: 1.3, sqV: 0, calm: 0, landed: true, soft: false, open: 1, openTo: 1, blink: 2, lookX: -0.5, lookY: 0.8, size: 26, to: null });
    this.eye = 0;
    audio.pop();
    // Not quite his whole height, or he would think he was going for a walk.
    yield* this.hop(c, 590, FLOOR - 20, 0.6, 90, 39.9);
    audio.thud();
    this.dust(c.x, FLOOR, 5);
    c.sq = 0.6;
    while (!box.laid) yield;
    yield* wait(0.3);
    // You look at each other, and back at it.
    this.gaze = { x: p.x, y: p.y };
    p.glance(c.x - p.x, 0);
    yield* wait(0.5);
    this.gaze = { x: box.x, y: FLOOR - 60 };
    yield* wait(0.25);
    audio.box(0);
    box.jog(-2);
    yield* wait(0.2);
    for (const [k, i] of [1, 2, 3, 4].entries()) {
      box.to[i] = 1;
      yield* wait(0.17);
      audio.box(k + 1);
      fx.shake(2, 0, 1);
      yield* wait(0.13);
    }
    // The lid stays back. Somebody will want to get in.
    box.cover = -0.25;
    box.jog(2);
    yield* wait(0.55);
    c.sq = 0.6;
    yield* wait(0.16);
    audio.jump(true);
    yield* this.hop(c, ...box.mouth, 0.55, 130, 39.9);
    this.core = null;
    box.receive(box.him);
    audio.thud();
    this.dust(box.x, FLOOR, 5);
    yield* wait(0.45);
    Object.assign(box.him, { want: 1, lookX: 0, lookY: 0 });
    this.gaze = { x: box.x, y: FLOOR - 100 };
    yield* wait(0.55);
    box.him.lookX = 1;
    yield* wait(0.55);
    // Oh. He is in the middle.
    box.him.to = -21;
    box.him.blink = 0;
    box.jog(0.8);
    yield* wait(0.6);
    p.squash(1.25, 0.72);
    yield* wait(0.1);
    audio.jump(true);
    p.led = null;
    yield* this.hop(p, ...box.mouth, 0.6, 150);
    p.tucked = true;
    box.him.want = 0;
    box.receive(box.you);
    box.cover = 1;
    audio.box(5);
    fx.shake(3, 0, 1);
    this.dust(box.x, FLOOR, 7);
    yield* wait(0.75);
    // One of them wants to see out, and then of course the other does.
    Object.assign(box.him, { want: 1, lookX: 0.2, lookY: -0.3 });
    yield* wait(0.4);
    Object.assign(box.you, { want: 1, lookX: -1, lookY: 0 });
    yield* wait(0.35);
    box.him.lookX = 1;
    box.him.lookY = 0;
    yield* wait(0.75);
    box.him.blink = 0;
    yield* wait(0.3);
    for (const q of [box.him, box.you]) q.lookX = q.lookY = 0;
    yield* wait(0.25);
    box.you.blink = 0;
    yield* wait(0.5);
  }

  /** From here to there, in a curve, taking exactly this long about it. */
  private *hop(q: Core | Player, x: number, y: number, s: number, up: number, size?: number): Script {
    const [x0, y0] = [q.x, q.y];
    const from = "size" in q ? q.size : 0;
    for (let t = DT / s; t < 1; t += DT / s) {
      q.x = x0 + (x - x0) * t;
      q.y = y0 + (y - y0) * t - Math.sin(t * Math.PI) * up;
      q.vy = 0;
      if ("size" in q && size) {
        q.landed = true;
        q.size = from + (size - from) * t;
        q.sq = 1 + Math.sin(t * Math.PI) * 0.25;
      } else if (q instanceof Player) q.ground = null;
      yield;
    }
    q.x = x;
    q.y = y;
  }

  /** You have thought of something else to do. He will keep your place. */
  climbOut(): void {
    const { player: p } = this;
    const { carton: box } = this.faces;
    box.you.in = false;
    box.him.to = 0;
    box.jog(-3);
    p.place(...box.mouth);
    p.vy = -PLAYER.jump * 0.8;
    p.vx = 260 * (p.face = this.input.x || 1);
    p.squash(0.75, 1.3);
    audio.jump(false);
    this.dust(box.x, FLOOR - 90, 4);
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
    const floor = FLOOR - 20 + (this.road?.side === 2 ? this.road.path.long : 0);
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
    audio.enter("title");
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
    this.arena.rewind();
    this.hazards.rewind();
    this.arena.settle();
    // What you broke on the way down stays broken.
    if (!this.unlocked && r.side !== 2) this.rung = [];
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
    const { layout, corner, wards, mood } = ACTS[this.act];
    yield* wait(0.65);
    yield* this.shut(true);
    this.shots.length = this.foes.length = 0;
    this.fx.clear();
    arena.morph(layout, true);
    arena.hang(rack(wards[0], mood), true);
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
    // Each fall leaves one more bell already rung.
    this.kept = Math.min(MERCY_NOTES, this.deathsHere - 1);
    this.open = this.shield = 0;
    this.word = null;
    this.say(nextOf(`fall${corner}`, AFTER_FALL[corner]), 2.1, 46);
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
    this.raise(act.wards[0], act.mood, true);
    this.snapTheme(act.theme);
    this.arena.morph(act.layout, true);
    this.arena.hang(rack(act.wards[0], act.mood), true);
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
    for (let i = 0; i < leg; i++) {
      const { opens } = r.path.locks[i];
      if (opens) this.arena.open(opens);
      this.reach(r);
    }
    this.arena.settle();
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
