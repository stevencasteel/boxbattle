import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import type { Box } from "@/engine/shapes";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { NUMBER } from "@/game/world/wards";
import { leap } from "../bosses/moves";
import { progress } from "../progress";
import type { Spot } from "../room";
import type { Thing } from "./thing";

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
  private blink = 2;
  private doing: Script;
  /** Something other than you to look at. */
  private gaze: Spot | null = null;

  constructor(
    private readonly g: Game,
    private readonly home: Spot,
    private readonly wall: Spot,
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

  /** You have been somewhere, and he would like to know how many that is. */
  private *greet(): Script {
    const n = progress.now.won.length;
    yield* wait(0.7);
    yield* this.hop(this.x, 52);
    yield* this.hop(this.x, 34);
    const { news } = this.g.inside.stack;
    if (news) {
      // He timed it.
      this.g.inside.stack.news = null;
      yield* wait(0.4);
      this.g.speech.say(
        `All of them, in ${Math.floor(news.time / 60)}:${String(Math.floor(news.time % 60)).padStart(2, "0")}.`,
        2.8,
        48,
        260
      );
      if (news.best) for (let i = 0; i < 3; i++) yield* this.hop(this.x, 60);
    }
    if (progress.news) {
      yield* wait(0.5);
      this.g.speech.say(`${NUMBER[n]}.`, 1.6, 56, 260);
    }
    yield* this.about();
  }

  /** Nothing to do but be here. He keeps near, and out from underfoot. */
  private *about(): Script {
    for (;;) {
      yield* wait(1.4 + Math.random() * 1.8);
      const { x, y } = this.g.player;
      const far = x - this.x;
      const near = Math.abs(y - this.y) < 60;
      if (near && Math.abs(far) > 170) for (let i = 0; i < 2; i++) yield* this.hop(this.x + Math.sign(far) * 62, 24);
      else if (near && Math.abs(far) < 46) yield* this.hop(this.x - (Math.sign(far) || 1) * 60, 24);
      else yield* this.hop(this.x, 18);
    }
  }

  private *hop(x: number, up: number): Script {
    this.sq = 0.72;
    for (let t = 0; t < 0.08; t += DT) yield;
    this.sqV = 3;
    const to = Math.max(this.wall.x - 760, Math.min(this.wall.x - 24, x));
    yield* leap(this, to, this.home.y, 0.2 + up * 0.004, up);
    this.land();
    yield* wait(0.06);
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
