import type { Game } from "@/game/game";
import { PLAYER } from "@/game/tuning";
import type { Slab } from "@/game/world/ground";

const HALF = PLAYER.half;

/** A square with a speed, and what stops it: walls, ceilings and whatever there is to stand on. The player is one. */
export class Body {
  x = 500;
  y = 500;
  /** Where it was a tick ago. */
  px = 500;
  py = 500;
  vx = 0;
  vy = 0;
  /** What it is standing on. */
  ground: Slab | null = null;
  /** Against a wall, in the air: -1 on its left, 1 on its right. */
  onWall = 0;
  /** Its head met something this tick. */
  bumped = false;

  constructor(protected readonly g: Game) {}

  /** One tick at the speed it has. `sinking`, it goes down through ledges. */
  protected move(dt: number, sinking: boolean): void {
    // Ride the slab underfoot, wherever it is going.
    if (this.ground) {
      this.ground.loaded = true;
      this.x += this.ground.dx;
      this.y = this.ground.y + this.ground.dip - HALF;
    }
    this.x += this.vx * dt;
    this.meetWalls();
    const [head, feet] = [this.y - HALF, this.y + HALF];
    this.y += this.vy * dt;
    this.meetRoof(head);
    this.ground = this.vy >= 0 ? this.underfoot(feet, sinking) : null;
    if (this.ground) this.y = this.ground.y + this.ground.dip - HALF;
  }

  private meetWalls(): void {
    const { arena, bounds } = this.g;
    this.onWall = 0;
    for (const s of arena.slabs) {
      if (!s.solid || this.y + HALF <= s.y + 6 || this.y - HALF >= s.y + s.h - 2) continue;
      if (this.x + HALF < s.x || this.x - HALF > s.x + s.w) continue;
      if (this.x < s.x + s.w / 2) this.stop(s.x, 1);
      else this.stop(s.x + s.w, -1);
    }
    if (this.x - HALF <= bounds.l) this.stop(bounds.l, -1);
    else if (this.x + HALF >= bounds.r) this.stop(bounds.r, 1);
  }

  /** Up against a wall at `x`, on this side of the square. */
  private stop(x: number, side: -1 | 1): void {
    this.x = x - side * HALF;
    this.vx = side > 0 ? Math.min(0, this.vx) : Math.max(0, this.vx);
    if (!this.ground) this.onWall = side;
  }

  private meetRoof(head: number): void {
    const { arena, bounds } = this.g;
    this.bumped = false;
    let roof = bounds.t;
    if (this.vy < 0) {
      for (const s of arena.slabs) {
        const under = s.y + s.h;
        if (s.solid && this.x + HALF - 2 > s.x && this.x - HALF + 2 < s.x + s.w && head >= under - 4 && this.y - HALF < under)
          roof = Math.max(roof, under);
      }
    }
    if (this.y - HALF >= roof) return;
    // Clipped the corner of something overhead: slip round it rather than stop dead.
    if (roof > bounds.t && this.slipRound()) roof = bounds.t;
    if (this.y - HALF >= roof) return;
    this.y = roof + HALF;
    this.vy = Math.max(0, this.vy);
    this.bumped = true;
  }

  private slipRound(): boolean {
    for (let i = 2; i <= PLAYER.corner; i += 2) {
      for (const d of [-i, i]) {
        if (this.vx * d < 0 || !this.fits(this.x + d)) continue;
        this.x += d;
        return true;
      }
    }
    return false;
  }

  /** Nothing solid where the square would be, at this x. */
  private fits(x: number): boolean {
    const h = HALF - 2;
    return !this.g.arena.slabs.some((s) => s.solid && x + h > s.x && x - h < s.x + s.w && this.y + h > s.y && this.y - h < s.y + s.h);
  }

  /** Nothing to stand on just ahead, that way. */
  protected brink(way: number): boolean {
    const [x, feet] = [this.x + way * 24, this.y + HALF];
    return !this.g.arena.slabs.some((s) => x > s.x && x < s.x + s.w && Math.abs(s.y + s.dip - feet) < 30);
  }

  /** The highest thing its feet have come down on, if they were at `feet` a moment ago. */
  private underfoot(feet: number, sinking: boolean): Slab | null {
    let ground: Slab | null = null;
    for (const s of this.g.arena.slabs) {
      if (!s.solid && (sinking || s.w < 20)) continue;
      if (this.x + HALF - 4 <= s.x || this.x - HALF + 4 >= s.x + s.w) continue;
      const top = s.y + s.dip;
      if (this.y + HALF < top - 0.5 || feet > top + (s.solid ? 26 : 10)) continue;
      if (!ground || top < ground.y) ground = s;
    }
    return ground;
  }
}
