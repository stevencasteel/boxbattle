import { TAU, turnTo } from "@/engine/math";
import type { Bell } from "@/game/world/bells/bell";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { Rope } from "@/engine/rope";
import { DT } from "@/engine/time";
import { save } from "@/game/save";
import { FIGHT } from "@/game/tuning";
import { FIGHTS, FIRST_WARD } from "@/game/world/fights";
import type { At, Ward } from "@/game/world/wards";
import { Plate } from "./plate";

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
/** How near a bell you are when the plate that it would break begins to stir. */
const NEAR = 170;

/**
 * His shield: a plate to a bell. A bell knocks one off, and when the last has gone he is open. Their coming home
 * again is the only clock there is. In the first fight they lie where they fell, so that you can watch them go.
 */
export class Shield {
  /** One to each note of what has to be rung to have it off him, in the same order. */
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
    this.plates = Array.from({ length: this.g.melody.ward.n }, (_, i) => new Plate(!off.includes(i)));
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

  /** Plate `i` hears its bell. A moment later it goes, unless something else has it off sooner. */
  answer(i: number): void {
    const p = this.plates[i];
    if (!p?.on) return;
    p.answer();
    const { melody } = this.g;
    audio.shield.answer(melody.toneOf(i), melody.ward.n, this.at(i)[0]);
  }

  /** Off, and away from whatever hit it; or towards the bell, if that is what had hold of it. */
  knock(i: number): void {
    const p = this.plates[i];
    if (!p?.on) return;
    const { cord } = this;
    const at = this.home(i);
    const out = cord ? Math.atan2(cord.bell.y - at[1], cord.bell.x - at[0]) : this.angle(i);
    p.knockOff(at, this.angle(i) + Math.PI / 2, out, cord ? 560 : 380, !this.g.fight);
  }

  /** One of them is home again, and he feels it. */
  private putBack(p: Plate): void {
    this.g.king.body.sizeV += 0.9;
    p.putBack();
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
    const [due, near] = this.due();
    this.plates.forEach((p, i) => {
      if (p.tremble(i === due ? near : 0) && !this.breaking) g.duel.shed(i);
      this.step(p, i);
    });
    this.hoist();
    this.facing += turnTo(this.facing, this.toPlayer) * (1 - Math.exp(-6 * DT));
    if (!cord) return;
    cord.taut = Math.max(0, cord.taut - DT * 3);
    cord.strand.step(...this.at(0), DT, g.wind, 1500, this.knot(cord.bell));
  }

  /** The plate that the bell you are beside would break, and how near you are to that: 0 to 1. */
  private due(): [number, number] {
    const { arena, melody, player: p } = this.g;
    let [due, near] = [-1, 0];
    if (this.exposed || this.breaking) return [due, near];
    for (const b of arena.bells) {
      const d = 1 - Math.hypot(b.x - p.x, b.y - p.y) / NEAR;
      if (d > near && melody.wants(b)) [due, near] = [b.marks.find((i) => !melody.lit.includes(i))!, d];
    }
    return [due, near];
  }

  /** While he is open there is only him: the bells go dim and are drawn up a little, and each comes down as its plate goes home. */
  private hoist(): void {
    for (const b of this.g.arena.bells) {
      if (b.of !== "here" || b.letter || b.going) continue;
      const wanted = !this.exposed || (!this.g.fight && b.marks.every((i) => this.plates[i]?.on));
      if (wanted && b.raise) Object.assign(b, { ring: 0.5, sqV: 3 });
      b.raise = wanted ? 0 : 30;
    }
  }

  /** Round the crown of it, wherever that has got to on its way down. */
  private knot({ x, y, hook, born }: Bell): At {
    return [x, hook + (y - 26 - hook) * (1 - (1 - Math.max(0, born)) ** 3)];
  }

  /** While he is open they come home one by one. Otherwise one comes home if its note has fallen quiet. */
  private step(p: Plate, i: number): void {
    const { g } = this;
    p.since += DT;
    if (p.on) {
      // Its bell fell quiet before it had finished answering.
      if (p.ringing && !g.melody.lit.includes(i)) p.calm();
      return;
    }
    if (this.exposed) {
      const left = this.homeIn(i);
      if (left <= 0) {
        this.putBack(p);
        return;
      }
      p.creep = Math.max(0, 1 - left / SLIDE);
      const rattling = p.lies && left < SLIDE + RATTLE;
      if (rattling && Math.floor(left * 9) !== Math.floor((left + DT) * 9)) audio.player.land(0.12);
      p.rattle = rattling ? 1 : 0;
    } else if (!g.melody.lit.includes(i)) {
      this.putBack(p);
      return;
    } else p.creep = i === g.melody.waning ? g.melody.drain : Math.max(0, p.creep - DT * 3);
    p.tumble();
  }
}
