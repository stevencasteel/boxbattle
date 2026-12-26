import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Thing } from "./thing";

/**
 * Somebody is turning the page. There is a fold in it, from one side to the other, and another a good way under that, and they
 * come up it one after the other and never stop; and whoever one of them has gone by is on the other side.
 */
export class Crease implements Thing {
  readonly kind = "crease";
  readonly side = "both" as const;
  /** How far down each of them is. */
  readonly ys: number[];
  private readonly all: number;
  /** Where you were, a tick ago. */
  private was: number;

  constructor(
    private readonly g: Game,
    private readonly high: number,
    /** How fast they come, and how far apart. */
    private readonly pace = 230,
    private readonly gap = 760
  ) {
    this.ys = Array<number>(Math.ceil((high + 200) / gap)).fill(0);
    this.all = this.ys.length * gap;
    this.was = NaN;
    this.put(0);
  }

  private put(t: number): void {
    for (const i of this.ys.keys()) {
      const y = (this.high + 100 - i * this.gap - t * this.pace) % this.all;
      this.ys[i] = y < this.high + 100 - this.all ? y + this.all : y;
    }
  }

  update(dt: number, t: number): void {
    const { player: p, inside } = this.g;
    const by = this.was;
    const before = this.ys.map((y) => y - by);
    this.put(t);
    this.was = p.y;
    if (p.dead || !dt) return;
    const near = (d: number) => Math.abs(d) < 90;
    // Going through as it goes by is going through once.
    if (!p.dashing && this.ys.some((y, i) => near(before[i]) && near(y - p.y) && before[i] > 0 !== y - p.y > 0)) inside.turnedOver();
  }

  rewind(): void {
    this.was = NaN;
  }

  bounds(): Box {
    return { x0: 0, x1: 1000, y0: -100, y1: this.high + 100 };
  }
}
