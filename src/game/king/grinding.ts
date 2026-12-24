import { turnTo } from "@/engine/math";
import { wait, type Script } from "@/engine/script";
import { toward } from "./acting";
import { picture, type Bench } from "./benches";
import type { Workshop } from "./workshop";

/**
 * On the way across: him and the stone. The first touch of it frightens him. By the last bench he doesn't look at what
 * he is doing, he is looking at whether you are looking. Every so often he sees how plain you are, and presses harder.
 */

/** Getting on with it, for this many beats of the band. */
function* work(s: Workshop, beats: number): Script {
  const { pose } = s;
  s.press(true);
  for (const until = s.beats + beats; s.beats < until; ) yield;
  pose.x = 0;
}

/** Off the stone, with the point he has just done up where he can see it. */
function* lift(s: Workshop, t = 0.26): Script {
  const { pose } = s;
  s.press(false);
  pose.x = -30;
  pose.round = s.showing(s.edge, -0.1);
  pose.grip = 12;
  pose.look("careful", s.atEdge);
  yield* wait(t);
}

/** A good breath, and off goes the dust. */
function* blow(s: Workshop): Script {
  const { pose } = s;
  pose.tall = 0.1;
  pose.big = 1.06;
  pose.lean = -0.1;
  yield* wait(0.26);
  pose.look("squinting", s.atEdge);
  pose.tall = -0.07;
  pose.big = 0.96;
  pose.lean = 0.12;
  s.puff();
  yield* wait(0.24);
  pose.tall = pose.lean = 0;
  pose.big = 1;
}

/** He would like it noted that he wasn't frightened. */
function* firstTouch(s: Workshop): Script {
  const { pose } = s;
  s.press(false);
  pose.x = -34;
  pose.look("careful", s.atStone);
  yield* wait(0.3);
  // Nearer. Nearer.
  pose.x = -12;
  pose.lean = -0.16;
  pose.look("squinting", s.atStone);
  yield* wait(0.42);
  pose.x = 6;
  yield* wait(0.2);
  s.touch();
  pose.look("bracing");
  pose.x = -46;
  pose.big = 0.84;
  pose.perk = 0.8;
  pose.start(-s.way * 190, -90, -2.4);
  yield* wait(0.42);
  pose.look("alarmed", s.atStone);
  yield* wait(0.32);
  pose.sight = null;
  yield* wait(0.36);
  // Is he still all there? He is.
  pose.look("cross", s.atStone);
  pose.big = pose.perk = 1;
  pose.x = 0;
  pose.lean = 0;
  yield* wait(0.24);
}

/** With his eye half shut, at arm's length. And then it turns out he rather likes it. */
function* wary(s: Workshop): Script {
  const { pose } = s;
  pose.look("squinting", s.atStone);
  pose.x = -5;
  yield* work(s, 2);
  pose.look("careful", s.atStone);
  yield* work(s, 2);
  pose.look("curious", s.atStone);
  yield* work(s, 2);
}

/** He puts his work where he can see it, and touches it, and it's sharp! */
function* inspect(s: Workshop): Script {
  const { pose } = s;
  yield* lift(s);
  yield* blow(s);
  pose.look("squinting", s.atEdge);
  yield* wait(0.42);
  // Only to see.
  s.prod(s.edge);
  pose.look("bracing");
  pose.start(-s.way * 70, -40, -1.8);
  yield* wait(0.2);
  pose.look("thrilled", s.atEdge);
  pose.start(0, -80, 2.4);
  yield* wait(0.4);
  pose.sight = null;
  pose.perk = 1.12;
  yield* wait(0.3);
}

/** Look. Look at that. No, look. */
function* show(s: Workshop): Script {
  const { pose } = s;
  s.press(false);
  pose.x = -8;
  pose.round = s.showing(s.edge, -0.1);
  pose.look("smug");
  pose.tall = 0.14;
  pose.perk = 1.14;
  yield* wait(0.8);
}

/** He can do this without looking. He can't. */
function* showOff(s: Workshop): Script {
  const { pose } = s;
  pose.rest();
  pose.look("smug");
  pose.tall = 0.08;
  yield* work(s, 3);
  s.touch(16);
  s.press(false);
  pose.look("alarmed", s.atStone);
  pose.tall = 0;
  pose.x = -34;
  pose.start(-s.way * 160, -70, -2);
  yield* wait(0.36);
  pose.sight = null;
  yield* wait(0.3);
  // He meant that.
  pose.look("innocent", [-s.way * 0.4, -0.9]);
  yield* wait(0.5);
  pose.look("careful", s.atStone);
  pose.x = 0;
}

/** One at a time, past his eye. He is always right about how many. */
function* count(s: Workshop): Script {
  const { pose } = s;
  s.press(false);
  pose.x = -26;
  pose.grip = 20;
  pose.look("careful", [s.way, 0.1]);
  const out = s.teeth;
  for (const i of out.slice(-6)) {
    pose.round = s.showing(i, -0.1);
    pose.start(0, 0, 0.7);
    yield* wait(0.17);
  }
  pose.look(out.length > 7 ? "smug" : "doubting");
  yield* wait(0.45);
}

