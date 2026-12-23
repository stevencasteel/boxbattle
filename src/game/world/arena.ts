import { TAU } from "@/engine/math";
import { strips, tally, wheelAt, type RoadPlan, type WheelDef, type Way } from "./roads";
import { FLOOR, LANE_W, T, laneX } from "@/game/tuning";
import type { Hung } from "./wards";

/** Something to stand on. Solids block from every side; ledges only catch you on the way down. */
export interface Slab {
  id: string;
  solid: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where it belongs. */
  tx: number;
  ty: number;
  tw: number;
  /** How far it moved sideways this tick, so it can carry whoever is on it. */
  dx: number;
  /** Slides back and forth this far either side of home. */
  glide: number;
  /** Sinks under weight, and climbs back without it. */
  sinks: boolean;
  sunk: number;
  loaded: boolean;
  t: number;
  /** Seconds before it starts moving to its target. */
  delay: number;
  leaving: boolean;
  /** Springs down a little when landed on. */
  dip: number;
  dipV: number;
  /** Which place it belongs to: the corner we are in, the road out of it, or the corner after that. */
  of: Place;
  /** Nowhere on top of it to stand. */
  bare: boolean;
  /** Not there, or not out of the way, until this opens. */
  needs: string | null;
  /** Where a door goes when it does. */
  way: { dx: number; dy: number } | null;
  /** How wide a ledge will be, once it is there. */
  span: number;
  /** Strikes from above before it breaks, for a floor that will; and how many it started with. */
  hits: number;
  whole: number;
  /** The pieces those light. */
  marks: readonly number[];
  /** What it hangs from, and so how it gives when somebody lands on it; and how far along that has taken it. */
  rig: Rig | null;
  /** The ceiling it is tied to. */
  loft: number;
  q: number;
  qv: number;
  /** Was somebody on it a moment ago? */
  was: boolean;
}

/**
 * Things to stand on that move because you do.
 *
 * swing   a plank on two long ropes. It goes the way you were going when you landed.
 * pulley  goes down under you, and its weight goes up. Step off and it comes back a little too far.
 * scale   two of them on one bar. Whatever you do to this one happens to that one the other way up.
 * slat    one of a row, laced together. The row sags where you are.
 */
export type Rig = "swing" | "pulley" | "scale" | "slat";

type Place = "here" | "road" | "next";

export interface Thorns {
  x: number;
  y: number;
  w: number;
  h: number;
  way: Way;
}

export interface Wheel {
  def: WheelDef;
  /** Which road it is on is remembered here, for when everything moves over. */
  ox: number;
  oy: number;
  x: number;
  y: number;
  px: number;
  py: number;
  r: number;
  a: number;
  /** Kicked by being struck. */
  kick: number;
}

/** Safe to touch, good to strike. In the title these are the letters. */
export interface Bell {
  x: number;
  y: number;
  w: number;
  h: number;
  letter: string | null;
  /** Fades after it is struck; colours the letters. */
  ring: number;
  /** Seconds until it is itself again. Until then it will still hold you up, but not as far. */
  rest: number;
  /** How long that was to begin with. */
  spent: number;
  /** Which note it has, from the first time it was struck; -1 before that. */
  tone: number;
  /** 0 to 1 as it arrives; below zero it is still waiting to. */
  born: number;
  /** Pendulum for bells, wobble for letters. */
  a: number;
  av: number;
  /** Letters: height above where they belong, as they drop in, and how squashed the landing left them. */
  lift: number;
  liftV: number;
  sq: number;
  sqV: number;
  falling: { vx: number; vy: number; va: number } | null;
  /** Where the thread is tied. */
  hook: number;
  of: Place;
  /** Not there until this opens. */
  needs: string | null;
  /** Beads still on it, and how many there were. When they have gone, `gives` opens. */
  beads: number;
  count: number;
  gives: string | null;
  /** Where it goes next, each time it is struck. */
  rail: [number, number][] | null;
  at: number;
  /** The pieces of the scene that are its own, in the order it lights them. */
  marks: readonly number[];
  /** One of his court comes to sit on this one; and while they have hold of it, it will hold you up but can't be rung. */
  guard: boolean;
  held: boolean;
  /** How far it swings, as in ward.ts, from where; how far through that it is; how much wider than that, and how much of that is on its way. */
  sway: Hung["sway"] | null;
  home: { x: number; y: number };
  phase: number;
  wide: number;
  push: number;
  hat: Hat | null;
  /** Its place in the tune, from 1; and whether its tag has turned over to say so, 0 to 1. */
  nth: number;
  tag: number;
  /** Seconds left of shaking its head. */
  no: number;
  /** Catching the light, 1 to 0: somebody has hit the thing this would have opened. */
  glint: number;
  /** How far it is to be drawn up out of the way, and how far it has been. */
  up: number;
  drawn: number;
  /** How fast it is being taken along; how far that has tipped it on its thread, a little behind whatever the thread does; and its clapper, a little behind that. */
  pull: number;
  tip: number;
  tipV: number;
  clap: number;
  clapV: number;
  /** Being slid along to somewhere else; and being drawn back up, because it isn't wanted. */
  to: [number, number] | null;
  going: boolean;
}

