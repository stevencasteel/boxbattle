import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { progress } from "../progress";
import { on, other, type Side } from "../side";
import { Fold } from "../things/fold";
import { Boss } from "./boss";
import { DOWN, Glove, REACH } from "./hand/glove";
import { over, smooth } from "./moves";
import type { Part } from "./parts";
import type { HandPose, HandsPose } from "./poses";

/** Where the floor is, and where the middle of a palm is when its fingers have come down to it. */
const FLOOR_Y = 880;
const LOW = FLOOR_Y - REACH;
/** How wide what is coming down will be. */
const WIDE = 262;
/** Smoothing the page: how high that reaches, and how far off the window it sets out from. */
const SWEEP = { y: 758, h: 250, off: 380 } as const;
const QUARTER = Math.PI / 2;

/**
 * THE HAND. It made all of this, and now it is putting it away. It isn't angry. It presses on the page, smooths it, puts a
 * finger through it and folds it in half, and you happen to be on it. After a while there are two of them.
 */
export class Hand extends Boss<HandsPose> {
  readonly id = "hand";
  readonly name = "THE HAND";
  readonly bars = 4;
  readonly each = 15;
  private one = new Glove(1, 500, -400);
  private two = new Glove(-1, 500, -400);
  private fold = new Fold();
  private last = "";
  readonly pose: HandsPose = Object.assign(this.one.pose, { two: null as HandPose | null });
  body(side: Side): Part[] {
    return [this.one, this.two].filter((h) => on(h.side, side)).flatMap((h) => h.body());
  }

  edges(side: Side): Part[] {
    return [this.one, this.two].filter((h) => on(h.side, side)).flatMap((h) => h.edges());
  }

  protected settle(): void {
    const { page } = this.g.inside;
    this.fold = new Fold();
    page.things = [...page.things.filter((t) => t.kind !== "fold"), this.fold];
    for (const [h, x] of [
      [this.one, 500],
      [this.two, 760],
    ] as const) {
      Object.assign(h, { x, y: 250, grip: "open", sharp: false, lift: 1, liftTo: 1, home: { x: 500, y: 250 }, here: true });
      Object.assign(h.pose, { tilt: DOWN, side: "front", gone: 0, hurt: 0, wind: 0, palm: 0, sharp: 0 });
    }
    this.two.here = false;
    this.pose.two = null;
    this.last = "";
    this.follow();
  }

  /** It comes in from above, sees that there is something on the page, and tells you off. */
  *enter(): Script {
    const h = this.one;
    h.y = -420;
    h.grip = "limp";
    this.follow();
    yield* h.to(500, 330, DOWN, 1.3);
    h.grip = "open";
    yield* wait(0.55);
    h.grip = "point";
    yield* wait(0.3);
    for (let i = 0; i < 3; i++) {
      yield* h.to(500, 330, DOWN + 0.26, 0.13);
      audio.inside.knock(h.x);
      yield* h.to(500, 330, DOWN - 0.2, 0.13);
    }
    h.grip = "open";
    yield* h.to(500, 250, DOWN, 0.4);
  }

  protected *mind(): Script {
    yield* this.rest(0.4);
    for (;;) {
      if (this.stage > 1 && !this.two.here) yield* this.join();
      const s = this.stage;
      const ways = [
        this.slap,
        this.smooth,
        ...(s ? [this.poke, this.turnover] : []),
        ...(s > 1 ? [this.clap] : []),
        ...(s > 2 ? [this.both] : []),
      ];
      const open = ways.filter((w) => w.name !== this.last);
      const next = open[Math.floor(this.dice.roll() * open.length)];
      this.last = next.name;
      yield* next.call(this);
      yield* this.rest(0.45);
    }
  }

  // --- what it does -------------------------------------------------------------------------------------------------

  /** Flat down on you, on your side. */
  private *slap(h = this.one, dwell = 1.4): Script {
    const { player: p, inside } = this.g;
    const x = () => Math.max(150, Math.min(850, p.x));
    h.on(inside.page.side);
    h.grip = "flat";
    h.liftTo = 1;
    yield* h.to(x(), LOW - 60, DOWN, 0.42 / this.tempo);
    const at = x();
    audio.inside.handSlap(at, 0.62 / this.tempo);
    const from = h.x;
    yield* this.warn(
      [
        {
          kind: "way",
          pts: [
            [at, LOW - 120],
            [at, FLOOR_Y],
          ],
          w: WIDE,
        },
      ],
      0.62,
      h.side,
      (u) => {
        h.x = from + (at - from) * smooth(Math.min(1, u * 2));
        h.lift = h.liftTo = 1 + 0.35 * smooth(u);
        h.pose.wind = u;
      }
    );
    h.pose.wind = 0;
    yield* this.down(h, at, LOW);
    yield* this.lies(h, dwell);
  }

