import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { over, smooth } from "../bosses/moves";
import type { FaceId } from "../faces";
import type { Thing } from "./thing";

/** The face of somebody you have beaten: a square of whatever they were made of, which is what you are going to wear. */
export class Prize implements Thing {
  readonly kind = "prize";
  readonly side = "both" as const;
  px: number;
  py: number;
  a = 0.3;
  /** Which side of it can be seen, as an angle. */
  turn = 0;
  /** It is on you. */
  on = false;

  constructor(
    private readonly g: Game,
    readonly face: FaceId,
    public x: number,
    public y: number
  ) {
    this.x = Math.max(110, Math.min(890, x));
    this.y = Math.max(200, Math.min(800, y));
    [this.px, this.py] = [this.x, this.y];
  }

  /** Up off the floor, over and over; and then flat on to you. */
  *come(): Script {
    const { g } = this;
    const { player: p } = g;
    const [x0, y0] = [this.x, this.y];
    const up = Math.min(330, y0 - 120);
    audio.paper.unfold(3, x0);
    yield* over(0.75, (u) => {
      const k = 1 - (1 - u) ** 3;
      this.y = y0 + (up - y0) * k;
      this.x = x0 + (500 - x0) * 0.35 * k;
      this.turn = (1 - k) * 11;
      this.a = Math.sin(u * 5) * 0.25;
    });
    g.gaze = this;
    yield* wait(0.35);
    const [x1, y1] = [this.x, this.y];
    yield* over(0.42, (u) => {
      const k = smooth(u) * u;
      this.x = x1 + (p.x - x1) * k;
      this.y = y1 + (p.y - y1) * k;
      this.a = 0.25 * (1 - k);
    });
    g.gaze = null;
    this.on = true;
    const { theme } = g.backdrop;
    audio.inside.land(p.x, 0.5);
    audio.paper.stitch(p.x);
    g.clock.freeze(0.09);
    g.fx.shake(5, 0, 1);
    g.fx.ring(p.x, p.y, 20, 150, theme.player, 8, 0.4);
    p.pose.squash(1.35, 0.7);
    p.pose.cheer();
  }

  update(): void {
    [this.px, this.py] = [this.x, this.y];
  }

  bounds(): Box {
    return { x0: this.x - 60, x1: this.x + 60, y0: this.y - 60, y1: this.y + 60 };
  }
}
