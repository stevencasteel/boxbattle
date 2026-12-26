import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { inBox, type Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { leap, over, smooth } from "../bosses/moves";
import { progress } from "../progress";
import type { Spot } from "../room";
import type { Side } from "../side";
import type { Net } from "./net";
import type { Pile } from "./pile";
import { remark, said } from "./remarks";
import type { Met, Thing } from "./thing";

/** Half of a side of something, in his hands, if he had any. */
export interface Piece extends Spot {
  a: number;
  size: number;
}

/**
 * The small red square. He came in first, and this is as far as he goes: he only ever went round things. He is pleased to
 * see you, he keeps count, and he watches wherever you have gone until you come back out of it.
 */
export class Friend implements Thing {
  readonly kind = "friend";
  readonly side = "both" as const;
  x: number;
  y: number;
  px: number;
  py: number;
  sq = 1;
  sqV = 0;
  open = 1;
  lookX = 0;
  lookY = 0;
  /** What he is putting up. */
  piece: Piece | null = null;
  /** How much of him has gone into the wall. */
  in = 0;
  /** How many strokes there are on the wall over him: one for each of them that you have beaten. The last may not be finished. */
  tally = progress.now.counted;
  /** Which way he was struck, until he has done something about it. */
  private struck = 0;
  private blink = 2;
  private doing: Script;
  /** Something other than you to look at. */
  private gaze: Spot | null = null;

  constructor(
    private readonly g: Game,
    private readonly home: Spot,
    readonly wall: Spot,
    private readonly net: Net,
    private readonly pile: Pile | null,
    first: boolean
  ) {
    [this.x, this.y] = [this.px, this.py] = [home.x, home.y];
    this.doing = first ? this.meet() : this.greet();
  }

  update(dt: number): void {
    [this.px, this.py] = [this.x, this.y];
    this.doing.next();
    this.sqV += ((1 - this.sq) * 300 - this.sqV * 13) * dt;
    this.sq = Math.max(0.4, this.sq + this.sqV * dt);
    this.blink -= dt;
    if (this.blink < -0.11) this.blink = 1.8 + Math.random() * 3;
    this.open += ((this.blink < 0 ? 0.1 : 1) - this.open) * Math.min(1, 26 * dt);
    const at = this.gaze ?? this.g.player;
    const d = Math.hypot(at.x - this.x, at.y - this.y) || 1;
    this.lookX += ((at.x - this.x) / d - this.lookX) * 10 * dt;
    this.lookY += ((at.y - this.y) / d - this.lookY) * 10 * dt;
  }

  /** The first time: you have both fallen in, and there is a wall in the way. */
  private *meet(): Script {
    const { g, wall } = this;
    while (!g.player.ground) yield;
    yield* wait(0.5);
    yield* this.hop(this.x, 46);
    yield* this.hop(this.x, 30);
    yield* wait(0.5);
    this.gaze = { x: wall.x + 200, y: wall.y };
    yield* wait(0.5);
    while (this.x < wall.x - 30) yield* this.hop(Math.min(wall.x - 24, this.x + 88), 34);
    // It doesn't go round.
    for (let i = 0; i < 2; i++) {
      this.sq = 0.8;
      yield* leap(this, wall.x - 20, this.home.y, 0.13, 8);
      audio.inside.knock();
      g.fx.shake(2);
      yield* leap(this, wall.x - 52, this.home.y, 0.2, 14);
      this.land();
      yield* wait(0.45);
    }
    this.gaze = null;
    yield* this.away();
    if (g.inside.page.side === "front" && g.player.x < wall.x) g.speech.say("I only ever went round.", 2.6, 44, 300);
    // Through it, with nothing to show for it but a ripple.
    while (g.player.x < wall.x + 24) yield* this.tries();
    yield* wait(0.25);
    yield* this.hop(this.x, 40);
    g.speech.say("Oh.", 1.4, 52, 300);
    yield* this.about();
  }

  /** Out of the way of anybody who would like to try. */
  private *away(): Script {
    yield* wait(0.4);
    for (let i = 0; i < 3; i++) yield* this.hop(this.x - 84, 26);
    // Whichever side of you that is, it should be plain that there are two of you.
    for (let i = 0; i < 3; i++) {
      const off = this.x - this.g.player.x;
      if (Math.abs(off) >= 74 || Math.abs(this.g.player.y - this.y) > 90) break;
      // Past you, if he would only be standing in the way of the wall.
      yield* this.hop(this.g.player.x - 92, 30);
    }
  }

  /** How many times he has had another go at it. */
  private goes = 0;

  /** You haven't yet; so, after a while, he does. Over it, under it, and as hard as he can. */
  private *tries(): Script {
    const { g, wall, home } = this;
    const through = () => g.player.x >= wall.x + 24;
    for (let t = 0; t < 8; t += DT) {
      if (through()) return;
      // Not from underfoot.
      if (t > 1 && Math.abs(g.player.x - this.x) < 60) yield* this.hop(this.x - (Math.sign(g.player.x - this.x) || 1) * 90, 24);
      yield;
    }
    // Not if you are standing where he would have to.
    if (g.player.x > wall.x - 180 || g.inside.page.side !== "front") return;
    const at = wall.x - 22;
    this.gaze = { x: wall.x + 200, y: wall.y - 140 };
    yield* wait(0.4);
    const how = this.goes++ % 3;
    if (how < 2) while (this.x < at - 2 && !through()) yield* this.hop(Math.min(at, this.x + 96), 46);
    if (how === 0) {
      // Up it as far as he can get, which isn't very.
      for (const up of [96, 150]) {
        this.sq = 0.55;
        yield* wait(0.24);
        this.sqV = 5;
        yield* leap(this, at, home.y, 0.62, up);
        this.land();
        yield* wait(0.3);
      }
    } else if (how === 1) {
      // Flat, with his nose in the crack. There isn't one.
      this.gaze = { x: wall.x + 200, y: home.y + 40 };
      for (let t = 0; t < 1.5; t += DT) {
        this.sq += (0.5 - this.sq) * 0.2;
        this.sqV = 0;
        this.x = at + Math.sin(t * 34) * 2.4;
        yield;
      }
      audio.inside.knock();
      yield* wait(0.3);
    } else {
      // Back, and back, and then all the way.
      while (this.x > at - 300) yield* this.hop(this.x - 92, 20);
      yield* wait(0.45);
      this.sq = 0.7;
      const from = this.x;
      for (let u = 0; u < 1; u += DT / 0.42) {
        this.x = from + (at + 16 - from) * u * u;
        yield;
      }
      audio.inside.knock();
      g.fx.shake(4, 1, 0);
      this.sq = 1.35;
      // For a moment it very nearly looks as if it might.
      yield* wait(0.5);
      yield* leap(this, at - 70, home.y, 0.34, 40);
      this.land();
      yield* wait(0.5);
    }
    this.gaze = null;
    yield* this.away();
  }

  /** You have been somewhere. He waits until you have got down here before he makes anything of it. */
  private *greet(): Script {
    const { g } = this;
    yield* wait(0.5);
    while (!this.together()) {
      if (Math.random() < DT * 0.4) yield* this.hop(this.x, 20);
      yield;
    }
    yield* this.hop(this.x, 52);
    yield* this.hop(this.x, 34);
    yield* this.putUp();
    yield* this.countUp();
    const { news } = g.inside.stack;
    if (news?.all) yield* this.writeUp();
    const it = remark(news, this.net.of);
    progress.now.seen = progress.now.time;
    progress.now.last = g.inside.stack.news = null;
    progress.write();
    if (it) {
      yield* wait(0.3);
      while (g.speech.word) yield;
      g.speech.say(it.text, it.life ?? 1.9, it.text.length > 12 ? 44 : 56, 260);
      said(it);
      progress.write();
      for (let i = 0; i < (it.glad ?? 0); i++) yield* this.hop(this.x, 58);
    }
    if (!it && (progress.worn.front || progress.worn.back) && progress.tell("worn")) yield* this.goRound();
    yield* this.about();
  }

  /** Down here with him, and standing still enough to be told something. */
  private together(): boolean {
    const { player: p } = this.g;
    return !!p.ground && Math.abs(p.y - this.y) < 150 && Math.abs(p.x - this.x) < 500;
  }

  /** What you have brought him goes up on the wall, where he has drawn where it goes. */
  private *putUp(): Script {
    const { g, net } = this;
    while (net.n < net.owed) {
      // He makes a fuss of the first few of them, and after that he would like to get on.
      const quick = net.owed - net.n > 2 ? 0.55 : 1;
      while (Math.abs(this.x - net.at.x - 70) > 40) yield* this.hop(this.x + Math.max(-110, Math.min(110, net.at.x + 70 - this.x)), 30);
      const { player: p } = g;
      const it: Piece = (this.piece = { x: p.x, y: p.y - 30, a: 0, size: 17 });
      this.gaze = it;
      audio.paper.turnPage(p.x);
      // Out of the air,
      yield* leap(it, this.x, this.y - 62, 0.5 * quick, 90);
      this.sqV = 3;
      // and over, and over again,
      yield* over(0.7 * quick, (u) => (it.a = smooth(u) * Math.PI * 2));
      const [x, y] = net.spot(net.n);
      // and up.
      const [x0, y0] = [it.x, it.y];
      yield* over(0.34 * quick, (u) => {
        it.x = x0 + (x - x0) * smooth(u);
        it.y = y0 + (y - y0) * smooth(u);
        it.size = 17 + 5 * u;
      });
      this.piece = this.gaze = null;
      net.put();
      this.sqV = 4;
      yield* wait(0.25 * quick);
    }
  }

  /** Where the strokes go: over his head, as high as he can reach, along from the left. */
  mark(i: number): Spot {
    return { x: this.home.x - 58 + i * 17, y: this.home.y - 96 };
  }

  /** One more of them. He gets up there, and puts it on the wall with the rest. */
  private *countUp(): Script {
    const { now } = progress;
    while (now.counted < now.won.length) {
      const at = (this.gaze = this.mark(now.counted));
      while (Math.abs(this.x - at.x) > 14) yield* this.hop(this.x + Math.max(-110, Math.min(110, at.x - this.x)), 30);
      this.sq = 0.66;
      yield* wait(0.12);
      this.sqV = 3;
      // On the way down, for as long as he can keep it on the wall.
      const y0 = this.y;
      yield* over(0.16, (u) => (this.y = y0 - 62 * (1 - (1 - u) ** 2)));
      audio.story.raiseSide(Math.min(6, now.counted + 1));
      yield* over(0.24, (u) => {
        this.y = y0 - 62 * (1 - u * u);
        this.tally = now.counted + u;
      });
      this.y = y0;
      this.tally = ++now.counted;
      this.land();
      this.gaze = null;
      yield* wait(0.3);
    }
  }

  /** How long that was, on the wall by the cards, while you watch. */
  private *writeUp(): Script {
    const { pile } = this;
    if (!pile?.owed) return;
    const at = pile.line(pile.owed);
    const to = at.x + 46;
    while (Math.abs(this.x - to) > 20) yield* this.hop(this.x + Math.max(-130, Math.min(130, to - this.x)), 30);
    this.gaze = at;
    yield* wait(0.2);
    for (let i = 1; i <= 4; i++) {
      this.sqV = 2.6;
      audio.paper.fold(at.x);
      const was = pile.wrote;
      yield* over(0.13, (u) => (pile.wrote = was + 0.25 * u));
      yield* wait(0.07);
    }
    pile.wrote = 1;
    this.gaze = null;
    yield* wait(0.25);
  }

  /** There is something on your back. He goes round to have a look at it, and comes back again. */
  private *goRound(): Script {
    const { player: p } = this.g;
    const way = Math.sign(p.x - this.x) || 1;
    yield* this.hop(p.x - way * 60, 26);
    yield* this.hop(p.x + way * 66, 92);
    yield* wait(0.8);
    this.sqV = 3;
    yield* wait(0.5);
    yield* this.hop(p.x - way * 80, 92);
    yield* this.hop(this.x, 46);
  }

  /** Nothing to do but be here. He keeps near, and out from underfoot. */
  private *about(): Script {
    for (let tried = false; ; ) {
      const still = 1.4 + Math.random() * 1.8;
      for (let t = 0; t < still && !this.struck; t += DT) yield;
      if (this.struck) {
        yield* this.back();
        continue;
      }
      const { x, y, face } = this.g.player;
      const far = x - this.x;
      const near = Math.abs(y - this.y) < 60;
      // Nobody is looking.
      if (!tried && (!near || (far < -200 && face < 0))) {
        tried = true;
        yield* this.tryIt();
      } else if (near && Math.abs(far) > 170) for (let i = 0; i < 2; i++) yield* this.hop(this.x + Math.sign(far) * 62, 24);
      else if (near && Math.abs(far) < 46) yield* this.hop(this.x - (Math.sign(far) || 1) * 60, 24);
      else yield* this.hop(this.x, 18);
    }
  }

  /** The wall again, as you do it. Late on there is a corner of him that gets there. */
  private *tryIt(): Script {
    const { wall } = this;
    this.gaze = { x: wall.x + 200, y: wall.y };
    while (this.x < wall.x - 60) yield* this.hop(Math.min(wall.x - 54, this.x + 96), 26);
    yield* wait(0.4);
    this.sq = 0.8;
    yield* leap(this, wall.x - 20, this.home.y, 0.12, 6);
    if (progress.now.won.length > 4) {
      audio.inside.through(false);
      yield* over(0.18, (u) => (this.in = 15 * smooth(u)));
      yield* wait(0.5);
      this.sqV = 3;
      yield* wait(0.6);
      yield* over(0.25, (u) => (this.in = 15 * (1 - smooth(u))));
      this.in = 0;
    } else audio.inside.knock(this.x);
    yield* leap(this, wall.x - 56, this.home.y, 0.2, 14);
    this.land();
    // Nobody saw that.
    this.gaze = null;
    yield* wait(0.5);
    for (let i = 0; i < 3; i++) yield* this.hop(this.x - 80, 24);
  }

  // --- being struck ---------------------------------------------------------------------------------------------------

  inReach(b: Box): boolean {
    return !this.struck && inBox(this.x, this.y, 24, b);
  }

  strike(b: Box, dir: Dir, _: Side): Met | null {
    if (!this.inReach(b)) return null;
    this.sq = dir === "down" ? 0.55 : 0.8;
    this.sqV = 0;
    this.blink = 0.05;
    if (dir === "side") this.struck = this.g.player.face || 1;
    return { x: this.x, y: this.y, give: 1, sound: "mote" };
  }

  /** Along the floor, a look at you; and then he does it back. */
  private *back(): Script {
    const { g } = this;
    const { player: p } = g;
    const from = this.x;
    const to = Math.max(this.wall.x - 760, Math.min(this.wall.x - 24, from + this.struck * 110));
    yield* over(0.4, (u) => (this.x = from + (to - from) * (1 - (1 - u) ** 3)));
    yield* wait(0.55);
    if (Math.abs(p.x - this.x) < 300 && this.together()) {
      const way = Math.sign(p.x - this.x) || 1;
      this.sq = 0.6;
      yield* wait(0.14);
      yield* leap(this, p.x - way * 38, this.home.y, 0.2, 26);
      if (Math.abs(p.x - this.x) < 60 && Math.abs(p.y - this.y) < 50) {
        p.vx = way * 420;
        p.pose.squash(0.78, 1.2);
        audio.inside.knock(this.x);
        g.fx.shake(1.5);
      }
      this.land();
      yield* this.hop(this.x - way * 60, 26);
    }
    this.struck = 0;
  }

  private *hop(x: number, up: number): Script {
    this.sq = 0.72;
    for (let t = 0; t < 0.08; t += DT) yield;
    this.sqV = 3;
    const to = this.footing(Math.max(this.wall.x - 760, Math.min(this.wall.x - 24, x)));
    yield* leap(this, to, this.home.y, 0.2 + up * 0.004, up);
    this.land();
    yield* wait(0.06);
  }

  /** There is a way out in the floor, and he hasn't any more to stand on over that than you have. */
  private footing(x: number): number {
    const hole = this.g.inside.room?.exits.find((e) => e.y0 > this.home.y && x > e.x0 - 16 && x < e.x1 + 16);
    if (!hole) return x;
    return x > this.x ? hole.x1 + 18 : hole.x0 - 18;
  }

  private land(): void {
    this.sq = 0.7;
    this.sqV = 0;
    this.g.dust(this.x, this.y + 20, 2);
  }

  bounds(): Box {
    return { x0: this.x - 40, x1: this.x + 40, y0: this.y - 60, y1: this.y + 40 };
  }
}
