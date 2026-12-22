import type { Game } from "./game";
import { audio } from "./audio";
import { orb, point, wave, type Shot } from "./foes";
import { ACTS, type Move } from "./acts";
import { DT, FLOOR, L, LANE_W, PHASES, R, T, laneMid, laneX } from "./tuning";
import type { At } from "./ward";

/** Everything amber on screen, with how far along it is (0 to 1). */
export type Warning =
  | { kind: "gather"; t: number }
  | { kind: "drop"; x: number; w: number; t: number }
  | { kind: "aim"; a: number; t: number; locked: boolean }
  | { kind: "fan"; a: number; spread: number; t: number }
  | { kind: "toss"; angles: readonly number[]; t: number };

/** An organ pipe about to sound, or sounding. */
export interface Pipe {
  lane: number;
  t: number;
  warn: number;
  fire: number;
}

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
}

type Script = Generator<void, void, void>;

function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}

const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * His chords, spelled as lanes: three of the eight notes you are playing, always. What you dodge is
 * what you hear. No two neighbours share a note, so a lane that has just sounded is always the next
 * safe place to stand.
 */
const TRIADS = [
  [0, 2, 4],
  [3, 5, 7],
  [1, 4, 6],
  [0, 3, 5],
  [2, 4, 6],
  [1, 3, 5],
] as const;

export class King {
  x = 500;
  y = -200;
  px = 500;
  py = -200;
  vx = 0;
  vy = 0;
  /** Where he drifts to when nothing else is moving him. */
  tx = 500;
  ty = 400;
  free = true;
  /** Which corner he is at, and so how many points he has: 0, 1 or 2. */
  phase = 0;
  private act = 0;
  r = 70;
  limbs: Limb[] = [];
  spin = 0;
  spinV = 0.35;

  // The body: overall size, and stretch along an axis. All springs, so everything he does carries through.
  s = 1;
  private sv = 0;
  sTo = 1;
  axis = 0;
  st = 0;
  private stV = 0;
  /** What his stretch is held at; null lets speed decide. */
  private stTo: number | null = null;
  private limbTo = 1;

  // The face.
  lid = 0.12;
  tilt = 0;
  pupil = 1;
  lookX = 0;
  lookY = 0;
  private blink = 2;
  private wince = 0;
  dizzy = 0;
  awe = 0;
  gloat = 0;

  flash = 0;
  here = false;
  /** Can be struck and can hurt. */
  live = false;
  warning: Warning | null = null;
  pipes: Pipe[] = [];
  private script: Script | null = null;
  private last: Move | "" = "";
  tempo = 1;
  /** Time since he last took a hit. */
  since = 9;

  constructor(private readonly g: Game) {}

  setAct(act: number, ease: number, grown = true): void {
    const i = ACTS[act].corner;
    const p = PHASES[i];
    this.act = act;
    this.phase = i;
    this.r = p.radius;
    this.tempo = ACTS[act].pace * ease;
    this.last = "";
    this.limbs = Array.from({ length: p.points }, () => ({ len: grown ? 1 : 0, v: 0, bend: 0, bv: 0, out: grown, away: false }));
    this.dizzy = this.awe = this.gloat = this.wince = 0;
    this.quiet();
  }

  /** Stop everything he was doing. */
  quiet(): void {
    this.script = null;
    this.warning = null;
    this.pipes.length = 0;
    this.settle();
    for (const s of this.g.shots) if (s.mode === "orbit") s.mode = "home";
  }

  private settle(): void {
    this.free = true;
    this.sTo = this.limbTo = 1;
    this.stTo = null;
    this.spinV = 0.35 * (this.spinV < 0 ? -1 : 1);
  }

  wake(): void {
    this.live = true;
    this.script = this.brain(true);
  }

  angle(i: number): number {
    return this.spin + (i / this.limbs.length) * TAU - Math.PI / 2;
  }

  // --- what is done to him ----------------------------------------------------------------------------------