/** A folded paper hat. Down on the bell, or off it and on its way up its own thread. */
export interface Hat {
  on: boolean;
  /** How much of the way down on to the bell it has come. */
  down: number;
  sq: number;
  sqV: number;
  a: number;
  av: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
}

const bell = (x: number, y: number, size: number, letter: string | null, born: number): Bell => ({
  x,
  y,
  w: size,
  h: size,
  letter,
  ring: 0,
  rest: 0,
  spent: 1,
  tone: -1,
  born,
  a: 0,
  av: 0,
  lift: 0,
  liftV: 0,
  sq: 0,
  sqV: 0,
  falling: null,
  hook: T,
  of: "here",
  needs: null,
  beads: 0,
  count: 0,
  gives: null,
  rail: null,
  at: 0,
  marks: [],
  guard: false,
  held: false,
  sway: null,
  home: { x, y },
  phase: 0,
  wide: 0,
  push: 0,
  hat: null,
  nth: 0,
  tag: 0,
  no: 0,
  glint: 0,
  up: 0,
  drawn: 0,
  pull: 0,
  tip: 0,
  tipV: 0,
  clap: 0,
  clapV: 0,
  to: null,
  going: false,
});

/** Everything about a bell of his that is not where it is. */
function dress(b: Bell, h: Hung): void {
  b.marks = h.marks;
  b.sway = h.sway ?? null;
  b.home = { x: b.x, y: b.y };
  b.phase = h.sway?.[3] ?? 0;
  // It gets going once it is there.
  b.wide = -1;
  b.push = 0;
  b.hat = h.cap ? { on: true, down: 0, sq: 0, sqV: 0, a: 0, av: 0, x: 0, y: 0, vx: 0, vy: 0, t: 0 } : null;
  b.guard = h.guard ?? false;
  b.held = false;
  b.nth = h.nth ?? 0;
  b.tag = 0;
  b.beads = b.count = h.hits ?? 0;
  b.up = b.drawn = 0;
}

function hung(h: Hung, born: number, ox = 0, oy = 0): Bell {
  const b = bell(h.x + ox, h.y + oy, 46, null, born);
  dress(b, h);
  b.hook = T + oy;
  return b;
}

interface Ledge {
  id: string;
  solid?: boolean;
  lane: number;
  lanes: number;
  y: number;
  glide?: number;
  sinks?: boolean;
  rig?: Rig;
}

export interface Layout {
  slabs: readonly Ledge[];
  start: { x: number; y: number };
}

/** A row of slats from here to there, climbing `rise` on the way. No step in it can be more than you would walk up. */
export function bridge(lane: number, lanes: number, y: number, rise: number): Ledge[] {
  const n = Math.round(lanes * 3.75);
  return Array.from({ length: n }, (_, i): Ledge => {
    const u = (i + 0.5) / n;
    return { id: `s${i}`, lane: lane + (i / n) * lanes, lanes: lanes / n - 0.03, y: y - rise * u + 40 * u * (1 - u), rig: "slat" };
  });
}

export const OPEN_FLOOR: Layout = {
  slabs: [{ id: "fl", solid: true, lane: 0, lanes: 8, y: FLOOR }],
  start: { x: 150, y: FLOOR - 20 },
};

const LEDGE_H = 14;

