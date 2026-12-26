import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Part } from "../bosses/parts";
import type { Leaf } from "../room";
import type { Where } from "../side";
import type { Thing } from "./thing";

/** How far behind the pencil the line is still red, as so much of the way along it. */
const TAIL = 120;
/** Seconds it takes to be rubbed out, at the end. */
const FADES = 1.2;

export interface RingPlan {
  x: number;
  y: number;
  /** From this far out to that. */
  r0: number;
  r1: number;
  /** Where the pencil goes down, and how far round it goes: more than nothing is clockwise. */
  from: number;
  turn: number;
  side: Where;
  /** Seconds that it stays. */
  stays: number;
}

/** What COMPASS has drawn. While it is being drawn the end of it is red; and then it is only a line, with a place or two on it to stand. */
export class Ring implements Thing {
  readonly kind = "ring";
  readonly side: Where;
  readonly behind = true;
  readonly leaves: Leaf[] = [];
  /** How much of it has been drawn, 0 to 1. */
  drawn = 0;
  /** The pencil is on it. */
  hot = true;
  left: number;

  constructor(
    private readonly g: Game,
    readonly plan: RingPlan
  ) {
    this.side = plan.side;
    this.left = plan.stays;
  }

  get faint(): number {
    return Math.min(1, this.left / FADES);
  }
  /** The middle of the line. */
  get r(): number {
    return (this.plan.r0 + this.plan.r1) / 2;
  }
  /** Where the pencil is, and where the red begins. */
  get head(): number {
    return this.plan.from + this.plan.turn * this.drawn;
  }
  get tail(): number {
    const { from, turn } = this.plan;
    const back = Math.min(Math.abs(turn) * this.drawn, TAIL / this.r);
    return back > 0 ? this.head - Math.sign(turn) * back : from;
  }
  /** How much of its whole width the red is, from the end of its tail at 0 to the pencil at 1. */
  wide(u: number): number {
    return Math.min(1, 1.15 * Math.sqrt(u));
  }

  /** The red of it: strokes across the line, one behind another. */
  edges(): Part[] {
    if (!this.hot || !this.drawn) return [];
    const { x, y, r0, r1 } = this.plan;
    const thick = Math.min(16, (r1 - r0) / 2);
    return [0.25, 0.5, 0.75, 1].map((u) => {
      const a = this.tail + (this.head - this.tail) * u;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const far = Math.max(0, ((r1 - r0) / 2) * this.wide(u) - thick);
      const [q0, q1] = [this.r - far, this.r + far];
      return { x: x + c * q0, y: y + s * q0, x2: x + c * q1, y2: y + s * q1, r: thick };
    });
  }

  /**
   * Done. At each of these, in radians below the level of its middle, a tab of the page is folded up along the line on either
   * side, this wide, and can be stood on.
   */
  finish(folds: readonly number[], wide: number): void {
    this.hot = false;
    this.drawn = 1;
    const { page } = this.g.inside;
    const { x, y } = this.plan;
    for (const a of folds) {
      const [out, h] = [Math.cos(a) * this.r, y + Math.sin(a) * this.r];
      // Not where there is one already, on either side: it is always the same on both.
      const near = (at: number) =>
        page.leaves.some((s) => !s.solid && s.side === this.side && Math.abs(s.y - h) < 50 && Math.abs(s.x + s.w / 2 - at) < wide);
      if (near(x - out) || near(x + out)) continue;
      for (const at of [x - out, x + out])
        this.leaves.push({ ...slab("ring", "here", false, at - wide / 2, h, wide, LEDGE_H), side: this.side, dipV: -200 });
    }
    page.leaves = [...page.leaves, ...this.leaves];
    page.refresh();
  }

  update(dt: number): void {
    if (this.hot) return;
    this.left -= dt;
    // It gives a little before it goes.
    if (this.left < FADES) for (const s of this.leaves) s.dipV += Math.sin(this.left * 40) * 26;
    if (this.left <= 0) this.rubOut();
  }

  rubOut(): void {
    const { page } = this.g.inside;
    page.leaves = page.leaves.filter((s) => !this.leaves.includes(s));
    page.things = page.things.filter((t) => t !== this);
    const { player: p } = this.g;
    if (p.ground && (this.leaves as unknown[]).includes(p.ground)) p.ground = null;
    page.refresh();
  }

  bounds(): Box {
    const { x, y, r1 } = this.plan;
    return { x0: x - r1 - 20, x1: x + r1 + 20, y0: y - r1 - 20, y1: y + r1 + 20 };
  }
}
