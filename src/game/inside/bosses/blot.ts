import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import type { Side } from "../side";
import {
  BOTH,
  CHARGE,
  CLEAR,
  DIVE,
  DOGS,
  ENOUGH,
  FEET,
  FLOOR_Y,
  HIGH,
  MOTH,
  PACK,
  PASS,
  ROUND,
  SKULL,
  STAG,
  THIRD,
  YOU,
  flip,
  mirrored,
} from "./blot/measure";
import { Shadow } from "./blot/shadow";
import { Boss, FIGURE } from "./boss";
import { over, smooth } from "./moves";
import type { OmenShape } from "./omen";
import type { Part } from "./parts";
import type { BlotShape, BlotsPose } from "./poses";

/**
 * BLOT. Somebody folded the page while it was wet, so there are two of it: what it does on the left in front, it does on the
 * right behind. Go through, and it is the other one that you are next to. Everything here is about the one in front.
 */
export class Blot extends Boss<BlotsPose> {
  readonly id = "blot";
  readonly name = "BLOT";
  readonly bars = 4;
  readonly each = 18;
  readonly pose: BlotsPose = { ...FIGURE, side: "both", from: "drop", to: "drop", morph: 1, apart: 0, size: 1, pack: null };
  private readonly shadow = new Shadow(this.g);
  /** Seconds it takes to turn into what it is turning into. */
  private turns = 0.4;
  /** How flat it has just been knocked, by the floor. */
  private flat = 0;
  /** Its feet are on the floor. */
  private down = true;
  /** How hard it is beating its wings. */
  private flap = 0;
  private sizeTo = 1;
  /** What of it hurts: which way it is going, or nothing. */
  private red: "none" | "dive" | "charge" | "bite" | "pack" | "you" | "snap" = "none";
  /** Which way the charge is. */
  private way = 1;
  private last = "";
  /** How far open its mouth is, on top of everything else. */
  private gape = 0;
  /** How much of it has gone since it last began something. */
  private took = 0;
  /** Seconds that you have been keeping out of its way, up there. */
  private aloft = 0;
  private t = 0;

  /** Where somebody who is there now is, to the one in front. */
  private get prey(): number {
    const { x } = this.g.player;
    return this.g.inside.page.side === "front" ? x : flip(x);
  }

  seenAt(side: Side): { x: number; y: number } {
    return { x: side === "front" ? this.x : flip(this.x), y: this.y };
  }

  private on(side: Side, parts: Part[]): Part[] {
    if (side === "front") return parts;
    return parts.map((p) => ({ ...p, x: flip(p.x), ...(p.x2 !== undefined && { x2: flip(p.x2) }) }));
  }

  body(side: Side): Part[] {
    const { pose, x, y } = this;
    if (pose.pack)
      return this.on(
        side,
        pose.pack.map((d) => ({ x: d.x + d.half * 84, y: d.y - 8, r: 52 }))
      );
    if (pose.to === "puddle") return this.on(side, [{ x: x - 74, x2: x + 74, y, y2: y, r: ROUND.puddle }]);
    const r = ROUND[pose.to] * (pose.size ?? 1);
    return this.on(side, [{ x, y: y + (this.down ? (r / 2) * this.flat : 0), r: r * (1 - 0.3 * this.flat) }]);
  }

  edges(side: Side): Part[] {
    const { x, y, way, pose } = this;
    const k = pose.size ?? 1;
    // The under side of the wings. You can come down on the top of it.
    if (this.red === "dive") return this.on(side, [{ x, y: y + 18, r: 58 }]);
    // All along the points of it, which are what is in front.
    if (this.red === "charge")
      return this.on(side, [{ x: x + way * 100 * k, x2: x + way * 100 * k, y: y - 78 * k, y2: y + 78 * k, r: 28 }]);
    if (this.red === "bite") return this.on(side, [{ x: x - 74 * k, x2: x + 74 * k, y: y + 57 * k, y2: y + 57 * k, r: 35 * k }]);
    if (this.red === "you") return this.on(side, this.shadow.sides());
    if (this.red === "snap") return this.on(side, [{ x, y, r: 52 }]);
    if (this.red !== "pack" || !pose.pack) return [];
    // From the shoulder to the nose.
    return this.on(
      side,
      pose.pack.map((d) => ({ x: d.x + d.half * 74, x2: d.x + d.half * 146, y: d.y - 4, y2: d.y - 14, r: 32 }))
    );
  }

