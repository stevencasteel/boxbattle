import { FLOOR, LANE_W, T, laneX } from "@/game/tuning";

/** What there is to stand on: what a slab is, how the ground of a place is written down, and how it moves. */

/** Which place something belongs to: the corner we are in, the road out of it, or the corner after that. */
export type Place = "here" | "road" | "next";

/**
 * Things to stand on that move because you do. How each of them does is in rigs.ts.
 *
 * swing   a plank on two long ropes. It goes the way you were going when you landed.
 * pulley  goes down under you, and its weight goes up. Step off and it comes back a little too far.
 * scale   two of them on one bar. Whatever you do to this one happens to that one the other way up.
 * slat    one of a row, laced together. The row sags where you are.
 */
export type Rig = "swing" | "pulley" | "scale" | "slat";

/** Something to stand on. Solids block from every side; ledges only catch you on the way down. */
export interface Slab {
  id: string;
  solid: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where it belongs, and how wide it is there. */
  tx: number;
  ty: number;
  tw: number;
  /** How far it moved sideways this tick, so it can carry whoever is on it. */
  dx: number;
  /** Which place it is part of. */
  of: Place;

  // Coming and going.
  /** Seconds it has been on its way. */
  t: number;
  /** Seconds before it starts moving to its target. */
  delay: number;
  leaving: boolean;
  /** Not there, or not out of the way, until this opens. */
  needs: string | null;
  /** For a door, which way it slides when that does. */
  slides: { dx: number; dy: number } | null;
  /** For a ledge, how wide it will be, once it is there. */
  span: number;

  // Somebody on it.
  loaded: boolean;
  wasLoaded: boolean;
  /** Springs down a little when landed on. */
  dip: number;
  dipV: number;
  /** Sinks under weight, and climbs back without it. */
  sinks: boolean;
  /** How far down it has been taken, by that or by its rig. */
  sunk: number;
  /** What it hangs from, and so how it gives when somebody lands on it. */
  rig: Rig | null;
  /** The ceiling it is tied to. */
  loft: number;
  /** For a swing, how far over it is, in radians; and for any rig, how fast it is going. */
  tilt: number;
  rigV: number;

  // Breaking, and what is on it.
  /** Strikes from above before it breaks, for a floor that will; and how many it started with. */
  hits: number;
  hitsMax: number;
  /** The pieces those light. */
  marks: readonly number[];
  /** Covered in thorns on top: nowhere to stand. */
  thorny: boolean;
}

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
  of,
  t: 0,
  delay: 0,
  leaving: false,
  needs: null,
  slides: null,
  span: 0,
  loaded: false,
  wasLoaded: false,
  dip: 0,
  dipV: 0,
  sinks: false,
  sunk: 0,
  rig: null,
  loft: T,
  tilt: 0,
  rigV: 0,
  hits: 0,
  hitsMax: 0,
  marks: [],
  thorny: false,
});

// --- the ground of a corner ----------------------------------------------------------------------------------------

/** One piece of it, measured in lanes. */
interface Ledge {
  id: string;
  solid?: boolean;
  lane: number;
  lanes: number;
  y: number;
  sinks?: boolean;
  rig?: Rig;
}

export interface Layout {
  slabs: readonly Ledge[];
  /** Where you begin. */
  start: { x: number; y: number };
}

export const LEDGE_H = 14;
const SOLID_H = 200;
/** Where solid ground goes to, and comes from. */
const BELOW = 1060;

export const OPEN_FLOOR: Layout = {
  slabs: [{ id: "fl", solid: true, lane: 0, lanes: 8, y: FLOOR }],
  start: { x: 150, y: FLOOR - 20 },
};

