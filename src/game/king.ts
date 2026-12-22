import type { Game } from "./game";
import { audio } from "./audio";
import { orb } from "./foes";
import { DT, FLOOR, L, LANES, LANE_W, PHASES, R, T, laneX } from "./tuning";

/** Everything amber on screen, with how far along it is (0 to 1). */
export type Warning =
  | { kind: "gather"; t: number }
  | { kind: "drop"; x: number; w: number; t: number }
  | { kind: "aim"; a: number; t: number; locked: boolean }
  | { kind: "fan"; a: number; spread: number; t: number };

/** An organ pipe about to sound, or sounding. */
export interface Pipe {
  lane: number;
  t: number;
  warn: number;
  fire: number;
}

type Script = Generator<void, void, void>;

function* wait(s: number): Script {
  for (let t = 0; t < s; t += DT) yield;
}

const TAU = Math.PI * 2;

/**
 * His chords, spelled as lanes: Cm, F, Gm, F, Eb, Dm. What you dodge is what you hear. No two
 * neighbours share a note, so a lane that has just sounded is always the next safe place to stand.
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
  phase = 0;
  hp = 0;
  points = 5;
  r = 70;
  spin = 0;
  spinV = 0.35;
  /** Presentation scale, sprung. */
  s = 1;
  private sv = 0;
  sTo = 1;
  flash = 0;
  blink = 0;
  lid = 1;
  here = false;
  /** Can be struck and can hurt. */
  live = false;
  warning: Warning | null = null;
  pipes: Pipe[] = [];
  private script: Script | null = null;
  private last = "";
  tempo = 1;
  /** Time since he last took a hit, for the health bar's trailing edge. */
  since = 9;

  constructor(private readonly g: Game) {}

  setPhase(i: number, tempo: number): void {
    const p = PHASES[i];
    this.phase = i;
    this.hp = p.hp;
    this.points = p.points;
    this.r = p.radius;
    this.tempo = tempo;
    this.last = "";
    this.quiet();
  }

  /** Stop everything he was doing. */
  quiet(): void {
    this.script = null;
    this.warning = null;
    this.pipes.length = 0;
    this.free = true;
    this.sTo = 1;
  }

  wake(): void {
    this.live = true;
    this.script = this.brain();
  }

  struck(dx: number, dy: number, damage: number): void {
    this.flash = 0.09;
    this.since = 0;
    this.sv -= 2.2 + damage * 0.25;
    if (this.free) {
      this.vx += dx * 90;
      this.vy += dy * 90;
    }
  }

  update(dt: number): void {
    this.px = this.x;
    this.py = this.y;
    if (!this.here) return;
    this.flash = Math.max(0, this.flash - dt);
    this.since += dt;
    this.spin += this.spinV * dt;
    this.sv += ((this.sTo - this.s) * 260 - this.sv * 16) * dt;
    this.s += this.sv * dt;
    this.blink -= dt;
    if (this.blink < -0.12) this.blink = 1.6 + Math.random() * 3;
    const lid = this.blink < 0 ? 0.05 : this.warning ? 0.55 : 1;
    this.lid += (lid - this.lid) * Math.min(1, 22 * dt);

    this.script?.next();
    if (this.free) {
      const bob = Math.sin(this.g.time * 1.9) * 12;
      this.vx += ((this.tx - this.x) * 9 - this.vx * 5) * dt;
      this.vy += ((this.ty + bob - this.y) * 9 - this.vy * 5) * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    for (const p of this.pipes) p.t += dt;
    this.pipes = this.pipes.filter((p) => p.t < p.warn + p.fire + 0.16);
  }

  // --- the mind -----------------------------------------------------------------------------------------

  private *brain(): Script {
    const { phase } = this;
    const pool: Record<string, () => Script> = [
      { ring: () => this.ring(1), slam: () => this.slam(), lunge: () => this.lunge(1) },
      { pipes: () => this.organ(4, 0.78), fan: () => this.fan(3), slam: () => this.slam(), ring: () => this.ring(2) },
      { spiral: () => this.spiral(), pipes: () => this.organ(5, 0.66), lunge: () => this.lunge(3), ring: () => this.ring(3) },
    ][phase] as Record<string, () => Script>;
    const names = Object.keys(pool);
    let first = true;
    yield* this.rest(0.7);
    for (;;) {
      // He opens each phase with what is new about it, then never repeats himself.
      let pick = names[0];
      if (!first) {
        const others = names.filter((n) => n !== this.last);
        pick = others[Math.floor(this.g.rand() * others.length)];
      }
      first = false;
      this.last = pick;
      yield* pool[pick]();
      this.warning = null;
      this.free = true;
      this.sTo = 1;
      yield* this.rest(PHASES[phase].rest);
    }
  }

  /** Drift somewhere the player can get at him. This is their turn. */
  private *rest(s: number): Script {
    const spots = [
      [[laneX(1.8), 640], [500, 590], [laneX(6.2), 640]],
      [[laneX(2), 600], [500, 520], [laneX(6), 600]],
      [[laneX(2.6), 600], [500, 520], [laneX(5.4), 600]],
    ][this.phase];
    const p = this.g.player;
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

  /** Breathe in, then burst into evenly spaced shots. */
  private *ring(waves: number): Script {
    this.sTo = 0.8;
    yield* this.warn(0.75, (t) => ({ kind: "gather", t }));
    this.sTo = 1;
    const n = [14, 16, 18][this.phase];
    const offset = this.g.rand() * TAU;
    for (let w = 0; w < waves; w++) {
      this.s = 1.3;
      for (let i = 0; i < n; i++) {
        const a = offset + ((i + (w % 2) * 0.5) / n) * TAU;
        this.g.shots.push(orb(this.x + Math.cos(a) * this.r * 0.8, this.y + Math.sin(a) * this.r * 0.8, a, 215));
      }
      this.g.fx.shake(4);
      audio.shot();
      if (w < waves - 1) yield* wait(0.5 / this.tempo);
    }
  }

  /** Rise, hang over the player, fall. He sticks where he lands, which is an invitation. */
  private *slam(): Script {
    const { g } = this;
    const { player } = g;
    this.ty = 210;
    for (let t = 0; t < 0.55 / this.tempo; t += DT) {
      this.tx = Math.max(L + this.r, Math.min(R - this.r, player.x));
      yield;
    }
    this.free = false;
    const x = Math.max(L + this.r, Math.min(R - this.r, player.x));
    yield* this.warn(
      0.5,
      (t) => ({ kind: "drop", x, w: this.r * 1.9, t }),
      () => {
        this.vx = (x - this.x) * 14;
        this.vy = (180 - this.y) * 10;
      },
    );
    this.vx = 0;
    this.vy = 1700;
    audio.rush();
    this.s = 0.9;
    const stop = (g.arena.groundAt(this.x) ?? FLOOR + 26) - this.r * 0.72;
    while (this.y + this.vy * DT < stop) yield;
    this.y = stop;
    this.vy = 0;
    this.s = 1.35;
    g.fx.shake(14, 0, 1);
    g.freeze(0.05);
    audio.slam();
    if (g.arena.groundAt(this.x) !== null) {
      g.dust(this.x, stop + this.r * 0.72, 14);
      for (const d of [-1, 1]) g.shots.push({ ...orb(this.x + d * this.r * 0.7, FLOOR - 15, d > 0 ? 0 : Math.PI, 430, 15), wave: true });
    }
    const spin = this.spinV;
    this.spinV = 0;
    yield* wait([1.25, 1.0, 0.9][this.phase] / this.tempo);
    this.spinV = spin;
  }

  /** Look at the player, commit to the line, go. The line stops moving before he does not. */
  private *lunge(times: number): Script {
    const { g } = this;
    for (let n = 0; n < times; n++) {
      this.free = false;
      let a = 0;
      const span = n === 0 ? 0.72 : 0.5;
      yield* this.warn(
        span,
        (t) => ({ kind: "aim", a, t, locked: t > 0.62 }),
        (t) => {
          if (t <= 0.62) a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
          this.vx = -Math.cos(a) * 70 * t;
          this.vy = -Math.sin(a) * 70 * t;
        },
      );
      const v = 1250;
      this.vx = Math.cos(a) * v;
      this.vy = Math.sin(a) * v;
      this.s = 1.2;
      const spin = this.spinV;
      this.spinV = 14;
      audio.rush();
      const pad = this.r * 0.75;
      for (let t = 0; t < 0.62; t += DT) {
        const nx = this.x + this.vx * DT;
        const ny = this.y + this.vy * DT;
        if (nx < L + pad || nx > R - pad || ny < T + pad || ny > FLOOR - pad) {
          g.fx.shake(10, Math.cos(a), Math.sin(a));
          audio.slam();
          break;
        }
        yield;
      }
      this.vx *= -0.12;
      this.vy *= -0.12;
      this.spinV = spin;
      yield* wait((n < times - 1 ? 0.22 : 0.55) / this.tempo);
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
      this.sTo = 0.86;
      yield* wait(step);
      this.s = 1.2;
      this.sTo = 1;
      this.g.fx.shake(6, 0, 1);
      audio.chord(lanes);
      yield* wait(0.12);
    }
    yield* wait(0.3);
  }

  private *fan(volleys: number): Script {
    const { g } = this;
    const n = 5;
    const spread = 0.95;
    for (let v = 0; v < volleys; v++) {
      let a = 0;
      yield* this.warn(
        v === 0 ? 0.6 : 0.42,
        (t) => ({ kind: "fan", a, spread, t }),
        (t) => {
          if (t < 0.7) a = Math.atan2(g.player.y - this.y, g.player.x - this.x);
        },
      );
      this.s = 1.2;
      // Alternate volleys split the gaps of the last.
      const count = n - (v % 2);
      for (let i = 0; i < count; i++) {
        const b = a + (count === 1 ? 0 : (i / (count - 1) - 0.5) * spread * (count / n));
        g.shots.push(orb(this.x + Math.cos(b) * this.r * 0.8, this.y + Math.sin(b) * this.r * 0.8, b, 330));
      }
      audio.shot();
      yield* wait(0.16 / this.tempo);
    }
  }

  /** Three slow arms, turning. The way through is to turn with them. */
  private *spiral(): Script {
    this.tx = 500;
    this.ty = 430;
    this.sTo = 0.85;
    yield* this.warn(1, (t) => ({ kind: "gather", t }));
    this.sTo = 1.06;
    const spin = this.spinV;
    const way = this.g.rand() < 0.5 ? 1 : -1;
    this.spinV = 2.4 * way;
    let a = this.g.rand() * TAU;
    for (let i = 0; i < 26; i++) {
      for (let arm = 0; arm < 3; arm++) {
        const b = a + (arm / 3) * TAU;
        this.g.shots.push(orb(this.x + Math.cos(b) * this.r * 0.8, this.y + Math.sin(b) * this.r * 0.8, b, 170));
      }
      a += 0.2 * way;
      if (i % 2 === 0) audio.shot();
      yield* wait(0.13 / this.tempo);
    }
    this.spinV = spin;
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

export const laneOf = (x: number): number => Math.max(0, Math.min(LANES - 1, Math.floor((x - L) / LANE_W)));
