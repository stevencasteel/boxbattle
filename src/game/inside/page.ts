import type { Box } from "@/engine/shapes";
import { overlap } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { PLAYER, THROUGH } from "@/game/tuning";
import type { Slab } from "@/game/world/ground";
import { moveBrad, type Brad } from "./brads";
import type { Leaf, Room, Spines } from "./room";
import { on, other, type Side } from "./side";
import type { Thing } from "./things/thing";

/** What going through it, or striking somebody with a face on, leaves on it for a moment. Only to look at. */
export interface Mark {
  /**
   * The shape of you, where you slipped through something, or cut in two by what came down where you had been; a round hole; a
   * square print; two cuts; and a blow turned aside.
   */
  kind: "you" | "halves" | "bite" | "stamp" | "snip" | "aside";
  x: number;
  y: number;
  a: number;
  /** Seconds since. */
  t: number;
}
/** How long one of those lasts. */
export const MARKED = 0.7;

/**
 * The page a room is cut out of, and which side of it you are on. What is on your side is put into the arena, where
 * everything that stands on things and runs into them already looks; what is on the other isn't, and that is all there is to it.
 */
export class Page {
  side: Side = "front";
  leaves: Leaf[] = [];
  spines: Spines[] = [];
  brads: Brad[] = [];
  things: Thing[] = [];
  marks: Mark[] = [];
  /** Seconds since the room began. Everything that goes round goes by this. */
  t = 0;
  /** Seconds since somebody last went through, and where. The picture turns over from there, outwards. */
  since = 99;
  x = 500;
  y = 500;

  constructor(private readonly g: Game) {}

  /** Another room. */
  open(room: Room): void {
    this.leaves = room.leaves;
    this.spines = room.spines;
    this.brads = room.brads;
    this.things = room.things;
    this.marks = [];
    this.was = [];
    this.t = 0;
    this.since = 99;
    this.show("front");
  }

  clear(): void {
    this.leaves = [];
    this.spines = [];
    this.brads = [];
    this.things = [];
    this.marks = [];
    this.was = [];
    this.side = "front";
    this.since = 99;
  }

  /** Put this side of it where it can be touched. */
  show(side: Side): void {
    this.side = side;
    const { arena } = this.g;
    arena.slabs = this.leaves.filter((s) => on(s.side, side));
    arena.thorns = this.spines.filter((s) => on(s.side, side));
  }

  /** How far up you would be under something wet here, on this side of it; or no way at all. */
  wet(x: number, side = this.side): number {
    return this.things.reduce((y, t) => Math.min(y, t.skin?.(x, side) ?? Infinity), Infinity);
  }

  /** Something has been added to it, or taken away. */
  refresh(): void {
    this.show(this.side);
  }

  /** Take this away. */
  drop(leaf: Leaf): void {
    this.leaves = this.leaves.filter((s) => s !== leaf);
    this.refresh();
  }

  /** Through to the other side, from where you are; or, if you would come out inside something, not. */
  turn(): boolean {
    const { player: p } = this.g;
    const to = other(this.side);
    const by = this.wayOut(p.x, p.y, to);
    if (!by) return false;
    p.x += by.x;
    p.y += by.y;
    this.show(to);
    if (p.ground && !this.g.arena.slabs.includes(p.ground)) p.ground = null;
    [this.x, this.y, this.since] = [p.x, p.y, 0];
    for (const t of this.things) t.turned?.(to);
    return true;
  }

  /** How far you would have to be nudged to fit there: nothing, a little, or null if that wouldn't do it. */
  private wayOut(x: number, y: number, side: Side): { x: number; y: number } | null {
    const h = PLAYER.half - 1;
    const solid = this.leaves.filter((s) => s.solid && on(s.side, side));
    const inside = (dx: number, dy: number) => {
      const b: Box = { x0: x + dx - h, x1: x + dx + h, y0: y + dy - h, y1: y + dy + h };
      return solid.some((s) => overlap(b, { x0: s.x, x1: s.x + s.w, y0: s.y, y1: s.y + s.h }));
    };
    if (!inside(0, 0)) return { x: 0, y: 0 };
    for (let d = 3; d <= THROUGH.nudge; d += 3)
      for (const [dx, dy] of [
        [0, -d],
        [-d, 0],
        [d, 0],
        [0, d],
      ])
        if (!inside(dx, dy)) return { x: dx, y: dy };
    return null;
  }

