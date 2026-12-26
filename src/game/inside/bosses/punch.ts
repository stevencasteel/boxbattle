import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { BONE } from "@/game/palette";
import { L, LANE_W, LANES, R, laneMid, laneX } from "@/game/tuning";
import { slab } from "@/game/world/ground";
import type { Leaf } from "../room";
import { on, other, type Side } from "../side";
import { Boss, FIGURE } from "./boss";
import { drop, glide, leap, over, smooth } from "./moves";
import type { Part } from "./parts";
import type { PunchPose } from "./poses";

/** Where the floor is, how thick, and how high the middle of him is when he stands on it. */
const FLOOR_Y = 880;
const THICK = 46;
const STANDS = FLOOR_Y - 92;
/** Seconds a hole stays a hole. */
const MENDS = 7;
const SIDES = ["front", "back"] as const;

const laneOf = (x: number): number => Math.max(0, Math.min(LANES - 1, Math.floor((x - L) / LANE_W)));

/** One piece of the floor. There is one of these in front and one behind, all the way along. */
interface Tile {
  leaf: Leaf;
  lane: number;
  side: Side;
  /** Seconds until it is mended, or 0. */
  gone: number;
}

/**
 * PUNCH. He bites holes in whatever you are standing on, on the side you are standing on, and he would like you to stay where you
 * are for it. Go through and the floor is still whole; and then he comes after you.
 */
export class Punch extends Boss<PunchPose> {
  readonly id = "punch";
  readonly name = "PUNCH";
  readonly bars = 3;
  readonly each = 22;
  readonly pose: PunchPose = { ...FIGURE, jaw: 0, fed: 0 };
  private tiles: Tile[] = [];
  /** The tooth is out, and coming at you. */
  private biting = false;
  /** He is coming along the floor, and not down on to it. */
  private along = false;
  private jawTo = 0;
  /** What he did last, so that he doesn't do it again. */
  private last = "";

  private get side(): Side {
    return this.pose.side === "back" ? "back" : "front";
  }

  body(side: Side): Part[] {
    const { x, y } = this;
    if (!on(this.pose.side, side)) return [];
    return [{ x, y, r: 78 }];
  }

  edges(side: Side): Part[] {
    if (!this.biting || side !== this.side) return [];
    const { x, y, pose } = this;
    // Below him if he is coming down, and in front of him if he is coming along.
    return this.along ? [{ x: x + pose.face * 58, y: y + 2, r: 46 }] : [{ x, y: y + 52, r: 46 }];
  }

  protected settle(): void {
    const { page } = this.g.inside;
    page.leaves = page.leaves.filter((s) => s.id !== "tile");
    this.tiles = SIDES.flatMap((side) =>
      Array.from({ length: LANES }, (_, lane) => ({
        lane,
        side,
        gone: 0,
        leaf: { ...slab("tile", "here", true, laneX(lane), FLOOR_Y, LANE_W, THICK), side },
      }))
    );
    page.leaves.push(...this.tiles.map((t) => t.leaf));
    page.refresh();
    [this.x, this.y] = [740, STANDS];
    Object.assign(this.pose, { side: "front", jaw: 0, fed: 0, face: -1 });
    this.biting = this.along = false;
    this.jawTo = 0;
    this.last = "";
  }

  *enter(): Script {
    this.y = -160;
    this.jawTo = 1;
    yield* drop(this, STANDS, 0.6);
    this.thud(1);
    this.jawTo = 0;
    yield* wait(0.6);
    // Is that for him?
    this.squash(1.12, 0.86);
    this.jawTo = 0.5;
    yield* wait(0.3);
    this.jawTo = 0;
    this.clack();
  }

  protected *mind(): Script {
    yield* this.rest(0.5);
    for (;;) {
      if (this.side !== this.g.inside.page.side) yield* this.follow();
      const ways = [this.chomp, this.charge, ...(this.stage ? [this.three] : []), ...(this.stage > 1 ? [this.right] : [])];
      const open = ways.filter((w) => w.name !== this.last);
      const next = open[Math.floor(this.dice.roll() * open.length)];
      this.last = next.name;
      yield* next.call(this);
      yield* this.rest(0.55);
    }
  }

