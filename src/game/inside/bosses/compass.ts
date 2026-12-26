import { audio } from "@/audio/audio";
import { TAU, turnTo } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import type { Spot } from "../room";
import { on, type Side, type Where } from "../side";
import { Ring } from "../things/ring";
import { Boss, FIGURE } from "./boss";
import { LEG, about, feet, headOf, onToe, round, upright, type Stance } from "./compass/legs";
import { over, smooth } from "./moves";
import type { Part } from "./parts";
import type { CompassPose } from "./poses";

const FLOOR_Y = 880;
/** Her music is three beats to a bar, and everything that she does takes whole ones. */
const BEAT = 60 / 184;
const BAR = BEAT * 3;
const [DOWN, UP] = [Math.PI / 2, -Math.PI / 2];

/** Where in the page she puts her needle for the great circles. There are only three such places. She is exact. */
const MIDDLES = [330, 500, 670].map((x): Spot => ({ x, y: 570 }));
/** The smallest and the largest that she draws, and half of how wide the line is. */
const [NEAR, WIDE, LINE] = [170, 340, 24];
/** How high above the floor there is somewhere to stand on what she has drawn, how wide that is, and for how long. */
const STEPS = [748, 612];
const STEP_W = 104;
const STAYS = 11;
/** How many of them there can be at once. */
const KEPT = 3;

/** How far apart her feet are, standing; the longest step she takes; and how far down she goes when she curtseys. */
const APART = 120;
const STRIDE = 330;
const SPLITS = 400;
/** The pencil, going round her on the floor: how far out it is, and how high. */
const WHIRL = { out: 150, y: 826, r: 32 };

/**
 * COMPASS. A dancer, and a duellist, and never wrong by a hair. She puts her needle in the page and swings the pencil right
 * round it, and what she has drawn stays there, and can be stood on: so it is her own work that you climb up to get at her.
 */
export class Compass extends Boss<CompassPose> {
  readonly id = "compass";
  readonly name = "COMPASS";
  readonly bars = 4;
  readonly each = 20;
  readonly pose: CompassPose = { ...FIGURE, needle: DOWN, pencil: DOWN, kneeNeedle: 0, kneePencil: 0, planted: false, sharp: 0 };
  private rings: Ring[] = [];
  /** What of her hurts, while it does. */
  private red: (() => Part[]) | null = null;
  /** How far the red is out, or on its way to being. */
  private sharpTo = 0;
  /** Seconds that she is still offended for. */
  private cross = 0;
  /** She is looking where she is going, and not at you. */
  private busy = false;
  private last = "";

  body(side: Side): Part[] {
    if (!on(this.pose.side, side)) return [];
    // Her head, and as far down as the hinge.
    const head = headOf(this.pose);
    return [{ x: head.x, y: head.y, x2: this.x, y2: this.y, r: 44 }];
  }

  edges(side: Side): Part[] {
    if (!on(this.pose.side, side)) return [];
    return [...(this.red?.() ?? []), ...this.rings.filter((r) => on(r.side, side)).flatMap((r) => r.edges())];
  }

  protected settle(): void {
    for (const r of [...this.rings]) r.rubOut();
    this.rings = [];
    this.red = null;
    this.sharpTo = this.cross = 0;
    this.busy = false;
    this.last = "";
    Object.assign(this.pose, { side: "front", planted: false, kneeNeedle: 0, kneePencil: 0, open: 1, face: -1, sharp: 0 });
    this.be(this.stood(680));
  }

  /** Down on one toe out of nowhere; and before anything else, a salute. */
  *enter(): Script {
    const { pose } = this;
    this.be(onToe(640, -60, DOWN - 0.1));
    yield* this.to(onToe(640, FLOOR_Y, DOWN - 0.1), 0.75);
    pose.planted = true;
    audio.player.strike("steel", this.x);
    this.g.fx.shake(4, 0, 1);
    // Once round, because she can.
    yield* over(0.62, (u) => this.spin(smooth(u) * 2, 0.9 * Math.sin(u * Math.PI)));
    yield* wait(0.12);
    // The pencil up in front of her face, and held there; and away.
    yield* this.to(onToe(640, FLOOR_Y, UP - 0.12), 0.42);
    pose.tilt = 0;
    yield* wait(0.42);
    pose.open = 0.2;
    yield* wait(0.16);
    pose.open = 1;
    audio.inside.compassTurn(this.x, 0.24);
    yield* this.to({ ...onToe(640, FLOOR_Y, DOWN + 1.5), tilt: -0.1 }, 0.2);
    yield* wait(0.3);
    yield* this.to(this.stood(680), 0.34, 26);
  }

