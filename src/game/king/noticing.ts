import { audio } from "@/audio/audio";
import { wait, type Script } from "@/engine/script";
import { over } from "./acting";
import { hide } from "./trying";
import type { Workshop } from "./workshop";

/**
 * What he makes of you, from up there. He would tell you he hadn't noticed. Going up you make him nervous, and going
 * across he wants you to look. Each of these breaks in on whatever he was doing, and then he goes back to it.
 */

type Aside = (s: Workshop) => Script;

/** You have come to pieces. To begin with it is a relief. Later on it is funny. */
function* fell(s: Workshop): Script {
  const { pose } = s;
  pose.look("alarmed");
  pose.tall = 0.14;
  pose.start(0, -70, 1.4);
  yield* wait(0.55);
  if (s.nerve < 0.5) {
    pose.look("careful");
    pose.tall = -0.1;
    pose.big = 0.96;
    yield* wait(0.5);
    pose.big = 1;
    s.laugh(0.5);
    yield* wait(0.5);
    // You're back. He was busy.
    pose.look("innocent", s.atPile);
    pose.tall = 0;
    yield* wait(0.3);
    return;
  }
  pose.look("smug");
  pose.lean = -0.14;
  pose.perk = 1.1;
  s.laugh(0.9);
  yield* wait(1.15);
}

/** It's a good tune, and he has stopped to listen to it, and he would rather he hadn't. */
function* tune(s: Workshop): Script {
  const { pose } = s;
  const beat = audio.band.beatLength;
  pose.look("curious");
  yield* wait(0.2);
  pose.grip = 6;
  yield* over(beat * 4, (u) => {
    pose.lean = 0.13 * Math.sin(u * Math.PI * 4);
    pose.tall = 0.05 * Math.sin(u * Math.PI * 8);
    if (u > 0.4) pose.feels = "easy";
  });
  pose.grip = 16;
  pose.look("alarmed", s.nerve < 0.5 ? s.atPile : s.atStone);
  pose.start(0, 0, -1.8);
  yield* wait(0.24);
  pose.look("cross", s.nerve < 0.5 ? s.atPile : s.atStone);
  yield* wait(0.22);
}

/** Oh. It isn't shut any more. */
function* opened(s: Workshop): Script {
  const { pose } = s;
  pose.look("alarmed");
  pose.big = 0.9;
  pose.start(-s.way * 60, -60, -2);
  yield* wait(0.45);
  pose.look("cross");
  pose.big = 1;
  pose.tall = 0.06;
  yield* wait(0.4);
}

/** Nothing. What? */
function* hides(s: Workshop): Script {
  const { pose } = s;
  hide(s.held, true);
  pose.look("alarmed");
  pose.start(-s.way * 80, 0, -1.6);
  yield* wait(0.26);
  pose.look("innocent", [-s.way * 0.5, -1]);
  pose.lean = -0.1;
  yield* wait(0.55);
  // Are you still there?
  pose.look("careful");
  yield* wait(0.3);
  hide(s.held, false);
}

/** He heard you. He makes a good deal of being larger than you are. */
function* bristles(s: Workshop): Script {
  const { pose } = s;
  pose.look("smug");
  pose.big = 1.05;
  pose.perk = 1.18;
  pose.lean = 0.12;
  pose.tall = 0.1;
  yield* wait(0.75);
}

/** You are staring. He looks to see; he isn't looking; he turns his back. */
function* shy(s: Workshop): Script {
  const { pose } = s;
  pose.look("careful");
  yield* wait(0.4);
  pose.look("innocent", s.atPile);
  yield* wait(0.45);
  pose.look("alarmed");
  yield* wait(0.35);
  pose.look("doubting", [-s.way, 0.1]);
  pose.lean = -0.2;
  pose.big = 0.92;
  pose.x = -10;
  yield* wait(0.8);
  pose.look("squinting");
  yield* wait(0.45);
}

/** An audience! This side. And this side. */
function* poses(s: Workshop): Script {
  const { pose } = s;
  pose.look("curious");
  yield* wait(0.3);
  pose.look("smug");
  pose.tall = 0.16;
  pose.perk = 1.14;
  pose.lean = -0.18;
  yield* wait(0.65);
  pose.start(0, -60, 0.8);
  pose.lean = 0.2;
  pose.sight = [s.way * 0.6, -0.8];
  yield* wait(0.65);
  pose.sight = null;
  yield* wait(0.35);
}

/** Well, come on, if you're coming. It is no fun by himself. */
function* waits(s: Workshop): Script {
  const { pose } = s;
  pose.look("doubting");
  for (const sight of [null, s.onward, null]) {
    pose.sight = sight;
    pose.start(0, 150, -1.3);
    yield* wait(0.36);
  }
  pose.look("sorry");
  pose.tall = -0.08;
  yield* wait(0.6);
}

/** What he is moved by, and which of these it comes to. */
export const ASIDES = { fell, tune, opened, hides, bristles, shy, poses, waits } satisfies Record<string, Aside>;
export type Prompt = keyof typeof ASIDES;

/** Keeps an eye on you, and says when there is something to be made of it. */
export class Notice {
  /** Seconds you have been standing about, and how often he has made something of that. */
  private stood = 0;
  private stared = 0;
  private wasDead = false;
  private wasOpen = false;
  /** He has had his fright, or made his point, at this bench. */
  private met = false;
  /** Stretches he has already heard you play. */
  private heard = -1;

  constructor(private readonly s: Workshop) {}

  clear(): void {
    this.stood = this.stared = 0;
    this.wasDead = this.wasOpen = this.met = false;
    this.heard = -1;
  }

  /** At another bench. */
  settle(): void {
    this.stood = 0;
    this.met = false;
  }

  /** Whatever has just happened, if anything has. */
  update(dt: number): Prompt | null {
    const { g, bench, nerve } = this.s;
    const { player: p, road, melody } = g;
    if (!road || !bench) return null;
    const { wasDead, wasOpen } = this;
    this.wasDead = p.dead;
    this.wasOpen = road.unlocked;
    this.stood = p.ground && Math.hypot(p.vx, p.vy) < 12 && !p.dead ? this.stood + dt : 0;
    if (!this.stood) this.stared = 0;
    if (p.dead && !wasDead) return "fell";
    if (p.dead) return null;
    if (road.unlocked && !wasOpen && g.scene === "road" && melody.lit.length) return "opened";
    if (melody.chain > 3 && this.heard !== road.leg && !road.unlocked) {
      this.heard = road.leg;
      return "tune";
    }
    if (!this.met && Math.hypot(p.x - bench.x, p.y - bench.y) < 370) {
      this.met = true;
      return nerve < 0.5 ? "hides" : "bristles";
    }
    if (this.stood < 3 + this.stared * 6) return null;
    this.stared++;
    return this.stared % 2 ? (nerve < 0.5 ? "shy" : "poses") : "waits";
  }
}
