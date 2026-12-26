import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { PLAYER } from "@/game/tuning";
import { slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import { other, type Side } from "../side";
import type { Thing } from "./thing";

/** How long it takes to make up its mind. It is as long as it takes you to be past it. */
const SLOW = 0.5;

/**
 * A piece of card that isn't stuck down. Each time you go through the page it goes over to the other side of it as well, only it
 * is slower about it than you are. So one that is in your way will be again, in a moment: and that is how a ceiling gets to be a
 * floor. And one that is only ever on the side that you aren't is there for a moment when you have just come.
 */
export class Turncoat implements Thing {
  readonly kind = "turncoat";
  readonly side = "both" as const;
  readonly leaves: Leaf[];
  /** Seconds since you went through and it didn't. */
  late = 0;

  constructor(
    private readonly g: Game,
    at: { x: number; y: number; w: number; h: number },
    /** Whether it is always on the side that you are on, once it has got there. */
    private readonly along: boolean
  ) {
    this.leaves = [{ ...slab("turncoat", "here", true, at.x, at.y, at.w, at.h), side: along ? "front" : "back" }];
  }

  /** How far over it is, from flat on the side it was on to flat on the other. */
  get over(): number {
    return clamp(this.late / SLOW);
  }

  private where(side: Side): Side {
    return this.along ? side : other(side);
  }

  update(dt: number, t: number): void {
    const { g } = this;
    const [s] = this.leaves;
    const to = this.where(g.inside.page.side);
    if (s.side === to) {
      this.late = 0;
      return;
    }
    // You have only just come in, and so has it.
    if (t < 0.05) {
      this.put(to);
      return;
    }
    this.late += dt;
    // It won't come down on anybody.
    if (this.late < SLOW || (this.along && this.on(g.player))) return;
    this.put(to);
    audio.inside.knock(s.x + s.w / 2 - g.cam.x);
    s.dipV = this.along ? 60 : 0;
  }

  private on({ x, y }: { x: number; y: number }): boolean {
    const [s] = this.leaves;
    const h = PLAYER.half;
    return x + h > s.x && x - h < s.x + s.w && y + h > s.y && y - h < s.y + s.h;
  }

  private put(side: Side): void {
    const { player: p, inside } = this.g;
    const [s] = this.leaves;
    s.side = side;
    this.late = 0;
    inside.page.refresh();
    if (p.ground === s && side !== inside.page.side) p.ground = null;
  }

  rewind(): void {
    this.leaves[0].side = this.where(this.g.inside.home.side);
    this.late = 0;
  }

  bounds(): Box {
    const [{ x, y, w, h }] = this.leaves;
    return { x0: x - 10, x1: x + w + 10, y0: y - 30, y1: y + h + 30 };
  }
}