  protected *mind(): Script {
    yield* this.rest(BEAT);
    for (;;) {
      if (this.pose.side !== this.g.inside.page.side) yield* this.follow();
      const { stage } = this;
      const ways = [
        this.circle,
        this.walk,
        this.whirl,
        ...(stage ? [this.dart, this.circle] : []),
        ...(stage > 2 ? [this.fans, this.fans] : []),
      ];
      // Somebody who is up out of the way isn't going to be troubled by anything along the floor.
      const high = this.g.player.y < 700;
      const open = ways.filter((w) => w.name !== this.last && !(high && (w === this.walk || w === this.whirl)));
      const next = open.length ? open[Math.floor(this.dice.roll() * open.length)] : this.dart;
      this.last = next.name;
      yield* next.call(this);
      this.busy = false;
      yield* this.rest(BEAT * 1.5);
    }
  }

  // --- getting about ------------------------------------------------------------------------------------------------

  private be(s: Stance): void {
    [this.x, this.y] = [s.x, s.y];
    Object.assign(this.pose, { x: s.x, y: s.y, needle: s.needle, pencil: s.pencil, tilt: s.tilt });
  }

  private stood(x: number, wide = APART): Stance {
    return feet({ x: x - wide / 2, y: FLOOR_Y }, { x: x + wide / 2, y: FLOOR_Y });
  }

  /** From however she is to however this is, `up` at the middle of it. In the air her knees come up. */
  private *to(s: Stance, secs: number, up = 0): Script {
    const { pose } = this;
    const [x, y, needle, pencil, tilt] = [this.x, this.y, pose.needle, pose.pencil, pose.tilt];
    const [dn, dp, dt] = [turnTo(needle, s.needle), turnTo(pencil, s.pencil), turnTo(tilt, s.tilt)];
    if (up > 60) pose.planted = false;
    yield* over(secs, (u) => {
      const k = smooth(u);
      const lift = Math.sin(u * Math.PI);
      this.be({
        x: x + (s.x - x) * k,
        y: y + (s.y - y) * k - lift * up,
        needle: needle + dn * k,
        pencil: pencil + dp * k,
        tilt: tilt + dt * k,
      });
      const bend = up > 60 ? lift * 0.8 : 0;
      [pose.kneeNeedle, pose.kneePencil] = [bend, -bend];
    });
  }

  /** On one toe, that many times round, with the other leg this far out. All that there is to see of it is that it goes to and fro. */
  private spin(turns: number, out: number): void {
    const a = turns * TAU;
    this.pose.pencil = DOWN - out * Math.cos(a) * this.way;
    this.pose.face = Math.cos(a) > 0 ? this.way : -this.way;
    this.pose.sx = 0.82 + 0.18 * Math.abs(Math.cos(a));
  }
  private way = 1;

  /** Through the page after you. One turn, and she is on the other side of it. */
  private *follow(): Script {
    const { pose } = this;
    this.busy = true;
    yield* this.to(onToe(this.x, FLOOR_Y, DOWN - 0.5), BEAT / this.tempo);
    let there = false;
    yield* over((BEAT * 1.5) / this.tempo, (u) => {
      this.spin(u, 0.7);
      if (u < 0.5 || there) return;
      there = true;
      pose.side = this.g.inside.page.side;
      audio.inside.through(pose.side === "back");
    });
    pose.sx = 1;
    yield* this.to(this.stood(this.x), 0.16);
    this.busy = false;
  }

  /** Low, with a foot out to either side, and in no hurry to get up. It is the only time that her head is anywhere near the floor. */
  private *curtsey(x: number, wide: number, s: number, up = 0): Script {
    const { pose } = this;
    this.sharpTo = 0;
    this.red = null;
    const at = Math.max(L_IN + wide / 2, Math.min(1000 - L_IN - wide / 2, x));
    yield* this.to(this.stood(at, wide), 0.24 / this.tempo, up);
    pose.planted = true;
    this.g.dust(at - wide / 2, FLOOR_Y, 3);
    this.g.dust(at + wide / 2, FLOOR_Y, 3);
    this.squash(1.05, 0.9);
    pose.open = 0.6;
    // Her head goes down, and comes up again to see what you thought of it.
    const bow = pose.face * 0.34;
    yield* over(s / this.tempo, (u) => {
      pose.tilt = bow * Math.sin(Math.min(1, u * 1.6) * Math.PI) + Math.sin(u * 9) * 0.03;
    });
    pose.open = 1;
    pose.tilt = 0;
    pose.planted = false;
    yield* this.to(this.stood(at), 0.24 / this.tempo, 20);
  }

