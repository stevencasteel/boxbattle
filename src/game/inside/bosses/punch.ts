import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Dir } from "@/game/player/blade";
import { BONE } from "@/game/palette";
import { L, PLAYER, R, laneMid } from "@/game/tuning";
import { on, other, type Side } from "../side";
import type { Met } from "../things/thing";
import { Boss, FIGURE } from "./boss";
import { drop, glide, leap, over, smooth } from "./moves";
import type { Part } from "./parts";
import type { PunchPose } from "./poses";
import {
  AHEAD,
  ALOFT,
  CLOTH,
  DIVING,
  DOWN,
  ENOUGH,
  FEAST,
  FEASTING,
  FLOOR_Y,
  FULL,
  HANG,
  JUMPING,
  LOW,
  PLOUGH,
  PLOUGHING,
  PULLING,
  ROUND,
  SEAT,
  SPOILS,
  STILL,
  SIDES,
  SNAP,
  STANDS,
  UPRIGHT,
  WIDE,
} from "./punch/measure";
import { Plates, laneOf } from "./punch/plates";

/** Close enough to the wall to have his nose against it. */
const [WEST, EAST] = [L + 94, R - 94];
const within = (x: number): number => Math.max(WEST, Math.min(EAST, x));

/** Seconds after you go through the page before he has any idea where you are. */
const PUZZLED = 7;

/**
 * PUNCH. He is hungry, and he eats the page: whatever you are standing on, on the side you are standing on, and he would like you to
 * stay where you are for it. All of the front of him is steel, and he doesn't notice anything that happens to it. Then for a moment
 * his teeth are in something, with the rest of him in the air behind.
 */
export class Punch extends Boss<PunchPose> {
  readonly id = "punch";
  readonly name = "PUNCH";
  readonly bars = 3;
  readonly each = 12;
  /** Most people meet him first. */
  readonly pace = 0.86;
  readonly pose: PunchPose = { ...FIGURE, jaw: 0, foot: 0, drill: 0, buck: 0, fed: 0 };
  private readonly plates = new Plates(this.g);
  /** What of him is red: under his mouth, in front of it, all round it, inside it, or on top of him. */
  private red: "none" | "under" | "along" | "wall" | "round" | "mouth" | "snap" | "lever" = "none";
  /** How he is about to be holding himself, and how quickly he gets there. */
  private shape = { ...UPRIGHT };
  private quick = 14;
  /** His teeth are in something. */
  private caught = false;
  /** There is so much in his mouth that he can't shut it, and it is no use as a jaw. */
  private full = false;
  /** How much of him has gone since they were. */
  private took = 0;
  /** What he is going to do, in order; and how many sections he had lost when that was thought of. */
  private menu: string[] = [];
  private course = -1;
  private last = "";
  /** Seconds that you have been off the floor; and times that you have been down on his head since you were on it. */
  private aloft = 0;
  private seat = 0;
  /** Where that was. Somebody who is getting about up there is only getting about. */
  private perch = 500;
  /** He has done something about it already, since the last thing that he thought of himself. */
  private bucked = false;
  /** How many sections he had lost when somebody last surprised him by it. */
  private startled = -1;
  private bucking = false;
  /** Which side of the page he last saw you on, and seconds since you went through it. He is not clever: he takes a while to work that out. */
  private seen: Side = "front";
  private since = 99;

  /** Where he is, if it is only on one side. */
  private get side(): Side {
    return this.pose.side === "back" ? "back" : "front";
  }

  /** Which way it is no use hitting him from: 1 for the right of him, -1 for the left, or 0. For the bots. */
  get steel(): number {
    return this.reeling || this.full ? 0 : this.pose.face;
  }

  /** The soft of him first: his hinge, and whatever of him is behind it. */
  body(side: Side): Part[] {
    const { x, y, pose } = this;
    if (!on(pose.side, side)) return [];
    const f = pose.face;
    if (pose.foot > 1)
      return [
        { x: x - f * 44, y: y - 34, x2: x - f * 88, y2: y - 88, r: 46 },
        { x: x + f * 20, y: y - 22, x2: x + f * 80, y2: y - 22, r: 40 },
      ];
    return [
      { x: x - f * 40, y: y - 46, x2: x - f * 40, y2: y + 48, r: 48 },
      { x: x + f * 40, y, r: 62 },
    ];
  }