/** Any of it, still, and not hanging from anything. */
export const slab = (id: string, of: Place, solid: boolean, x: number, y: number, w: number, h: number): Slab => ({
  id,
  solid,
  x,
  y,
  w,
  h,
  tx: x,
  ty: y,
  tw: w,
  dx: 0,
  glide: 0,
  sinks: false,
  sunk: 0,
  loaded: false,
  t: 0,
  delay: 0,
  leaving: false,
  dip: 0,
  dipV: 0,
  of,
  bare: false,
  needs: null,
  way: null,
  span: 0,
  hits: 0,
  whole: 0,
  marks: [],
  rig: null,
  loft: T,
  q: 0,
  qv: 0,
  was: false,
});

/** Eight pipes, and eight letters if you don't count the one he is asleep in. */
const pipes = (letters: readonly { c: string; x: number; y: number; s: number }[]): number[][] => {
  const order = letters.filter((l) => l.c !== "O").sort((a, b) => a.x + a.s / 2 - (b.x + b.s / 2) || a.y - b.y);
  return letters.map((l) => (l.c === "O" ? [] : [order.indexOf(l)]));
};

export class Arena {
  slabs: Slab[] = [];
  bells: Bell[] = [];
  /** Letters that hit home this tick. */
  landed: Bell[] = [];
  thorns: Thorns[] = [];
  wheels: Wheel[] = [];
  /** The wheels' clock. */
  t = 0;
  /** What has been opened, on this road. */
  readonly opened = new Set<string>();
  /** Whoever is walking about on it. */
  body: { x: number; vx: number } | null = null;

  /** Move to a layout. Slabs with matching ids travel; the rest leave or arrive. */
  morph(layout: Layout, instant: boolean): void {
    const next = new Map(layout.slabs.map((s) => [s.id, s]));
    for (const s of this.slabs) {
      const to = next.get(s.id);
      if (to && !s.leaving) {
        s.tx = laneX(to.lane);
        s.tw = to.lanes * LANE_W;
        s.ty = to.y;
        s.glide = to.glide ?? 0;
        s.sinks = to.sinks ?? false;
        s.rig = to.rig ?? null;
        s.sunk = s.q = s.qv = 0;
        s.t = 0;
        s.delay = 0;
        next.delete(s.id);
      } else if (!s.leaving) {
        // Solid ground sinks last, so there is time to be somewhere else.
        s.leaving = true;
        s.glide = 0;
        s.delay = s.solid ? 1.2 : 0;
        if (s.solid) s.ty = 1060;
        else {
          s.tx = s.x + s.w / 2;
          s.tw = 0;
        }
      }
    }
    for (const to of next.values()) {
      const x = laneX(to.lane);
      const w = to.lanes * LANE_W;
      const solid = !!to.solid;
      this.slabs.push({
        ...slab(to.id, "here", solid, solid ? x : x + w / 2, solid ? 1060 : to.y, solid ? w : 0, solid ? 200 : LEDGE_H),
        tx: x,
        ty: to.y,
        tw: w,
        glide: to.glide ?? 0,
        sinks: to.sinks ?? false,
        rig: to.rig ?? null,
      });
    }
    if (instant) {
      this.slabs = this.slabs.filter((s) => !s.leaving);
      for (const s of this.slabs) {
        s.x = s.tx;
        s.y = s.ty;
        s.w = s.tw;
        s.delay = 0;
        s.t = 9;
      }
    }
  }

  /**
   * One bell to a piece. The ones already here slide along to the nearest place that wants one; the rest come
   * down from the ceiling, or go back up to it.
   */
  hang(set: readonly Hung[], instant: boolean, delay = 0): void {
    const spare = this.bells.filter((b) => b.of === "here" && !b.letter && !b.going);
    this.bells = this.bells.filter((b) => !b.letter || b.of !== "here");
    if (instant) {
      this.bells = this.bells.filter((b) => b.of !== "here");
      spare.length = 0;
    }
    for (const h of set) {
      const d = (b: Bell) => Math.hypot(b.x - h.x, b.y - h.y);
      const b = spare.sort((p, q) => d(p) - d(q)).shift();
      if (b) {
        b.to = [h.x, h.y];
        dress(b, h);
        b.tone = -1;
        b.rest = Math.min(b.rest, 0.3);
      } else this.bells.push(hung(h, instant ? 1 : -delay * 1.8));
    }
    for (const b of spare) {
      b.going = true;
      b.marks = [];
    }
  }