  /** On to the page with it. For as long as that takes, and a moment more, it hurts. */
  private *down(h: Glove, x: number, y: number): Script {
    const { g } = this;
    const y0 = h.y;
    h.liftTo = 0;
    yield* over(0.09, (u) => {
      h.x = x;
      h.y = y0 + (y - y0) * u;
      h.lift = (1 - u) * 1.3;
    });
    h.lift = 0;
    h.sharp = true;
    Object.assign(h.pose, { sx: 1.12, sy: 0.92 });
    g.fx.shake(16, 0, 1);
    for (const d of [-1, 1]) {
      g.dust(x + d * 120, FLOOR_Y, 7);
      g.wind.push(x + d * 150, FLOOR_Y - 60, d * 700, -240, 240);
    }
    audio.inside.land(x, 1);
    yield* wait(0.07);
    h.sharp = false;
  }

  /** Flat on the page, and there to be hit; and then up off it. */
  private *lies(h: Glove, s: number): Script {
    yield* this.rest(s);
    h.liftTo = 0.5;
    h.grip = "open";
    h.on(this.g.inside.page.side);
    yield* h.to(h.x + (h.home.x - h.x) * 0.4, h.home.y, DOWN, 0.4 / this.tempo);
  }

  /** From one side of the window to the other, along the floor. And then, because pages have two sides, back again on that one. */
  private *smooth(): Script {
    const h = this.one;
    const { page } = this.g.inside;
    const way = this.g.player.x > 500 ? 1 : -1;
    h.grip = "flat";
    h.liftTo = 1;
    yield* h.to(500 - way * (500 + SWEEP.off), SWEEP.y, way * QUARTER, 0.6 / this.tempo);
    let side = page.side;
    for (let i = 0; i < (this.stage ? 2 : 1); i++) {
      yield* this.sweep(h, i % 2 ? -way : way, side, i ? 0.6 : 0.8);
      side = other(side);
    }
    h.on(page.side);
    h.grip = "open";
    h.liftTo = 0.5;
    const end = h.x > 500 ? 1 : -1;
    h.pose.tilt = DOWN - end * 0.9;
    [h.x, h.y] = [500 + end * 640, 160];
    yield* h.to(500 + end * 120, h.home.y, DOWN, 0.6);
    // Tired, for somebody with no arms.
    h.liftTo = 0;
    h.grip = "limp";
    yield* h.to(500 + end * 60, LOW, DOWN, 0.4);
    yield* this.rest(1.9);
    h.grip = "open";
    h.liftTo = 0.5;
    yield* h.to(h.home.x, h.home.y, DOWN, 0.4 / this.tempo);
  }

  private *sweep(h: Glove, way: number, side: Side, s: number): Script {
    h.on(side);
    h.pose.tilt = way * QUARTER;
    const [x0, x1] = [500 - way * (500 + SWEEP.off), 500 + way * (500 + SWEEP.off)];
    [h.x, h.y] = [x0, SWEEP.y];
    audio.inside.handSlap(500 - way * 400, s / this.tempo);
    yield* this.warn(
      [
        {
          kind: "way",
          pts: [
            [way > 0 ? 40 : 960, SWEEP.y],
            [way > 0 ? 960 : 40, SWEEP.y],
          ],
          w: SWEEP.h - 14,
        },
      ],
      s,
      side,
      // The tips of them, round the edge.
      (u) => (h.x = x0 + way * (70 - 60 * u * u * u))
    );
    h.lift = h.liftTo = 0;
    h.sharp = true;
    let next = 0;
    const from = h.x;
    yield* over(0.95, (u) => {
      h.x = from + (x1 - from) * u;
      this.g.fx.shake(3, way, 0);
      if (u < next) return;
      next = u + 0.07;
      this.g.dust(h.x + way * 200, FLOOR_Y, 3);
      this.g.wind.push(h.x + way * 250, SWEEP.y, way * 900, -100, 220);
    });
    h.sharp = false;
  }

