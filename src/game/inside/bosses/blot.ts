import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { SIZE } from "@/game/tuning";
import type { Side } from "../side";
import { Shadow } from "./blot/shadow";
import { Boss, FIGURE } from "./boss";
import { over, smooth } from "./moves";
import type { OmenShape } from "./omen";
import type { Part } from "./parts";
import type { BlotShape, BlotsPose } from "./poses";

const FLOOR_Y = 880;
/** How far its feet are below the middle of it, in each shape. */
const FEET: Readonly<Record<BlotShape, number>> = { drop: 134, moth: 110, stag: 112, skull: 104, dogs: 110, you: 93 };
/** How much of it there is to strike. */
const ROUND: Readonly<Record<BlotShape, number>> = { drop: 70, moth: 78, stag: 66, skull: 88, dogs: 74, you: 88 };
/** How large it is when it is a moth, and a skull, and you. */
const MOTH = 0.8;
const SKULL = 1.3;
const YOU = 0.48;
/** Down on you, along the floor at you, and a third of the window. */
const DIVE = 176;
const CHARGE = { y: 806, w: 144 } as const;
const THIRD = { w: 300, top: 360 } as const;
const PACK = 158;

/** The same place, or the same shape, on the other side of the page. */
const flip = (x: number): number => SIZE - x;
function mirrored(s: OmenShape): OmenShape {
  if (s.kind === "way") return { ...s, pts: s.pts.map(([x, y]) => [flip(x), y] as const) };
  if (s.kind === "box") return { ...s, x: flip(s.x + s.w) };
  if (s.kind === "disc") return { ...s, x: flip(s.x) };
  return { ...s, x: flip(s.x), a0: Math.PI - s.a0, a1: Math.PI - s.a1 };
}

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
  /** How far it has let itself go: 0 is standing up, and 1 is a puddle. */
  private flat = 0;
  private flatTo = 0;
  /** Its feet are on the floor. */
  private down = true;
  /** How hard it is beating its wings. */
  private flap = 0;
  private sizeTo = 1;
  /** What of it hurts: which way it is going, or nothing. */
  private red: "none" | "dive" | "charge" | "bite" | "pack" | "you" = "none";
  /** Which way the charge is, and which of the pack it is that is running. */
  private way = 1;
  private runs = 0;
  private last = "";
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
        pose.pack.map((d) => ({ x: d.x + d.half * 72, y: d.y + 10, r: 60 }))
      );
    const r = ROUND[pose.to] * (pose.size ?? 1);
    return this.on(side, [{ x, y: y + (this.down ? (r / 2) * this.flat : 0), r: r * (1 - 0.3 * this.flat) }]);
  }

  edges(side: Side): Part[] {
    const { x, y, way, pose } = this;
    if (this.red === "dive") return this.on(side, [{ x, y, r: 74 }]);
    if (this.red === "charge") return this.on(side, [{ x: x + way * 34, y: CHARGE.y + 10, r: 54 }]);
    if (this.red === "bite") return this.on(side, [{ x: x - 96, x2: x + 96, y: y + 74, y2: y + 74, r: 46 }]);
    if (this.red === "you") return this.on(side, this.shadow.sides());
    const d = this.red === "pack" && pose.pack?.[this.runs];
    return d ? this.on(side, [{ x: d.x + d.half * 88, y: d.y + 34, r: 52 }]) : [];
  }

  protected settle(): void {
    Object.assign(this, { x: 500, down: true, flat: 0, flatTo: 0, flap: 0, sizeTo: 1, red: "none", last: "", turns: 0.4 });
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
    this.flat = this.flatTo = 0.96;
    this.splat(1);
    yield* wait(0.7);
    this.flatTo = 0;
    this.pose.open = 1;
    yield* wait(0.45);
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

  /** It lets go of whatever it was, and lies there. This is when to go for it. */
  private *slump(s: number): Script {
    this.red = "none";
    this.become("drop", 0.24);
    this.sizeTo = 1;
    this.flap = 0;
    this.pose.tilt = 0;
    if (!this.down) yield* this.sink();
    this.pose.open = 0.45;
    this.flatTo = 0.34;
    yield* this.rest(s);
    this.pose.open = 1;
    this.flatTo = 0;
    yield* this.rest(0.2);
  }

  /** Down on to the floor, from wherever it was. */
  private *sink(): Script {
    const y0 = this.y;
    const y1 = FLOOR_Y - FEET.drop * (this.pose.size ?? 1);
    if (y1 - y0 > 12) yield* over(0.12 + Math.max(0, y1 - y0) / 1500, (u) => (this.y = y0 + (y1 - y0) * u * u));
    this.down = true;
    this.splat(0.5);
  }

  /** Over there, along the floor, as something spilt. */
  private *run(x: number): Script {
    this.x = Math.max(90, Math.min(910, this.x));
    this.become("drop", 0.12);
    this.flatTo = 0.9;
    yield* this.rest(0.16);
    audio.inside.ink(this.x);
    const x0 = this.x;
    yield* over((0.12 + Math.abs(x - x0) / 1500) / this.tempo, (u) => (this.x = x0 + (x - x0) * smooth(u)));
    this.flatTo = 0;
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
    yield* this.rest(0.34);
    const times = this.stage > 1 ? 2 : 1;
    for (let i = 0; i < times; i++) yield* this.charge(i ? 0.62 : 0.8);
    yield* this.slump(1.6);
  }

  private *charge(s: number): Script {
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
      this.pose.tilt = way * (u < 0.2 ? -0.25 * smooth(u / 0.2) : -0.25 + 1.2 * smooth((u - 0.2) / 0.8));
      this.x = x0 - way * 34 * smooth(u) + Math.sin(u * 40) * 3 * u;
    });
    this.red = "charge";
    this.pose.tilt = way * 1.02;
    const from = this.x;
    let next = 0;
    yield* over(0.86 / this.tempo, (u) => {
      const k = u * u * (1.7 - 0.7 * u);
      this.x = from + (x1 - from) * k;
      this.pose.tilt = way * (1.02 + Math.sin(u * 30) * 0.05);
      if (u < next) return;
      next = u + 0.12;
      this.g.dust(this.seenAt(this.g.inside.page.side).x, FLOOR_Y, 2);
    });
    this.red = "none";
    this.squash(0.62, 1.3);
    this.g.fx.shake(12, way, 0);
    audio.inside.land(this.seenAt(this.g.inside.page.side).x, 0.8);
    yield* over(0.16, (u) => (this.pose.tilt = way * 1.02 * (1 - u)));
  }

  /** The top of a head, over a third of the window. The rest of it is the floor. */
  private *skull(): Script {
    this.down = false;
    this.become("skull", 0.4);
    this.sizeTo = SKULL;
    const times = this.stage > 1 ? 2 : 1;
    for (let i = 0; i < times; i++) {
      yield* this.bite(i ? 0.66 : 0.82);
      if (i === times - 1) break;
      yield* this.rest(0.32);
      this.down = false;
    }
    // Its teeth are in the floor.
    for (let i = 0; i < 3; i++) {
      yield* this.rest(0.46);
      this.squash(1.05, 0.93);
    }
    yield* this.slump(0.4);
  }

  private *bite(s: number): Script {
    const [x0, y0] = [this.x, this.y];
    const third = () => 193 + 307 * Math.max(0, Math.min(2, Math.floor((this.prey - 40) / 307)));
    let at = third();
    yield* over(0.55 / this.tempo, (u) => {
      if (u < 0.8) at = third();
      this.x += (at - this.x) * Math.min(1, u * 0.4);
      this.y = y0 + (250 - y0) * smooth(u);
    });
    void x0;
    this.x = at;
    audio.inside.blotSplash(this.seenAt(this.g.inside.page.side).x, s / this.tempo);
    const box: OmenShape = { kind: "box", x: at - THIRD.w / 2, y: THIRD.top, w: THIRD.w, h: FLOOR_Y - THIRD.top };
    yield* this.tell([box], s, (u) => {
      // Up, and wider and wider, and then not a sound.
      this.y = 250 - 58 * smooth(u);
      this.gape = 0.26 * smooth(Math.min(1, u * 1.2));
      this.x = at + Math.sin(u * 60) * 3 * u;
    });
    this.x = at;
    this.red = "bite";
    const from = this.y;
    const low = FLOOR_Y - FEET.skull * SKULL;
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
  /** How far open its mouth is, on top of everything else. */
  private gape = 0;

  /** It comes in two. Each half of the floor in turn, and on the other side of the page, the other half. */
  private *dogs(): Script {
    yield* this.run(500);
    this.become("dogs", 0.36);
    yield* over(0.42 / this.tempo, (u) => (this.pose.apart = smooth(u)));
    yield* this.rest(0.14);
    const { pose } = this;
    const y = FLOOR_Y - FEET.dogs;
    const pack = [
      { x: 574, y, half: 1 as 1 | -1 },
      { x: 426, y, half: -1 as 1 | -1 },
    ];
    pose.pack = pack;
    pose.apart = 0;
    audio.inside.ink(500);
    // Off over both edges of the page; and a page like this goes round.
    yield* over(0.5 / this.tempo, (u) => {
      for (const d of pack) {
        d.x = 500 + d.half * (74 + 620 * u * u);
        d.y = y - Math.sin(u * Math.PI) * 120;
      }
    });
    for (const d of pack) Object.assign(d, { x: 500 - d.half * 660, y });
    // Whichever half of it you are in goes first.
    const first = this.prey < 500 ? 0 : 1;
    for (const [i, n] of [first, 1 - first].entries()) yield* this.hunt(pack, n, i ? 0.62 : 0.78);
    this.red = "none";
    // Together again.
    const from = pack.map((d) => d.x);
    yield* over(0.16, (u) => pack.forEach((d, i) => (d.x = from[i] + (500 - from[i]) * u)));
    pose.pack = null;
    this.x = 500;
    this.splat(0.8);
    yield* this.slump(1.7);
  }

  private *hunt(pack: { x: number; y: number; half: 1 | -1 }[], n: number, s: number): Script {
    const d = pack[n];
    const { half } = d;
    const y = FLOOR_Y - FEET.dogs;
    this.runs = n;
    audio.inside.blotSplash(this.g.inside.page.side === "front" ? 500 - half * 400 : 500 + half * 400, s / this.tempo);
    const box: OmenShape = { kind: "box", x: half > 0 ? 40 : 506, y: FLOOR_Y - PACK, w: 454, h: PACK };
    yield* this.tell([box], s, (u) => {
      // Its nose, round the edge.
      d.x = 500 - half * (640 - 74 * smooth(Math.min(1, u * 1.4)) + 26 * Math.max(0, u - 0.75) * 4);
    });
    this.red = "pack";
    const from = d.x;
    yield* over(0.44 / this.tempo, (u) => {
      d.x = from + (500 - half * 128 - from) * u;
      d.y = y - Math.abs(Math.sin(u * 9)) * 16;
    });
    this.red = "none";
    d.y = y;
    this.g.fx.shake(6, half, 0);
    audio.inside.land(500, 0.4);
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
    this.red = "you";
    for (let t = 0; t < 6.5; t += 1 / 60) {
      shadow.close(this.tempo);
      const q = shadow.at();
      [this.x, this.y] = [q.x, q.y];
      this.omens = shadow.trail(1);
      yield;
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

  // --- how it takes it ----------------------------------------------------------------------------------------------------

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
    this.become("drop", 0.2);
    yield* this.sink();
    this.flatTo = 0.55;
    yield* wait(Math.max(0, s - 0.3));
    this.flatTo = 0;
    pose.open = 1;
    yield* wait(0.2);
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
    pose.morph = Math.min(1, pose.morph + dt / this.turns);
    this.flat += (this.flatTo - this.flat) * (1 - Math.exp(-13 * dt));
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