  /** Lay the road out of this corner, and the next corner at the end of it. */
  pave(p: RoadPlan, next: Layout | null, set: readonly Hung[] = []): void {
    const put = (
      id: string,
      of: Place,
      solid: boolean,
      x: number,
      y: number,
      w: number,
      h: number,
      more: Partial<Slab> & { from?: number } = {}
    ) => {
      const { from = y, ...rest } = more;
      this.slabs.push({ ...slab(id, of, solid, x, from, w, h), ty: y, ...rest });
    };
    const count = tally(p);
    this.t = 0;
    this.opened.clear();
    for (const b of p.blocks) {
      const { door } = b;
      if (door) put("door", "road", true, b.x, b.y, b.w, b.h, { needs: door.when, way: door });
      else put("block", "road", true, b.x, b.y, b.w, b.h, { bare: b.thorns?.includes("u"), from: b.from });
    }
    if (p.step) put("step", "road", false, p.step.x, p.step.y, p.step.w, LEDGE_H, { from: FLOOR });
    p.drums?.forEach((d, i) => put("drum", "road", true, d.x, d.y, d.w, d.h, { hits: d.hits, whole: d.hits, marks: count.drums[i] }));
    p.rests.forEach((r, i) =>
      put(`rest${i}`, "road", false, r.needs ? r.x : r.x - r.w / 2, r.y, r.needs ? 0 : r.w, LEDGE_H, { needs: r.needs ?? null, span: r.w })
    );
    this.bells = this.bells.filter((b) => b.of !== "here" || b.letter);
    p.bells.forEach((b, i) =>
      this.bells.push({
        ...bell(b.x, b.y, 46, null, -0.4),
        hook: b.y - 74,
        of: "road",
        needs: b.needs ?? null,
        beads: b.hits ?? 0,
        count: b.hits ?? 0,
        gives: b.gives ?? null,
        rail: b.rail ? b.rail.map(([x, y]) => [x, y]) : null,
        marks: count.bells[i],
      })
    );
    this.thorns = strips(p);
    this.wheels = p.wheels.map((def) => {
      const [x, y] = wheelAt(def, 0);
      return { def, ox: 0, oy: 0, x, y, px: x, py: y, r: def.r, a: 0, kick: 0 };
    });
    if (!next) return;
    const [ox, oy] = [p.dx * p.long, p.dy * p.long];
    for (const s of next.slabs)
      put(s.id, "next", !!s.solid, laneX(s.lane) + ox, s.y + oy, s.lanes * LANE_W, s.solid ? 200 : LEDGE_H, {
        glide: s.glide ?? 0,
        sinks: s.sinks ?? false,
        rig: s.rig ?? null,
        loft: T + oy,
      });
    for (const h of set) this.bells.push({ ...hung(h, 1, ox, oy), of: "next" });
  }

  /** Whatever was waiting for this. */
  open(id: string): void {
    this.opened.add(id);
    for (const s of this.slabs) {
      if (s.needs !== id) continue;
      if (s.way) {
        s.tx += s.way.dx;
        s.ty += s.way.dy;
      } else {
        s.tw = s.span;
        s.tx = s.x - s.span / 2;
      }
    }
    for (const b of this.bells) if (b.needs === id) b.born = -0.05;
  }

  /** Everything where it was going. */
  settle(): void {
    for (const s of this.slabs) [s.x, s.y, s.w] = [s.tx, s.ty, s.tw];
  }

  /** Everything that has been struck, as it was before. What is open stays open. */
  rewind(): void {
    for (const b of this.bells) {
      b.rest = 0;
      if (b.gives && !this.opened.has(b.gives)) b.beads = b.count;
      if (!b.rail) continue;
      b.at = 0;
      [b.x, b.y] = b.rail[0];
      b.hook = b.y - 74;
    }
  }