  edges(side: Side): Part[] {
    const { x, y, pose, red } = this;
    if (red === "none" || !on(pose.side, side)) return [];
    const f = pose.face;
    const at = x + f * AHEAD;
    if (red === "under") return [{ x: at - WIDE / 2 + 34, x2: at + WIDE / 2 - 34, y: y + 8, y2: y + 8, r: 34 }];
    if (red === "round") return [{ x: at - ROUND / 2 + 40, x2: at + ROUND / 2 - 40, y: y + 8, y2: y + 8, r: 40 }];
    if (red === "along") return [{ x: x + f * 92, x2: x + f * 92, y: FLOOR_Y - PLOUGH + 32, y2: FLOOR_Y - 30, r: 28 }];
    if (red === "wall") return [{ x: x + f * 52, x2: x + f * 52, y: FLOOR_Y - FEAST + 42, y2: FLOOR_Y - 40, r: 38 }];
    if (red === "mouth") return [{ x: x + f * 66, x2: x + f * 66, y: y - 20, y2: y + 60, r: 30 }];
    if (red === "snap") return [{ x, y, r: SNAP - 14 }];
    return [{ x: x - 44, x2: x + 74, y: y - 122, y2: y - 122, r: 30 }];
  }

  // --- how he takes it --------------------------------------------------------------------------------------------------

  /** From in front he is a jaw, made of steel. */
  strike(b: Box, side: Side, dir?: Dir): Met | null {
    const met = super.strike(b, side);
    if (!met) return met;
    const steel: Met = { ...met, sound: "steel", dull: true };
    // On his knees he is soft all over, as far as it goes. The next section has to be won from him, and not picked up off the floor.
    if (this.reeling) return this.took < SPOILS ? met : steel;
    const { player: p } = this.g;
    if (dir === "down") {
      // It is only a lever, unless his teeth are in something. He can be taken by surprise by it, once to a section.
      const pays = this.caught || this.startled < this.stage;
      if (++this.seat > SEAT || this.took >= ENOUGH || !pays) return steel;
      if (!this.caught) this.startled = this.stage;
      return met;
    }
    // From behind there is a good deal of him that isn't; but he has had enough of it before you have.
    if ((this.full || (p.x - this.x) * this.pose.face < -6) && this.took < ENOUGH) return met;
    this.squash(0.94, 1.05);
    return steel;
  }

  wound(n: number, ox: number, oy: number): boolean {
    this.took += n;
    this.aloft = 0;
    return super.wound(n, ox, oy);
  }

  protected settle(): void {
    this.plates.set();
    [this.x, this.y] = [740, STANDS];
    Object.assign(this.pose, { side: "front", jaw: 0, foot: 0, drill: 0, buck: 0, fed: 0, face: -1, open: 1 });
    this.stop();
    Object.assign(this, { menu: [], course: -1, last: "", aloft: 0, seat: 0, since: 99, startled: -1, took: ENOUGH - 1, bucked: false });
  }

  /** Whatever that was, it is over. */
  private stop(): void {
    this.red = "none";
    this.caught = this.bucking = this.full = false;
    this.plates.still();
    this.pull(UPRIGHT);
  }

  private pull(shape: typeof UPRIGHT, quick = 14): void {
    this.shape = { ...shape };
    this.quick = quick;
  }

  /** Down on his nose. He gets his teeth out, and has a look at you; and shuts his mouth. */
  *enter(): Script {
    this.y = -160;
    Object.assign(this.pose, DIVING);
    this.pull(DIVING, 30);
    this.pose.tilt = this.pose.face * DIVING.lean;
    yield* drop(this, DOWN, 0.5);
    this.thud(1);
    this.caught = true;
    yield* wait(0.75);
    this.caught = false;
    this.squash(0.8, 1.2);
    this.pull({ ...UPRIGHT, jaw: 0.5 }, 11);
    yield* leap(this, this.x, STANDS, 0.4, 70);
    this.thud(0.5);
    yield* wait(0.45);
    // Is that for him?
    this.pose.face = Math.sign(this.g.player.x - this.x) || -1;
    this.squash(1.12, 0.86);
    yield* wait(0.4);
    this.snapShut();
    yield* wait(0.2);
  }

