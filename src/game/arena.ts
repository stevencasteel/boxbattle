import { FLOOR, L, LANE_W, R, laneX } from "./tuning";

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
  /** Seconds until it can ring again. */
  rest: number;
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
}

const bell = (x: number, y: number, size: number, letter: string | null, born: number): Bell => ({
  x,
  y,
  w: size,
  h: size,
  letter,
  ring: 0,
  rest: 0,
  born,
  a: 0,
  av: 0,
  lift: 0,
  liftV: 0,
  sq: 0,
  sqV: 0,
  falling: null,
});

interface Layout {
  slabs: { id: string; solid?: boolean; lane: number; lanes: number; y: number; glide?: number; sinks?: boolean }[];
  bells: { x: number; y: number }[];
  start: { x: number; y: number };
}

/**
 * The ground is taken away. First there is a hole in it; then most of it is hole and the ledges won't
 * keep still; then there is none, and what's left goes under if you stay.
 */
export const PHASE_LAYOUTS: readonly Layout[] = [
  {
    slabs: [
      { id: "fl", solid: true, lane: 0, lanes: 3, y: FLOOR },
      { id: "fr", solid: true, lane: 5, lanes: 3, y: FLOOR },
      { id: "a", lane: 0, lanes: 1, y: 610 },
      { id: "b", lane: 7, lanes: 1, y: 610 },
      { id: "c", lane: 3, lanes: 2, y: 730 },
    ],
    bells: [
      { x: laneX(2), y: 500 },
      { x: laneX(6), y: 500 },
    ],
    start: { x: 212, y: FLOOR - 20 },
  },
  {
    slabs: [
      { id: "fl", solid: true, lane: 0, lanes: 1.5, y: FLOOR },
      { id: "fr", solid: true, lane: 6.5, lanes: 1.5, y: FLOOR },
      { id: "a", lane: 2, lanes: 1, y: 770, glide: 58 },
      { id: "b", lane: 5, lanes: 1, y: 770, glide: -58 },
      { id: "c", lane: 3.5, lanes: 1, y: 610 },
    ],
    bells: [
      { x: laneX(1), y: 590 },
      { x: laneX(7), y: 590 },
      { x: 500, y: 330 },
    ],
    start: { x: 126, y: FLOOR - 20 },
  },
  {
    slabs: [
      { id: "a", lane: 1, lanes: 1, y: 780, sinks: true },
      { id: "b", lane: 6, lanes: 1, y: 780, sinks: true },
      { id: "c", lane: 3.5, lanes: 1, y: 850, sinks: true },
    ],
    bells: [
      { x: laneX(1), y: 560 },
      { x: laneX(7), y: 560 },
      { x: laneX(3), y: 690 },
      { x: laneX(5), y: 690 },
    ],
    start: { x: laneX(1.5), y: 760 },
  },
];

export const OPEN_FLOOR: Layout = {
  slabs: [{ id: "fl", solid: true, lane: 0, lanes: 8, y: FLOOR }],
  bells: [],
  start: { x: 150, y: FLOOR - 20 },
};

const LEDGE_H = 14;

export class Arena {
  slabs: Slab[] = [];
  bells: Bell[] = [];
  /** Letters that hit home this tick. */
  landed: Bell[] = [];

  /** Move to a layout. Slabs with matching ids travel; the rest leave or arrive. */
  morph(layout: Layout, instant: boolean, bellsIn = 0): void {
    const next = new Map(layout.slabs.map((s) => [s.id, s]));
    for (const s of this.slabs) {
      const to = next.get(s.id);
      if (to && !s.leaving) {
        s.tx = laneX(to.lane);
        s.tw = to.lanes * LANE_W;
        s.ty = to.y;
        s.glide = to.glide ?? 0;
        s.sinks = to.sinks ?? false;
        s.sunk = 0;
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
        id: to.id,
        solid,
        x: solid ? x : x + w / 2,
        y: solid ? 1060 : to.y,
        w: solid ? w : 0,
        h: solid ? 200 : LEDGE_H,
        tx: x,
        ty: to.y,
        tw: w,
        dx: 0,
        glide: to.glide ?? 0,
        sinks: to.sinks ?? false,
        sunk: 0,
        loaded: false,
        t: 0,
        delay: 0,
        leaving: false,
        dip: 0,
        dipV: 0,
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
    this.bells = layout.bells.map((b) => bell(b.x, b.y, 46, null, instant ? 1 : -bellsIn * 1.8));
  }

  /** The title drops in a letter at a time. */
  spell(letters: readonly { c: string; x: number; y: number; s: number }[]): void {
    this.bells = letters.map((l, i) => ({ ...bell(l.x + l.s / 2, l.y + l.s / 2, l.s, l.c, 1), lift: 620 + i * 95 }));
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-4.2 * dt);
    this.landed.length = 0;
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
      s.x += (s.tx + sway - s.x) * (s.glide && s.t > 2 ? 1 : k);
      s.y += (s.ty + s.sunk - s.y) * (s.sinks ? Math.min(1, 14 * dt) : k);
      s.w += (s.tw - s.w) * k;
      s.dx = s.x - was;
      s.loaded = false;
    }
    this.slabs = this.slabs.filter((s) => !(s.leaving && s.delay <= 0 && (s.solid ? s.y > 1040 : s.w < 6)));
    for (const b of this.bells) {
      b.rest = Math.max(0, b.rest - dt);
      b.ring = Math.max(0, b.ring - dt * 1.8);
      b.born = Math.min(1, b.born + dt * 1.8);
      const stiff = b.letter ? 260 : 26;
      b.av += (-stiff * b.a - (b.letter ? 11 : 1.5) * b.av) * dt;
      b.a += b.av * dt;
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
  }

  /** The highest solid ground at this x, or null over open spikes. */
  groundAt(x: number): number | null {
    for (const s of this.slabs) if (s.solid && x >= s.x && x <= s.x + s.w && s.y < 940) return s.y;
    return null;
  }
}

export const clampX = (x: number, pad: number) => Math.max(L + pad, Math.min(R - pad, x));
