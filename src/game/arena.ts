import { FLOOR, L, LANE_W, R, laneX } from "./tuning";

/** Something to stand on. Solids block from every side; ledges only catch you on the way down. */
export interface Slab {
  id: string;
  solid: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  tx: number;
  ty: number;
  tw: number;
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
  /** The note it last rang, for the wobble. */
  ring: number;
  swing: number;
  /** Seconds until it can ring again. */
  rest: number;
  /** 0 to 1 as it arrives; below zero it is still waiting to. */
  born: number;
  falling: { vx: number; vy: number; a: number; va: number } | null;
}

interface Layout {
  slabs: { id: string; solid?: boolean; lane: number; lanes: number; y: number }[];
  bells: { x: number; y: number }[];
  start: { x: number; y: number };
}

/** The ground is taken away a lane at a time until there is none. */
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
      { id: "a", lane: 2, lanes: 1, y: 760 },
      { id: "b", lane: 5, lanes: 1, y: 760 },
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
      { id: "a", lane: 1, lanes: 1, y: 790 },
      { id: "b", lane: 6, lanes: 1, y: 790 },
      { id: "c", lane: 3.5, lanes: 1, y: 860 },
    ],
    bells: [
      { x: laneX(1), y: 560 },
      { x: laneX(7), y: 560 },
      { x: laneX(3), y: 690 },
      { x: laneX(5), y: 690 },
    ],
    start: { x: laneX(1.5), y: 770 },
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

  /** Move to a layout. Slabs with matching ids travel; the rest leave or arrive. */
  morph(layout: Layout, instant: boolean, bellsIn = 0): void {
    const next = new Map(layout.slabs.map((s) => [s.id, s]));
    for (const s of this.slabs) {
      const to = next.get(s.id);
      if (to && !s.leaving) {
        s.tx = laneX(to.lane);
        s.tw = to.lanes * LANE_W;
        s.ty = to.y;
        s.delay = 0;
        next.delete(s.id);
      } else if (!s.leaving) {
        // Solid ground sinks last, so there is time to be somewhere else.
        s.leaving = true;
        s.delay = s.solid ? 1.1 : 0;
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
      }
    }
    this.bells = layout.bells.map((b) => ({ x: b.x, y: b.y, w: 46, h: 46, letter: null, ring: 0, swing: 0, rest: 0, born: instant ? 1 : -bellsIn * 1.8, falling: null }));
  }

  update(dt: number): void {
    const k = 1 - Math.exp(-4.2 * dt);
    for (const s of this.slabs) {
      if (s.delay > 0) {
        s.delay -= dt;
        continue;
      }
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      s.w += (s.tw - s.w) * k;
      s.dipV += (-420 * s.dip - 22 * s.dipV) * dt;
      s.dip += s.dipV * dt;
    }
    this.slabs = this.slabs.filter((s) => !(s.leaving && s.delay <= 0 && (s.solid ? s.y > 1040 : s.w < 6)));
    for (const b of this.bells) {
      b.rest = Math.max(0, b.rest - dt);
      b.ring = Math.max(0, b.ring - dt * 1.6);
      b.swing += dt;
      b.born = Math.min(1, b.born + dt * 1.8);
      if (b.falling) {
        b.falling.vy += 1500 * dt;
        b.x += b.falling.vx * dt;
        b.y += b.falling.vy * dt;
        b.falling.a += b.falling.va * dt;
      }
    }
  }

  /** The highest thing to stand on at this x, or null over open spikes. */
  groundAt(x: number): number | null {
    for (const s of this.slabs) if (s.solid && x >= s.x && x <= s.x + s.w && s.y < 940) return s.y;
    return null;
  }
}

export const clampX = (x: number, pad: number) => Math.max(L + pad, Math.min(R - pad, x));
