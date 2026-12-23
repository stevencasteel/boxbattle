import { TAU } from "@/engine/math";
import type { Bell } from "@/game/world/arena";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { Rope } from "@/engine/rope";
import { DT } from "@/engine/time";
import { FLOOR, L, R } from "@/game/tuning";
import type { At } from "@/game/world/wards";

/** One plate of his shield, and where it has got to. */
export interface Plate {
  /** Round him, where it belongs. */
  on: boolean;
  /** Where it lies when it isn't, and which way up. */
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  va: number;
  /** It came off where you could see it, and is lying there still. */
  lies: boolean;
  /** How much of the way home it has come, 0 to 1. */
  creep: number;
  /** Shivering, because it is about to go. */
  rattle: number;
  /** Seconds since it last got home. */
  since: number;
}

/** A line from the only plate he has to the only bell that will have it off him. */
interface Cord {
  strand: Rope;
  bell: Bell;
  /** Pulled straight, 1, and gone slack again, 0. */
  taut: number;
}

/** How far out they stand, in his own radii. */
export const RIM = 1.6;
/** Seconds one takes to slide home, and how long it rattles first. */
const SLIDE = 0.75;
const RATTLE = 0.9;
/** The middle of one, lying flat. */
const LAID = FLOOR - 9;

/**
 * His shield. A bell knocks a plate off it, and the plates coming home again are the only clock there is. In the
 * first fight they lie where they fell, so that you can watch them go.
 */
export class Shield {
  all: Plate[] = [];
  cord: Cord | null = null;
  /** Which way the last one is held, when there is only one to hide behind. */
  private facing = Math.PI / 2;

  constructor(private readonly g: Game) {}

  /** A whole new ring of them, but for any that are off to begin with. */
  set(off: readonly number[]): void {
    this.all = Array.from({ length: this.g.melody.ward.n }, (_, i) => ({
      on: !off.includes(i),
      x: 0,
      y: 0,
      a: 0,
      vx: 0,
      vy: 0,
      va: 0,
      lies: false,
      creep: 0,
      rattle: 0,
      since: 9,
    }));
    this.cord = null;
  }

  /** Tie the first of them to this bell. */
  tie(bell: Bell): void {
    this.facing = this.toPlayer;
    const [x, y] = this.home(0);
    this.cord = { strand: new Rope(x, y, 13, 19, 0.97), bell, taut: 0 };
  }

  clear(): void {
    this.all = [];
    this.cord = null;
  }

  shift(dx: number, dy: number): void {
    for (const p of this.all) {
      p.x += dx;
      p.y += dy;
    }
    this.cord?.strand.shift(dx, dy);
  }

  /** Which way out from him plate `i` stands. */
  angle(i: number): number {
    const n = this.all.length;
    return n === 1 ? this.facing : this.g.king.spin * 0.4 + ((i + 0.5) / n) * TAU - Math.PI / 2;
  }

  private get toPlayer(): number {
    const { king, player } = this.g;
    return Math.atan2(player.y - king.y, player.x - king.x);
  }

  private home(i: number): At {
    const { king: k } = this.g;
    const a = this.angle(i);
    return [k.x + Math.cos(a) * k.r * RIM, k.y + Math.sin(a) * k.r * RIM];
  }

  /** Wherever it is now. */
  at(i: number): At {
    const p = this.all[i];
    const [x, y] = this.home(i);
    if (!p || p.on || !p.lies) return [x, y];
    const e = p.creep * p.creep;
    return [p.x + (x - p.x) * e, p.y + (y - p.y) * e];
  }

  /** Off, and away from whatever hit it; or towards the bell, if that is what had hold of it. */
  knock(i: number): void {
    const p = this.all[i];
    if (!p?.on) return;
    const { g, cord } = this;
    const [x, y] = this.home(i);
    const out = cord ? Math.atan2(cord.bell.y - y, cord.bell.x - x) : this.angle(i);
    const v = cord ? 560 : 380;
    Object.assign(p, {
      on: false,
      x,
      y,
      a: this.angle(i) + Math.PI / 2,
      vx: Math.cos(out) * v,
      vy: Math.sin(out) * v * 0.6 - 260,
      va: (Math.cos(out) < 0 ? -1 : 1) * 7,
      lies: !g.fight,
      creep: 0,
    });
  }

  /** Click. */
  private settle(p: Plate): void {
    Object.assign(p, { on: true, lies: false, creep: 0, rattle: 0, since: 0 });
    this.g.king.sv += 0.9;
    audio.land(0.8);
  }

  /** The cord goes tight and lets go: what is on one end of it is felt at the other. */
  tug(): void {
    if (!this.cord) return;
    const { strand } = this.cord;
    for (let i = 1; i < strand.y.length - 1; i++) strand.y[i] -= 13;
  }

  update(): void {
    const { g, cord } = this;
    this.all.forEach((p, i) => this.step(p, i));
    let turn = this.toPlayer - this.facing;
    turn -= Math.round(turn / TAU) * TAU;
    this.facing += turn * (1 - Math.exp(-6 * DT));
    if (!cord) return;
    cord.taut = Math.max(0, cord.taut - DT * 3);
    cord.strand.step(...this.at(0), DT, g.wind, 1500, this.knot(cord.bell));
  }

  /** Round the crown of it, wherever that has got to on its way down. */
  private knot({ x, y, hook, born }: Bell): At {
    return [x, hook + (y - 26 - hook) * (1 - (1 - Math.max(0, born)) ** 3)];
  }

  private step(p: Plate, i: number): void {
    const { g } = this;
    p.since += DT;
    if (p.on) return;
    if (g.exposed) {
      const left = g.homeIn(i);
      if (left <= 0) {
        this.settle(p);
        return;
      }
      p.creep = Math.max(0, 1 - left / SLIDE);
      const rattling = p.lies && left < SLIDE + RATTLE;
      if (rattling && Math.floor(left * 9) !== Math.floor((left + DT) * 9)) audio.land(0.12);
      p.rattle = rattling ? 1 : 0;
    } else if (!g.melody.lit.includes(i)) {
      this.settle(p);
      return;
    } else p.creep = i === g.melody.waning ? g.melody.drain : Math.max(0, p.creep - DT * 3);
    this.tumble(p);
  }

  private tumble(p: Plate): void {
    if (!p.lies) return;
    p.vy += 1900 * DT;
    p.x += p.vx * DT;
    if (p.x < L + 44 || p.x > R - 44) p.vx = (p.x < 500 ? 1 : -1) * Math.abs(p.vx) * 0.5;
    p.y += p.vy * DT;
    p.a += p.va * DT;
    if (p.y < LAID) return;
    // It lands, skips once or twice, and ends up flat.
    p.y = LAID;
    if (p.vy > 200) audio.land(0.25);
    p.vy = p.vy > 200 ? p.vy * -0.34 : 0;
    p.vx *= p.vy ? 0.6 : Math.exp(-7 * DT);
    p.va *= 0.5;
    if (!p.vy) p.a += (Math.round(p.a / Math.PI) * Math.PI - p.a) * (1 - Math.exp(-16 * DT));
  }
}