  /** One finger, right through. It points at you for a while, and then it stops, and then it does it. */
  private *poke(): Script {
    const { player: p } = this.g;
    const h = this.one;
    h.on("both");
    h.grip = "point";
    h.liftTo = 0.5;
    const from = p.x > 500 ? 330 : 670;
    yield* h.to(from, 260, DOWN, 0.45 / this.tempo);
    const aim = () => {
      const a = Math.atan2(p.x - h.x, -(p.y - h.y));
      const d = Math.atan2(Math.sin(a - h.pose.tilt), Math.cos(a - h.pose.tilt));
      h.pose.tilt += d * 0.13;
    };
    yield* over(0.4 / this.tempo, aim);
    audio.inside.handFlick(h.x, 0.6 / this.tempo);
    const [tx, ty] = h.tip;
    const [ux, uy] = h.way;
    // As far as the floor, or the wall.
    const far = Math.min(uy > 0.05 ? (FLOOR_Y + 6 - ty) / uy : 900, ux > 0.05 ? (952 - tx) / ux : ux < -0.05 ? (48 - tx) / ux : 900);
    const [x0, y0] = [h.x, h.y];
    yield* this.warn(
      [
        {
          kind: "way",
          pts: [
            [tx, ty],
            [tx + ux * far, ty + uy * far],
          ],
          w: 62,
        },
      ],
      0.6,
      "both",
      (u) => {
        const back = 46 * smooth(u);
        [h.x, h.y] = [x0 - ux * back, y0 - uy * back];
      }
    );
    h.lift = h.liftTo = 0;
    h.sharp = true;
    const [xa, ya] = [h.x, h.y];
    yield* over(0.13, (u) => {
      h.x = xa + (x0 + ux * far - xa) * u;
      h.y = ya + (y0 + uy * far - ya) * u;
    });
    this.g.fx.shake(13, ux, uy);
    const [ex, ey] = h.tip;
    for (let i = 0; i < 7; i++)
      this.g.fx.scrap(ex, ey, Math.atan2(-uy, -ux) + (Math.random() - 0.5) * 1.6, 560, 18, this.g.backdrop.theme.slab);
    audio.inside.land(ex, 0.8);
    yield* wait(0.06);
    h.sharp = false;
    // It is a finger, and that was a floor.
    for (let i = 0; i < 3; i++) {
      yield* this.rest(0.42);
      Object.assign(h.pose, { sx: 1.06, sy: 0.95 });
    }
    h.grip = "open";
    h.liftTo = 0.5;
    yield* h.to(h.home.x, h.home.y, DOWN, 0.45 / this.tempo);
  }

  /** It takes hold of one edge of the page and folds it over, with whatever is on it. */
  private *turnover(): Script {
    const h = this.one;
    const { fold } = this;
    const way = (fold.way = this.g.player.x < 500 ? 1 : -1);
    const [out, y] = [way > 0 ? 26 : 974, 400];
    h.on("both");
    h.grip = "open";
    h.liftTo = 0.6;
    yield* h.to(out + way * 150, y, -way * QUARTER, 0.5 / this.tempo);
    h.grip = "pinch";
    audio.inside.handFlick(out, 0.95 / this.tempo);
    yield* this.warn([{ kind: "box", x: way > 0 ? 40 : 500, y: 40, w: 460, h: FLOOR_Y - 40 }], 0.95, "both", (u) => {
      // Working a corner of it loose.
      fold.u = 0.055 * smooth(u) + Math.sin(u * 30) * 0.006;
      h.x = fold.edge + way * 150;
    });
    audio.paper.unfold(1, out);
    const held = (u: number) => {
      fold.u = u;
      // Up and over with it. Its fingers are always on the edge.
      h.lift = h.liftTo = Math.sin(u * Math.PI) * 1.1;
      h.x = fold.edge + way * 150 * (1 - u * 0.4);
    };
    yield* over(0.42, (u) => held(0.055 + (1 - 0.055) * u * u));
    held(1);
    h.lift = h.liftTo = 0;
    this.g.fx.shake(14, way, 0);
    this.g.wind.push(500, 560, way * 1100, -200, 400);
    audio.inside.land(500, 1);
    yield* this.rest(1.6);
    yield* over(0.5 / this.tempo, (u) => held(1 - smooth(u)));
    fold.u = 0;
    h.grip = "open";
    h.on(this.g.inside.page.side);
    yield* h.to(h.home.x, h.home.y, DOWN, 0.4 / this.tempo);
  }

  // --- the other one ------------------------------------------------------------------------------------------------

  /** There are two of them, of course. */
  private *join(): Script {
    const { one, two } = this;
    Object.assign(two, { here: true, x: 760, y: -420, grip: "limp", lift: 0.5, liftTo: 0.5 });
    two.on("both");
    this.pose.two = two.pose;
    one.home = { x: 290, y: 120 };
    two.home = { x: 710, y: 90 };
    one.on("both");
    const a = one.to(300, 240, DOWN, 0.9);
    const b = two.to(700, 240, DOWN, 1.1);
    yield* together(a, b);
    two.grip = "fist";
    one.grip = "fist";
    yield* wait(0.25);
    audio.inside.knock(500);
    one.grip = two.grip = "open";
    yield* wait(0.3);
    yield* this.apart();
  }

