import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { PLAYER } from "@/game/tuning";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import type { Side } from "../side";
import type { Thing } from "./thing";

/**
 * A piece of card on a pin, that swings over from the front of the page to the back of it, and over again, in time. While it is
 * going over it is on both. One that is `shy` waits until somebody is on it, and then goes to wherever they aren't.
 */
export interface FlapPlan {
  x: number;
  y: number;
  w: number;
  /** A wall, if it says how high; or else something to stand on. */
  h?: number;
  /** Seconds that it stays, on each side; and how much of a turn there and back it has had already. */
  beat?: number;
  from?: number;
  /** Seconds that it puts up with somebody for. It does nothing about it until then. */
  shy?: number;
  starts?: Side;
}

/** Seconds it takes to go over. */
export const OVER = 0.32;

export class Flap implements Thing {
  readonly kind = "flap";
  readonly side = "both" as const;
  readonly leaves: Leaf[];
  readonly wall: boolean;
  /** Which side it is on, or on its way to. */
  to: Side;
  /** Seconds since it set out for there; and how nearly it is off again, from 0 to 1. */
  since = 9;
  near = 0;
  /** Somebody is on it. */
  private bears = 0;

  constructor(
    private readonly g: Game,
    readonly plan: FlapPlan
  ) {
    const { x, y, w, h } = plan;
    this.wall = !!h;
    this.to = plan.starts ?? "front";
    this.leaves = [{ ...slab("flap", "here", this.wall, x, y, w, h ?? LEDGE_H), side: this.to, bare: true }];
    if (!plan.shy) this.beat(0);
    this.leaves[0].side = this.to;
  }

  update(dt: number, t: number): void {
    this.since += dt;
    if (this.plan.shy) this.bear(dt, this.plan.shy);
    else this.beat(t);
    const [s] = this.leaves;
    // Both of them, while it goes over; or if it is a wall, neither.
    const over = this.since < OVER;
    const side = over && !this.wall ? "both" : over && this.since < OVER * 0.6 ? this.other : this.to;
    if (s.side === side) return;
    s.side = side;
    this.g.inside.page.refresh();
    if (this.wall) this.makeWay(s);
  }

  get other(): Side {
    return this.to === "front" ? "back" : "front";
  }

  private beat(t: number): void {
    const { beat = 1.2, from = 0 } = this.plan;
    const u = t / beat + from * 2;
    const to = Math.floor(u) % 2 ? "back" : "front";
    this.near = Math.max(0, 1 - ((1 - (u % 1)) * beat) / 0.45);
    if (to !== this.to) this.go(to);
    this.since = Math.max(this.since, 0);
  }

  private bear(dt: number, shy: number): void {
    const [s] = this.leaves;
    const { player: p } = this.g;
    const h = PLAYER.half + 3;
    const here = this.g.inside.page.side === this.to && this.since > OVER;
    const on = this.wall ? p.x + h > s.x && p.x - h < s.x + s.w && p.y + h > s.y && p.y - h < s.y + s.h : p.ground === s;
    if (here && (on || this.bears > 0)) this.bears += dt;
    this.near = Math.min(1, this.bears / shy);
    if (this.bears < shy) return;
    this.bears = 0;
    this.near = 0;
    this.go(this.other);
  }

  private go(to: Side): void {
    this.to = to;
    this.since = 0;
    const far = this.plan.x + this.plan.w / 2 - this.g.cam.x;
    if (far > -60 && far < 1060) audio.inside.land(far, 0.1);
  }

  /** It is a wall, and you are where it is. To whichever side of it is nearer. */
  private makeWay(s: Leaf): void {
    const { player: p, inside } = this.g;
    const h = PLAYER.half;
    if (s.side !== inside.page.side || p.x + h <= s.x || p.x - h >= s.x + s.w || p.y + h <= s.y || p.y - h >= s.y + s.h) return;
    p.x = p.x < s.x + s.w / 2 ? s.x - h : s.x + s.w + h;
  }

  /** For the bots: which side, and whether it is about to be the other. */
  get stage(): string {
    return `${this.to[0]}${Math.round(this.near * 2)}`;
  }

  rewind(): void {
    if (!this.plan.shy) return;
    this.to = this.plan.starts ?? "front";
    this.leaves[0].side = this.to;
    this.since = 9;
    this.near = this.bears = 0;
  }

  bounds(): Box {
    const { x, y, w, h = LEDGE_H } = this.plan;
    return { x0: x - 20, x1: x + w + 20, y0: y - w, y1: y + h + w };
  }
}