  protected settle(): void {
    Object.assign(this, {
      x: 500,
      down: true,
      flat: 0,
      flap: 0,
      sizeTo: 1,
      red: "none",
      last: "",
      turns: 0.4,
      gape: 0,
      took: 0,
      aloft: 0,
    });
    Object.assign(this.pose, { from: "drop", to: "drop", morph: 1, apart: 0, size: 1, pack: null, open: 1 });
    this.y = FLOOR_Y - FEET.drop;
    this.shadow.clear();
  }

  /** One drop, down the fold. It lies there; it gets up; and it tries on a few things. */
  *enter(): Script {
    this.down = false;
    this.pose.size = this.sizeTo = 0.42;
    this.pose.open = 0;
    this.y = -160;
    yield* over(0.62, (u) => (this.y = -160 + (FLOOR_Y - 60 + 160) * u * u));
    this.pose.size = this.sizeTo = 1;
    this.down = true;
    this.become("puddle", 0.08);
    this.splat(1);
    yield* wait(0.7);
    this.pose.open = 1;
    yield* wait(0.25);
    this.become("drop", 0.25);
    yield* wait(0.3);
    for (const s of ["moth", "stag", "skull"] as const) {
      this.become(s, 0.2);
      audio.inside.ink(this.x);
      yield* wait(0.26);
    }
    this.become("drop", 0.25);
    yield* wait(0.3);
  }

  protected *mind(): Script {
    yield* this.rest(0.4);
    for (;;) {
      const s = this.stage;
      // At the end of it there is only one thing that it wants to be.
      if (s === 3) yield* this.you();
      this.took = 0;
      if (this.aloft > HIGH.s) {
        yield* this.skim();
        yield* this.rest(0.3);
        continue;
      }
      const ways = [this.moth, this.stag, ...(s ? [this.skull] : []), ...(s > 1 ? [this.dogs] : [])];
      const open = ways.filter((w) => w.name !== this.last);
      const next = open[Math.floor(this.dice.roll() * open.length)];
      this.last = next.name;
      yield* next.call(this);
      yield* this.rest(0.3);
    }
  }

  // --- how it goes about ------------------------------------------------------------------------------------------------

  private become(to: BlotShape, s: number): void {
    const { pose } = this;
    pose.from = pose.to;
    pose.to = to;
    pose.morph = 0;
    this.turns = s / this.tempo;
  }

  /** Amber, on both sides of the page, each the other way about. */
  private *tell(shapes: OmenShape[], s: number, each?: (u: number) => void): Script {
    const front = this.warn(shapes, s, "front", each);
    const back = this.warn(shapes.map(mirrored), s, "back");
    while (!front.next().done) {
      back.next();
      yield;
    }
    back.next();
  }

  /** It lets go of whatever it was, and lies there. This is when to go for it: until it has had enough. */
  private *slump(s: number): Script {
    this.red = "none";
    if (this.away() !== this.x) this.down = false;
    this.become("puddle", 0.26);
    this.sizeTo = 1;
    this.flap = 0;
    this.pose.tilt = 0;
    if (!this.down) yield* this.sink();
    this.pose.open = 0.42;
    this.took = 0;
    yield* this.lie(s);
    // The points of it come back out, and that is the end of that.
    this.pose.open = 1;
    this.become("drop", 0.24);
    this.squash(0.8, 1.25);
    audio.inside.ink(this.seenAt(this.g.inside.page.side).x);
    yield* this.rest(0.26);
  }

  /** So long, or until it has had enough. */
  private *lie(s: number): Script {
    for (let t = 0; t < s && this.took < ENOUGH; t += DT * this.tempo) yield;
  }

