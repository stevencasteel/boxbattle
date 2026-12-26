import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { progress } from "../progress";
import type { Spot } from "../room";
import type { Side } from "../side";
import type { Thing } from "./thing";

/** How close you have to come to one, and how far behind you it trails. */
const NEAR = 30;
const BEHIND = 46;

/**
 * A corner that somebody cut off something, and dropped. There are two in every face, a little off the way through. It comes
 * along behind you, and it is yours once you have stood somewhere with it; fall before then and it is back where it was.
 * What it is for is his business: things/net.ts.
 */
export class Offcut implements Thing {
  readonly kind = "offcut";
  readonly side = "both" as const;
  x: number;
  y: number;
  px: number;
  py: number;
  a = 0;
  /** Coming along with you. */
  with = false;
  /** Yours for good: seconds since then, for it to fold itself up small in. */
  kept = 0;
  /** You had this one already. There is only the place where it was. */
  readonly had: boolean;
  private t = 0;

  constructor(
    private readonly g: Game,
    readonly id: string,
    readonly from: Spot
  ) {
    [this.x, this.y] = [this.px, this.py] = [from.x, from.y];
    this.had = progress.now.cuts.includes(id);
  }

  update(dt: number): void {
    [this.px, this.py] = [this.x, this.y];
    this.t += dt;
    this.a = Math.sin(this.t * 1.7) * 0.22;
    if (this.had) return;
    if (this.kept) {
      this.kept += dt;
      return;
    }
    const { player: p } = this.g;
    if (!this.with) {
      this.y = this.from.y + Math.sin(this.t * 2.3) * 5;
      return;
    }
    const k = 1 - Math.exp(-9 * dt);
    const [dx, dy] = [p.x - this.x, p.y - 12 - this.y];
    const d = Math.hypot(dx, dy) || 1;
    const go = Math.max(0, d - BEHIND) * k;
    this.x += (dx / d) * go;
    this.y += (dy / d) * go;
    this.a += Math.max(-0.7, Math.min(0.7, dx * 0.01));
  }

  /** It never hurts anybody. This is only where it finds out that you are here. */
  touch(b: Box, _: Side): null {
    if (this.had || this.with || !inBox(this.x, this.y, NEAR, b)) return null;
    this.with = true;
    audio.inside.thread(this.x - this.g.cam.x);
    this.g.fx.ring(this.x, this.y, 8, 60, this.g.backdrop.theme.text, 5, 0.3);
    return null;
  }

  /** You are standing somewhere that you would be put back to. */
  keep(): void {
    if (!this.with || this.kept) return;
    this.kept = 0.001;
    progress.now.cuts.push(this.id);
    progress.write();
    audio.story.pop();
    this.g.player.pose.cheer();
    for (let i = 0; i < 4; i++) this.g.fx.scrap(this.x, this.y, Math.random() * 7, 320, 12, this.g.backdrop.theme.text);
  }

  rewind(): void {
    if (!this.with || this.kept) return;
    this.with = false;
    [this.x, this.y] = [this.px, this.py] = [this.from.x, this.from.y];
  }

  bounds(): Box {
    return { x0: this.x - 40, x1: this.x + 40, y0: this.y - 40, y1: this.y + 40 };
  }
}
