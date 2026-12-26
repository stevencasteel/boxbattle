import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { PLAYER } from "@/game/tuning";
import { LEDGE_H, slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import type { Side } from "../side";
import { carry, type Thing } from "./thing";

/** The hollow it stands in: from here, this wide, and down as far as that. */
export interface Hollow {
  x: number;
  w: number;
  floor: number;
}

const { half: HALF } = PLAYER;
/** How far under it you have to be before it is you that is in it, and not it that is moving. */
const UNDER = 14;
/** How hard it pushes you up, and the fastest that you can come out of it. */
const PUSH = 2900;
const MOST = 1400;

/**
 * Ink, standing in a hollow of the page. It never hurts anybody. Its skin will hold you, and takes you with it when it rises; and
 * if you come out in the middle of it, it has you out of it again like a cork: the farther down you were, the higher you go.
 * How high it stands is a matter of which side of the page you ask about. What moves it is somebody else's business.
 */
export abstract class Ink implements Thing {
  readonly kind = "ink";
  readonly side = "both" as const;
  readonly behind = true;
  readonly leaves: Leaf[];
  /** How high it stood a while ago, on either side: the paper is still wet as far up as that. */
  wet: Record<Side, number>;
  /** Where the skin of it was last broken, how hard, and how long ago. */
  stir = { x: 0, hard: 0, t: 9 };
  private under = false;
  private rode = false;

  constructor(
    protected readonly g: Game,
    readonly hollow: Hollow,
    front: number,
    back: number
  ) {
    const { x, w } = hollow;
    const skin = (side: Side, y: number): Leaf => ({ ...slab("ink", "here", false, x, y, w, LEDGE_H), side, bare: true });
    this.leaves = [skin("front", front), skin("back", back)];
    this.wet = { front, back };
  }

  level(side: Side): number {
    return this.leaves[side === "front" ? 0 : 1].y;
  }

  skin(x: number, side: Side): number {
    return this.over(x) ? this.level(side) : Infinity;
  }

  update(dt: number): void {
    this.flow(dt);
    for (const side of ["front", "back"] as const) this.wet[side] = Math.min(this.level(side), this.wet[side] + 70 * dt);
    this.stir.t += dt;
    this.hold(dt);
  }

  /** Where it has got to. */
  protected abstract flow(dt: number): void;

  protected stand(front: number, back: number): void {
    const [f, b] = this.leaves;
    carry(f, f.x, front);
    carry(b, b.x, back);
  }

  private hold(dt: number): void {
    const { g } = this;
    const { player: p, inside } = g;
    if (p.dead) return;
    const skin = this.leaves[inside.page.side === "front" ? 0 : 1];
    const riding = p.ground === skin;
    if (riding && !this.rode) this.stir = { x: p.x, hard: 0.5, t: 0 };
    this.rode = riding;
    if (riding && this.roofed(p.x, skin.y - HALF)) p.ground = null;
    const deep = p.y + HALF - skin.y;
    const was = this.under;
    this.under = !riding && deep > UNDER && this.over(p.x) && p.y - HALF < this.hollow.floor;
    if (this.under && !p.dashing) p.buoy(PUSH, MOST, dt);
    if (this.under !== was && Math.abs(p.vy) > 200) this.splash(p.x, skin.y, Math.min(1, Math.abs(p.vy) / 900));
  }

  /** Nobody is ever pressed against anything by it: it goes up past them. */
  private roofed(x: number, y: number): boolean {
    const h = HALF - 2;
    return this.g.arena.slabs.some((s) => s.solid && x + h > s.x && x - h < s.x + s.w && y - h < s.y + s.h && y + h > s.y + 8);
  }

  /** Is that over the hollow, or in it? */
  private over(x: number): boolean {
    const h = this.hollow;
    return x > h.x - 4 && x < h.x + h.w + 4;
  }

  splash(x: number, y: number, hard: number): void {
    const { g } = this;
    this.stir = { x, hard, t: 0 };
    g.fx.burst(x, y, Math.round(4 + 9 * hard), g.backdrop.theme.wall, 520 * hard, -Math.PI / 2, 0.8);
    g.fx.ring(x, y, 14, 40 + 50 * hard, g.backdrop.theme.wall, 9, 0.3);
    audio.inside.ink(x - g.cam.x);
  }

  bounds(): Box {
    const { x, w, floor } = this.hollow;
    return {
      x0: x - 10,
      x1: x + w + 10,
      y0: Math.min(this.level("front"), this.level("back"), this.wet.front, this.wet.back) - 30,
      y1: floor,
    };
  }
}