  // --- what he does ---------------------------------------------------------------------------------------------------------

  protected *mind(): Script {
    this.stop();
    yield* this.rest(0.35);
    for (;;) {
      if (this.aloft > ALOFT) {
        yield* this.reach();
        yield* this.rest(0.3);
        continue;
      }
      if (this.side !== this.g.inside.page.side || this.pose.side === "both") yield* this.follow();
      const next = this.choose();
      this.bucked = false;
      if (next === "bite") yield* this.bites(1);
      else if (next === "bites") yield* this.bites(this.stage > 1 ? 3 : 2);
      else if (next === "plough") yield* this.ploughs();
      else if (next === "feast") yield* this.feast();
      else if (next === "cloth") yield* this.cloth();
      else yield* this.right();
      yield* this.rest(0.35);
    }
  }

  /** He was in the middle of something, and he hasn't had it yet. */
  private again(what = this.last): void {
    if (what && this.menu[0] !== what) this.menu.unshift(what);
  }

  /** Everything once, what is new first, and never the same thing twice running. */
  private choose(): string {
    const s = this.stage;
    const all = [
      ["bite", "feast", "plough"],
      ["cloth", "bites", "feast", "plough"],
      ["right", "bites", "cloth", "feast", "plough"],
    ][s];
    if (this.course !== s) this.menu = [...all];
    this.course = s;
    if (!this.menu.length) {
      this.menu = [...all];
      for (let i = this.menu.length - 1; i > 0; i--) {
        const j = Math.floor(this.dice.roll() * (i + 1));
        [this.menu[i], this.menu[j]] = [this.menu[j], this.menu[i]];
      }
      if (this.menu[0] === this.last) this.menu.push(this.menu.shift()!);
    }
    return (this.last = this.menu.shift()!);
  }

  /** After you, by jumping up and coming down through the page. */
  private *follow(): Script {
    this.squash(1.2, 0.76);
    yield* this.rest(0.36);
    this.squash(0.84, 1.2);
    const { x } = this;
    const to = this.g.inside.page.side;
    const go = leap(this, within(x + (500 - x) * 0.25), STANDS, 0.46, 160);
    for (let t = 0; !go.next().done; t += DT) {
      if (t > 0.22 && this.pose.side !== to) this.cross(to);
      yield;
    }
    this.cross(to);
    this.thud(0.5);
    yield* this.rest(0.2);
  }

  private cross(to: Side): void {
    if (this.pose.side === to) return;
    this.pose.side = to;
    audio.inside.through(to === "back");
  }

  /** Up over where you are, with his mouth open, and down on it. And again, on the other side, where you will be if you went through. */
  private *bites(times: number): Script {
    // However many it is, he ends up on the other side from where he began.
    for (let i = 0; i < times; i++) {
      yield* this.dive(i ? 0.6 : 0.72, i > 0 || times > 2);
      if (i === times - 1) break;
      yield* this.rest(0.2);
    }
    yield* this.stuck(2);
  }

  private *rise(x: number, y: number, s: number, through: boolean): Script {
    const { pose } = this;
    pose.face = Math.sign(x - this.x) || pose.face;
    this.squash(1.24, 0.72);
    this.pull({ ...UPRIGHT, jaw: 0.3 });
    yield* this.rest(0.18);
    this.squash(0.8, 1.26);
    this.pull(DIVING, 9);
    audio.player.jump(true);
    const to = other(this.side);
    const [x0, y0] = [this.x, this.y];
    let gone = !through;
    yield* over(s / this.tempo, (u) => {
      this.x = x0 + (x - x0) * smooth(u);
      this.y = y0 + (y - y0) * Math.sin((u * Math.PI) / 2);
      if (u < 0.5 || gone) return;
      gone = true;
      this.cross(to);
    });
  }

