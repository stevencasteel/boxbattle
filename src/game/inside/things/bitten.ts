import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import { BONE } from "@/game/palette";
import type { Game } from "@/game/game";
import { slab } from "@/game/world/ground";
import type { PunchPose } from "../bosses/poses";
import type { Leaf } from "../room";
import type { Side } from "../side";
import { guest, settle } from "./guest";
import type { Thing } from "./thing";

/**
 * Two walls, and no way through either of them. Then somebody comes along who is hungry, and has a mouthful out of the front of one
 * and the back of the other. He hasn't seen you. He goes off with it, and there are the holes.
 */
export interface BittenPlan {
  /** The left of each, and how wide; the top of them, and how high. */
  walls: readonly [number, number];
  w: number;
  y: number;
  h: number;
  /** Where the hole goes in each of them, down from the top of it, and how high that is. */
  holes: readonly [number, number];
  high: number;
  /** He comes when you are past here; or he has been already. */
  past: number;
  done?: boolean;
}

/** Seconds: over to it, a good look, and a bite; and the next is the same. */
const COMES = 0.5;
const LOOKS = 0.55;
const CHEWS = 0.6;
const EACH = COMES + LOOKS + CHEWS;

export class Bitten implements Thing {
  readonly kind = "bitten";
  readonly side = "both" as const;
  readonly leaves: Leaf[];
  readonly him: PunchPose = guest();
  /** Seconds since you came, or less than nothing; and how many he has had. */
  t = -1;
  had = 0;
  /** The pieces that he dropped: how far they have got. */
  fell = [0, 0];
  private kept = false;

  constructor(
    private readonly g: Game,
    readonly plan: BittenPlan
  ) {
    const { walls, w, y, h, holes, high } = plan;
    const piece = (x: number, a: number, b: number, side: Leaf["side"], id: string): Leaf => ({
      ...slab(id, "here", true, x, a, w, b - a),
      side,
    });
    this.leaves = walls.flatMap((x, i) => {
      const [a, b] = [y + holes[i], y + holes[i] + high];
      return [
        piece(x, y, a, "both", "bitten"),
        piece(x, b, y + h, "both", "bitten"),
        piece(x, a, b, "front", "bitten"),
        piece(x, a, b, "back", "bitten"),
      ].filter((s) => s.h > 1);
    });
    if (plan.done) this.finish();
  }

  /** The one that he takes out of each: the front of the first, and the back of the second. */
  private mouthful(i: number): Leaf | undefined {
    return this.leaves.find(
      (s) => s.x === this.plan.walls[i] && s.side === (i ? "back" : "front") && s.y === this.plan.y + this.plan.holes[i]
    );
  }

  private finish(): void {
    for (const i of [0, 1]) this.take(i);
    this.t = 99;
  }

  private take(i: number): void {
    const s = this.mouthful(i);
    this.had = i + 1;
    if (!s) return;
    // Out of the way of everything, and it can be put back.
    s.y -= 9000;
    s.ty = s.y;
  }

  update(dt: number): void {
    const { plan, g, him } = this;
    if (this.t < 0) {
      const { player: p } = g;
      him.gone = 1;
      if (p.dead || p.x < plan.past || p.y < plan.y - 60 || p.y > plan.y + plan.h) return;
      this.t = 0;
    }
    him.gone = 0;
    const was = this.t;
    this.t += dt;
    const { t } = this;
    const i = t < EACH ? 0 : 1;
    const floor = plan.y + plan.h;
    const at = (k: number) => plan.walls[k] + plan.w + 66;
    if (t > EACH * 2) {
      // Off, with his mouth full.
      const u = t - EACH * 2;
      him.face = 1;
      him.side = "back";
      settle(him, dt, 0.18);
      him.x = at(1) + u * 430;
      him.y = floor - 92 - Math.abs(Math.sin(u * 8)) * 60;
      return;
    }
    const u = t - i * EACH;
    him.face = -1;
    him.side = i ? "back" : "front";
    const reach = floor - 92;
    if (u < COMES) {
      const k = u / COMES;
      const from = i ? at(0) : at(1) + 620;
      him.x = from + (at(i) - from) * k;
      him.y = reach - Math.sin((i ? k : (k * 2) % 1) * Math.PI) * 90;
      settle(him, dt);
      return;
    }
    const bite = COMES + LOOKS;
    if (u < bite) {
      const k = (u - COMES) / LOOKS;
      settle(him, dt, 1.25, 0, -0.1);
      him.x = at(i) + 26 * k;
      him.y = reach + Math.sin(k * 40) * 1.5;
      him.wind = k;
      return;
    }
    him.wind = 0;
    settle(him, dt, 0.22);
    him.x = at(i) - 40 * Math.exp(-(u - bite) * 7);
    if (was - i * EACH >= bite || this.had > i) return;
    this.take(i);
    him.jaw = 0;
    [him.sx, him.sy] = [1.25, 0.8];
    him.fed = Math.min(1, him.fed + 0.25);
    const [x, y] = [plan.walls[i] + plan.w / 2, plan.y + plan.holes[i] + plan.high / 2];
    g.fx.shake(9, -1, 0);
    audio.inside.land(x - g.cam.x, 0.8);
    for (let k = 0; k < 9; k++) g.fx.scrap(x, y, Math.PI + (k - 4) * 0.3, 420, 15, k % 3 ? g.backdrop.theme.slab : BONE);
  }

  get stage(): string {
    return `${this.had}${this.t >= 0 && this.t < 9 ? Math.floor(this.t * 2) : ""}`;
  }

  /** Waiting for him is getting somewhere, for the bots. */
  get left(): number {
    return this.t < 0 ? 400 : Math.max(0, EACH * 2 - this.t) * 100;
  }

  keep(): void {
    this.kept = this.t > EACH * 2;
  }

  rewind(): void {
    if (this.kept || this.plan.done) return;
    this.t = -1;
    this.had = 0;
    for (const s of this.leaves)
      if (s.y < -2000) {
        s.y += 9000;
        s.ty = s.y;
      }
  }

  bounds(): Box {
    const { walls, w, y, h } = this.plan;
    return { x0: walls[0] - 60, x1: walls[1] + w + 1200, y0: y - 60, y1: y + h };
  }

  /** Is there a hole there yet, on that side? For drawing it round. */
  open(i: number, side: Side): boolean {
    return this.had > i && side === (i ? "back" : "front");
  }
}