  // --- what she does --------------------------------------------------------------------------------------------------

  /** Right round, through where you are. In, or out, or through the page: all of them will do. */
  private *circle(): Script {
    const c = this.middle();
    const r = this.reach(c);
    yield* this.draw(c, r, this.pose.side, BAR);
    if (this.stage) {
      // And again: about the same place, but where it was safe; or later on, about another, and across it.
      const again = this.stage > 1 ? this.middle(c) : c;
      const r2 = this.stage > 1 ? this.reach(again) : r > 255 ? NEAR : WIDE - 20;
      if (this.stage > 1) this.pose.side = this.g.inside.page.side;
      yield* this.draw(again, r2, this.pose.side, BAR * 0.8);
    }
    yield* this.curtsey(this.x, SPLITS, 1.35, 40);
  }

  private middle(not?: Spot): Spot {
    const { player: p } = this.g;
    const off = (m: Spot) => Math.abs(Math.hypot(p.x - m.x, p.y - m.y) - 290);
    return MIDDLES.filter((m) => m !== not).sort((a, b) => off(a) - off(b))[0];
  }
  private reach(c: Spot): number {
    const { player: p } = this.g;
    return Math.max(NEAR, Math.min(WIDE, Math.hypot(p.x - c.x, p.y - c.y)));
  }

  private *draw(c: Spot, r: number, side: Where, s: number): Script {
    const { pose } = this;
    this.busy = true;
    const way = (this.way = this.g.player.x > c.x ? 1 : -1);
    pose.face = way;
    const from = upright(r, way);
    // Up, and the needle in; and there she stands on it, with the pencil out, for you to look at.
    this.squash(0.92, 1.1);
    yield* this.to(about(c, r, from, way), (BEAT * 1.4) / this.tempo, 90);
    pose.planted = true;
    audio.player.strike("steel", c.x);
    this.g.fx.burst(c.x, c.y, 5, this.g.backdrop.theme.text, 260, UP, 2);
    this.sharpTo = 1;
    audio.inside.compassTurn(c.x, s / this.tempo);
    yield* this.warn([{ kind: "arc", x: c.x, y: c.y, r0: r - LINE, r1: r + LINE, a0: from, a1: from + way * TAU }], s, side, (u) =>
      // Back a little first, for the swing of it.
      this.be(about(c, r, from - way * 0.42 * smooth(u), way))
    );
    const ring = this.pencilled({ x: c.x, y: c.y, r0: r - LINE, r1: r + LINE, from, turn: way * TAU, side, stays: STAYS });
    yield* over(BAR / this.tempo, (u) => {
      // Slowly, and then not, and then slowly.
      const k = u * u * (3 - 2 * u) * 0.6 + u * 0.4;
      ring.drawn = k;
      this.be(about(c, r, from - way * 0.42 * (1 - Math.min(1, u * 8)) + way * TAU * k, way));
      if (Math.random() < 0.5) this.g.fx.burst(...at(round(c, ring.head, r)), 1, this.g.backdrop.theme.text, 240, ring.head, 1.5);
    });
    ring.finish(STEPS, STEP_W);
    this.g.fx.shake(6);
    audio.paper.unfold(0.6, c.x);
    this.sharpTo = 0;
    this.be(about(c, r, from, way));
  }

  private pencilled(plan: ConstructorParameters<typeof Ring>[1]): Ring {
    const ring = new Ring(this.g, plan);
    const { page } = this.g.inside;
    this.rings = this.rings.filter((q) => page.things.includes(q));
    // The oldest goes, if there are too many to read.
    if (this.rings.length >= KEPT) this.rings[0].left = Math.min(this.rings[0].left, 1);
    this.rings.push(ring);
    page.things = [...page.things, ring];
    return ring;
  }

  /** One, two, three: needle, pencil, needle, and every one of them is where you were. */
  private *walk(): Script {
    this.busy = true;
    const n = this.stage > 1 ? 5 : 3;
    let which: "needle" | "pencil" = "needle";
    for (let i = 0; i < n; i++) {
      yield* this.stab(which, i ? BEAT * 1.7 : BEAT * 2.2);
      which = which === "needle" ? "pencil" : "needle";
    }
    yield* this.curtsey(this.x, 330, 1.15);
  }

