import type { Script } from "@/engine/script";
import type { Side, Where } from "../../side";
import { FIGURE } from "../boss";
import { over, smooth } from "../moves";
import type { Part } from "../parts";
import type { BladePose } from "../poses";

/** One of the two of them: where he is, which way he points, and what of him there is to meet. */

/** From where the rivet was to the point of him. */
export const POINT = 158;
/** And to the middle of the ring: back, and over towards the edge. */
export const RING = { back: 62, over: 24 } as const;
export const DOWN = Math.PI / 2;
/** The floor of the room they are in. */
export const FLOOR_Y = 880;
/** How high the middle of him is when he stands on the point. */
export const STANDS = FLOOR_Y - POINT + 6;

/** The short way round, from one angle to another. */
export const turnBy = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

interface Held {
  x: number;
  y: number;
  a: number;
  sharp: boolean;
}
/** Round all of him, from the point along his back, round the ring, and up the edge again: along, and over towards the edge. */
const ROUND: readonly (readonly [number, number])[] = [
  [160, 11],
  [152, -6],
  [92, -26],
  [-12, -21],
  [-34, -12],
  ...Array.from({ length: 11 }, (_, i): [number, number] => {
    const t = -1.05 - i * 0.44;
    return [-64 + Math.cos(t) * 47, 25 + Math.sin(t) * 40];
  }),
  [-18, 24],
  [24, 24],
];

export class Blade {
  readonly pose: BladePose;
  /** The edge of him is out, and coming. */
  sharp = false;
  /** Winding up for something that this much of him won't do: the red stays in. */
  blunt = false;
  /** Still shaking, from having gone into something: 1, and then less. */
  quiver = 0;
  /** Which way he points, before any of the shaking. */
  a = DOWN;
  /** Beaten, and lying there. */
  out = false;
  /** How near to you he is, and so how large; and how large he is going to be. */
  size = 1;
  grow = 1;
  /** Everything of him hurts, and not only the edge: he is on his way through the page. */
  whole = false;
  /** Where he was a tick ago, and is now. */
  private was: Held | null = null;
  private now: Held | null = null;

  constructor(
    which: 0 | 1,
    public x: number,
    public y: number
  ) {
    this.pose = { ...FIGURE, which, sharp: 0, a: DOWN, x, y, side: which ? "back" : "front" };
  }

  get side(): Where {
    return this.pose.side;
  }
  set side(s: Side | "both") {
    this.pose.side = s;
  }

  /** So far towards the point from where the rivet was, and so far over towards the edge. */
  at(along: number, aside = 0): [number, number] {
    return this.on(this, along, aside);
  }

  private on(q: Omit<Held, "sharp">, along: number, aside: number): [number, number] {
    const [c, s] = [Math.cos(q.a) * this.size, Math.sin(q.a) * this.size];
    const k = aside * (this.pose.face < 0 ? -1 : 1);
    return [q.x + c * along - s * k, q.y + s * along + c * k];
  }

  /** All the way round him, when he is this large. */
  outline(size: number): [number, number][] {
    const was = this.size;
    this.size = size;
    const all = ROUND.map(([along, aside]) => this.at(along, aside));
    this.size = was;
    return all;
  }

  get ring(): [number, number] {
    return this.at(-RING.back, RING.over);
  }

  /** All of him. He can be struck anywhere: it is only an edge if you come at it from that side. */
  body(): Part[] {
    const [rx, ry] = this.ring;
    return [{ x: rx, y: ry, r: 44 * this.size }, this.length(this, -30, 140, 0, 24)];
  }