  /** Somewhere that you would have to go to, to get at it: the middle, or as far off as this. */
  private away(x = this.x): number {
    const { prey } = this;
    if (Math.abs(x - prey) >= CLEAR) return x;
    const far = prey + (x < prey ? -CLEAR : CLEAR);
    return far > 150 && far < 850 ? far : prey + (prey < 500 ? CLEAR : -CLEAR);
  }

  /** Down on to the floor, from wherever it was, and out from under you. */
  private *sink(): Script {
    const y0 = this.y;
    const [x0, x1] = [this.x, this.away()];
    const y1 = FLOOR_Y - FEET[this.pose.to] * (this.pose.size ?? 1);
    yield* over(0.12 + Math.max(Math.abs(x1 - x0) / 1400, Math.max(0, y1 - y0) / 1500), (u) => {
      this.x = x0 + (x1 - x0) * u;
      this.y = y0 + (y1 - y0) * u * u - Math.sin(u * Math.PI) * Math.abs(x1 - x0) * 0.25;
    });
    this.down = true;
    this.splat(0.5);
  }

  /** Over there, along the floor, as something spilt. */
  private *run(x: number): Script {
    this.x = Math.max(90, Math.min(910, this.x));
    this.become("puddle", 0.14);
    yield* this.rest(0.16);
    audio.inside.ink(this.x);
    const x0 = this.x;
    yield* over((0.12 + Math.abs(x - x0) / 1500) / this.tempo, (u) => (this.x = x0 + (x - x0) * smooth(u)));
  }

  private splat(hard: number): void {
    const { g } = this;
    this.flat = Math.max(this.flat, 0.55 * hard);
    this.squash(1 + 0.3 * hard, 1 - 0.3 * hard);
    g.fx.shake(10 * hard, 0, 1);
    const { x } = this.seenAt(g.inside.page.side);
    for (const d of [-1, 1])
      g.fx.burst(x + d * 40, FLOOR_Y - 8, Math.round(9 * hard), g.backdrop.theme.wall, 560 * hard, -Math.PI / 2 + d * 0.7, 0.4);
    audio.inside.ink(x);
    audio.inside.land(x, hard);
  }

  // --- what it does -----------------------------------------------------------------------------------------------------

  /** Up, and about, and then down at you and up the other side. */
  private *moth(): Script {
    this.become("moth", 0.42);
    this.sizeTo = MOTH;
    this.flap = 1;
    this.down = false;
    const from = this.x;
    const y0 = this.y;
    let way = this.prey > 500 ? 1 : -1;
    yield* over(0.95 / this.tempo, (u) => {
      const k = smooth(u);
      const to = Math.max(120, Math.min(880, this.prey - way * 270));
      this.x = from + (to - from) * k + Math.sin(u * TAU * 1.5) * 46 * (1 - u);
      this.y = y0 + (262 - y0) * k + Math.sin(u * TAU * 2.5) * 22 * (1 - u);
    });
    const times = this.stage ? 2 : 1;
    for (let i = 0; i < times; i++) {
      yield* this.dive(way, i ? 0.56 : 0.74);
      way = this.prey > this.x ? 1 : -1;
      if (i < times - 1) yield* this.rest(0.12);
    }
    if (this.stage < 2) {
      yield* this.slump(1.5);
      return;
    }
    // By now it doesn't stop between the one and the other.
    this.flap = 0;
    yield* this.skull(1);
  }

