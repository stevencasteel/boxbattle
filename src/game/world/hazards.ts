import { clamp } from "@/engine/math";
import type { Slab } from "./arena";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import { overlap, type Box } from "@/engine/shapes";
import { pierce } from "./breaking";
import type { Dir } from "@/game/player/player";
import { Bowstring, type StringDef } from "./bowstrings";
import { SIZE } from "@/game/tuning";

/**
 * Red things that move, and things that throw you: what there is besides thorns and saws. A road lists its
 * own in roads.ts, and a fight can too, in fights.ts. Thorns and saws are in arena.ts, and strings in bowstrings.ts.
 *
 * They all keep the same promise: amber first, for as long as it takes to read, and then red. And whatever
 * is red can be bounced on.
 */
export type HazardDef = StringDef | PageDef | ShearsDef | PunchDef;

type Pt = { x: number; y: number };

/** What each kind has to be able to do. A box is somebody, or somebody's blade. */
interface Hazard {
  /** Roughly where it is, to know whether to bother. */
  readonly span: Box;
  update(dt: number): void;
  touch(b: Box): Pt | null;
  meets(b: Box, dir: Dir): Pt | null;
  struck(at: Pt): void;
  shift(dx: number, dy: number): void;
}

const middle = (b: Box): Pt => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 });
const slide = (b: Box, dx: number, dy: number): void => {
  b.x0 += dx;
  b.x1 += dx;
  b.y0 += dy;
  b.y1 += dy;
};

/** The point of a line that is nearest to this one. */
function nearest([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], q: Pt): Pt {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy || 1));
  return { x: ax + dx * t, y: ay + dy * t };
}

// --- pages -------------------------------------------------------------------------------------------------------

/**
 * A page in rings on the wall. One side of it is card, and you can stand on that; the other is thorns. Every
 * bell you ring turns every page over.
 */
export interface PageDef {
  kind: "page";
  /** Its left end, and the top of it when the card is up. */
  x: number;
  y: number;
  w: number;
  /** Thorns up, to begin with. */
  thorny?: boolean;
}

/** How deep the thorns are, and how long it takes to turn over. */
export const PAGE = { h: 18, thorns: 26, turn: 0.26 } as const;

export class SwingingPage implements Hazard {
  readonly span: Box;
  thorny: boolean;
  /** Seconds since it last turned. */
  t = 9;
  /** Bent by whatever has landed on it. */
  private readonly slab: Slab;

  constructor(
    private readonly g: Game,
    private readonly def: PageDef,
    dx: number,
    dy: number
  ) {
    const { x, y, w } = def;
    this.span = { x0: x + dx, x1: x + dx + w, y0: y + dy - PAGE.thorns, y1: y + dy + PAGE.h + PAGE.thorns };
    this.thorny = !!def.thorny;
    const on = this.thorny ? 0 : w;
    // prettier-ignore
    this.slab = { id: "page", solid: false, x: x + dx, y: y + dy, w: on, h: PAGE.h, tx: x + dx, ty: y + dy, tw: on, dx: 0, glide: 0, sinks: false, sunk: 0, loaded: false, t: 9, delay: 0, leaving: false, dip: 0, dipV: 0, of: "road", bare: false, needs: null, way: null, span: 0, hits: 0, whole: 0, marks: [], rig: null, loft: 0, q: 0, qv: 0, was: false };
    g.arena.slabs.push(this.slab);
  }

  get dip(): number {
    return this.slab.dip;
  }

  /** As it was before anybody rang anything. */
  rewind(): void {
    this.thorny = !!this.def.thorny;
    this.t = 9;
  }

  turn(): void {
    this.thorny = !this.thorny;
    this.t = 0;
    const { x, y } = middle(this.span);
    this.g.wind.push(x, y, 0, this.thorny ? -500 : 500, this.def.w * 0.8);
    audio.paper.turnPage(x - this.g.cam.x);
  }

  update(dt: number): void {
    this.t += dt;
    // While it is on its way over there is nothing there to stand on, or to be hurt by.
    this.slab.w = this.slab.tw = !this.thorny && this.t > PAGE.turn * 0.7 ? this.def.w : 0;
  }

  private get bite(): Box {
    const { x0, x1, y0, y1 } = this.span;
    return this.thorny
      ? { x0: x0 + 8, x1: x1 - 8, y0: y0 + 7, y1: y0 + PAGE.thorns + 8 }
      : { x0: x0 + 8, x1: x1 - 8, y0: y1 - PAGE.thorns - 2, y1: y1 - 7 };
  }

