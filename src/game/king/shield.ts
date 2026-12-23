import { TAU, turnTo } from "@/engine/math";
import type { Bell } from "@/game/world/arena";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { Rope } from "@/engine/rope";
import { DT } from "@/engine/time";
import { save } from "@/game/save";
import { FIGHT, FLOOR, L, R } from "@/game/tuning";
import { FIGHTS, FIRST_WARD } from "@/game/world/fights";
import type { At, Ward } from "@/game/world/wards";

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
 * His shield: a plate to a bell. A bell knocks one off, and when the last has gone he is open. Their coming home
 * again is the only clock there is. In the first fight they lie where they fell, so that you can watch them go.
 */
export class Shield {
  plates: Plate[] = [];
  cord: Cord | null = null;
  /** Which way the last one is held, when there is only one to hide behind. */
  private facing = Math.PI / 2;
  /** Seconds left in which he can be hurt, and out of how many. */
  open = 0;
  private openFor = 1;
  /** How solid it looks: 0 gone, 1 whole. */
  solid = 0;
  /** Which of his shields this is, from 0 in every fight. The next is always different. */
  nth = 0;
  /** The light of the last bell is on its way to the last plate. */
  breaking = false;
  /** You have hit him once with his shield off, so there is no more to find out about it. */
  taught = false;
  /** Seconds he will go on lying there, that first time, waiting for it to occur to you. */
  patience = 0;

  constructor(private readonly g: Game) {}

  /** Nothing between you and him. */
  get exposed(): boolean {
    return this.open > 0;
  }

  /** The first time you meet him he has only the one plate, on a string, and no idea what to do about it. */
  get lesson(): boolean {
    const { fight, falls, road } = this.g;
    return !fight && !save.wins && !falls.here && !this.taught && !road;
  }

  /** What it takes to have it off him: this one, or the one he is about to put up. */
  get ward(): Ward {
    const { wards } = FIGHTS[this.g.fight];
    return this.lesson ? FIRST_WARD : wards[this.nth % wards.length];
  }

  /** Every plate in its place, but for those that somebody who keeps falling is let off. */
  ready(): void {
    const { melody, arena } = this.g;
    this.breaking = false;
    melody.headStart();
    this.set(melody.lit);
    if (this.lesson) this.tie(arena.bells.find((b) => b.marks.length && !b.going && b.of === "here")!);
  }

  /** The last plate has gone. */
  breach(): void {
    const { lesson } = this;
    this.breaking = false;
    this.open = this.openFor = lesson ? FIGHT.lesson.open : FIGHT.reel + FIGHTS[this.g.fight].open;
    this.patience = lesson ? FIGHT.lesson.patience : 0;
    this.solid = 0;
  }

  /** The clock on him, while he is open. Whether that was the last of it. */
  runDown(): boolean {
    if (this.patience > 0) {
      this.patience -= DT;
      return false;
    }
    const was = this.away;
    this.open -= DT;
    if (this.open <= 0) return true;
    if (this.away < was) audio.bells.fallSilent(this.away, this.g.melody.ward.n);
    return false;
  }

  /** While he is open, how many of them have yet to come home. */
  get away(): number {
    return Math.ceil((this.g.melody.ward.n * this.open) / this.openFor);
  }

  /** And seconds until this one is. The last of them is back first. */
  private homeIn(i: number): number {
    return this.open - (this.openFor * i) / this.g.melody.ward.n;
  }

  /** A whole new ring of them, but for any that are off to begin with. */
  set(off: readonly number[]): void {
    this.plates = Array.from({ length: this.g.melody.ward.n }, (_, i) => ({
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
  private tie(bell: Bell): void {
    this.facing = this.toPlayer;
    const [x, y] = this.home(0);
    this.cord = { strand: new Rope(x, y, 13, 19, 0.97), bell, taut: 0 };
  }

  clear(): void {
    this.plates = [];
    this.cord = null;
    this.open = this.solid = this.nth = 0;
    this.taught = this.breaking = false;
  }

  shift(dx: number, dy: number): void {
    for (const p of this.plates) {
      p.x += dx;
      p.y += dy;
    }
    this.cord?.strand.shift(dx, dy);
  }

  /** Which way out from him plate `i` stands. */
  angle(i: number): number {
    const n = this.plates.length;
    return n === 1 ? this.facing : this.g.king.body.spin * 0.4 + ((i + 0.5) / n) * TAU - Math.PI / 2;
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
    const p = this.plates[i];
    const [x, y] = this.home(i);
    if (!p || p.on || !p.lies) return [x, y];
    const e = p.creep * p.creep;
    return [p.x + (x - p.x) * e, p.y + (y - p.y) * e];
  }

  /** Off, and away from whatever hit it; or towards the bell, if that is what had hold of it. */
  knock(i: number): void {
    const p = this.plates[i];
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
    this.g.king.body.sizeV += 0.9;
    audio.player.land(0.8);
  }

  /** The cord goes tight and lets go: what is on one end of it is felt at the other. */
  tug(): void {
    if (!this.cord) return;
    const { strand } = this.cord;
    for (let i = 1; i < strand.y.length - 1; i++) strand.y[i] -= 13;
  }

  update(): void {
    const { g, cord, exposed } = this;
    this.solid += ((exposed ? 0 : 1) - this.solid) * (1 - Math.exp(-(exposed ? 30 : 9) * DT));
    this.plates.forEach((p, i) => this.step(p, i));
    this.hoist();
    this.facing += turnTo(this.facing, this.toPlayer) * (1 - Math.exp(-6 * DT));
    if (!cord) return;
    cord.taut = Math.max(0, cord.taut - DT * 3);
    cord.strand.step(...this.at(0), DT, g.wind, 1500, this.knot(cord.bell));
  }

  /** While he is open there is only him: the bells go dim and are drawn up a little, and each comes down as its plate goes home. */
  private hoist(): void {
    for (const b of this.g.arena.bells) {
      if (b.of !== "here" || b.letter || b.going) continue;
      const wanted = !this.exposed || (!this.g.fight && b.marks.every((i) => this.plates[i]?.on));
      if (wanted && b.up) Object.assign(b, { ring: 0.5, sqV: 3 });
      b.up = wanted ? 0 : 30;
    }
  }

  /** Round the crown of it, wherever that has got to on its way down. */
  private knot({ x, y, hook, born }: Bell): At {
    return [x, hook + (y - 26 - hook) * (1 - (1 - Math.max(0, born)) ** 3)];
  }

  private step(p: Plate, i: number): void {
    const { g } = this;
    p.since += DT;
    if (p.on) return;
    if (this.exposed) {
      const left = this.homeIn(i);
      if (left <= 0) {
        this.settle(p);
        return;
      }
      p.creep = Math.max(0, 1 - left / SLIDE);
      const rattling = p.lies && left < SLIDE + RATTLE;
      if (rattling && Math.floor(left * 9) !== Math.floor((left + DT) * 9)) audio.player.land(0.12);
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
    if (p.vy > 200) audio.player.land(0.25);
    p.vy = p.vy > 200 ? p.vy * -0.34 : 0;
    p.vx *= p.vy ? 0.6 : Math.exp(-7 * DT);
    p.va *= 0.5;
    if (!p.vy) p.a += (Math.round(p.a / Math.PI) * Math.PI - p.a) * (1 - Math.exp(-16 * DT));
  }
}