  /** Whoever stays up there finds that it can go along as well as down. */
  private *skim(): Script {
    this.become("moth", 0.36);
    this.sizeTo = MOTH;
    this.flap = 1;
    this.down = false;
    const [x0, y0] = [this.x, this.y];
    const way = this.prey > 500 ? 1 : -1;
    const high = () => Math.max(150, Math.min(400, this.g.player.y));
    yield* over(0.7 / this.tempo, (u) => {
      this.x = x0 + (500 - way * 390 - x0) * smooth(u);
      this.y = y0 + (high() - y0) * smooth(u);
    });
    const y = high();
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, 0.8 / this.tempo);
    const pts = [500 - way * 456, 500 + way * 456].map((x) => [x, y] as const);
    yield* this.tell([{ kind: "way", pts, w: DIVE }], 0.8, (u) => {
      this.y += (y - this.y) * 0.2;
      this.x = 500 - way * (390 + 26 * smooth(u));
      this.pose.tilt = way * 0.5 * smooth(u);
      this.flap = u < 0.75 ? 1 + u * 2 : 0;
    });
    this.red = "dive";
    const from = this.x;
    yield* over(0.62 / this.tempo, (u) => {
      this.x = from + (500 + way * 380 - from) * u * (0.4 + 0.6 * u);
      this.y = y;
    });
    this.aloft = 0;
    yield* this.slump(1.5);
  }

  private *dive(way: number, s: number): Script {
    const [x0, y0] = [this.x, this.y];
    const at = Math.max(130, Math.min(870, this.prey));
    const end = Math.max(110, Math.min(890, at + way * 270));
    // Down to the floor where you are, and up again as far as this.
    const path = (u: number): [number, number] => {
      const k = u < 0.6 ? u / 0.6 : (u - 0.6) / 0.4;
      if (u < 0.6) return [x0 + (at - x0) * k, y0 + (786 - y0) * Math.sin((k * Math.PI) / 2)];
      return [at + (end - at) * k, 786 + (430 - 786) * (1 - Math.cos((k * Math.PI) / 2))];
    };
    const pts = Array.from({ length: 19 }, (_, i) => path(i / 18));
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, s / this.tempo);
    const back = Math.atan2(y0 - 700, x0 - at);
    yield* this.tell([{ kind: "way", pts, w: DIVE }], s, (u) => {
      // Up and away from it, with its wings going, and then for a moment quite still.
      const k = 54 * smooth(Math.min(1, u * 1.25));
      this.x = x0 + Math.cos(back) * k;
      this.y = y0 + Math.sin(back) * k;
      this.flap = u < 0.75 ? 1 + u * 2 : 0;
      this.pose.tilt = -Math.sign(at - x0) * 0.2 * smooth(u);
    });
    this.red = "dive";
    const [bx, by] = [this.x, this.y];
    yield* over(0.62 / this.tempo, (u) => {
      const [x, y] = path(u * u * (1.6 - 0.6 * u));
      const k = Math.min(1, u * 5);
      [this.x, this.y] = [bx + (x - bx) * k, by + (y - by) * k];
      this.pose.tilt = Math.sign(at - x0) * (0.5 - u * 0.9);
    });
    this.red = "none";
    this.pose.tilt = 0;
    this.flap = 0.8;
  }

  /** Its head goes down, and it goes from one end to the other. Over it, or round behind it once you can see where it is. */
  private *stag(): Script {
    const wall = this.prey > 500 ? 118 : 882;
    yield* this.run(wall);
    this.become("stag", 0.36);
    this.sizeTo = STAG;
    yield* this.rest(0.34);
    const times = this.stage > 1 ? 2 : 1;
    for (let i = 0; i < times; i++) yield* this.charge(i ? 0.62 : 0.8, i === times - 1);
    yield* this.slump(1.6);
  }

  private *charge(s: number, last: boolean): Script {
    const way = (this.way = this.x < 500 ? 1 : -1);
    const [x0, x1] = [this.x, way > 0 ? 872 : 128];
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, s / this.tempo);
    const band: OmenShape = {
      kind: "way",
      pts: [
        [way > 0 ? 44 : 956, CHARGE.y],
        [way > 0 ? 956 : 44, CHARGE.y],
      ],
      w: CHARGE.w,
    };
    yield* this.tell([band], s, (u) => {
      // Down, and back, and scraping at the floor.
      this.pose.tilt = way * (u < 0.2 ? -0.25 * smooth(u / 0.2) : -0.25 + 1.72 * smooth((u - 0.2) / 0.8));
      this.down = false;
      this.y += (CHARGE.y - this.y) * 0.16;
      this.x = x0 - way * 34 * smooth(u) + Math.sin(u * 40) * 3 * u;
    });
    this.red = "charge";
    this.pose.tilt = way * 1.47;
    const from = this.x;
    let next = 0;
    yield* over(0.86 / this.tempo, (u) => {
      const k = u * u * (1.7 - 0.7 * u);
      this.x = from + (x1 - from) * k;
      this.pose.tilt = way * (1.47 + Math.sin(u * 30) * 0.05);
      if (u < next) return;
      next = u + 0.12;
      this.g.dust(this.seenAt(this.g.inside.page.side).x, FLOOR_Y, 2);
    });
    this.red = "none";
    this.squash(0.62, 1.3);
    this.g.fx.shake(12, way, 0);
    audio.inside.land(this.seenAt(this.g.inside.page.side).x, 0.8);
    // There was a wall there. It comes off that in a heap, and a long way; or it was ready for it, and only turns round.
    const [bx, by] = [this.x, FLOOR_Y - FEET.stag * STAG];
    const to = last ? this.away(500 + way * 40) : bx;
    if (last) this.become("drop", 0.3);
    yield* over((last ? 0.46 : 0.18) / this.tempo, (u) => {
      this.x = bx + (to - bx) * u;
      this.y = CHARGE.y + (by - CHARGE.y) * u - Math.sin(u * Math.PI) * (last ? 170 : 0);
      this.pose.tilt = way * (last ? 1.47 - 7.75 * u : 1.47 * (1 - u));
    });
    this.pose.tilt = 0;
    this.down = !last;
  }

  /**
   * The top of a head, over a third of the window. The rest of it is the floor. If you are in the middle, that is where both of them
   * are, one behind the other; and there is no way out of that but to run.
   */
  private *skull(times = this.stage > 1 ? 2 : 1): Script {
    this.down = false;
    this.become("skull", 0.4);
    this.sizeTo = SKULL;
    for (let i = 0; i < times; i++) {
      yield* this.bite(i ? 0.66 : 0.82);
      if (i === times - 1) break;
      yield* this.rest(0.32);
      this.down = false;
    }
    // Its teeth are in the floor.
    this.took = 0;
    for (let i = 0; i < 2 && this.took < ENOUGH; i++) {
      yield* this.lie(0.46);
      this.squash(1.05, 0.93);
    }
    if (this.took < ENOUGH) yield* this.slump(1);
  }

  private *bite(s: number): Script {
    const y0 = this.y;
    const third = () => (Math.abs(this.prey - 500) < 200 ? 500 : this.prey < 500 ? 193 : 807);
    let at = third();
    yield* over(0.55 / this.tempo, (u) => {
      if (u < 0.8) at = third();
      this.sizeTo = at === 500 ? BOTH : SKULL;
      this.x += (at - this.x) * Math.min(1, u * 0.4);
      this.y = y0 + (250 - y0) * smooth(u);
    });
    this.x = at;
    const [size, wide] = at === 500 ? [BOTH, THIRD.w * 1.34] : [SKULL, THIRD.w];
    if (at === 500) s *= 1.2;
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, s / this.tempo);
    const box: OmenShape = { kind: "box", x: at - wide / 2, y: THIRD.top, w: wide, h: FLOOR_Y - THIRD.top };
    yield* this.tell([box], s, (u) => {
      // Up, and wider and wider, and then not a sound.
      this.y = 250 - 58 * smooth(u);
      this.gape = 0.26 * smooth(Math.min(1, u * 1.2));
      this.x = at + Math.sin(u * 60) * 3 * u;
    });
    this.x = at;
    this.red = "bite";
    const from = this.y;
    const low = FLOOR_Y - FEET.skull * size;
    yield* over(0.17, (u) => {
      this.y = from + (low - from) * u * u;
      this.gape = 0.26 * (1 - u);
    });
    this.gape = 0;
    this.down = true;
    this.splat(1);
    yield* wait(0.06);
    this.red = "none";
  }

  /** It comes in two, and they run at each other from both ends of the page. They aren't tall. */
  private *dogs(): Script {
    yield* this.run(500);
    this.become("dogs", 0.36);
    yield* over(0.42 / this.tempo, (u) => (this.pose.apart = smooth(u)));
    yield* this.rest(0.14);
    const { pose } = this;
    const pack = [1, -1].map((half) => ({ x: 500 + half * 74, y: FLOOR_Y - FEET.dogs, half: half as 1 | -1 }));
    pose.pack = pack;
    pose.apart = 0;
    this.sizeTo = DOGS;
    this.become("reach", 0.2);
    audio.inside.ink(500);
    // Off over both edges of the page; and a page like this goes round.
    yield* over(0.5 / this.tempo, (u) => {
      for (const d of pack) {
        d.x = 500 + d.half * (74 + 520 * u * u);
        d.y = FLOOR_Y - FEET.reach * DOGS - Math.sin(u * Math.PI) * 130;
      }
    });
    const times = this.stage > 2 ? 2 : 1;
    for (let i = 0; i < times; i++) yield* this.hunt(pack, i ? 0.62 : 0.84, i === times - 1);
    // Together again.
    const from = pack.map((d) => d.x);
    this.become("puddle", 0.16);
    yield* over(0.12, (u) => pack.forEach((d, i) => (d.x = from[i] + (500 - from[i]) * u)));
    pose.pack = null;
    this.x = 500;
    this.y = FLOOR_Y - FEET.puddle;
    this.down = false;
    this.splat(0.8);
    yield* this.slump(1.7);
  }

  private *hunt(pack: { x: number; y: number; half: 1 | -1 }[], s: number, last: boolean): Script {
    const y = FLOOR_Y - FEET.reach * DOGS;
    // How far from the middle each of them is, going by the tail of it: outside; its head round the edge; and nose to nose.
    const [out, near, met] = [760, 552, 172];
    const set = (far: number, up = 0) => pack.forEach((d) => Object.assign(d, { x: 500 - d.half * far, y: y - up }));
    this.become("gather", 0.1);
    for (const x of [90, 910]) audio.inside.blotSplash(x, s / this.tempo);
    const box: OmenShape = { kind: "box", x: 40, y: FLOOR_Y - PACK, w: 920, h: PACK };
    yield* this.tell([box], s, (u) => {
      // Their heads, round both edges at once; down; and back a little.
      set(out + (near - out) * smooth(Math.min(1, u * 4.5)) + 30 * smooth(Math.max(0, u * 3 - 2)) + Math.sin(u * 50) * 2 * u);
    });
    this.red = "pack";
    const from = near + 30;
    let stride = 0;
    yield* over(0.52 / this.tempo, (u) => {
      set(from + (met - from) * u, Math.abs(Math.sin(u * Math.PI * 2.5)) * 13);
      if (Math.floor(u * 5) === stride) return;
      stride = Math.floor(u * 5);
      this.become(stride % 2 ? "reach" : "gather", 0.1);
      for (const d of pack) this.g.dust(d.x + d.half * 20, FLOOR_Y, 2);
    });
    this.red = "none";
    this.g.fx.shake(9, 0, 1);
    this.squash(0.8, 1.2);
    audio.inside.land(500, 0.7);
    if (last) return;
    // Off each other, and back out the way they came.
    this.become("gather", 0.12);
    yield* over(0.46 / this.tempo, (u) => set(met + (out - met) * u, Math.sin(u * Math.PI) * 90));
  }

  /** You. It does what you did a moment ago, and the page does the rest. */
  private *you(): Script {
    const { shadow, pose } = this;
    this.become("you", 0.5);
    this.down = false;
    this.sizeTo = YOU;
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, 0.9);
    const [x0, y0] = [this.x, this.y];
    shadow.lag = 1.5;
    yield* over(0.8, (u) => {
      const q = shadow.at();
      this.x = x0 + (q.x - x0) * smooth(u);
      this.y = y0 + (q.y - y0) * smooth(u);
      this.omens = shadow.trail(u);
    });
    this.took = 0;
    this.red = "you";
    for (let t = 0; t < 7 && this.took < PASS; t += DT) {
      shadow.close(this.tempo);
      const q = shadow.at();
      [this.x, this.y] = [q.x, q.y];
      this.omens = shadow.trail(1);
      yield;
      if (shadow.caught) yield* this.snap();
    }
    this.red = "none";
    this.omens = [];
    // It has forgotten what came next.
    pose.open = 0.1;
    yield* wait(0.14);
    pose.open = 1;
    yield* wait(0.3);
    yield* this.slump(1.9);
  }

  /** It has got you, because you stopped. It is a drawing of a square; and it shuts. */
  private *snap(): Script {
    const { shadow } = this;
    this.red = "none";
    this.omens = [];
    const { x, y } = this;
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, 0.5);
    yield* this.tell([{ kind: "disc", x, y, r: 74 }], 0.6, (u) => {
      shadow.lose(DT);
      [this.x, this.y] = [x + Math.sin(u * 60) * 3 * u, y];
      this.sizeTo = YOU * (1 + 0.5 * u);
    });
    this.red = "snap";
    this.sizeTo = YOU;
    this.squash(1.35, 1.35);
    this.g.fx.shake(6);
    for (let t = 0; t < 0.16; t += DT) {
      shadow.lose(DT);
      yield;
    }
    this.red = "you";
  }

  // --- how it takes it ----------------------------------------------------------------------------------------------------

  wound(n: number, ox: number, oy: number): boolean {
    this.took += n;
    return super.wound(n, ox, oy);
  }

  protected flinch(ox: number): void {
    if (this.red === "you") this.shadow.lag = Math.min(1.7, this.shadow.lag + 0.32);
    else if (this.down && !this.pose.wind)
      this.x = Math.max(110, Math.min(890, this.x + ox * (this.g.inside.page.side === "front" ? 9 : -9)));
  }

  protected *sag(s: number): Script {
    const { pose } = this;
    pose.pack = null;
    pose.apart = 0;
    pose.open = 0.2;
    pose.tilt = 0;
    this.red = "none";
    this.flap = this.gape = 0;
    this.sizeTo = 1;
    this.x = Math.max(130, Math.min(870, this.x));
    this.become("puddle", 0.2);
    this.down = false;
    yield* this.sink();
    yield* wait(Math.max(0, s - 0.35));
    pose.open = 1;
    this.become("drop", 0.24);
    yield* wait(0.25);
  }

  /** Everything that it was, one after another; and then only the page. */
  *fall(): Script {
    this.red = "none";
    this.pose.pack = null;
    this.pose.apart = this.pose.tilt = this.flap = this.gape = 0;
    this.sizeTo = 1;
    for (const s of ["moth", "stag", "skull", "you", "drop"] as const) {
      this.become(s, 0.14);
      yield* wait(0.17);
    }
    yield* super.fall();
  }

  protected hold(dt: number): void {
    const { pose } = this;
    this.t += dt;
    this.shadow.remember();
    this.aloft = this.g.player.y < HIGH.y ? this.aloft + dt : Math.max(0, this.aloft - 2 * dt);
    pose.morph = Math.min(1, pose.morph + dt / this.turns);
    this.flat *= Math.exp(-9 * dt);
    pose.size = pose.size! + (this.sizeTo - pose.size!) * (1 - Math.exp(-11 * dt));
    if (this.flap) {
      pose.sx += (1 - 0.24 * (0.5 + 0.5 * Math.sin(this.t * 24 * Math.min(1.6, 0.7 + this.flap * 0.3))) - pose.sx) * 0.5;
      this.y += Math.sin(this.t * 24) * 0.8;
    }
    if (this.gape || this.flat > 0.02) {
      pose.sy += (1 + this.gape - 0.8 * this.flat - pose.sy) * 0.4;
      pose.sx += (1 - 0.3 * this.gape + 0.42 * this.flat - pose.sx) * 0.4;
    }
    if (this.down) {
      const feet = FEET[pose.from] + (FEET[pose.to] - FEET[pose.from]) * smooth(pose.morph);
      this.y = FLOOR_Y - feet * pose.size * pose.sy;
    }
    // One of them went through the page, and so did the other. Neither of them went across it.
    if (Math.abs(this.x - this.px) > 160) [this.px, this.py] = [this.x, this.y];
  }
}