  private tips(): { needle: Spot; pencil: Spot } {
    return { needle: round(this, this.pose.needle, LEG), pencil: round(this, this.pose.pencil, LEG) };
  }

  private *stab(which: "needle" | "pencil", s: number): Script {
    const { pose } = this;
    const other = which === "needle" ? "pencil" : "needle";
    const still = { ...this.tips()[other], y: FLOOR_Y };
    const want = this.g.player.x;
    const x = Math.max(60, Math.min(940, still.x + Math.max(-STRIDE, Math.min(STRIDE, want - still.x))));
    const foot = { x, y: FLOOR_Y };
    const way = (pose.face = Math.sign(x - still.x) || 1);
    const end = which === "needle" ? feet(foot, still) : feet(still, foot);
    const [x0, y0, a0, b0] = [this.x, this.y, pose[which], pose[other]];
    // Up on the one that stays, with the other lifted and held out over where it is going to come down.
    const lean = DOWN + way * 0.12;
    const poised = round(still, lean + Math.PI, LEG);
    const raised = DOWN - way * (Math.abs(x - still.x) < 60 ? 2.2 : 1.75);
    const knee = round(end, end[which], LEG * 0.42);
    this.sharpTo = 1;
    pose.planted = other === "needle";
    audio.inside.compassTurn(x, s / this.tempo);
    yield* this.warn([{ kind: "way", pts: [at(knee), at(foot)], w: 52 }], s, pose.side, (u) => {
      const k = smooth(Math.min(1, u * 1.9));
      this.x = x0 + (poised.x - x0) * k;
      this.y = y0 + (poised.y - y0) * k;
      pose[other] = b0 + turnTo(b0, lean) * k;
      pose[which] = a0 + turnTo(a0, raised) * k - way * 0.16 * smooth(Math.max(0, u * 2 - 1));
      pose.tilt = -way * 0.12 * k;
    });
    const [x1, y1, a1, b1] = [this.x, this.y, pose[which], pose[other]];
    yield* over(0.1, (u) => {
      const k = u * u;
      [this.x, this.y, pose.tilt] = [x1 + (end.x - x1) * k, y1 + (end.y - y1) * k, way * 0.16 * k];
      pose[which] = a1 + turnTo(a1, end[which]) * k;
      pose[other] = b1 + turnTo(b1, end[other]) * k;
    });
    this.red = () => [{ ...knee, x2: foot.x, y2: foot.y, r: 21 }];
    pose.planted = true;
    this.g.fx.shake(6, 0, 1);
    this.g.dust(x, FLOOR_Y, 5);
    audio.player.strike("steel", x);
    audio.inside.land(x, 0.3);
    yield* wait(0.07);
    this.red = null;
    this.sharpTo = 0.4;
    yield* this.rest(BEAT * 0.5);
  }

  /** On one toe, from one side of the page to the other, with the pencil going round her a hand's breadth off the floor. */
  private *whirl(): Script {
    const { pose } = this;
    this.busy = true;
    const way = (this.way = this.x < 500 ? 1 : -1);
    const [x0, x1] = [500 - way * 300, 500 + way * 300];
    pose.face = way;
    yield* this.to(onToe(x0, FLOOR_Y, DOWN - way * 0.72), (BEAT * 1.6) / this.tempo, Math.abs(this.x - x0) > 120 ? 80 : 14);
    pose.planted = true;
    this.sharpTo = 1;
    const s = BAR * 0.95;
    audio.inside.compassTurn(x0, s / this.tempo);
    const pts = [
      [x0 - way * WHIRL.out, WHIRL.y],
      [x1 + way * WHIRL.out, WHIRL.y],
    ] as const;
    yield* this.warn([{ kind: "way", pts, w: WHIRL.r * 2 }], s, pose.side, (u) => {
      // Wound up the other way, and then the first slow turn of it.
      pose.pencil = DOWN - way * (0.72 + 0.95 * smooth(Math.min(1, u * 1.5)));
      pose.tilt = -way * 0.16 * smooth(u);
      this.y = FLOOR_Y - LEG + 8 * smooth(u);
    });
    this.y = FLOOR_Y - LEG;
    pose.planted = false;
    this.red = () => [{ x: this.x - WHIRL.out, y: WHIRL.y, x2: this.x + WHIRL.out, y2: WHIRL.y, r: WHIRL.r }];
    let next = 0;
    yield* over((BAR * 1.15) / this.tempo, (u) => {
      const k = u * 0.55 + smooth(u) * 0.45;
      this.x = x0 + (x1 - x0) * k;
      this.spin(k * 4, 0.71);
      pose.tilt = way * 0.14;
      this.g.fx.shake(1.5, way, 0);
      if (u < next) return;
      next = u + 0.09;
      this.g.dust(this.x, FLOOR_Y, 2);
      this.g.wind.push(this.x, WHIRL.y, way * 700, -120, 220);
    });
    this.red = null;
    pose.sx = 1;
    pose.face = way;
    this.way = 1;
    yield* this.curtsey(x1 - way * 40, 340, 1.25);
  }