  private *dive(s: number, through: boolean): Script {
    const lane = laneOf(this.g.player.x);
    const x = laneMid(lane);
    const f = Math.sign(x - this.x) || this.pose.face;
    yield* this.rise(x - f * AHEAD, HANG, 0.4, through);
    const top = HANG + 20;
    audio.inside.punchChomp(x, s / this.tempo);
    yield* this.warn([{ kind: "box", x: x - WIDE / 2, y: top, w: WIDE, h: FLOOR_Y - top }], s, this.side, (u) => {
      // Up a little farther, and then for a moment he is only looking.
      this.y = HANG - 34 * Math.sin((Math.min(1, u * 1.3) * Math.PI) / 2);
      this.shape.foot = DIVING.foot + 0.4 * smooth(u);
      this.x = x - f * AHEAD + Math.sin(u * 50) * 2.5 * u;
    });
    this.x = x - f * AHEAD;
    this.squash(0.78, 1.3);
    this.red = "under";
    yield* drop(this, DOWN, 0.17);
    this.thud(1);
    this.plates.bite(lane, this.side);
    this.eat(0.1);
    yield* wait(0.05);
    this.red = "none";
  }

  /** Right through, both sides at once, going round and round. There is nowhere on the other side to go this time, so be somewhere else. */
  private *right(): Script {
    const lane = laneOf(this.g.player.x);
    const x = laneMid(lane);
    const f = Math.sign(x - this.x) || this.pose.face;
    yield* this.rise(x - f * AHEAD, HANG - 60, 0.5, false);
    const { pose } = this;
    this.shape.drill = 1;
    const top = HANG + 60;
    audio.inside.punchChomp(x, 0.95 / this.tempo);
    pose.side = "both";
    yield* this.warn([{ kind: "box", x: x - ROUND / 2, y: top, w: ROUND, h: FLOOR_Y - top }], 1, "both", (u) => {
      this.y = HANG - 60 - 26 * smooth(u);
      this.spin(x, f, u * u * 26);
    });
    this.red = "round";
    let t = 0;
    const fall = drop(this, DOWN, 0.2);
    while (!fall.next().done) {
      t += DT;
      this.spin(x, f, 26 + t * 60);
      yield;
    }
    pose.face = f;
    this.x = this.px = x - f * AHEAD;
    pose.sx = 1.3;
    this.thud(1);
    this.g.fx.ring(x, FLOOR_Y, 20, 190, this.g.backdrop.theme.text, 8, 0.3);
    for (const side of SIDES) this.plates.bite(lane, side);
    this.eat(0.16);
    yield* wait(0.05);
    this.red = "none";
    yield* this.stuck(2.3);
  }

  /** Round his own tooth. */
  private spin(x: number, f: number, a: number): void {
    const c = Math.cos(a);
    const { pose } = this;
    pose.face = c < 0 ? -f : f;
    pose.sx = Math.max(0.2, Math.abs(c));
    this.x = x - pose.face * AHEAD * pose.sx;
    this.px = this.x;
    this.shape.lean = DIVING.lean;
    pose.tilt = pose.face * DIVING.lean;
  }

  /** Down on his belly, and along the floor to the end of it. When he is hungrier: round the end of it, and back along the other side. */
  private *ploughs(): Script {
    const way = this.g.player.x > this.x ? 1 : -1;
    yield* this.plough(way);
    if (this.stage) {
      yield* this.rest(0.12);
      this.cross(other(this.side));
      yield* this.plough(-way);
    }
    yield* this.stuck(2.3);
  }

  private *plough(way: number): Script {
    const { pose } = this;
    pose.face = way;
    const end = way > 0 ? R - 124 : L + 124;
    // Back on his heel first, the way anybody sets off.
    this.pull({ ...UPRIGHT, jaw: 1, lean: -0.35 });
    yield* this.rest(0.26);
    this.pull(PLOUGHING, 13);
    const from = this.x;
    const y0 = this.y;
    audio.inside.punchChomp(from, 0.75 / this.tempo);
    const y = FLOOR_Y - PLOUGH / 2;
    const pts = [
      [from + way * 40, y],
      [end + way * 124, y],
    ] as const;
    yield* this.warn([{ kind: "way", pts, w: PLOUGH }], 0.75, this.side, (u) => {
      this.y = y0 + (LOW - y0) * smooth(Math.min(1, u * 2.2));
      this.x = from - way * 44 * smooth(u) + Math.sin(u * u * 60) * 3;
      // His foot goes, behind him, before the rest of him does.
      this.shape.foot = PLOUGHING.foot + Math.sin(u * u * 50) * 0.28;
    });
    this.squash(1.28, 0.82);
    this.red = "along";
    const x0 = this.x;
    const far = Math.abs(end - x0);
    let next = 0;
    yield* over(Math.max(0.14, far / 940) / this.tempo, (u) => {
      this.x = x0 + (end - x0) * u;
      if (u * far < next) return;
      next += 46;
      const { fx, backdrop } = this.g;
      fx.scrap(this.x + way * 60, FLOOR_Y - 6, -Math.PI / 2 - way * 0.7, 420, 13, backdrop.theme.slab);
    });
    this.red = "none";
    this.squash(0.66, 1.28);
    this.g.fx.shake(12, way, 0);
    audio.inside.land(this.x, 0.9);
    this.eat(0.04);
  }

