import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Thing } from "./thing";

/** The small red square, when he is only sitting on something and going wherever it goes. Drawn the same as he always is. */
export class Rider implements Thing {
  readonly kind = "friend";
  readonly side = "both" as const;
  px: number;
  py: number;
  sq = 1;
  sqV = 0;
  open = 1;
  lookX = 0;
  lookY = 0;
  private blink = 2;

  constructor(
    private readonly g: Game,
    public x: number,
    public y: number
  ) {
    [this.px, this.py] = [x, y];
  }

  update(dt: number): void {
    [this.px, this.py] = [this.x, this.y];
    this.sqV += ((1 - this.sq) * 300 - this.sqV * 13) * dt;
    this.sq = Math.max(0.4, this.sq + this.sqV * dt);
    this.blink -= dt;
    if (this.blink < -0.11) this.blink = 1.8 + Math.random() * 3;
    this.open += ((this.blink < 0 ? 0.1 : 1) - this.open) * Math.min(1, 26 * dt);
    const { player: p } = this.g;
    const d = Math.hypot(p.x - this.x, p.y - this.y) || 1;
    this.lookX += ((p.x - this.x) / d - this.lookX) * 10 * dt;
    this.lookY += ((p.y - this.y) / d - this.lookY) * 10 * dt;
  }

  bounds(): Box {
    return { x0: this.x - 40, x1: this.x + 40, y0: this.y - 60, y1: this.y + 40 };
  }
}