  update(dt: number, pace: number): void {
    this.t += dt * pace;
    this.since += dt;
    for (const m of this.marks) m.t += dt;
    this.marks = this.marks.filter((m) => m.t < MARKED);
    for (const s of this.leaves) {
      s.dx = 0;
      s.dipV += (-420 * s.dip - 22 * s.dipV) * dt;
      s.dip += s.dipV * dt;
    }
    this.was = this.things.flatMap((t) => t.leaves ?? []).map((s) => [s, s.x, s.y] as const);
    for (const t of this.things) t.update(dt * pace, this.t);
    for (const s of this.leaves) s.loaded = false;
    this.brads.forEach(moveBrad);
  }

  /**
   * Anything solid that has moved into you takes you with it. If there is no room for you on the other side, that is that, and
   * it returns true: and you are out at whichever side of it there is room at, if there is one, and never inside of something else.
   */
  squeeze(): boolean {
    const { player: p, arena } = this.g;
    if (p.dead) return false;
    const h = PLAYER.half - 2;
    const into = (s: Leaf | Slab, less = 0) =>
      p.x + h - less > s.x && p.x - h + less < s.x + s.w && p.y + h - less > s.y && p.y - h + less < s.y + s.h;
    for (const [s, x, y] of this.was) {
      const [dx, dy] = [s.x - x, s.y - y];
      if (!s.solid || (!dx && !dy) || !on(s.side, this.side) || !into(s)) continue;
      // You are on it, and it may have given a little under you: that isn't being hit by it.
      if (p.ground === s) p.y = Math.min(p.y, s.y - PLAYER.half);
      else if (Math.abs(dy) >= Math.abs(dx)) {
        p.y = dy < 0 ? s.y - PLAYER.half : s.y + s.h + PLAYER.half;
        p.vy = dy < 0 ? Math.min(p.vy, 0) : Math.max(p.vy, 0);
      } else p.x = dx < 0 ? s.x - PLAYER.half : s.x + s.w + PLAYER.half;
      // Any of you at all inside something else, and you would be put out at the wrong side of that.
      if (!arena.slabs.some((q) => q !== s && q.solid && into(q, -1))) continue;
      const [l, r] = [s.x - PLAYER.half, s.x + s.w + PLAYER.half];
      const near = p.x < s.x + s.w / 2 ? [l, r] : [r, l];
      const free = (px: number, py: number) => {
        const [bx, by] = [p.x, p.y];
        [p.x, p.y] = [px, py];
        const no = arena.slabs.some((q) => q.solid && q !== s && into(q));
        [p.x, p.y] = [bx, by];
        return !no;
      };
      // Only the corner of you: that is a near miss.
      if (Math.abs(near[0] - p.x) <= THROUGH.nudge && free(near[0], p.y)) {
        p.x = near[0];
        continue;
      }
      const over = s.y - PLAYER.half;
      for (const [px, py] of [
        [near[0], p.y],
        [near[1], p.y],
        [p.x, over],
      ] as const)
        if (free(px, py)) {
          [p.x, p.y] = [px, py];
          break;
        }
      return true;
    }
    return false;
  }
  /** Where everything that moves was, a tick ago. */
  private was: (readonly [Leaf, number, number])[] = [];

  /** Leave one of these here. */
  mark(kind: Mark["kind"], x: number, y: number, a = 0): void {
    if (this.marks.length > 12) this.marks.shift();
    this.marks.push({ kind, x, y, a, t: 0 });
  }

  /** Is this inside anything solid there? */
  within(x: number, y: number, side: Side, h: number): boolean {
    return this.leaves.some(
      (s) => s.solid && !s.bare && on(s.side, side) && x + h > s.x && x - h < s.x + s.w && y + h > s.y && y - h < s.y + s.h
    );
  }

  /** As it was when you set out. */
  rewind(): void {
    for (const t of this.things) t.rewind?.();
    for (const b of this.brads) b.rest = 0;
    this.refresh();
  }
}