  /**
   * As much mouth as there is, from one end of the page to the other, and he eats all of it on the way. He is as high as you can jump.
   * It is only on his side.
   */
  private *feast(): Script {
    const { pose, side } = this;
    const way = this.g.player.x > 500 ? 1 : -1;
    // All of him that goes up behind has to have somewhere to go.
    const [from, end] = way > 0 ? [WEST + 32, EAST] : [EAST - 32, WEST];
    yield* this.off(from);
    pose.face = way;
    this.pull(FEASTING, 7);
    const y = FLOOR_Y - FEAST / 2;
    const pts = [
      [from - way * 86, y],
      [end + way * 94, y],
    ] as const;
    const s = this.stage ? 0.95 : 1.15;
    audio.inside.punchChomp(from, s / this.tempo);
    yield* this.warn([{ kind: "way", pts, w: FEAST }], s, side, (u) => {
      this.shape.lean = FEASTING.lean - 0.2 * smooth(u);
      this.y = STANDS - Math.abs(Math.sin(u * u * 15)) * 9;
    });
    this.red = "wall";
    const { edgeCount } = this.g.player;
    // The end of it he leaves, for you to come back to; and less of it when he is hungrier.
    const left = this.stage ? 2 : 3;
    const last = way > 0 ? 7 - left : left;
    let lane = way > 0 ? 0 : 7;
    let step = 0;
    yield* over(1.5 / this.tempo, (u) => {
      this.x = from + (end - from) * u;
      // He has got what he came for. The rest of it can stay where it is.
      if (this.g.player.edgeCount < edgeCount) lane = last + way;
      const k = u * 7;
      this.y = STANDS - Math.abs(Math.sin(k * Math.PI)) * 20;
      this.shape.jaw = FEASTING.jaw - 0.5 * Math.max(0, Math.sin(k * Math.PI * 2));
      if (k > step + 0.95) {
        step++;
        this.squash(1.12, 0.88);
        this.g.fx.shake(5, 0, 1);
        this.clack();
      }
      while ((lane - last) * way <= 0 && (this.x - way * 6 - laneMid(lane)) * way > 0) {
        this.plates.bite(lane, side, 3.4);
        this.eat(0.05);
        lane += way;
      }
    });
    this.red = "none";
    this.y = STANDS;
    this.squash(0.7, 1.24);
    this.g.fx.shake(12, way, 0);
    audio.inside.land(this.x, 0.9);
    this.shape.jaw = 1.5;
    if (this.g.player.edgeCount < edgeCount) yield* this.gulp();
    else yield* this.stuck(2.3, true);
  }

  /** There was somebody in that. It went down very nicely, and nothing is stuck in anything. */
  private *gulp(): Script {
    this.pull({ ...UPRIGHT, jaw: 0.45, lean: -0.3 }, 12);
    // Nobody else is having to pay for it twice.
    this.plates.mend();
    yield* this.rest(0.25);
    for (let i = 0; i < 2; i++) {
      this.snapShut();
      yield* this.rest(0.14);
      this.shape.jaw = 0.3;
      yield* this.rest(0.12);
    }
    this.snapShut();
    this.eat(0.1);
    yield* this.off(this.middle());
  }

  /** Out of the corner, to wherever there is room for both of you. */
  private middle(): number {
    return this.g.player.x < 500 ? 600 : 400;
  }