  /** One from the left in front, and one from the right behind, and then the other way about. */
  private *clap(): Script {
    const { one, two } = this;
    one.on("front");
    two.on("back");
    for (const h of [one, two]) {
      h.grip = "flat";
      h.liftTo = 1;
    }
    const y = 640;
    yield* together(one.to(-120, y, QUARTER, 0.6 / this.tempo), two.to(1120, y, -QUARTER, 0.6 / this.tempo));
    for (let i = 0; i < 2; i++) {
      const [left, right] = i ? (["back", "front"] as const) : (["front", "back"] as const);
      one.on(left);
      two.on(right);
      const box = (x: number) => ({ kind: "box", x, y: y - 140, w: 460, h: FLOOR_Y - y + 140 }) as const;
      audio.inside.handSlap(500, 0.8 / this.tempo);
      // Both at once, each on its own side.
      yield* together(this.warn([box(40)], 0.8, left), this.warn([box(500)], 0.8, right));
      for (const h of [one, two]) {
        h.lift = h.liftTo = 0;
        h.sharp = true;
      }
      yield* together(one.to(218, y + 60, QUARTER, 0.13), two.to(782, y + 60, -QUARTER, 0.13));
      this.g.fx.shake(15);
      audio.inside.land(500, 1);
      yield* wait(0.05);
      one.sharp = two.sharp = false;
      yield* this.rest(i ? 1.6 : 0.4);
      if (!i) {
        one.liftTo = two.liftTo = 1;
        yield* together(one.to(-120, y, QUARTER, 0.35), two.to(1120, y, -QUARTER, 0.35));
      }
    }
    yield* this.apart();
  }

  /** One, and as you get out of the way of it, the other. */
  private *both(): Script {
    yield* this.slap(this.two, 0.1);
    yield* this.slap(this.one, 0.1);
    yield* this.slap(this.two, 1.5);
  }

  private *apart(): Script {
    for (const h of [this.one, this.two]) {
      h.grip = "open";
      h.liftTo = 0.5;
      h.on(this.g.inside.page.side);
    }
    const { one, two } = this;
    yield* together(one.to(one.home.x, one.home.y, DOWN, 0.5), two.to(two.home.x, two.home.y, DOWN, 0.5));
  }

  // --- how it takes it ------------------------------------------------------------------------------------------------

  protected flinch(ox: number, oy: number): void {
    for (const h of [this.one, this.two]) {
      if (!h.here || h.lift > 0.7) continue;
      const near = Math.hypot(h.x - this.g.player.x, h.y - this.g.player.y) < 340;
      if (!near) continue;
      h.pose.hurt = 1;
      h.x -= ox * 5;
      h.y -= oy * 5;
    }
  }

  protected *sag(s: number): Script {
    this.fold.u = 0;
    const hands = [this.one, this.two].filter((h) => h.here);
    for (const h of hands) {
      h.sharp = false;
      h.grip = "limp";
      h.lift = h.liftTo = 0;
      h.pose.wind = 0;
      h.on("both");
    }
    const x = (h: Glove) => (hands.length < 2 ? Math.max(260, Math.min(740, h.x)) : h === this.one ? 300 : 700);
    yield* together(...hands.map((h) => h.to(x(h), 640, DOWN + (h === this.one ? 0.2 : -0.2), 0.35)));
    yield* wait(s);
    for (const h of hands) {
      h.grip = "open";
      h.liftTo = 0.5;
    }
    yield* together(...hands.map((h) => h.to(h.home.x, h.home.y, DOWN, 0.4)));
  }

  /** It isn't broken. It is only a glove, and it has thought of something. */
  *fall(): Script {
    const { one, two, fold } = this;
    fold.u = 0;
    for (const h of [one, two]) {
      h.sharp = false;
      h.lift = h.liftTo = 0;
      h.pose.wind = 0;
      h.on("both");
      h.grip = "limp";
    }
    yield* together(one.to(330, 560, DOWN + 0.3, 0.7), two.to(700, 560, DOWN - 0.3, 0.8));
    yield* wait(0.9);
    // Whatever that is, it has six sides now.
    one.grip = two.grip = "open";
    yield* wait(0.6);
    two.grip = "limp";
    yield* two.to(760, -460, DOWN, 1.1);
    two.here = false;
    this.pose.two = null;
  }

  /** The last of your faces, and the way out. */
  after(): Script {
    progress.win("lid");
    audio.inside.face(6);
    return this.g.inside.out.lifted(this.one);
  }

  protected hold(dt: number): void {
    const { one, two } = this;
    const { player: p } = this.g;
    for (const h of [one, two]) h.hold(dt, [p.x, p.y]);
    if (two.here) this.pose.two = two.pose;
    this.follow();
  }

  /** Everything else about a boss goes by where the first of them is. */
  private follow(): void {
    [this.x, this.y] = [this.one.x, this.one.y];
  }
}

/** Several things at once, for as long as the longest of them takes. */
function* together(...all: Script[]): Script {
  let left = all;
  while (left.length) {
    left = left.filter((s) => !s.next().done);
    if (left.length) yield;
  }
}