  touch(b: Box): Pt | null {
    const { vy } = this.g.player;
    // Thorns only bite what is coming at them.
    if (this.t < PAGE.turn + 0.1 || (this.thorny ? vy < 0 : vy > 0) || !overlap(b, this.bite)) return null;
    return { x: middle(b).x, y: middle(b).y + (this.thorny ? 60 : -60) };
  }

  meets(b: Box, dir: Dir): Pt | null {
    if (dir !== (this.thorny ? "down" : "up") || !overlap(b, this.bite)) return null;
    return { x: middle(b).x, y: middle(this.bite).y };
  }

  struck(): void {
    this.slab.dipV += this.thorny ? 160 : -160;
  }

  shift(dx: number, dy: number): void {
    slide(this.span, dx, dy);
  }
}

// --- shears --------------------------------------------------------------------------------------------------------

/** A big pair of scissors, opening and shutting on a beat. Shut, there is a good flat back to them. */
export interface ShearsDef {
  kind: "shears";
  /** The rivet. */
  x: number;
  y: number;
  len: number;
  /** Which way they point, in radians. */
  a: number;
  /** How wide they open, each blade. */
  wide?: number;
  /** Seconds into the beat to begin at. */
  ph?: number;
}

/** Seconds of each part of it, in the order they come. */
export const SHEARS = { open: 1.3, warn: 0.55, snap: 0.07, shut: 1.1, wide: 0.5 } as const;
const BEAT = SHEARS.open + SHEARS.warn + SHEARS.snap + SHEARS.shut;

export class Shears implements Hazard {
  readonly span: Box;
  /** The angle between each blade and the middle. */
  gape = 0;
  /** 0 to 1 while they are about to shut. */
  warn = 0;
  /** Struck. */
  kick = 0;
  readonly at: Pt;
  readonly wide: number;

  constructor(
    private readonly g: Game,
    readonly def: ShearsDef,
    dx: number,
    dy: number
  ) {
    this.at = { x: def.x + dx, y: def.y + dy };
    this.wide = def.wide ?? SHEARS.wide;
    const { x, y } = this.at;
    this.span = { x0: x - def.len, x1: x + def.len, y0: y - def.len, y1: y + def.len };
    this.update(0);
  }

  update(dt: number): void {
    this.kick *= Math.exp(-7 * dt);
    const t = (this.g.arena.t + (this.def.ph ?? 0)) % BEAT;
    const { open, warn, snap } = SHEARS;
    this.warn = t > open && t < open + warn ? (t - open) / warn : 0;
    if (t < open) this.gape = 1 - (1 - Math.min(1, t / 0.32)) ** 3;
    else if (t < open + warn) this.gape = 1 + 0.1 * Math.sin(Math.PI * Math.min(1, (t - open) / 0.12));
    else this.gape = Math.max(0, 1 - (t - open - warn) / snap);
    if (dt && t >= open + warn + snap && t - dt < open + warn + snap) this.snap();
  }

  /** Together. */
  private snap(): void {
    const { g, def, at } = this;
    const [tx, ty] = this.tip(0);
    this.kick = 0.55;
    g.fx.burst(tx, ty, 6, RED, 360, def.a);
    g.fx.shake(4, -Math.sin(def.a), Math.cos(def.a));
    g.wind.push((at.x + tx) / 2, (at.y + ty) / 2, Math.cos(def.a) * 700, Math.sin(def.a) * 700, def.len);
    audio.paper.snip(tx - g.cam.x);
  }

  /** The end of one blade: -1 and 1 are the two of them, 0 is where they meet. */
  tip(side: number): [number, number] {
    const { def, at } = this;
    const a = def.a + side * (this.gape * this.wide + 0.035);
    return [at.x + Math.cos(a) * def.len, at.y + Math.sin(a) * def.len];
  }

  private near(q: Pt): Pt {
    const { x, y } = this.at;
    const [a, b] = [-1, 1].map((k) => nearest([x, y], this.tip(k), q));
    return Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b;
  }

  touch(b: Box): Pt | null {
    const q = middle(b);
    const at = this.near(q);
    return Math.hypot(at.x - q.x, at.y - q.y) < 13 + 7 ? at : null;
  }