  /** Over there in one hop. */
  private *off(x: number): Script {
    if (Math.abs(this.x - x) < 30) return;
    this.squash(1.2, 0.76);
    yield* this.rest(0.16);
    this.pose.face = Math.sign(x - this.x);
    yield* leap(this, x, STANDS, (0.3 + Math.abs(x - this.x) / 2600) / this.tempo, 120);
    this.thud(0.5);
  }

  /**
   * He has hold of the end of the floor, on his side of the page, and he pulls it out from under everything, the way people do with
   * tablecloths. It all goes in his mouth, and so does whoever is on it.
   */
  private *cloth(): Script {
    const { pose, side } = this;
    const way = this.g.player.x > 500 ? -1 : 1;
    const end = way > 0 ? EAST : WEST;
    yield* this.off(end);
    pose.face = -way;
    this.pull(PULLING, 9);
    const mouth = end - way * 86;
    const y = FLOOR_Y - CLOTH / 2;
    const pts = [
      [mouth, y],
      [way > 0 ? L : R, y],
    ] as const;
    audio.inside.punchChomp(end, 1.05 / this.tempo);
    yield* this.warn([{ kind: "way", pts, w: CLOTH }], 1.05, side, (u) => {
      // He tries it, and tries it, and then he puts his back into it.
      const tug = Math.max(0, Math.sin(u * 22)) * (0.3 + 0.7 * u);
      this.x = end + way * 12 * tug;
      this.shape.lean = PULLING.lean - 0.3 * tug;
    });
    this.red = "mouth";
    const { edgeCount } = this.g.player;
    this.pull({ ...PULLING, jaw: 1.3, lean: 0.1 }, 16);
    this.g.fx.shake(7, way, 0);
    let bite = 0;
    yield* over(1.15 / this.tempo, (u) => {
      // There is somebody in it. He lets go of the rest.
      if (this.g.player.edgeCount < edgeCount) return void (this.red = "none");
      this.plates.draw(side, way, mouth, (260 + 900 * u) * DT * this.tempo);
      this.x = end + way * 8 * Math.sin(u * 60);
      if (u < bite) return;
      bite += 0.16;
      this.clack();
      this.eat(0.12);
      this.squash(1.12, 0.92);
      this.g.fx.scrap(mouth, FLOOR_Y - 30, -Math.PI / 2 + way * 0.6, 460, 20, this.g.backdrop.theme.slab);
    });
    this.red = "none";
    this.plates.still();
    if (this.g.player.edgeCount < edgeCount) {
      yield* this.gulp();
      return;
    }
    this.full = true;
    this.pull(FULL, 10);
    yield* this.stuck(2.3, true);
    this.full = false;
  }

  /** You have been up there for a while, and he can jump too. Whatever you were up there on, he eats that. */
  private *reach(): Script {
    const { pose, g } = this;
    if (this.side !== g.inside.page.side) this.cross(g.inside.page.side);
    const { player: p } = g;
    let [x, y] = [p.x, p.y];
    pose.face = Math.sign(x - this.x) || pose.face;
    this.squash(1.24, 0.72);
    this.pull(JUMPING, 12);
    audio.inside.punchChomp(this.x, 0.7 / this.tempo);
    const disc = { kind: "disc" as const, x, y, r: SNAP };
    const from = this.x;
    yield* this.warn([disc], 0.72, this.side, (u) => {
      if (u < 0.62) {
        x += (p.x - x) * 0.3;
        y += (Math.min(p.y, 700) - y) * 0.3;
        [disc.x, disc.y] = [x, y] = [Math.max(L + 70, Math.min(R - 70, x)), Math.max(130, y)];
        pose.face = Math.sign(x - this.x) || pose.face;
      }
      this.y = STANDS + 10 * smooth(u);
      this.x = from + Math.sin(u * 46) * 3 * u;
    });
    this.squash(0.74, 1.32);
    audio.player.jump(true);
    this.red = "snap";
    const [x0, y0] = [this.x, this.y];
    yield* over(0.2, (u) => {
      this.x = x0 + (x - x0) * u;
      this.y = y0 + (y - y0) * Math.sin((u * Math.PI) / 2);
    });
    this.snapShut();
    this.plates.pick(x, y, SNAP + 22);
    this.eat(0.05);
    yield* wait(0.06);
    this.red = "none";
    this.aloft = 0;
    this.pull(UPRIGHT);
    yield* leap(this, within(x), STANDS, 0.42, 30);
    this.thud(0.7);
    yield* this.rest(0.5);
  }