  /** We have arrived: the next corner becomes this one. The road is left where it is until nobody can see it. */
  shift(dx: number, dy: number): void {
    for (const s of this.slabs) {
      s.x += dx;
      s.tx += dx;
      s.y += dy;
      s.ty += dy;
      s.loft += dy;
      s.of = s.of === "next" ? "here" : "road";
      if (s.of === "road") s.id = "gone";
    }
    for (const b of this.bells) {
      b.x += dx;
      b.y += dy;
      b.hook += dy;
      b.home = { x: b.home.x + dx, y: b.home.y + dy };
      if (b.rail) b.rail = b.rail.map(([x, y]) => [x + dx, y + dy]);
      if (b.to) b.to = [b.to[0] + dx, b.to[1] + dy];
      b.of = b.of === "next" ? "here" : "road";
    }
    for (const t of this.thorns) {
      t.x += dx;
      t.y += dy;
    }
    for (const w of this.wheels) {
      w.ox += dx;
      w.oy += dy;
      w.x += dx;
      w.y += dy;
      w.px += dx;
      w.py += dy;
    }
  }

  /** Letters already standing where they belong, for someone to find. */
  stand(letters: readonly { c: string; x: number; y: number; s: number }[], ox: number, of: Place): void {
    const marks = pipes(letters);
    letters.forEach((l, i) => this.bells.push({ ...bell(l.x + l.s / 2 + ox, l.y + l.s / 2, l.s, l.c, 1), of, marks: marks[i] }));
  }

  clear(): void {
    this.slabs.length = this.bells.length = this.thorns.length = this.wheels.length = 0;
  }

  /** Struck. A bell with beads on it loses one; a bell on a rail is off to the next stop. */
  ring(b: Bell): "gives" | "runs" | "beads" | null {
    if (b.rail && b.at < b.rail.length - 1) {
      b.at++;
      return "runs";
    }
    if (!b.beads) return null;
    b.beads--;
    return b.beads || !b.gives ? "beads" : "gives";
  }

  /**
   * What everything that hangs is doing about whoever is on it. `sunk` is how far down that has taken it, and
   * for a swing `q` is how far over, in turns of its rope.
   */
  private rigs(dt: number): void {
    const row = this.slabs.filter((s) => s.rig === "slat" && !s.leaving);
    const foot = row.findIndex((s) => s.loaded);
    for (const s of this.slabs) {
      if (!s.rig || s.leaving) continue;
      const { body } = this;
      const came = s.loaded && !s.was;
      s.was = s.loaded;
      if (s.rig === "swing") {
        const long = s.ty - s.loft;
        if (came && body) s.qv += body.vx * 0.0007;
        const over = s.loaded && body ? Math.max(-1, Math.min(1, (body.x - s.x - s.w / 2) / (s.w / 2))) : 0;
        s.qv += ((-2600 / long) * s.q - 0.55 * s.qv + over * 0.2 + Math.sin(this.t * 1.9) * 0.035) * dt;
        s.q = Math.max(-0.2, Math.min(0.2, s.q + s.qv * dt));
        s.sunk = -(1 - Math.cos(s.q)) * long;
      } else if (s.rig === "slat") {
        const [i, n] = [row.indexOf(s), row.length];
        const u = (foot + 0.5) / n;
        // Most in the middle, and least at the ends, where it is tied.
        const to = foot < 0 ? 0 : 76 * u * (1 - u) * (i <= foot ? (i + 0.5) / (foot + 0.5) : (n - i - 0.5) / (n - foot - 0.5));
        s.qv += (150 * (to - s.sunk) - 11 * s.qv) * dt;
        s.sunk += s.qv * dt;
      } else {
        // The other end of the bar, if this is one of two.
        const other = s.rig === "scale" ? this.slabs.find((o) => o !== s && o.rig === "scale" && o.of === s.of && !o.leaving) : undefined;
        if (s.loaded) {
          s.qv = 26 + Math.abs(s.sunk) * 0.9 + (came ? 30 : 0);
          // It stops with its feet just out of the thorns. Being slow is one thing.
          s.sunk = Math.min(other ? 128 : 206, s.sunk + s.qv * dt);
        } else if (!other?.loaded && (!other || s.x < other.x)) {
          s.qv += (-(other ? 9 : 46) * s.sunk - (other ? 1.6 : 7) * s.qv) * dt;
          s.sunk += s.qv * dt;
        } else continue;
        if (other) [other.sunk, other.qv] = [-s.sunk, -s.qv];
      }
    }
  }