  /** Straight up, shut like a pair of scissors; and down on you, both points first. */
  private *dart(): Script {
    const { pose, g } = this;
    this.busy = true;
    const { player: p } = g;
    const x = () => Math.max(110, Math.min(890, p.x));
    yield* this.to(this.stood(this.x, 300), (BEAT * 0.8) / this.tempo);
    this.squash(0.84, 1.2);
    audio.player.jump(true);
    const shut = (sx: number, y: number): Stance => ({ x: sx, y, needle: DOWN + 0.07, pencil: DOWN - 0.07, tilt: 0 });
    yield* this.to(shut(x(), 300), (BEAT * 1.6) / this.tempo, 60);
    const to = x();
    const from = this.x;
    this.sharpTo = 1;
    const s = BEAT * 2.2;
    audio.inside.compassTurn(to, s / this.tempo);
    const pts = [
      [to, 500],
      [to, FLOOR_Y],
    ] as const;
    yield* this.warn([{ kind: "way", pts, w: 84 }], s, this.stage > 1 ? "both" : pose.side, (u) => {
      this.x = from + (to - from) * smooth(Math.min(1, u * 2.4));
      this.y = 300 - 34 * smooth(u);
      // Turning on the way up, like a screw.
      pose.face = Math.cos(u * u * 16) > 0 ? 1 : -1;
      const open = 0.07 + 0.2 * Math.sin(Math.min(1, u * 1.3) * Math.PI);
      [pose.needle, pose.pencil] = [DOWN + open, DOWN - open];
    });
    const was = pose.side;
    if (this.stage > 1) pose.side = "both";
    this.red = () => [{ x: this.x, y: this.y + 120, x2: this.x, y2: this.y + LEG - 12, r: 36 }];
    const y0 = this.y;
    yield* over(0.13, (u) => this.be(shut(to, y0 + (FLOOR_Y - LEG + 14 - y0) * u * u)));
    yield* wait(0.05);
    this.red = null;
    this.sharpTo = 0;
    pose.planted = true;
    this.squash(1.12, 0.86);
    g.fx.shake(13, 0, 1);
    for (const d of [-1, 1]) g.dust(to + d * 30, FLOOR_Y, 7);
    g.wind.push(to, FLOOR_Y - 30, 0, -500, 260);
    audio.inside.land(to, 0.8);
    pose.side = was;
    // She has gone in too far. She pulls, and thinks nobody has seen, and pulls.
    for (let i = 0; i < 4; i++) {
      const way = i % 2 ? 1 : -1;
      yield* over(0.36 / this.tempo, (u) => {
        const k = Math.sin(u * Math.PI);
        pose.tilt = way * 0.3 * k;
        this.x = to + way * 9 * k;
      });
      this.g.dust(to, FLOOR_Y, 1);
    }
    pose.planted = false;
    yield* this.to(this.stood(to), 0.26, 46);
  }

