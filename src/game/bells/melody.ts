import { audio } from "@/audio/audio";
import type { Mood } from "@/audio/score";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { save } from "@/game/save";
import { MERCY_HUSH, PHRASE } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import { FIGHTS, type Fight } from "@/game/world/fights";
import { rack, type Ward } from "@/game/world/wards";

/** Seconds the first bell you ever let fall quiet takes about it. */
const SLOW_EBB = 6.5;

/**
 * What you have rung so far, towards opening whatever is shut: which pieces of the thing in the scene are alight,
 * which note comes next, and how long the last of them will wait for you while you stand about.
 */
export class Melody {
  /** The pieces that are alight, in the order they were rung. */
  lit: number[] = [];
  /** Strikes since the player last stood on something. */
  chain = 0;
  /** You have stood on something since the first bell of this lot. */
  cameDown = false;
  /** Seconds a finished tune goes on shining, when it was only for its own sake. */
  blaze = 0;
  /** How much of its light the last bell has lost to your standing about, 0 to 1. It gets it back in the air. */
  drain = 0;
  /** One has gone already since your feet touched the ground, and the next goes quicker. */
  private ebbing = false;
  /** You have seen one go, so the rest of them needn't wait for you to notice. */
  ebbed = false;
  /** Bells that have been given a note, this time round; and in one go, bells that had nothing left to open. */
  private sung = 0;
  private over = 0;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.ebbed = false;
    this.drain = this.chain = this.blaze = 0;
  }

  /** What it takes. */
  get ward(): Ward {
    return this.g.instruments.now.ward;
  }

  /** Every piece alight. */
  get whole(): boolean {
    return this.lit.length === this.ward.n;
  }

  /** Pieces alight. While he is open they go out one by one, and that is how long you have. */
  get shown(): number {
    const { shield, road } = this.g;
    if (shield.exposed) return shield.away;
    return road?.unlocked ? this.ward.n : this.lit.length;
  }

  /** Is this piece alight? While he is open they are only a clock. */
  alight(i: number): boolean {
    return this.g.shield.exposed || this.g.road?.unlocked ? i < this.shown : this.lit.includes(i);
  }

  /** The one that is falling quiet, if you are standing there letting it. */
  get waning(): number {
    return this.drain > 0 ? this.lit[this.lit.length - 1] : -1;
  }

  /** The bells there is still something to be had from: all of them, or of a tune only the next. */
  get wanted(): Bell[] {
    return this.g.arena.bells.filter((b) => this.wants(b));
  }

  /** Is there still something to be had from this one? */
  wants(b: Bell): boolean {
    return b.of === "here" && !b.going && (!b.nth || b === this.g.tune.due) && b.marks.some((i) => !this.lit.includes(i));
  }

  /** Which note of the way up piece `i` was given: that of the bell that lit it. */
  toneOf(i: number): number {
    const b = this.g.arena.bells.find((q) => q.marks.includes(i));
    return b && b.tone >= 0 ? b.tone : Math.max(0, this.lit.indexOf(i));
  }

  /** Something new to fill, unless it is what is there already. */
  start(ward: Ward, mood: Mood, instant = false): void {
    if (ward === this.ward && !instant) return;
    this.g.instruments.show(ward, mood, instant);
    this.sung = this.drain = 0;
    this.lit = [];
  }

  /** Light the first of these pieces that isn't lit, if there is anything shut. Which one it was, or -1. */
  light(marks: readonly number[]): number {
    const { scene, road, instruments } = this.g;
    const { exposed } = this.g.shield;
    const spent =
      scene === "fight" ? exposed : scene === "road" ? road!.unlocked : scene !== "title" && scene !== "home" && scene !== "done";
    const i = spent ? -1 : (marks.find((k) => !this.lit.includes(k)) ?? -1);
    if (i < 0) return -1;
    if (!this.spare) this.cameDown = false;
    this.lit.push(i);
    this.drain = 0;
    instruments.play(i);
    return i;
  }

  /** Light all of them but this, however they came to be. */
  lightAllBut(last: number | undefined, each: (i: number) => void): void {
    for (let i = 0; i < this.ward.n; i++) {
      if (i === last || this.lit.includes(i)) continue;
      this.lit.push(i);
      this.g.instruments.play(i);
      each(i);
    }
    this.sung = this.ward.n - 1;
    this.drain = 0;
    this.updateBand();
  }

  /**
   * Bells are the only things with notes in them. A new one is the next note up, and that is its note from
   * then on, however often you come back to it. One with several strikes in it goes up at each, and keeps the last.
   */
  sound(b: Bell | undefined, lit: boolean, give: number, x: number): void {
    if (!lit && !b) return;
    this.g.run.notes++;
    // With nothing left to open they just go on up, for the way out.
    const n = b && !b.marks.length ? PHRASE : this.ward.n;
    const fresh = lit ? !b || b.tone < 0 || b.marks.length > 1 : b!.tone < 0;
    const k = !fresh ? b!.tone : lit ? Math.min(n - 1, this.sung++) : this.over++ % PHRASE;
    if (b) b.tone = k;
    const { scene } = this.g;
    const ring = scene === "home" || scene === "ending" || scene === "done" ? audio.bells.ringHome : audio.bells.ring;
    ring(k, n, x, lit || fresh, give);
  }

  /** How much of the band is playing. */
  updateBand(): void {
    const { road, scene } = this.g;
    const { exposed } = this.g.shield;
    // As far as you have got, if you are playing; and half of that while you aren't.
    const far = road?.unlocked ? PHRASE : (PHRASE * this.lit.length) / this.ward.n;
    audio.band.setChain(exposed ? PHRASE : Math.round(this.chain ? far : far / 2));
    audio.band.solo(scene === "fight" && exposed);
  }

  /** A whole tune, for its own sake. */
  shine(): void {
    const { fx, player: p, clock, instruments } = this.g;
    this.blaze = 0.5;
    audio.bells.open();
    fx.ring(p.x, p.y, 20, 240, this.ward.hue, 10, 0.5);
    fx.shake(5);
    clock.freeze(0.06);
    instruments.flash();
  }

  /** Both feet on the ground. The song stops. */
  land(): void {
    this.cameDown = true;
    if (this.chain === 0) return;
    const { king, scene } = this.g;
    king.movement.forget();
    if (scene !== "fight" && scene !== "road" && this.blaze <= 0) {
      audio.bells.allLost(this.lit.length, this.ward.n);
      this.lit = [];
    }
    this.chain = this.over = 0;
    this.updateBand();
  }

  /** Knocked out of it. Where bells can fall quiet at all, that costs you the last of them. */
  stumble(): void {
    const { scene } = this.g;
    const { breaking, exposed } = this.g.shield;
    if (scene === "fight" && !exposed && !breaking && this.hush && this.spare) this.quieten();
  }

  /** Rung before you begin, for somebody who has fallen a few times. The ones farthest out, and of a tune the start. */
  headStart(): void {
    const { fight, arena, tune } = this.g;
    const { n } = this.ward;
    const across = rack(this.ward, FIGHTS[fight].mood).flatMap((h) => h.marks.map((i) => ({ i, nth: h.nth ?? 0 })));
    const outer = Array.from({ length: n }, (_, j) => across[j % 2 ? n - 1 - (j >> 1) : j >> 1]);
    this.lit = outer
      .sort((a, b) => a.nth - b.nth)
      .slice(0, this.given)
      .map((q) => q.i);
    for (const b of arena.bells) {
      const done = b.marks.filter((i) => this.lit.includes(i));
      b.tone = Math.max(-1, ...done.map((i) => this.lit.indexOf(i)));
      if (b.beadsFull) b.beads = b.marks.length - done.length;
      // Nothing left to do about that one.
      if (done.length && done.length === b.marks.length) [b.hat, b.guard] = [null, false];
    }
    this.sung = this.lit.length;
    tune.begin();
  }

  /** How many he lets you off, and never more than half. */
  private get given(): number {
    return Math.min(this.g.falls.kept, this.ward.n >> 1);
  }

  /** Is there anything alight that you rang yourself? */
  private get spare(): boolean {
    return this.lit.length > this.given;
  }

  /** How long the last bell waits. Not everywhere, and not for somebody who has fallen here enough times already. */
  private get hush(): Fight["hush"] {
    return this.g.falls.here >= MERCY_HUSH ? null : FIGHTS[this.g.fight].hush;
  }

  /** Stand on something, and the last bell you rang loses its light, and its plate comes creeping back. Go, and both recover. */
  fade(): void {
    const { king, solids, player } = this.g;
    const { breaking, exposed } = this.g.shield;
    const { hush } = this;
    const spare = this.spare && !exposed && !breaking && !solids.hypercube.heavy;
    // Never falling, you would never be let off this. Whoever can't be broken is let off it from the start.
    if (hush && spare && player.ground && save.unbreakable) this.g.run.spared = true;
    if (!hush || save.unbreakable || !spare || !player.ground) {
      this.drain = spare ? Math.max(0, this.drain - DT * 3) : 0;
      if (!this.drain) this.ebbing = false;
      return;
    }
    const known = this.ebbed || !!save.wins;
    // The first time there is nothing else going on.
    if (!known && (king.warning || king.pipes.length || !king.drifting)) return;
    this.drain += DT / (!known ? SLOW_EBB : this.ebbing ? hush[1] : hush[0] + hush[1]);
    if (this.drain < 1) return;
    this.ebbing = this.ebbed = true;
    this.quieten();
  }

  private quieten(): void {
    const i = this.lit.pop();
    this.drain = 0;
    const b = this.g.arena.bells.find((q) => q.marks.includes(i!));
    if (b?.beadsFull) b.beads++;
    audio.bells.fallSilent(b && b.tone >= 0 ? b.tone : this.lit.length, this.ward.n);
    this.updateBand();
  }

  update(): void {
    this.blaze = Math.max(0, this.blaze - DT);
    const { scene, road } = this.g;
    if (this.blaze === 0 && this.whole && scene !== "fight" && !road?.lock?.opens) this.lit = [];
  }
}