  /** Where it is on its swing, or on its way round. */
  private carry(b: Bell, dt: number): void {
    const [rx, ry, lap] = b.sway!;
    if (b.to || b.born < 1) b.wide = -1;
    else {
      b.wide += (b.push - b.wide) * (1 - Math.exp(-2.2 * dt));
      b.push *= Math.exp(-0.5 * dt);
      b.phase += dt / lap;
    }
    const a = b.phase * TAU;
    const far = 1 + b.wide;
    b.x = b.home.x + Math.sin(a) * rx * far;
    // Going round, or only up a little at either end, as anything on a thread does.
    b.y = b.home.y + (ry ? Math.cos(a) * ry * far : -((Math.sin(a) * rx * far) ** 2) / (2 * (b.home.y - b.hook)));
  }

  /** The hat has springs of its own; and once it is off, somewhere to be. */
  private wear(b: Bell, h: Hat, dt: number): void {
    h.sqV += (-330 * h.sq - 13 * h.sqV) * dt;
    h.sq += h.sqV * dt;
    if (h.on) {
      if (b.born > 0.5) h.down = Math.min(1, h.down + dt * 2.2);
      h.av += (-170 * h.a - 9 * h.av) * dt;
    } else {
      // Its thread takes it up, once it has had its moment.
      h.t += dt;
      h.vy += (h.t < 0.28 ? 900 : -3400) * dt;
      h.vx *= Math.exp(-1.6 * dt);
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.y < T - 60) b.hat = null;
    }
    h.a += h.av * dt;
  }

  /** Take down the bells on the road that are no use any more. */
  leave(done: (b: Bell) => boolean): void {
    this.bells = this.bells.filter((b) => b.of !== "road" || !done(b));
  }

  /** Forget the road. */
  sweep(): void {
    this.slabs = this.slabs.filter((s) => s.of === "here");
    this.bells = this.bells.filter((b) => b.of === "here");
    this.thorns.length = this.wheels.length = 0;
  }

  /** The title drops in a letter at a time. */
  spell(letters: readonly { c: string; x: number; y: number; s: number }[]): void {
    const marks = pipes(letters);
    this.bells = letters.map((l, i) => ({ ...bell(l.x + l.s / 2, l.y + l.s / 2, l.s, l.c, 1), lift: 620 + i * 95, marks: marks[i] }));
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-4.2 * dt);
    this.landed.length = 0;
    this.t += dt;
    for (const w of this.wheels) {
      w.px = w.x;
      w.py = w.y;
      const [x, y] = wheelAt(w.def, this.t);
      w.x = x + w.ox;
      w.y = y + w.oy;
      w.kick *= Math.exp(-3 * dt);
      w.a += (7 + w.kick * 22) * dt * (w.def.w < 0 ? -1 : 1);
    }
    this.rigs(dt);
    for (const s of this.slabs) {
      s.dx = 0;
      s.dipV += (-420 * s.dip - 22 * s.dipV) * dt;
      s.dip += s.dipV * dt;
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      s.t += dt;
      const was = s.x;
      // Ease into the glide so nobody is thrown off when it begins.
      const sway = s.glide ? Math.sin((s.t - 2) * 0.95) * s.glide * Math.max(0, Math.min(1, (s.t - 2) / 1.5)) : 0;
      if (s.sinks) s.sunk = s.loaded ? Math.min(220, s.sunk + (26 + s.sunk * 0.9) * dt) : Math.max(0, s.sunk - 120 * dt);
      // A door doesn't dawdle.
      const q = s.needs ? 1 - Math.exp(-8 * dt) : k;
      const over = s.rig === "swing" ? Math.sin(s.q) * (s.ty - s.loft) : 0;
      s.x += (s.tx + sway + over - s.x) * ((s.glide || s.rig) && s.t > 2 ? 1 : q);
      s.y += (s.ty + s.sunk - s.y) * (s.sinks || s.rig ? Math.min(1, 14 * dt) : q);
      s.w += (s.tw - s.w) * q;
      s.dx = s.x - was;
      s.loaded = false;
    }
    this.slabs = this.slabs.filter((s) => !(s.leaving && s.delay <= 0 && (s.solid ? s.y > 1040 : s.w < 6)));
    for (const b of this.bells) {
      const wasX = b.x;
      if (b.rest > 0 && b.rest <= dt && b.spent > 0.5) b.sqV -= 2.4;
      b.rest = Math.max(0, b.rest - dt);
      b.ring = Math.max(0, b.ring - dt * 1.8);
      if (b.going) b.born -= dt * 2.6;
      else if (!b.needs || this.opened.has(b.needs)) b.born = Math.min(1, b.born + dt * (b.needs ? 3.4 : 1.8));
      if (b.rail) {
        const [x, y] = b.rail[b.at];
        const go = 1 - Math.exp(-11 * dt);
        b.x += (x - b.x) * go;
        b.y += (y - b.y) * go;
        b.hook = b.y - 74;
      }
      if (b.to) {
        const go = 1 - Math.exp(-6 * dt);
        const [dx, dy] = [b.to[0] - b.home.x, b.to[1] - b.home.y];
        b.home.x += dx * go;
        b.home.y += dy * go;
        [b.x, b.y] = [b.home.x, b.home.y];
        // It swings behind its thread as it goes.
        b.av += dx * go * 0.012;
        if (Math.abs(dx) + Math.abs(dy) < 0.5) {
          [b.x, b.y] = b.to;
          b.home = { x: b.x, y: b.y };
          b.to = null;
        }
      }
      if (!b.to && b.up !== b.drawn) {
        const d = Math.abs(b.up - b.drawn) < 0.2 ? b.up - b.drawn : (b.up - b.drawn) * (1 - Math.exp(-7 * dt));
        b.drawn += d;
        b.y -= d;
        b.home.y -= d;
      }
      if (b.sway) this.carry(b, dt);
      if (b.hat) this.wear(b, b.hat, dt);
      const stiff = b.letter ? 260 : 26;
      b.av += (-stiff * b.a - (b.letter ? 11 : 1.5) * b.av) * dt;
      b.a += b.av * dt;
      b.no = Math.max(0, b.no - dt);
      b.glint = Math.max(0, b.glint - dt * 1.5);
      if (!b.letter) {
        // The thread goes, and then the bell, and then what is inside it.
        const jerk = (b.x - wasX) / dt - b.pull;
        b.pull += jerk;
        b.tipV += (-64 * (b.tip - b.a * 2.2) - 4.2 * b.tipV) * dt - jerk * 0.011;
        b.tip = Math.max(-0.7, Math.min(0.7, b.tip + b.tipV * dt));
        b.clapV += (-105 * (b.clap - b.tip) - 2.4 * b.clapV) * dt - b.tipV * 3 * dt;
        b.clap = Math.max(b.tip - 0.75, Math.min(b.tip + 0.75, b.clap + b.clapV * dt));
      }
      b.sqV += (-520 * b.sq - 16 * b.sqV) * dt;
      b.sq += b.sqV * dt;
      if (b.lift > 0) {
        b.liftV -= 5200 * dt;
        b.lift += b.liftV * dt;
        if (b.lift <= 0) {
          b.lift = 0;
          b.sqV = Math.min(5, -b.liftV / 420);
          b.liftV = 0;
          this.landed.push(b);
        }
      }
      if (b.falling) {
        b.falling.vy += 1700 * dt;
        b.x += b.falling.vx * dt;
        b.y += b.falling.vy * dt;
        b.a += b.falling.va * dt;
        b.av = 0;
      }
    }
    this.bells = this.bells.filter((b) => !b.going || b.born > 0);
  }

  /** The highest solid ground at this x, or null over open spikes. */
  groundAt(x: number): number | null {
    for (const s of this.slabs) if (s.solid && s.of === "here" && x >= s.x && x <= s.x + s.w && s.y < 940) return s.y;
    return null;
  }

  /** Something big has gone by, close enough to set the bells swinging. It takes a stroke to ring one. */
  brush(x: number, y: number, r: number, vx: number): void {
    for (const b of this.bells) {
      if (b.of !== "here" || Math.hypot(b.x - x, b.y - y) > r) continue;
      b.av += Math.max(-0.05, Math.min(0.05, vx * 0.00008));
    }
  }

  /** Is this inside something? */
  within(x: number, y: number): boolean {
    return this.slabs.some((s) => s.solid && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  }

  /** The thorns this box is touching, forgiving the tips. */
  pricks(x0: number, y0: number, x1: number, y1: number, ease = 7): Thorns | null {
    return this.thorns.find((t) => x1 > t.x + ease && x0 < t.x + t.w - ease && y1 > t.y + ease && y0 < t.y + t.h - ease) ?? null;
  }
}
