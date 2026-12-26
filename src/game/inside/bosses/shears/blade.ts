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
    const [c, s] = [Math.cos(this.a), Math.sin(this.a)];
    const k = aside * (this.pose.face < 0 ? -1 : 1);
    return [this.x + c * along - s * k, this.y + s * along + c * k];
  }

  get ring(): [number, number] {
    return this.at(-RING.back, RING.over);
  }

  /** All of him. He can be struck anywhere: it is only an edge if you come at it from that side. */
  body(): Part[] {
    const [rx, ry] = this.ring;
    return [{ x: rx, y: ry, r: 44 }, this.length(-30, 140, 0, 24)];
  }

  edges(): Part[] {
    return this.sharp ? [this.length(34, POINT - 4, 6, 17)] : [];
  }

  private length(from: number, to: number, aside: number, r: number): Part {
    const [[x, y], [x2, y2]] = [this.at(from, aside), this.at(to, aside)];
    return { x, y, x2, y2, r };
  }

  /** Every tick: watching you, and getting over being hit. */
  hold(dt: number, look: readonly [number, number]): void {
    const { pose } = this;
    this.quiver *= Math.exp(-3.4 * dt);
    this.shake += dt;
    const [rx, ry] = this.ring;
    const [dx, dy] = [look[0] - rx, look[1] - ry];
    const d = Math.hypot(dx, dy) || 1;
    const k = 1 - Math.exp(-11 * dt);
    pose.lookX += (dx / d - pose.lookX) * k;
    pose.lookY += (dy / d - pose.lookY) * k;
    pose.hurt = Math.max(0, pose.hurt - dt / 0.14);
    pose.sx += (1 - pose.sx) * k;
    pose.sy += (1 - pose.sy) * k;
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
    this.x = x - Math.cos(this.a) * POINT;
    this.y = y - Math.sin(this.a) * POINT;
  }
}