/** A row of slats from here to there, climbing `rise` on the way. No step in it can be more than you would walk up. */
export function bridge(lane: number, lanes: number, y: number, rise: number): Ledge[] {
  const n = Math.round(lanes * 3.75);
  return Array.from({ length: n }, (_, i): Ledge => {
    const u = (i + 0.5) / n;
    return { id: `s${i}`, lane: lane + (i / n) * lanes, lanes: lanes / n - 0.03, y: y - rise * u + 40 * u * (1 - u), rig: "slat" };
  });
}

/** A piece of a layout, where it belongs. */
export function lay(l: Ledge, of: Place, ox = 0, oy = 0): Slab {
  const s = slab(l.id, of, !!l.solid, laneX(l.lane) + ox, l.y + oy, l.lanes * LANE_W, l.solid ? SOLID_H : LEDGE_H);
  return { ...s, sinks: l.sinks ?? false, rig: l.rig ?? null, loft: T + oy };
}

/** Move to a layout. Slabs with matching ids travel; the rest leave or arrive. */
export function morph(slabs: Slab[], layout: Layout): void {
  const next = new Map(layout.slabs.map((l) => [l.id, l]));
  for (const s of slabs) {
    if (s.leaving) continue;
    const to = next.get(s.id);
    if (to) {
      next.delete(s.id);
      const { tx, ty, tw, sinks, rig } = lay(to, s.of);
      Object.assign(s, { tx, ty, tw, sinks, rig, sunk: 0, tilt: 0, rigV: 0, t: 0, delay: 0 });
      continue;
    }
    // Solid ground sinks last, so there is time to be somewhere else.
    s.leaving = true;
    s.delay = s.solid ? 1.2 : 0;
    if (s.solid) s.ty = BELOW;
    else {
      s.tx = s.x + s.w / 2;
      s.tw = 0;
    }
  }
  for (const l of next.values()) {
    const s = lay(l, "here");
    // Up out of the floor, or out from its middle.
    if (s.solid) s.y = BELOW;
    else {
      s.x += s.w / 2;
      s.w = 0;
    }
    slabs.push(s);
  }
}

/** Where it was going, now. */
export function settle(s: Slab): void {
  [s.x, s.y, s.w] = [s.tx, s.ty, s.tw];
}

/** What it was waiting for has happened. */
export function release(s: Slab): void {
  if (s.slides) {
    s.tx += s.slides.dx;
    s.ty += s.slides.dy;
  } else {
    s.tw = s.span;
    s.tx = s.x - s.span / 2;
  }
}

/** One tick of getting to where it belongs, by way of whatever is standing on it. */
export function moveSlab(s: Slab, dt: number): void {
  s.dx = 0;
  s.dipV += (-420 * s.dip - 22 * s.dipV) * dt;
  s.dip += s.dipV * dt;
  if (s.delay > 0) {
    s.delay -= dt;
    return;
  }
  s.t += dt;
  const was = s.x;
  if (s.sinks) s.sunk = s.loaded ? Math.min(220, s.sunk + (26 + s.sunk * 0.9) * dt) : Math.max(0, s.sunk - 120 * dt);
  // A door doesn't dawdle.
  const k = 1 - Math.exp(-(s.needs ? 8 : 4.2) * dt);
  const over = s.rig === "swing" ? Math.sin(s.tilt) * (s.ty - s.loft) : 0;
  s.x += (s.tx + over - s.x) * (s.rig && s.t > 2 ? 1 : k);
  s.y += (s.ty + s.sunk - s.y) * (s.sinks || s.rig ? Math.min(1, 14 * dt) : k);
  s.w += (s.tw - s.w) * k;
  s.dx = s.x - was;
  s.loaded = false;
}

/** It was leaving, and it has left. */
export const gone = (s: Slab): boolean => s.leaving && s.delay <= 0 && (s.solid ? s.y > 1040 : s.w < 6);

export function shiftSlab(s: Slab, dx: number, dy: number): void {
  s.x += dx;
  s.tx += dx;
  s.y += dy;
  s.ty += dy;
  s.loft += dy;
}