  /** Twice is a bounce. Any more of it, and he thinks that somebody wants the lever pressed. */
  private *buck(): Script {
    this.stop();
    // The lever has been pressed. He knows what that means.
    if (this.last !== "feast") this.again("feast");
    this.bucking = this.bucked = true;
    this.pull({ ...UPRIGHT, jaw: 0.15 }, 20);
    const y0 = this.y;
    const { x } = this;
    this.squash(1.3, 0.66);
    audio.inside.punchChomp(x, 0.4 / this.tempo);
    const f = this.pose.face;
    const box = { kind: "box", x: f > 0 ? x - 74 : x - 104, y: STANDS - 156, w: 178, h: 74 } as const;
    yield* this.warn([box], 0.42, this.side, (u) => {
      this.y = y0 + (STANDS - y0) * smooth(u);
      this.pose.buck = 0.2 * u;
    });
    this.red = "lever";
    this.pose.buck = 1;
    this.squash(0.78, 1.34);
    this.clack();
    this.g.wind.push(x, this.y - 140, 0, -900, 260);
    yield* over(0.42, () => (this.pose.buck = 1));
    this.red = "none";
    yield* over(0.2, (u) => (this.pose.buck = 1 - u));
    this.seat = this.aloft = 0;
    this.bucking = false;
    yield* this.rest(0.1);
  }

  /** His teeth are in something. It is a moment before he has them out again, and all that is behind his jaw is yours until then. */
  private *stuck(s: number, corner = false): Script {
    this.took = 0;
    this.caught = true;
    const { foot } = this.shape;
    const tail = foot > 1;
    let heard = 0;
    for (let t = 0; t < s && this.took < ENOUGH; t += DT * this.tempo) {
      // He has lost sight of anybody who went through. Somebody who only walks up behind him he can hear.
      const behind = (this.x - this.g.player.x) * this.pose.face;
      heard = this.since > PUZZLED && behind > 0 && behind < 190 ? heard + DT : 0;
      if (heard > 0.22) break;
      // Pulling; and having a rest; and pulling.
      const heave = Math.max(0, Math.sin(t * 6.5));
      this.pose.open = 0.55 + 0.45 * heave;
      if (tail) this.shape.foot = foot + Math.sin(t * 24) * 0.34 * heave;
      else this.shape.lean = -0.16 * heave;
      this.x += Math.sin(t * 60) * 1.6 * heave;
      yield;
    }
    this.caught = false;
    // And after that he is ready for it.
    this.took = ENOUGH - 1;
    this.pose.open = 1;
    this.squash(0.76, 1.3);
    this.pull({ ...UPRIGHT, jaw: 0.4 }, 12);
    if (this.pose.side === "both") this.pose.side = this.g.inside.page.side;
    let x = within(this.x - this.pose.face * (tail ? 10 : 40));
    if (corner) {
      // There is nothing left of that side but the end that he is on. The middle of it comes back, and he goes there.
      this.plates.mend();
      this.full = false;
      x = this.middle();
    }
    if (heard) this.pose.face *= -1;
    yield* leap(this, x, STANDS, corner ? 0.42 : 0.3, corner ? 110 : 54);
    this.thud(0.4);
    // And that was very nice.
    this.snapShut();
  }

  /** You are in the thorns, and he would sooner you weren't: he hasn't finished with you. There is one piece of floor, about there. */
  under(x: number): void {
    this.plates.mend(laneOf(x), this.g.inside.page.side);
  }

  // --- the rest of him --------------------------------------------------------------------------------------------------------

  protected *sag(s: number): Script {
    this.stop();
    const { pose } = this;
    pose.open = 0.25;
    pose.side = "both";
    pose.buck = 0;
    this.seat = this.took = 0;
    this.pull({ ...UPRIGHT, jaw: 0.9, lean: -0.18 });
    // Everything he has eaten.
    for (let i = 0; i < 16; i++) this.g.fx.scrap(this.x, this.y - 20, -Math.PI / 2 + (Math.random() - 0.5) * 1.9, 760, 20, BONE);
    pose.fed = 0;
    this.plates.mend();
    yield* leap(this, Math.max(200, Math.min(800, this.x)), STANDS, 0.3, 80);
    this.thud(0.6);
    for (let t = 0; t < s && this.took < SPOILS; t += DT) yield;
    this.took = ENOUGH - 1;
    this.pull(UPRIGHT);
    pose.open = 1;
    pose.side = this.g.inside.page.side;
    yield* glide(this, this.x, STANDS, 0.1);
  }

