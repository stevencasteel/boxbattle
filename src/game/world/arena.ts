import { clamp } from "@/engine/math";
import { rehang, hangBell, shiftBell, type Bell } from "./bells/bell";
import { dropLetters, moveLetter, standLetters, type Letters } from "./bells/letters";
import { moveBell } from "./bells/motion";
import { rewindBell } from "./bells/road";
import { pace } from "./clock";
import { gone, morph, moveSlab, release, settle, shiftSlab, type Layout, type Place, type Slab } from "./ground";
import { cornerAhead, pavingOf } from "./paving";
import { moveRigs, type Walker } from "./rigs";
import type { RoadPlan } from "./roads/plan";
import { makeSaw, moveSaw, shiftSaw, type Saw } from "./saws";
import { thornsOn, type Thorns } from "./thorns";
import type { Hung } from "./wards";

/**
 * What there is in the world that isn't alive: ground, bells, thorns and saws, in this corner, along the road out of it and
 * in the corner after that. It only holds them; how each behaves is in the file it is named after. What moves and is red
 * is in hazards/.
 */
export class Arena {
  slabs: Slab[] = [];
  bells: Bell[] = [];
  thorns: Thorns[] = [];
  saws: Saw[] = [];
  /** Letters that hit home this tick. */
  readonly landed: Bell[] = [];
  /** What has been opened, on this road. */
  readonly opened = new Set<string>();
  /** Seconds since this place was laid out. Everything here that goes round and round goes by this, and this goes by the band. */
  t = 0;
  /** How far that went on this tick. */
  step = 0;
  /** Whoever is walking about on it. */
  body: Walker | null = null;

  update(dt: number): void {
    this.step = dt * pace(this.t);
    this.t += this.step;
    for (const s of this.saws) moveSaw(s, this.t, dt);
    moveRigs(this.slabs, this.body, this.t, dt);
    for (const s of this.slabs) moveSlab(s, dt);
    if (this.slabs.some(gone)) this.slabs = this.slabs.filter((s) => !gone(s));
    this.landed.length = 0;
    for (const b of this.bells) {
      moveBell(b, !b.needs || this.opened.has(b.needs), this.t, dt);
      if (b.letter && moveLetter(b, dt)) this.landed.push(b);
    }
    if (this.bells.some((b) => b.going)) this.bells = this.bells.filter((b) => !b.going || b.born > 0);
  }

  // --- a corner ------------------------------------------------------------------------------------------------------

  /** Move to a layout; at once, or in everybody's own time. */
  morph(layout: Layout, instant: boolean): void {
    morph(this.slabs, layout);
    if (!instant) return;
    this.slabs = this.slabs.filter((s) => !s.leaving);
    this.settle();
    for (const s of this.slabs) [s.delay, s.t] = [0, 9];
  }

  /** These bells, and no others; at once, or in `delay` seconds. */
  hang(set: readonly Hung[], instant: boolean, delay = 0): void {
    const here = (b: Bell) => b.of === "here";
    if (instant) {
      this.bells = [...this.bells.filter((b) => !here(b)), ...set.map((h) => hangBell(h, "here", 1))];
      return;
    }
    this.bells = this.bells.filter((b) => !b.letter || !here(b));
    this.bells.push(...rehang(this.bells.filter(here), set, delay));
  }

  /** The title drops in a letter at a time. */
  spell(letters: Letters): void {
    this.bells = dropLetters(letters);
  }

  /** Letters already standing where they belong, for someone to find. */
  stand(letters: Letters, ox: number, of: Place): void {
    this.bells.push(...standLetters(letters, of, ox));
  }

  // --- from one to the next --------------------------------------------------------------------------------------------

  /** Lay the road out of this corner, and the next corner at the end of it. */
  pave(p: RoadPlan, next: Layout | null, set: readonly Hung[] = []): void {
    this.t = 0;
    this.opened.clear();
    this.bells = this.bells.filter((b) => b.of !== "here" || b.letter);
    this.thorns = thornsOn(p);
    this.saws = p.saws.map(makeSaw);
    for (const { slabs, bells } of [pavingOf(p), ...(next ? [cornerAhead(next, set, p.dx * p.long, p.dy * p.long)] : [])]) {
      this.slabs.push(...slabs);
      this.bells.push(...bells);
    }
  }

  /** Whatever was waiting for this. */
  open(id: string): void {
    this.opened.add(id);
    for (const s of this.slabs) if (s.needs === id) release(s);
    for (const b of this.bells) if (b.needs === id) b.born = -0.05;
  }

  /** Everything where it was going. */
  settle(): void {
    this.slabs.forEach(settle);
  }

  /** Everything that has been struck, as it was before. What is open stays open. */
  rewind(): void {
    for (const b of this.bells) rewindBell(b, this.opened);
  }

  /** Take down the bells on the road that are no use any more. */
  leave(done: (b: Bell) => boolean): void {
    this.bells = this.bells.filter((b) => b.of !== "road" || !done(b));
  }

  /** We have arrived: the next corner becomes this one. The road is left where it is until nobody can see it. */
  shift(dx: number, dy: number): void {
    const arrive = (it: Slab | Bell) => (it.of = it.of === "next" ? "here" : "road");
    for (const s of this.slabs) {
      shiftSlab(s, dx, dy);
      if (arrive(s) === "road") s.id = "gone";
    }
    for (const b of this.bells) {
      shiftBell(b, dx, dy);
      arrive(b);
    }
    for (const t of this.thorns) {
      t.x += dx;
      t.y += dy;
    }
    for (const s of this.saws) shiftSaw(s, dx, dy);
  }

  /** Forget the road. */
  sweep(): void {
    this.slabs = this.slabs.filter((s) => s.of === "here");
    this.bells = this.bells.filter((b) => b.of === "here");
    this.thorns.length = this.saws.length = 0;
  }

  clear(): void {
    this.slabs.length = this.bells.length = this.thorns.length = this.saws.length = 0;
  }

  // --- asking about it ---------------------------------------------------------------------------------------------------

  /** The highest solid ground at this x, or null over open spikes. */
  groundAt(x: number): number | null {
    for (const s of this.slabs) if (s.solid && s.of === "here" && x >= s.x && x <= s.x + s.w && s.y < 940) return s.y;
    return null;
  }

  /** Is this inside something? */
  within(x: number, y: number): boolean {
    return this.slabs.some((s) => s.solid && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  }

  /** The thorns this box is touching, forgiving the tips. */
  pricks(x0: number, y0: number, x1: number, y1: number, ease = 7): Thorns | null {
    return this.thorns.find((t) => x1 > t.x + ease && x0 < t.x + t.w - ease && y1 > t.y + ease && y0 < t.y + t.h - ease) ?? null;
  }

  /** Something big has gone by, close enough to set the bells swinging. It takes a stroke to ring one. */
  brush(x: number, y: number, r: number, vx: number): void {
    for (const b of this.bells) if (b.of === "here" && Math.hypot(b.x - x, b.y - y) <= r) b.av += clamp(vx * 0.00008, -0.05, 0.05);
  }
}
