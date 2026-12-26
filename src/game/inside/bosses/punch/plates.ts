import type { Game } from "@/game/game";
import { L, LANE_W, LANES, PLAYER, laneMid, laneX } from "@/game/tuning";
import { slab } from "@/game/world/ground";
import type { Brad } from "../../brads";
import type { Leaf } from "../../room";
import type { Side } from "../../side";
import { carry } from "../../things/thing";
import { FLOOR_Y, MENDS, SIDES, THICK } from "./measure";

export const laneOf = (x: number): number => Math.max(0, Math.min(LANES - 1, Math.floor((x - L) / LANE_W)));

/** One piece of the floor. There is one of these in front and one behind, all the way along. */
interface Tile {
  leaf: Leaf;
  lane: number;
  side: Side;
  /** Seconds until it is mended, or 0. */
  gone: number;
}

/** What he has in front of him: a floor, on both sides of the page, and two brads. All of it comes back, but not at once. */
export class Plates {
  private tiles: Tile[] = [];
  private eaten: { brad: Brad; gone: number }[] = [];

  constructor(private readonly g: Game) {}

  /** A whole floor. */
  set(): void {
    const { page } = this.g.inside;
    this.eaten = [];
    this.tiles = SIDES.flatMap((side) =>
      Array.from({ length: LANES }, (_, lane) => ({
        lane,
        side,
        gone: 0,
        leaf: { ...slab("tile", "here", true, laneX(lane), FLOOR_Y, LANE_W, THICK), side },
      }))
    );
    page.leaves = page.leaves.filter((s) => s.id !== "tile");
    this.lay();
  }

  update(dt: number): void {
    let mended = false;
    for (const t of this.tiles) {
      if (!t.gone) continue;
      t.gone = Math.max(0, t.gone - dt);
      if (t.gone) continue;
      mended = true;
      t.leaf.dipV = -160;
    }
    if (mended) this.back();
    for (const e of this.eaten) {
      e.gone -= dt;
      if (e.gone > 0) continue;
      const { page } = this.g.inside;
      page.brads = [...page.brads, e.brad];
      e.brad.vy = -260;
    }
    this.eaten = this.eaten.filter((e) => e.gone > 0);
  }

  /** Whatever of the floor is there. */
  private lay(): void {
    const { page } = this.g.inside;
    page.leaves = [...page.leaves.filter((s) => s.id !== "tile"), ...this.tiles.filter((t) => !t.gone).map((t) => t.leaf)];
    page.refresh();
  }

  /** Some of it is back; and if that is where you are, it comes up under you. */
  private back(): void {
    this.lay();
    const { player: p, inside } = this.g;
    const h = PLAYER.half;
    const under = (t: Tile) =>
      t.side === inside.page.side && !t.gone && p.x + h > t.leaf.x && p.x - h < t.leaf.x + LANE_W && p.y + h > FLOOR_Y + 6;
    if (p.dead || p.y - h > FLOOR_Y + THICK || !this.tiles.some(under)) return;
    p.y = FLOOR_Y - h;
    p.vy = Math.min(p.vy, 0);
    p.ground = null;
  }

  /** One piece of it, gone; and the disc of it that he missed, going up in the air. */
  bite(lane: number, side: Side, s = MENDS): void {
    const { g } = this;
    const t = this.tiles.find((q) => q.lane === lane && q.side === side);
    if (!t) return;
    if (!t.gone && side === g.inside.page.side)
      for (let i = 0; i < 5; i++)
        g.fx.scrap(laneMid(lane), FLOOR_Y + 10, -Math.PI / 2 + (Math.random() - 0.5) * 1.4, 620, 26, g.backdrop.theme.slab);
    t.gone = s;
    this.lay();
  }

  /**
   * All of one side of it but the two pieces at his end, pulled along towards there by this much more, and into his mouth at `x`. Whoever
   * is standing on it goes too. `way` is which way it is going.
   */
  draw(side: Side, way: number, x: number, by: number): void {
    let went = false;
    for (const t of this.tiles) {
      if (t.side !== side || t.gone) continue;
      const { leaf } = t;
      if (this.kept(t.lane, way)) {
        // It stays where it is, and what is on it doesn't: all of that goes over the top of it, and in.
        leaf.dx = way * by;
        continue;
      }
      const from = leaf.x;
      carry(leaf, leaf.x + way * by, leaf.y);
      const over = way > 0 ? leaf.x + LANE_W - x : x - leaf.x;
      if (over < LANE_W * 0.7) continue;
      leaf.x = leaf.tx = from;
      this.bite(t.lane, side, 2.4 + 0.22 * Math.abs(laneX(t.lane) + LANE_W / 2 - x) * 0.01);
      went = true;
    }
    if (went) this.home();
  }

  /** The two at the end that he is standing on. */
  private kept(lane: number, way: number): boolean {
    return way > 0 ? lane > LANES - 3 : lane < 2;
  }

  /** What has been eaten will come back where it belongs, and not where it went. */
  private home(): void {
    for (const t of this.tiles) if (t.gone) t.leaf.x = t.leaf.tx = laneX(t.lane);
  }

  /** Any that is still on its way when he stops. */
  still(): void {
    for (const t of this.tiles) t.leaf.x = t.leaf.tx = laneX(t.lane);
  }

  /** Any brad within this of there. */
  pick(x: number, y: number, r: number): void {
    const { page } = this.g.inside;
    const near = page.brads.filter((b) => Math.hypot(b.x - x, b.y - y) < r);
    page.brads = page.brads.filter((b) => !near.includes(b));
    this.eaten.push(...near.map((brad) => ({ brad, gone: MENDS })));
  }

  /** He has given it back: all of it; or, at once, only this piece. */
  mend(lane?: number, side?: Side): void {
    for (const t of this.tiles) {
      if (lane === undefined) t.gone = Math.min(t.gone, 0.3);
      else if (t.lane === lane && t.side === side && t.gone) {
        t.gone = 0;
        t.leaf.dipV = -160;
        this.back();
      }
    }
  }
}
