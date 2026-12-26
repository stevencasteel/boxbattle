import type { Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "./game";
import { SIZE } from "./tuning";

/** What the window is looking at. It follows along the road and nowhere else. It never zooms, and it never turns. */
export class Camera {
  /** The top left corner of what can be seen, now and a tick ago. */
  x = 0;
  y = 0;
  px = 0;
  py = 0;
  /** How much of the road has been folded away behind us, so that the scenery doesn't notice when we arrive. */
  readonly gone = { x: 0, y: 0 };
  /** How high the last thing was that they stood on or bounced off. */
  foot = 0;

  constructor(private readonly g: Game) {}

  clear(): void {
    this.x = this.y = this.px = this.py = this.gone.x = this.gone.y = 0;
  }

  /** Is any of this near enough to the window to matter? */
  sees(b: Box): boolean {
    const { x, y } = this;
    return b.x1 > x - 200 && b.x0 < x + SIZE + 200 && b.y1 > y - 200 && b.y0 < y + SIZE + 200;
  }

  /** Where the window goes on the road, for somebody at `q` who last touched something at `foot`. */
  aim(q: { x: number; y: number }, foot = q.y): { x: number; y: number } {
    const { leg, plan } = this.g.road!;
    const { dx, dy, long } = plan;
    let [x, y] = [0, 0];
    if (dx) x = dx > 0 ? Math.max(0, Math.min(long, q.x - 360)) : Math.min(0, Math.max(-long, q.x - 600));
    // Setting off up, a little higher, or the first ledge and the last bell before it are only half in.
    if (dy < 0) y = Math.min(leg ? 0 : -40, Math.max(-long, Math.max(q.y - 760, Math.min(q.y - 260, foot - 690))));
    // Down is the same, the other way up: it goes down with them, and a bounce off a floor doesn't bring it back.
    if (dy > 0) y = Math.max(0, Math.min(long, Math.max(q.y - 300, Math.min(foot - 300, q.y - 130))));
    return { x, y };
  }

  update(): void {
    const { player: p, road } = this.g;
    this.px = this.x;
    this.py = this.y;
    let to = { x: 0, y: 0 };
    const { inside } = this.g;
    if (inside.on) {
      if (p.ground) this.foot = p.y;
      to = inside.aim();
    } else if (road) {
      // Hold on the last thing they stood on or bounced off, not on them: a window that bobs is a window you
      // can't aim through. It only follows the body itself when that is about to leave.
      if (p.ground) this.foot = p.y;
      else if (p.string) this.foot = p.string.mid.y;
      to = this.aim(p, this.foot);
    }
    const k = 1 - Math.exp(-(road || inside.on ? 7 : 4.5) * DT);
    this.x += (to.x - this.x) * k;
    this.y += (to.y - this.y) * k;
  }

  /** Look where they are going to be, before they can. */
  jump(): void {
    for (let i = 0; i < 90; i++) this.update();
    this.px = this.x;
    this.py = this.y;
  }

  /** The world has moved over, and the scenery is not to notice. */
  shift(dx: number, dy: number): void {
    this.x += dx;
    this.px += dx;
    this.y += dy;
    this.py += dy;
    this.gone.x -= dx;
    this.gone.y -= dy;
  }
}
