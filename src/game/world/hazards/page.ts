import { audio } from "@/audio/audio";
import { overlap, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { slab, type Slab } from "../ground";
import { middle, slide, type Hazard, type Pt } from "./hazard";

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

export class Page implements Hazard {
  readonly span: Box;
  thorny: boolean;
  /** Seconds since it last turned. */
  t = 9;
  /** The card side of it. */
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
    this.slab = { ...slab("page", "road", false, x + dx, y + dy, on, PAGE.h), t: 9 };
    g.arena.slabs.push(this.slab);
  }

  /** Bent by whatever has landed on it. */
  get dip(): number {
    return this.slab.dip;
  }

  /** As it was before anybody rang anything. */
  rewind(): void {
    this.thorny = !!this.def.thorny;
    this.t = 9;
  }

  /** Over, at every bell. */
  rung(): void {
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

  dispose(): void {
    const { arena } = this.g;
    arena.slabs = arena.slabs.filter((s) => s !== this.slab);
  }
}