  protected hold(dt: number): void {
    const { pose, g, shape, quick } = this;
    const k = 1 - Math.exp(-quick * dt);
    // It shuts a good deal faster than it opens.
    pose.jaw += (shape.jaw - pose.jaw) * (shape.jaw < 0.1 ? 1 - Math.exp(-40 * dt) : k);
    pose.foot += (shape.foot - pose.foot) * k;
    pose.drill += (shape.drill - pose.drill) * k;
    pose.tilt += (shape.lean * pose.face - pose.tilt) * k;
    if (!this.bucking) pose.buck = Math.max(0, pose.buck - dt * 5);
    this.plates.update(dt);
    const { player: p } = g;
    const { side } = this.g.inside.page;
    this.since = side === this.seen ? this.since + dt : 0;
    this.seen = side;
    if (Math.abs(p.x - this.perch) > STILL) [this.perch, this.aloft] = [p.x, Math.min(this.aloft, 1)];
    this.aloft = p.ground ? Math.max(0, this.aloft - 6 * dt) : this.aloft + dt;
    if (p.ground) this.seat = 0;
    if (!this.live || this.reeling) return;
    this.shove(dt);
    if (this.seat >= SEAT && !this.bucked && !this.bucking && !this.pose.wind && this.red === "none" && this.y > STANDS - 60)
      this.instead(this.buck());
    else if (!this.caught && !pose.wind && this.red === "none" && pose.foot < 0.2 && !shape.foot) this.turn();
  }

  /** There isn't room for two where he is: you are put gently out at whichever end of him you are nearer. */
  private shove(dt: number): void {
    const { player: p, inside, arena } = this.g;
    // What he is about to do, he is about to do to you there.
    if (this.pose.wind || this.red !== "none") return;
    if (!on(this.pose.side, inside.page.side) || p.dashing || p.dead) return;
    const off = p.x - this.x;
    const wide = 104;
    if (Math.abs(off) > wide || Math.abs(p.y - this.y) > 90) return;
    const [least, most] = [L + PLAYER.half, R - PLAYER.half];
    let way = Math.sign(off) || -this.pose.face;
    const end = this.x + way * wide;
    // Not into the wall, if there is only half of you to go.
    if (Math.abs(off) < 50 && (end < least || end > most)) way *= -1;
    const to = Math.max(least, Math.min(most, this.x + way * wide));
    // Harder the farther in you are, and hardly at all at the edge of him, or you would shake.
    const by = Math.sign(to - p.x) * Math.min(Math.abs(to - p.x) * 14, 620) * dt;
    // And not off the end of the floor.
    if (p.ground && !arena.slabs.some((q) => p.x + by > q.x && p.x + by < q.x + q.w && Math.abs(q.y - p.ground!.y) < 6)) return;
    p.x += by;
  }

  /** Round to face you, if he has nothing better to do. */
  private turn(): void {
    const { player: p } = this.g;
    if (this.pose.jaw < 0.1 && Math.abs(p.x - this.x) > 40) this.pose.face = Math.sign(p.x - this.x);
  }

  private eat(n: number): void {
    this.pose.fed = Math.min(1, this.pose.fed + n);
  }

  private thud(hard: number): void {
    const { g } = this;
    this.squash(1 + 0.34 * hard, 1 - 0.3 * hard);
    g.fx.shake(12 * hard, 0, 1);
    for (const d of [-1, 1]) g.dust(this.x + d * 60, FLOOR_Y, Math.round(6 * hard));
    g.wind.push(this.x, FLOOR_Y - 20, 0, -400 * hard, 260);
    audio.inside.land(this.x, hard);
  }

  private snapShut(): void {
    this.pull(UPRIGHT);
    this.pose.jaw = 0;
    this.squash(1.1, 0.9);
    this.clack();
  }

  private clack(): void {
    audio.player.strike("steel", this.x);
  }
}