  /** After you, by jumping up and coming down through the page. */
  private *follow(): Script {
    this.squash(1.2, 0.76);
    yield* this.rest(0.42);
    this.squash(0.84, 1.2);
    const x = this.x;
    yield* leap(this, x + (500 - x) * 0.2, STANDS, 0.5, 150);
    this.pose.side = other(this.side);
    audio.inside.through(this.side === "back");
    this.thud(0.5);
    yield* this.rest(0.25);
  }

  /** Up over where you are, and down on it. */
  private *chomp(): Script {
    yield* this.bite(laneOf(this.g.player.x), 0.62, false);
    yield* this.stuck(1.15);
  }

  /** The same again, and again, each time where you have got to. */
  private *three(): Script {
    for (let i = 0; i < 3; i++) yield* this.bite(laneOf(this.g.player.x), 0.5, false);
    yield* this.stuck(1.5);
  }

  /** Right through, both sides at once. There is nowhere on the other side to go this time, so be somewhere else. */
  private *right(): Script {
    const lane = laneOf(this.g.player.x);
    yield* this.bite(lane, 0.85, true);
    yield* this.stuck(1.7);
  }

  private *bite(lane: number, s: number, through: boolean): Script {
    const x = laneMid(lane);
    this.pose.face = Math.sign(x - this.x) || this.pose.face;
    this.squash(1.24, 0.72);
    this.jawTo = 0.25;
    yield* this.rest(0.22);
    this.squash(0.8, 1.26);
    this.jawTo = 1;
    audio.player.jump(true);
    const { pose } = this;
    yield* leap(this, x, 470, 0.4 / this.tempo, 90);
    const where = { kind: "box", x: laneX(lane) - 6, y: 540, w: LANE_W + 12, h: FLOOR_Y - 540 } as const;
    audio.inside.punchChomp(x, s / this.tempo);
    // Mouth down.
    yield* this.warn([where], s, through ? "both" : this.side, (u) => {
      this.y = 470 - 26 * Math.sin((u * Math.PI) / 2);
      pose.tilt = pose.face * 0.62 * smooth(u);
    });
    this.squash(0.78, 1.3);
    this.biting = true;
    yield* drop(this, STANDS + 22, 0.17);
    this.biting = false;
    pose.tilt = 0;
    this.thud(1);
    this.jawTo = 0;
    this.clack();
    this.pose.fed = Math.min(1, this.pose.fed + 0.12);
    for (const side of through ? SIDES : [this.side]) this.hole(lane, side);
  }

  /** Along the floor with his mouth open. Over him, or round behind the page. */
  private *charge(): Script {
    const { player: p } = this.g;
    const way = p.x > this.x ? 1 : -1;
    this.pose.face = way;
    this.jawTo = 1;
    const end = way > 0 ? R - 86 : L + 86;
    const from = this.x;
    audio.inside.punchChomp(from, 0.85 / this.tempo);
    // Back on his heel first, the way anybody sets off.
    yield* over(0.25 / this.tempo, (u) => (this.pose.tilt = -way * 0.22 * smooth(u)));
    yield* this.warn(
      [
        {
          kind: "way",
          pts: [
            [from + way * 60, STANDS + 20],
            [end + way * 60, STANDS + 20],
          ],
          w: 130,
        },
      ],
      0.6,
      this.side,
      (u) => {
        this.x = from - way * 40 * Math.sin((u * Math.PI) / 2);
        // Stamping, quicker and quicker.
        this.y = STANDS - Math.abs(Math.sin(u * u * 14)) * 9;
      }
    );
    this.y = STANDS;
    this.pose.tilt = way * 0.3;
    this.squash(1.3, 0.8);
    this.biting = this.along = true;
    const far = Math.abs(end - this.x);
    const x0 = this.x;
    yield* over(Math.max(0.12, far / 980), (u) => {
      this.x = x0 + (end - x0) * u;
      this.y = STANDS - Math.abs(Math.sin((u * far) / 52)) * 14;
    });
    this.y = STANDS;
    this.biting = this.along = false;
    this.jawTo = 0;
    this.pose.tilt = way * 0.1;
    this.squash(0.66, 1.28);
    this.g.fx.shake(10, way, 0);
    this.clack();
    yield* this.stuck(1.3);
    this.pose.tilt = 0;
    yield* glide(this, this.x - way * 60, STANDS, 0.3);
  }