/** You have four, and they aren't even sharp, and you are still coming. */
function* fear(s: Workshop): Script {
  const { pose } = s;
  s.press(false);
  pose.x = -20;
  pose.look("careful");
  yield* wait(0.3);
  pose.look("alarmed");
  pose.big = 0.9;
  pose.perk = 0.82;
  pose.lean = -0.1;
  pose.grip = 4;
  yield* wait(0.8);
  // Farther, then.
  pose.rest();
  pose.look("cross", s.atStone);
  pose.start(0, 0, 2);
  pose.x = 7;
  yield* wait(0.12);
  pose.tall = -0.07;
  yield* work(s, 6);
}

/** With his eye shut, on the beat, all for himself; and then all for you. */
function* flourish(s: Workshop): Script {
  const { pose } = s;
  pose.look("bracing");
  yield* work(s, 4);
  s.press(false);
  s.twirl();
  pose.x = -18;
  pose.start(0, -170, 1);
  pose.look("smug");
  yield* wait(0.42);
  pose.round = s.showing(s.edge, -0.75);
  pose.tall = 0.17;
  pose.perk = 1.14;
  yield* wait(0.75);
}

/** Round and round, shining, and round the other way to see the other side. */
function* preen(s: Workshop): Script {
  const { pose } = s;
  pose.look("easy", s.atStone);
  yield* work(s, 1);
  yield* lift(s, 0.3);
  pose.look("thrilled", s.atEdge);
  pose.lean = 0.3;
  yield* wait(0.45);
  pose.lean = -0.3;
  yield* wait(0.45);
  pose.look("smug");
  pose.tall = 0.15;
  yield* wait(0.55);
}

/** The next lot goes off down the road at you, and he hangs over the edge to see if it got there. */
function* fling(s: Workshop): Script {
  const { pose } = s;
  pose.rest();
  pose.look("easy", s.atStone);
  yield* work(s, 3);
  s.press(false);
  pose.look("curious");
  pose.x = 26;
  pose.y = 26;
  pose.round = s.showing(s.edge, -0.1);
  pose.lean = 0.2;
  yield* wait(0.55);
  pose.x = pose.y = 0;
  if (s.whim() < 0.5) {
    pose.look("smug");
    pose.perk = 1.12;
    s.laugh(0.8);
    yield* wait(0.8);
  } else {
    // Missed.
    pose.look("cross");
    pose.tall = -0.08;
    pose.start(0, 110, -1.6);
    yield* wait(0.5);
  }
}

/** Himself, at five. He knows him. Back, and through it, and he doesn't look round. Not until it's done. */
export function* cutPicture(s: Workshop, b: Bench): Script {
  const { pose } = s;
  const there = () => s.from(picture(b));
  s.press(false);
  s.whirl(4);
  pose.look("sorry", there);
  pose.big = 0.95;
  yield* wait(0.42);
  pose.look("careful");
  yield* wait(0.2);
  pose.big = 1;
  pose.look("bracing");
  s.whirl(15);
  pose.x = -34;
  yield* wait(0.45);
  pose.x = 130;
  yield* wait(0.27);
  s.slice(b);
  yield* wait(0.5);
  s.whirl(3);
  pose.look("smug", [s.way, -0.5]);
  pose.tall = 0.12;
  yield* wait(0.45);
  // Well. Perhaps once.
  pose.look("sorry", () => {
    const [x, y] = there();
    return toward(x, y + 1.2);
  });
  pose.tall = -0.05;
  pose.perk = 0.9;
  yield* wait(0.65);
  pose.look("cross");
  pose.start(0, 0, 2.4);
  pose.perk = 1.1;
  yield* wait(0.35);
  s.finished = true;
}

/** Whatever there is to do at bench `at`, for as long as he is there. */
export function* sharpen(s: Workshop, at: number): Script {
  if (at < 2) {
    if (!s.bold) {
      yield* firstTouch(s);
      s.bold = true;
    }
    yield* wary(s);
  }
  if (at === 8) for (;;) yield* fling(s);
  const first = [[inspect], [inspect, fear], [inspect, show], [showOff], [count, fear], [flourish, count], [preen]][at];
  if (at > 1 && at !== 3) yield* work(s, 2);
  for (const go of first) {
    yield* go(s);
    s.pose.rest();
    s.pose.look("careful", s.atStone);
  }
  const any = [inspect, show, showOff, count, fear, flourish];
  for (let last = first[0]; ; ) {
    s.pose.rest();
    s.pose.look(at < 4 ? "careful" : "easy", s.atStone);
    yield* work(s, 3 + Math.floor(s.whim() * 4));
    const others = any.filter((q) => q !== last);
    last = others[Math.floor(s.whim() * others.length)];
    yield* last(s);
  }
}

/** The way round he has to be for point `i` to be pointing `a`, on the side his tools are. */
export const roundFor = (spin: number, limb: number, a: number, way: number): number => spin + turnTo(limb, way > 0 ? a : Math.PI - a);