  struck(dx: number, dy: number, damage: number): void {
    this.flash = 0.07;
    this.since = 0;
    this.wince = 0.16;
    this.sv -= 1.2 + damage * 0.2;
    if (dx || dy) {
      this.axis = Math.atan2(dy, dx);
      this.stV -= 3.4 + damage * 0.5;
    }
    // The near points crumple; the far ones are thrown out by it.
    this.limbs.forEach((l, i) => {
      const d = Math.cos(this.angle(i)) * -dx + Math.sin(this.angle(i)) * -dy;
      l.v += d > 0 ? -d * 9 : -d * 4;
      l.bv += (Math.cos(this.angle(i)) * dy - Math.sin(this.angle(i)) * dx) * 5;
    });
    if (this.free) {
      this.vx += dx * 90;
      this.vy += dy * 90;
    }
  }

  /**
   * He won't stand there and be played like a drum. A few in a row and he is off across the room, and
   * whatever comes between here and there is the middle of the tune.
   */
  private crowded = 0;
  private darting = 0;
  crowd(): void {
    if (this.dizzy > 0) return;
    if (++this.crowded < [4, 4, 3, 3, 3, 2][this.act] || !this.free || this.pipes.length) return;
    this.crowded = 0;
    this.darting = 0.9;
    const p = this.g.player;
    const far = [...this.haunts].sort((a, b) => Math.abs(b[0] - p.x) - Math.abs(a[0] - p.x))[0];
    this.tx = far[0];
    this.ty = far[1];
    this.vx = (this.tx - this.x) * 4.5;
    this.vy = -260;
    this.spinV = 9 * Math.sign(this.vx || 1);
    audio.rush();
  }

  /** Behind a shield he keeps out of the way of the bells. Without one he has to come down. */
  private get haunts(): readonly At[] {
    const { spots, aloof } = ACTS[this.act];
    return this.g.exposed ? spots : aloof;
  }

  /** Getting away from you, or with his shield down and not coming at you. You can't hurt yourself on him then. */
  get harmless(): boolean {
    return this.darting > 0 || (this.g.exposed && this.free);
  }

  /** Left alone for a moment. */
  calm(): void {
    this.crowded = 0;
  }

  /** A thrown point has come home. */
  regain(i: number, hard: boolean): void {
    const l = this.limbs[i];
    if (!l) return;
    l.away = false;
    l.len = 0.1;
    l.v = hard ? 14 : 8;
  }

  /** All of them, at once. */
  recall(): void {
    for (const l of this.limbs) if (l.away) l.away = false;
  }

  /** Whatever he was doing, he isn't any more. Hit by one of his own points, or with his shield gone. */
  stagger(s = 1.3): void {
    if (!this.live) return;
    this.quiet();
    this.dizzy = s;
    this.spinV = 7;
    this.crowded = 0;
    this.script = this.then(function* (k) {
      // Low enough to get at.
      k.ty = Math.min(620, Math.max(k.ty, 480));
      for (let t = 0; t < s; t += DT) {
        k.spinV *= 0.965;
        yield;
      }
    });
  }

  /** He pulls himself in, and it closes round him. */
  guard(): void {
    if (!this.live) return;
    this.quiet();
    this.dizzy = 0;
    this.script = this.then(function* (k) {
      k.sTo = 0.72;
      k.limbTo = 0.5;
      k.spinV = 6 * Math.sign(k.spinV);
      yield* wait(0.34);
      k.flourish();
      k.settle();
      yield* wait(0.25);
    });
  }

  private *then(first: (k: King) => Script): Script {
    yield* first(this);
    this.settle();
    yield* this.brain(false);
  }

  /** His points come out one after another, each a step up the scale. */
  *unfurl(gap: number): Script {
    for (let i = 0; i < this.limbs.length; i++) {
      const l = this.limbs[i];
      l.out = true;
      l.v = 15;
      this.sv += 0.9;
      audio.grow(i);
      yield* wait(gap);
    }
    yield* wait(0.12);
    this.flourish();
  }

  flourish(): void {
    for (const l of this.limbs) l.v += 6;
    this.sv += 3;
  }