  /** Everywhere the edge of him has been since a tick ago: a swing of it is quicker than it is thick. */
  edges(): Part[] {
    if (!this.sharp) return [];
    const edge = (q: Omit<Held, "sharp">) => this.length(q, 34, POINT - 4, 6, 17);
    const all = [edge(this), ...(this.whole ? this.body() : [])];
    const { was } = this;
    if (!was?.sharp) return all;
    const to = edge(this);
    const from = edge(was);
    const n = Math.ceil(Math.max(Math.hypot(to.x - from.x, to.y - from.y), Math.hypot(to.x2! - from.x2!, to.y2! - from.y2!)) / 24);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      all.push(edge({ x: was.x + (this.x - was.x) * k, y: was.y + (this.y - was.y) * k, a: was.a + (this.a - was.a) * k }));
    }
    return all;
  }

  private length(q: Omit<Held, "sharp">, from: number, to: number, aside: number, r: number): Part {
    const [[x, y], [x2, y2]] = [this.on(q, from, aside), this.on(q, to, aside)];
    return { x, y, x2, y2, r: r * this.size };
  }

  /** Every tick: watching you, and getting over being hit. */
  hold(dt: number, look: readonly [number, number]): void {
    const { pose } = this;
    this.was = this.now;
    this.now = { x: this.x, y: this.y, a: this.a, sharp: this.sharp };
    this.quiver *= Math.exp(-3.4 * dt);
    this.shake += dt;
    const [rx, ry] = this.ring;
    const [dx, dy] = [look[0] - rx, look[1] - ry];
    const d = Math.hypot(dx, dy) || 1;
    const k = 1 - Math.exp(-11 * dt);
    pose.lookX += (dx / d - pose.lookX) * k;
    pose.lookY += (dy / d - pose.lookY) * k;
    pose.hurt = Math.max(0, pose.hurt - dt / 0.14);
    const { size } = this;
    this.size += (this.grow - size) * k;
    pose.sx = this.size + (pose.sx - size) * (1 - k);
    pose.sy = this.size + (pose.sy - size) * (1 - k);
    pose.open += ((this.out ? 0 : 1) - pose.open) * k;
    const out = this.sharp || (pose.wind > 0 && !this.blunt) ? 1 : 0;
    pose.sharp = (pose.sharp ?? 0) + (out - (pose.sharp ?? 0)) * (1 - Math.exp(-26 * dt));
    pose.a = this.a + Math.sin(this.shake * 58) * 0.13 * this.quiver;
    pose.tilt = 0;
    [pose.x, pose.y] = [this.x, this.y];
  }
  private shake = 0;

  /** Over there, and pointing that way when he gets there. */
  *to(x: number, y: number, a: number, s: number, each: (u: number) => void = () => {}): Script {
    const [x0, y0, a0] = [this.x, this.y, this.a];
    const turn = turnBy(a0, a);
    yield* over(s, (u) => {
      const k = smooth(u);
      this.x = x0 + (x - x0) * k;
      this.y = y0 + (y - y0) * k;
      this.a = a0 + turn * k;
      each(u);
    });
  }

  /** The same, by way of a hop. */
  *hop(x: number, up: number, s: number, a = DOWN): Script {
    const [x0, y0, a0] = [this.x, this.y, this.a];
    const turn = turnBy(a0, a);
    yield* over(s, (u) => {
      this.x = x0 + (x - x0) * u;
      this.y = y0 + (STANDS - y0) * u - Math.sin(u * Math.PI) * up;
      this.a = a0 + turn * smooth(u) + Math.sin(u * Math.PI * 2) * 0.12 * Math.sign(x - x0);
    });
    Object.assign(this.pose, { sx: 0.9, sy: 1.1 });
  }

  /** From the point up: forward over it, as far as he goes, and back. */
  *bow(way: number, s: number, deep = 0.62): Script {
    const foot = this.at(POINT);
    yield* over(s, (u) => {
      const k = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.8;
      this.a = DOWN + way * deep * k;
      this.stand(foot[0], foot[1]);
    });
    this.a = DOWN;
    this.stand(foot[0], foot[1]);
  }

  /** With the ring of him here, whichever way he points. */
  about(x: number, y: number): void {
    const [rx, ry] = this.ring;
    this.x += x - rx;
    this.y += y - ry;
  }

  /** With his point here. */
  stand(x: number, y: number): void {
    this.x = x - Math.cos(this.a) * POINT * this.size;
    this.y = y - Math.sin(this.a) * POINT * this.size;
  }
}