  /** His teeth are in something. It is a moment before he has them out again, and that moment is yours. */
  private *stuck(s: number): Script {
    this.pose.open = 0.5;
    for (let i = 0; i < 3; i++) {
      yield* this.rest(s / 3);
      this.squash(1.08, 0.9);
    }
    this.pose.open = 1;
    if (this.y !== STANDS) yield* leap(this, this.x, STANDS, 0.18, 26);
  }

  protected *sag(s: number): Script {
    this.biting = this.along = false;
    this.jawTo = 0.7;
    this.pose.open = 0.25;
    this.pose.side = "both";
    // Everything he has eaten.
    for (let i = 0; i < 16; i++) this.g.fx.scrap(this.x, this.y - 20, -Math.PI / 2 + (Math.random() - 0.5) * 1.9, 760, 20, BONE);
    this.pose.fed = 0;
    for (const t of this.tiles) t.gone = Math.min(t.gone, 0.3);
    yield* leap(this, Math.max(200, Math.min(800, this.x)), STANDS, 0.3, 80);
    this.pose.tilt = -0.18 * this.pose.face;
    yield* wait(s);
    this.pose.tilt = 0;
    this.pose.open = 1;
    this.jawTo = 0;
    this.pose.side = this.g.inside.page.side;
  }

  protected hold(dt: number): void {
    const { pose, g } = this;
    pose.jaw += (this.jawTo - pose.jaw) * (1 - Math.exp(-(this.jawTo ? 14 : 40) * dt));
    let mended = false;
    for (const t of this.tiles) {
      if (!t.gone) continue;
      t.gone = Math.max(0, t.gone - dt);
      if (t.gone) continue;
      mended = true;
      t.leaf.dipV = -160;
    }
    if (mended) this.lay();
    if (!this.biting && !pose.wind && !this.reeling) pose.face = Math.sign(g.player.x - this.x) || pose.face;
  }

  /** Whatever of the floor is there. */
  private lay(): void {
    const { page } = this.g.inside;
    page.leaves = [...page.leaves.filter((s) => s.id !== "tile"), ...this.tiles.filter((t) => !t.gone).map((t) => t.leaf)];
    page.refresh();
  }

  private hole(lane: number, side: Side): void {
    const t = this.tiles.find((q) => q.lane === lane && q.side === side)!;
    if (!t.gone && side === this.g.inside.page.side)
      for (let i = 0; i < 5; i++)
        this.g.fx.scrap(laneMid(lane), FLOOR_Y + 10, -Math.PI / 2 + (Math.random() - 0.5) * 1.4, 620, 26, this.g.backdrop.theme.slab);
    t.gone = MENDS;
    this.lay();
  }

  private thud(hard: number): void {
    const { g } = this;
    this.squash(1 + 0.4 * hard, 1 - 0.34 * hard);
    g.fx.shake(12 * hard, 0, 1);
    for (const d of [-1, 1]) g.dust(this.x + d * 60, FLOOR_Y, Math.round(6 * hard));
    g.wind.push(this.x, FLOOR_Y - 20, 0, -400 * hard, 260);
    audio.inside.land(this.x, hard);
  }

  private clack(): void {
    audio.player.strike("steel", this.x);
  }
}