  meets(b: Box): Pt | null {
    const { x, y } = this.at;
    for (const k of [-1, 1]) {
      const [tx, ty] = this.tip(k);
      for (let i = 1; i <= 14; i++) {
        const q = { x: x + ((tx - x) * i) / 14, y: y + ((ty - y) * i) / 14 };
        if (q.x > b.x0 - 8 && q.x < b.x1 + 8 && q.y > b.y0 - 8 && q.y < b.y1 + 8) return q;
      }
    }
    return null;
  }

  struck(at: Pt): void {
    this.kick = 1;
    this.g.fx.burst(at.x, at.y, 6, this.g.backdrop.theme.text, 480, -Math.PI / 2, 1);
  }

  shift(dx: number, dy: number): void {
    this.at.x += dx;
    this.at.y += dy;
    slide(this.span, dx, dy);
  }
}

// --- the punch -----------------------------------------------------------------------------------------------------

/**
 * An office punch the size of a cupboard, on a rail over a floor of paper. It comes along after you, makes up
 * its mind, and stamps. You can't break that floor. It can.
 */
export interface PunchDef {
  kind: "punch";
  /** The middle of its rail, half the length of it, and the paper underneath. */
  x: number;
  y: number;
  reach: number;
  paper: number;
}

/** How wide a hole, and seconds of each part of it. */
export const PUNCH = { half: 60, look: 1, warn: 0.9, down: 0.07, stay: 0.3, up: 0.5 } as const;

export class Punch implements Hazard {
  readonly span: Box;
  x: number;
  y: number;
  vx = 0;
  /** Looking for you; about to; down; on the way up again. */
  mode: "look" | "warn" | "down" | "up" = "look";
  t = 0;
  /** What it has cut out, on its way down. A picture only. */
  chad: { x: number; y: number; vy: number; a: number } | null = null;

  constructor(
    private readonly g: Game,
    readonly def: PunchDef,
    dx: number,
    dy: number
  ) {
    this.x = def.x + dx;
    this.y = def.y + dy;
    this.span = { x0: this.x - def.reach - 90, x1: this.x + def.reach + 90, y0: this.y, y1: def.paper + dy };
  }

  /** How far down the die is, 0 to 1. */
  get drop(): number {
    if (this.mode === "down") return Math.min(1, this.t / PUNCH.down) ** 2;
    return this.mode === "up" ? 1 - Math.min(1, this.t / PUNCH.up) ** 0.7 : 0;
  }

  update(dt: number): void {
    const { g, span } = this;
    const { player: p } = g;
    this.t += dt;
    if (this.chad) {
      this.chad.vy += 1500 * dt;
      this.chad.y += this.chad.vy * dt;
      this.chad.a += 5 * dt;
      if (this.chad.y > this.span.y1 + SIZE) this.chad = null;
    }
    // It isn't interested in anybody on another floor.
    const here = !p.dead && p.y > span.y0 && p.y < span.y1;
    if (this.mode === "look") {
      const to = here ? Math.max(span.x0 + 90, Math.min(span.x1 - 90, p.x)) : this.x;
      this.vx += ((to - this.x) * 34 - this.vx * 9) * dt;
      this.vx = Math.max(-420, Math.min(420, this.vx));
      this.x += this.vx * dt;
      // Not until they have landed.
      if (!here || (this.t < 0.1 && !p.ground)) this.t = 0;
      else if (this.t > PUNCH.look && Math.abs(to - this.x) < 46) {
        this.next("warn");
        audio.king.lock();
      }
      return;
    }
    if (this.mode === "warn") {
      this.vx = 0;
      if (this.t < PUNCH.warn) return;
      this.next("down");
      return;
    }
    if (this.mode === "down" && this.t >= PUNCH.down && this.t - dt < PUNCH.down) this.stamp();
    if (this.mode === "down" && this.t > PUNCH.stay) this.next("up");
    else if (this.mode === "up" && this.t > PUNCH.up) this.next("look");
  }

  private next(mode: Punch["mode"]): void {
    this.mode = mode;
    this.t = 0;
  }

  private stamp(): void {
    const { g, x, span } = this;
    const y = span.y1;
    audio.paper.punch(x - g.cam.x);
    g.fx.shake(11, 0, 1);
    g.clock.freeze(0.05);
    g.wind.push(x, y, 0, 900, 300);
    if (!pierce(g, x, y, PUNCH.half)) return;
    this.chad = { x, y: y + 14, vy: 60, a: 0 };
    for (const d of [-1, 1]) g.fx.burst(x + d * PUNCH.half, y, 7, g.backdrop.theme.text, 360, -Math.PI / 2 + d * 0.7, 0.5);
  }

