import { T } from "@/game/tuning";
import type { Place } from "../ground";
import type { Hung } from "../wards";
import { hatOn, type Hat } from "./hat";
import { swingOf, type Swing } from "./swinging";

/** Safe to touch, good to strike. The letters of the title are bells too. */
export interface Bell {
  x: number;
  y: number;
  w: number;
  h: number;
  of: Place;
  /** Where the thread is tied. */
  hook: number;
  /** Where it hangs, for one that swings about that. */
  home: { x: number; y: number };
  /** The pieces of the scene that are its own, in the order it lights them. */
  marks: readonly number[];
  /** Not there until this opens. */
  needs: string | null;
  /** 0 to 1 as it arrives; below zero it is still waiting to. */
  born: number;

  // Being moved.
  /** Being slid along to somewhere else. */
  to: [number, number] | null;
  /** Being drawn back up, because it isn't wanted. */
  going: boolean;
  /** How far it is to be drawn up out of the way, and how far it has been. */
  raise: number;
  raised: number;

  // Having been struck.
  /** Fades after it is struck; colours the letters. */
  ring: number;
  /** Seconds until it is itself again. Until then it will still hold you up, but not as far. */
  rest: number;
  /** How long that was to begin with. */
  restFull: number;
  /** Which note it has, from the first time it was struck; -1 before that. */
  tone: number;
  /** Seconds left of shaking its head. */
  refusing: number;
  /** Catching the light, 1 to 0: somebody has hit the thing this would have opened. */
  glint: number;

  // How it hangs. A picture only.
  /** A pendulum for bells, a wobble for letters. */
  a: number;
  av: number;
  /** Squashed, by being struck or by landing. */
  sq: number;
  sqV: number;
  /** How fast it is being taken along; */
  pull: number;
  /** how far that has tipped it on its thread, a little behind whatever the thread does; */
  tip: number;
  tipV: number;
  /** and its clapper, a little behind that. */
  clap: number;
  clapV: number;

  // What there may be to it besides hitting it.
  /** Letters: which; how high above where they belong, as they drop in; and coming down for good. See letters.ts. */
  letter: string | null;
  lift: number;
  liftV: number;
  falling: { vx: number; vy: number; va: number } | null;
  /** Swings, or goes round. See swinging.ts. */
  swing: Swing | null;
  /** Wears one. See hat.ts. */
  hat: Hat | null;
  /** One of his court comes to sit on this one; and while they have hold of it, it will hold you up but can't be rung. */
  guard: boolean;
  held: boolean;
  /** Its place in the tune, from 1; and whether its tag has turned over to say so, 0 to 1. */
  nth: number;
  tag: number;
  /** Where it goes next, each time it is struck, and which of those it is at. See road.ts. */
  rail: [number, number][] | null;
  stop: number;
  /** Beads still on it, and how many there were. When they have gone, `gives` opens. */
  beads: number;
  beadsFull: number;
  gives: string | null;
}

export const makeBell = (x: number, y: number, size: number, of: Place, born: number): Bell => ({
  x,
  y,
  w: size,
  h: size,
  of,
  hook: T,
  home: { x, y },
  marks: [],
  needs: null,
  born,
  to: null,
  going: false,
  raise: 0,
  raised: 0,
  ring: 0,
  rest: 0,
  restFull: 1,
  tone: -1,
  refusing: 0,
  glint: 0,
  a: 0,
  av: 0,
  sq: 0,
  sqV: 0,
  pull: 0,
  tip: 0,
  tipV: 0,
  clap: 0,
  clapV: 0,
  letter: null,
  lift: 0,
  liftV: 0,
  falling: null,
  swing: null,
  hat: null,
  guard: false,
  held: false,
  nth: 0,
  tag: 0,
  rail: null,
  stop: 0,
  beads: 0,
  beadsFull: 0,
  gives: null,
});

/** How big across one is, if it isn't a letter. */
export const BELL_SIZE = 46;

/** Everything about a bell of his that is not where it is. A new kind of bell says here what it has to begin with. */
export function dress(b: Bell, h: Hung): void {
  b.marks = h.marks;
  b.home = { x: b.x, y: b.y };
  b.raise = b.raised = 0;
  b.swing = h.sway ? swingOf(h.sway) : null;
  b.hat = h.cap ? hatOn() : null;
  b.guard = h.guard ?? false;
  b.held = false;
  b.nth = h.nth ?? 0;
  b.tag = 0;
  b.beads = b.beadsFull = h.hits ?? 0;
}

/** One of his, on its thread. */
export function hangBell(h: Hung, of: Place, born: number, ox = 0, oy = 0): Bell {
  const b = makeBell(h.x + ox, h.y + oy, BELL_SIZE, of, born);
  dress(b, h);
  b.hook = T + oy;
  return b;
}

/**
 * Hang these up: one bell to a piece. The ones already here slide along to the nearest place that wants one; the rest
 * come down from the ceiling, `delay` seconds from now, or go back up to it. Returns the ones that are new.
 */
export function rehang(here: readonly Bell[], set: readonly Hung[], delay: number): Bell[] {
  const spare = here.filter((b) => !b.going);
  const fresh: Bell[] = [];
  for (const h of set) {
    const far = (b: Bell) => Math.hypot(b.x - h.x, b.y - h.y);
    const b = spare.sort((p, q) => far(p) - far(q)).shift();
    if (!b) {
      fresh.push(hangBell(h, "here", -delay * 1.8));
      continue;
    }
    b.to = [h.x, h.y];
    dress(b, h);
    b.tone = -1;
    b.rest = Math.min(b.rest, 0.3);
  }
  for (const b of spare) {
    b.going = true;
    b.marks = [];
  }
  return fresh;
}

export function shiftBell(b: Bell, dx: number, dy: number): void {
  b.x += dx;
  b.y += dy;
  b.hook += dy;
  b.home = { x: b.home.x + dx, y: b.home.y + dy };
  if (b.rail) b.rail = b.rail.map(([x, y]) => [x + dx, y + dy]);
  if (b.to) b.to = [b.to[0] + dx, b.to[1] + dy];
}