  /** The flat of the pencil, and most of the page: from one side of her over to the other, and back. Both sides of it. Close to her is all there is. */
  private *fans(): Script {
    const { pose } = this;
    this.busy = true;
    const c = { x: 500, y: FLOOR_Y - 6 };
    const first = this.g.player.x < 500 ? -1 : 1;
    const [r0, r1] = [190, 440];
    for (const way of [first, -first]) {
      this.way = pose.face = way;
      // As low as she can begin it with her head off the floor.
      const lag = Math.acos(r1 / (2 * LEG));
      const from = way > 0 ? Math.PI + lag + 0.22 : -lag - 0.22;
      const turn = way * (Math.PI - lag - 0.22);
      // And with her chin up, all the way over.
      const stance = (a: number): Stance => {
        const it = about(c, r1, a, way);
        return { ...it, tilt: turnTo(0, it.tilt) * 0.3 };
      };
      yield* this.to(stance(from), (BEAT * 1.8) / this.tempo, 70);
      pose.planted = true;
      this.sharpTo = 1;
      pose.side = "both";
      const s = BAR * 1.15;
      audio.inside.compassTurn(500 - way * 300, s / this.tempo);
      yield* this.warn([{ kind: "arc", ...c, r0, r1, a0: from, a1: from + turn }], s, "both", (u) => {
        this.be(stance(from));
        pose.tilt -= way * 0.3 * smooth(u);
        pose.kneePencil = -0.3 * smooth(u) * way * pose.face;
      });
      pose.kneePencil = 0;
      const ring = this.pencilled({ ...c, r0, r1, from, turn, side: "both", stays: 0.9 });
      yield* over((BAR * 0.62) / this.tempo, (u) => {
        const k = u * 0.5 + u * u * 0.5;
        ring.drawn = k;
        this.be(stance(from + turn * k));
      });
      ring.finish([], 0);
      this.g.fx.shake(12, way, 0);
      this.g.wind.push(500 + way * 300, 700, way * 900, 300, 400);
      audio.inside.land(500 + way * 380, 0.7);
      pose.planted = false;
    }
    pose.side = this.g.inside.page.side;
    yield* this.curtsey(500 - first * 120, SPLITS, 1.6, 60);
  }

  // --- how she takes it -------------------------------------------------------------------------------------------------

  /** How dare you. */
  protected flinch(ox: number): void {
    this.cross = 0.45;
    if (!this.red && !this.pose.wind) this.pose.tilt += ox * 0.16 || this.pose.face * -0.14;
  }

  protected *sag(s: number): Script {
    const { pose } = this;
    this.red = null;
    this.sharpTo = 0;
    for (const r of this.rings) if (r.hot) r.rubOut();
    this.rings = this.rings.filter((r) => !r.hot);
    pose.side = "both";
    pose.face = this.way = Math.sign(this.g.player.x - this.x) || 1;
    this.busy = true;
    audio.inside.stagger(this.x);
    const x = Math.max(280, Math.min(720, this.x));
    // Her legs go out from under her, both ways at once.
    yield* this.to(this.stood(x, SPLITS + 20), 0.42, 50);
    pose.planted = true;
    this.squash(1.16, 0.78);
    this.g.fx.shake(8, 0, 1);
    pose.open = 0.25;
    yield* over(s - 0.4, (u) => (pose.tilt = pose.face * (0.42 + Math.sin(u * 14) * 0.06 * (1 - u))));
    pose.open = 1;
    pose.planted = false;
    // Up, and nothing happened.
    yield* this.to(this.stood(x), 0.3, 40);
    pose.side = this.g.inside.page.side;
    this.busy = false;
  }

  /** She knows how it is done. Both feet together, the pencil up, and down as far as she goes. */
  *fall(): Script {
    const { pose } = this;
    this.red = null;
    this.sharpTo = 0;
    for (const r of [...this.rings]) r.rubOut();
    pose.side = "both";
    pose.sx = pose.sy = 1;
    const x = Math.max(260, Math.min(740, this.x));
    pose.face = Math.sign(this.g.player.x - x) || 1;
    const way = pose.face;
    yield* this.to(onToe(x, FLOOR_Y, DOWN - way * 0.1), 0.5, 30);
    pose.planted = true;
    yield* this.to(onToe(x, FLOOR_Y, UP + way * 0.12), 0.45);
    yield* wait(0.4);
    yield* this.to({ ...this.stood(x, SPLITS), tilt: way * 0.75 }, 0.7);
    pose.open = 0.15;
    yield* wait(0.65);
    yield* super.fall();
  }

  protected hold(dt: number): void {
    const { pose, g } = this;
    this.cross = Math.max(0, this.cross - dt);
    pose.sharp += (this.sharpTo - pose.sharp) * (1 - Math.exp(-12 * dt));
    if (this.cross > 0) {
      // She won't look at you.
      pose.lookX = -Math.sign(g.player.x - this.x) * 0.9;
      pose.lookY = -0.7;
      pose.open = 0.42;
    } else if (pose.open === 0.42) pose.open = 1;
    if (!this.busy && this.live) {
      pose.face = Math.sign(g.player.x - this.x) || pose.face;
      this.way = pose.face;
      // Weight from one foot to the other, on the beat.
      pose.tilt += (Math.sin((g.time * Math.PI) / BEAT) * 0.05 - pose.tilt) * Math.min(1, 10 * dt);
    }
  }
}

/** How near the wall a foot goes. */
const L_IN = 62;
const at = (p: Spot): [number, number] => [p.x, p.y];