  /** The part of it that comes down. */
  private get die(): Box {
    const y = this.span.y0 + 100 + (this.span.y1 - this.span.y0 - 100) * this.drop;
    return { x0: this.x - PUNCH.half + 6, x1: this.x + PUNCH.half - 6, y0: this.span.y0, y1: y };
  }

  touch(b: Box): Pt | null {
    if (this.mode !== "down" || !overlap(b, this.die)) return null;
    return { x: this.x, y: b.y0 - 40 };
  }

  meets(b: Box, dir: Dir): Pt | null {
    return dir === "side" && this.drop > 0.3 && overlap(b, this.die) ? { x: this.x, y: middle(b).y } : null;
  }

  struck(): void {}

  shift(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    slide(this.span, dx, dy);
  }
}

// --- all of them ---------------------------------------------------------------------------------------------------

export class Hazards {
  strings: Bowstring[] = [];
  pages: SwingingPage[] = [];
  shears: Shears[] = [];
  punches: Punch[] = [];
  private red: Hazard[] = [];

  constructor(private readonly g: Game) {}

  /** What there is from now on. `dx, dy` is where their corner is. */
  set(defs: readonly HazardDef[], dx = 0, dy = 0): void {
    this.clear();
    for (const d of defs) {
      if (d.kind === "string") this.strings.push(new Bowstring(this.g, d, dx, dy));
      else if (d.kind === "page") this.pages.push(new SwingingPage(this.g, d, dx, dy));
      else if (d.kind === "shears") this.shears.push(new Shears(this.g, d, dx, dy));
      else this.punches.push(new Punch(this.g, d, dx, dy));
    }
    this.red = [...this.pages, ...this.shears, ...this.punches];
  }

  update(dt: number): void {
    const { g } = this;
    // The bell has only just been struck, and hasn't begun to fade.
    if (this.pages.length && g.arena.bells.some((b) => b.ring === 1)) for (const p of this.pages) p.turn();
    for (const s of this.strings) s.update(dt);
    for (const h of this.red) if (g.cam.sees(h.span)) h.update(dt);
    const { player: p } = g;
    // What an arrow looks like from the side.
    if (p.flung && Math.hypot(p.vx, p.vy) > 640) g.fx.ghosts.push({ x: p.x, y: p.y, sx: p.sx, sy: p.sy, life: 1 });
  }

  /** Is any of it biting this box? From where, if so. */
  touch(box: Box): Pt | null {
    for (const h of this.red) {
      const at = this.g.cam.sees(h.span) && h.touch(box);
      if (at) return at;
    }
    return null;
  }

  /** Is there anything here for a blade to meet? */
  anythingIn(box: Box): boolean {
    const dir = box.y0 > this.g.player.y ? "down" : box.y1 < this.g.player.y ? "up" : "side";
    return (dir === "down" && this.strings.some((s) => s.meets(box))) || this.red.some((h) => h.meets(box, dir));
  }

  /** The blade has met one of them. What it met, or nothing: it holds you up, like a saw does. */
  strike(box: Box, dir: Dir): Pt | null {
    // A string does its own holding up.
    this.strings.find((s) => s.meets(box))?.pluck(dir);
    for (const h of this.red) {
      const at = h.meets(box, dir);
      if (!at) continue;
      h.struck(at);
      return at;
    }
    return null;
  }

  /** Back on the last ledge, to try that again. */
  rewind(): void {
    for (const p of this.pages) p.rewind();
  }

  shift(dx: number, dy: number): void {
    for (const h of [...this.strings, ...this.red]) h.shift(dx, dy);
  }

  /** Everything a tick can change, for the search in scripts/qa/solver.js, and back again. */
  snapshot(): unknown {
    return [...this.strings, ...this.red].map((h) => ({ ...h }));
  }
  restore(was: unknown): void {
    [...this.strings, ...this.red].forEach((h, i) => Object.assign(h, (was as object[])[i]));
  }

  clear(): void {
    if (this.pages.length) this.g.arena.slabs = this.g.arena.slabs.filter((s) => s.id !== "page");
    this.strings = [];
    this.pages = [];
    this.shears = [];
    this.punches = [];
    this.red = [];
  }
}