  /** One point falls off him for good. Returns where it was. */
  lose(i: number): { x: number; y: number; a: number } {
    const a = this.angle(i);
    const l = this.limbs[i];
    l.away = true;
    l.len = 0;
    this.sv -= 2.4;
    this.axis = a;
    this.stV += 2.2;
    this.wince = 0.12;
    return { x: this.x + Math.cos(a) * this.r * 0.95, y: this.y + Math.sin(a) * this.r * 0.95, a };
  }

  update(dt: number): void {
    this.px = this.x;
    this.py = this.y;
    if (!this.here) return;
    this.flash = Math.max(0, this.flash - dt);
    this.since += dt;
    this.wince = Math.max(0, this.wince - dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.awe = Math.max(0, this.awe - dt);
    this.gloat = Math.max(0, this.gloat - dt);

    this.script?.next();
    // Whatever he starts next, he means it.
    this.darting = this.free && !this.warning ? Math.max(0, this.darting - dt) : 0;
    if (this.free) {
      if (this.darting > 0) {
        this.spinV += (0.35 * Math.sign(this.spinV) - this.spinV) * 4 * dt;
      }
      const bob = Math.sin(this.g.time * 1.9) * 12;
      this.vx += ((this.tx - this.x) * 9 - this.vx * 5) * dt;
      this.vy += ((this.ty + bob - this.y) * 9 - this.vy * 5) * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    this.body(dt);
    this.face(dt);
    for (const p of this.pipes) p.t += dt;
    this.pipes = this.pipes.filter((p) => p.t < p.warn + p.fire + 0.16);
  }

  private body(dt: number): void {
    this.spin += this.spinV * dt;
    this.sv += ((this.sTo - this.s) * 260 - this.sv * 15) * dt;
    this.s += this.sv * dt;
    const v = Math.hypot(this.vx, this.vy);
    let to = this.stTo;
    if (to === null) {
      to = Math.min(0.34, v / 4000);
      if (v > 160) this.axis = Math.atan2(this.vy, this.vx);
    }
    // Laughing is all shoulders.
    if (this.gloat > 0) {
      this.axis = Math.PI / 2;
      to = Math.sin(this.gloat * 26) * 0.09 * Math.min(1, this.gloat);
    }
    this.stV += ((to - this.st) * 330 - this.stV * 15) * dt;
    this.st = clamp(this.st + this.stV * dt, -0.5, 0.6);

    this.limbs.forEach((l, i) => {
      const a = this.angle(i);
      // Drag: a point trails behind whichever way he is going, and behind his turning.
      const across = -Math.sin(a) * this.vx + Math.cos(a) * this.vy;
      const drag = clamp(-across * 0.0007 - this.spinV * 0.025, -0.42, 0.42);
      l.bv += ((drag - l.bend) * 190 - l.bv * 9) * dt;
      l.bend += l.bv * dt;
      const breath = Math.sin(this.g.time * 2.3 + i * 1.7) * 0.035;
      const len = l.out && !l.away ? this.limbTo + breath : 0;
      l.v += ((len - l.len) * 300 - l.v * 12) * dt;
      l.len = Math.max(-0.1, l.len + l.v * dt);
    });
  }

  private face(dt: number): void {
    const { player: p } = this.g;
    this.blink -= dt;
    if (this.blink < -0.11) this.blink = 1.4 + Math.random() * 3.2;
    const planning = this.warning !== null || this.pipes.some((q) => q.t < q.warn);
    const dx = p.x - this.x;
    const dy = p.y - this.y;
    const d = Math.hypot(dx, dy) || 1;

    let lid = 0.14;
    let tilt = 0;
    let pupil = 1;
    if (planning) [lid, tilt, pupil] = [0.34, Math.sign(dx) * 0.34, 0.86];
    if (this.gloat > 0) [lid, tilt] = [0.5, 0];
    if (this.dizzy > 0) [lid, tilt, pupil] = [0.1, 0, 0.7];
    if (this.awe > 0) [lid, tilt, pupil] = [-0.1, 0, 0.62];
    if (this.awe <= 0 && (this.wince > 0 || this.blink < 0)) lid = 0.97;
    const k = Math.min(1, 26 * dt);
    this.lid += (lid - this.lid) * k;
    this.tilt += (tilt - this.tilt) * k * 0.6;
    this.pupil += (pupil - this.pupil) * k * 0.6;

    const roll = this.dizzy > 0 ? this.g.time * 13 : 0;
    const lx = roll ? Math.cos(roll) : dx / d;
    const ly = roll ? Math.sin(roll) : dy / d;
    // The eye goes first, and the body follows.
    this.lookX += (lx - this.lookX) * Math.min(1, 14 * dt);
    this.lookY += (ly - this.lookY) * Math.min(1, 14 * dt);
  }

  // --- the mind -----------------------------------------------------------------------------------------

  private readonly moves: Record<Move, () => Script> = {
    ring: () => this.ring(1),
    rings: () => this.ring(2),
    slam: () => this.slam(1),
    slams: () => this.slam(2),
    crash: () => this.slam(1, true),
    lunge: () => this.lunge(1),
    lunges: () => this.lunge(this.act < 5 ? 2 : 3),
    organ: () => this.organ(4, 0.78),
    chorale: () => this.organ(3, 0.74),
    toss: () => this.toss(3, 2),
    storm: () => this.toss(5, 1),
    fan: () => this.fan(2),
    feint: () => this.feint(),
    halo: () => this.halo(),
    spiral: () => this.spiral(),
  };

  private *brain(first: boolean): Script {
    const { moves, fury, meek } = ACTS[this.act];
    // The first time you ever meet him he gives you a moment to look around.
    yield* this.rest(first ? (this.act ? 0.8 : 2.4) : 0.35);
    for (;;) {
      if (meek && this.g.exposed) {
        yield* this.rest(1.4);
        continue;
      }
      // He opens each act with what is new about it, then never repeats himself.
      let pick = moves[0];
      if (!first) {
        const others = (this.g.bloodied ? [...moves, ...fury] : moves).filter((n) => n !== this.last);
        pick = others[Math.floor(this.g.rand() * others.length)] ?? pick;
      }
      first = false;
      this.last = pick;
      yield* this.moves[pick]();
      this.warning = null;
      this.settle();
      yield* this.rest(PHASES[this.phase].rest);
    }
  }

  /** Drift somewhere the player can get at him. This is their turn. */
  private *rest(s: number): Script {
    const spots = this.haunts;
    const p = this.g.player;
    // With nothing between him and you he would rather not stand about.
    if (this.g.exposed) s *= 0.75;
    const open = spots.filter(([x]) => Math.abs(x - this.tx) > 60 && Math.abs(x - p.x) > 110);
    const [x, y] = open.length ? open[Math.floor(this.g.rand() * open.length)] : spots[1];
    this.tx = x;
    this.ty = y;
    yield* wait(s / this.tempo);
  }

  private *warn(s: number, w: (t: number) => Warning, tick?: (t: number) => void): Script {
    const span = s / this.tempo;
    audio.warn(this.phase);
    for (let t = 0; t < span; t += DT) {
      tick?.(t / span);
      this.warning = w(t / span);
      yield;
    }
    this.warning = null;
  }

  /** The end of any effort: everything flung outward, then caught. */
  private burst(): void {
    this.sv += 4.5;
    this.sTo = this.limbTo = 1;
    for (const l of this.limbs) l.v += 9;
  }

  private rim(a: number): [number, number] {
    return [this.x + Math.cos(a) * this.r * 0.8, this.y + Math.sin(a) * this.r * 0.8];
  }

  /** Breathe in, then burst into evenly spaced shots. */
  private *ring(waves: number): Script {
    this.sTo = 0.8;
    this.limbTo = 0.55;
    yield* this.warn(0.75, (t) => ({ kind: "gather", t }));
    const n = [8, 15, 18][this.phase];
    const offset = this.g.rand() * TAU;
    for (let w = 0; w < waves; w++) {
      this.burst();
      for (let i = 0; i < n; i++) {
        const a = offset + ((i + (w % 2) * 0.5) / n) * TAU;
        this.g.shots.push(orb(...this.rim(a), a, [150, 210, 215][this.phase]));
      }
      this.g.fx.shake(4);
      audio.shot();
      if (w < waves - 1) yield* wait(0.5 / this.tempo);
    }
  }

  /** Rise, hang over the player, fall. He sticks where he lands, which is an invitation. Unless he bursts. */
  private *slam(times: number, burst = false): Script {
    const { g } = this;
    const { player } = g;
    for (let n = 0; n < times; n++) {
      const last = n === times - 1;
      this.free = true;
      this.stTo = null;
      this.ty = 210;
      for (let t = 0; t < (n ? 0.4 : 0.55) / this.tempo; t += DT) {
        this.tx = clamp(player.x, L + this.r, R - this.r);
        yield;
      }
      this.free = false;
      const x = clamp(player.x, L + this.r, R - this.r);
      this.axis = Math.PI / 2;
      yield* this.warn(
        n ? 0.44 : 0.5,
        (t) => ({ kind: "drop", x, w: this.r * 1.9, t }),
        (t) => {
          this.vx = (x - this.x) * 14;
          // He draws himself up and gathers before he lets go.
          this.vy = (180 - 34 * t - this.y) * 10;
          this.stTo = -0.24 * t;
          this.limbTo = 1 - 0.3 * t;
        },
      );
      this.vx = 0;
      this.vy = 700;
      this.stTo = 0.42;
      this.limbTo = 1.1;
      audio.rush();
      const stop = (g.arena.groundAt(this.x) ?? FLOOR + 26) - this.r * 0.72;
      while (this.y + this.vy * DT < stop) {
        this.vy = Math.min(2100, this.vy + 9000 * DT);
        yield;
      }
      this.y = stop;
      this.vy = 0;
      this.st = -0.46;
      this.stTo = 0;
      this.limbTo = 1;
      for (const l of this.limbs) {
        l.v += 8;
        l.bv += (Math.random() - 0.5) * 14;
      }
      g.fx.shake(14, 0, 1);
      g.freeze(0.06);
      g.quake(this.x, 1);
      audio.slam();
      if (g.arena.groundAt(this.x) !== null) {
        g.dust(this.x, stop + this.r * 0.72, 16);
        for (const d of [-1, 1]) g.shots.push(wave(this.x + d * this.r * 0.7, d));
      }
      this.spinV = 0;
      if (burst) {
        // Up and out, in a crown. The way through is between any two of them.
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * (0.06 + (0.88 * i) / 8);
          g.shots.push(orb(...this.rim(a), a, 250));
        }
        audio.shot();
      }
      yield* wait((last ? [1.25, 1.05, 0.9][this.phase] : 0.4) / this.tempo);
      this.settle();
    }
  }

  /** Look at the player, commit to the line, go. The line stops moving before he does not. */
  private *lunge(times: number): Script {
    const { g } = this;
    for (let n = 0; n < times; n++) {
      this.free = false;
      let a = 0;
      yield* this.warn(
        n === 0 ? 0.72 : 0.5,
        (t) => ({ kind: "aim", a, t, locked: t > 0.62 }),
        (t) => {
          if (t <= 0.62) a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          // Back, back, and flat, like something pulled on a string.
          this.vx = -Math.cos(a) * 120 * t;
          this.vy = -Math.sin(a) * 120 * t;
          this.axis = a;
          this.stTo = -0.26 * t;
          this.limbTo = 1 - 0.25 * t;
        },
      );
      const v = 1250;
      this.vx = Math.cos(a) * v;
      this.vy = Math.sin(a) * v;
      this.stTo = null;
      this.st = 0.3;
      this.limbTo = 1.08;
      this.spinV = 14 * (Math.cos(a) < 0 ? -1 : 1);
      audio.rush();
      const pad = this.r * 0.75;
      for (let t = 0; t < 0.62; t += DT) {
        const nx = this.x + this.vx * DT;
        const ny = this.y + this.vy * DT;
        if (nx < L + pad || nx > R - pad || ny < T + pad || ny > FLOOR - pad) {
          g.fx.shake(10, Math.cos(a), Math.sin(a));
          g.fx.burst(clamp(nx, L, R), clamp(ny, T, FLOOR), 9, g.theme.slab, 360, a + Math.PI, 1);
          g.quake(this.x, 0.6);
          // Flat against whatever stopped him.
          this.axis = ny > FLOOR - pad || ny < T + pad ? Math.PI / 2 : 0;
          this.st = -0.42;
          audio.slam();
          break;
        }
        yield;
      }
      this.vx *= -0.16;
      this.vy *= -0.16;
      this.stTo = 0;
      this.spinV = 1.4 * Math.sign(this.spinV);
      yield* wait((n < times - 1 ? 0.24 : 0.6) / this.tempo);
    }
  }

  /** He goes to the loft and plays: triads, one on each beat, each heard as it is seen. */
  private *organ(chords: number, beat: number): Script {
    this.tx = 500;
    this.ty = 200;
    yield* wait(0.45 / this.tempo);
    const from = Math.floor(this.g.rand() * TRIADS.length);
    const step = beat / this.tempo;
    for (let i = 0; i < chords; i++) {
      const lanes = TRIADS[(from + i) % TRIADS.length];
      for (const lane of lanes) this.pipes.push({ lane, t: 0, warn: step, fire: 0.3 });
      audio.warn(lanes[0]);
      // He conducts: up on the breath, down on the beat, leaning toward the chord.
      this.sTo = 0.88;
      this.limbTo = 0.72;
      this.ty = 168;
      this.tx = 500 + (laneMid(lanes[1]) - 500) * 0.16;
      yield* wait(step);
      this.burst();
      this.vy = 420;
      this.ty = 200;
      this.axis = Math.PI / 2;
      this.st = -0.2;
      this.g.fx.shake(6, 0, 1);
      for (const lane of lanes) this.g.quake(laneMid(lane), 0.4);
      audio.chord(lanes);
      yield* wait(0.12);
    }
    yield* wait(0.3);
  }

  /** Shoots to one side of you, and comes down the other. */
  private *feint(): Script {
    yield* this.fan(1);
    this.warning = null;
    this.settle();
    yield* wait(0.12 / this.tempo);
    yield* this.lunge(1);
  }

  private *fan(volleys: number): Script {
    const { g } = this;
    // Four, then three: at arm's length the gaps are two of you wide.
    const n = 4;
    const spread = 0.95;
    for (let v = 0; v < volleys; v++) {
      let a = 0;
      yield* this.warn(
        v === 0 ? 0.6 : 0.42,
        (t) => ({ kind: "fan", a, spread, t }),
        (t) => {
          if (t < 0.7) a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          this.axis = a;
          this.stTo = -0.18 * t;
        },
      );
      // Alternate volleys split the gaps of the last.
      const count = n - (v % 2);
      for (let i = 0; i < count; i++) {
        const b = a + (i / (count - 1) - 0.5) * spread * (count / n);
        g.shots.push(orb(...this.rim(b), b, 255));
      }
      this.stTo = null;
      this.st = 0.22;
      this.burst();
      this.vx -= Math.cos(a) * 260;
      this.vy -= Math.sin(a) * 260;
      audio.shot();
      yield* wait(0.34 / this.tempo);
    }
  }

  /** The limb that points nearest this way and is still attached. */
  private limbAt(a: number, taken: ReadonlySet<number>): number {
    let best = -1;
    let near = 9;
    this.limbs.forEach((l, i) => {
      const d = Math.abs(Math.atan2(Math.sin(this.angle(i) - a), Math.cos(this.angle(i) - a)));
      if (!l.away && !taken.has(i) && d < near) [near, best] = [d, i];
    });
    return best;
  }

  /** He throws parts of himself. They come back, and so can you make them. */
  private *toss(count: number, rounds: number): Script {
    const { g } = this;
    for (let n = 0; n < rounds; n++) {
      const angles = new Array<number>(count).fill(0);
      const spin = this.spinV;
      yield* this.warn(
        n === 0 ? 0.72 : 0.55,
        (t) => ({ kind: "toss", angles, t }),
        (t) => {
          if (t > 0.7) return;
          const a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          for (let i = 0; i < count; i++) angles[i] = a + (i - (count - 1) / 2) * 0.52;
          this.axis = a;
          this.stTo = -0.2 * t;
          this.spinV = -3 * t * Math.sign(spin);
        },
      );
      const taken = new Set<number>();
      const flung: Shot[] = [];
      for (const a of angles) {
        const i = this.limbAt(a, taken);
        if (i < 0) continue;
        taken.add(i);
        this.limbs[i].away = true;
        this.limbs[i].len = 0;
        flung.push(point(...this.rim(a), a, 1250, i, "out"));
      }
      g.shots.push(...flung);
      this.stTo = null;
      this.st = 0.28;
      this.spinV = 9 * Math.sign(spin);
      this.sv += 3;
      audio.toss();
      for (let t = 0; t < 3 && flung.some((s) => s.alive); t += DT) {
        this.spinV += (0.35 * Math.sign(spin) - this.spinV) * 3 * DT;
        yield;
      }
      this.spinV = spin;
      yield* wait(0.18 / this.tempo);
    }
  }

  /** Half of him steps off and circles. The ring breathes: in is a wall, out is a door. */
  private *halo(): Script {
    const { g } = this;
    this.tx = 500;
    this.ty = 470;
    this.limbTo = 0.7;
    yield* this.warn(0.85, (t) => ({ kind: "gather", t }));
    const way = this.spinV < 0 ? -1 : 1;
    const mine: Shot[] = [];
    this.burst();
    for (let i = 0; i < 10; i += 2) {
      const a = this.angle(i);
      this.limbs[i].away = true;
      this.limbs[i].len = 0;
      const s = point(...this.rim(a), a, 0, i, "orbit");
      mine.push(s);
      g.shots.push(s);
    }
    audio.toss();
    const base = this.angle(0);
    const span = 4.6;
    for (let t = 0; t < span; t += DT) {
      const u = t * this.tempo;
      const open = Math.min(1, t / 0.4) * (0.5 - 0.5 * Math.cos(u * 2.6));
      const reach = this.r * 0.9 + 26 + open * 158;
      this.tx += clamp(g.player.x - this.tx, -70, 70) * DT;
      this.ty += clamp(Math.min(600, g.player.y) - this.ty, -50, 50) * DT;
      mine.forEach((s, i) => {
        if (s.mode !== "orbit") return;
        const a = base + way * u * 1.75 + (i / mine.length) * TAU;
        s.px = s.x;
        s.py = s.y;
        s.x = this.x + Math.cos(a) * reach;
        s.y = this.y + Math.sin(a) * reach;
      });
      if (!mine.some((s) => s.alive)) break;
      yield;
    }
    for (const s of mine) if (s.mode === "orbit") s.mode = "home";
    for (let t = 0; t < 1.5 && mine.some((s) => s.alive); t += DT) yield;
  }

  /** Three slow arms, turning. The way through is to turn with them. */
  private *spiral(): Script {
    this.tx = 500;
    this.ty = 430;
    this.sTo = 0.85;
    this.limbTo = 0.6;
    yield* this.warn(1, (t) => ({ kind: "gather", t }));
    this.sTo = 1.06;
    this.limbTo = 1.12;
    const way = this.g.rand() < 0.5 ? 1 : -1;
    this.spinV = 2.4 * way;
    let a = this.g.rand() * TAU;
    for (let i = 0; i < 20; i++) {
      // Two arms: at arm's length one goes by every two and a half seconds, which is three bounces.
      for (let arm = 0; arm < 2; arm++) {
        const b = a + (arm / 2) * TAU;
        this.g.shots.push(orb(...this.rim(b), b, 170));
      }
      a += 0.16 * way;
      if (i % 2 === 0) audio.shot();
      this.sv += 0.5;
      yield* wait(0.13 / this.tempo);
    }
  }

  /** Is a sounding pipe over this stretch of x? */
  pipeHits(x0: number, x1: number): Pipe | null {
    for (const p of this.pipes) {
      if (p.t < p.warn || p.t > p.warn + p.fire * 0.8) continue;
      if (x1 > laneX(p.lane) + 10 && x0 < laneX(p.lane) + LANE_W - 10) return p;
    }
    return null;
  }
}
