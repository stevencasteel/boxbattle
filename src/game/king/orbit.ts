import { TAU, clamp, lerp } from "@/engine/math";
import type { At } from "@/game/world/wards";
import { SUN } from "@/game/tuning";

/**
 * The way the king goes round the sun in the last fight, when no attack is moving him: a real orbit, seen from one
 * side. The sun is at one focus of it, and the line between them sweeps out equal areas in equal times, so he comes
 * by the sun in a rush and hangs at the far end. Seen from the side it is flatter, and both of those are still true.
 */

/** One orbit. `far` is the way from the sun to the end of it that is farthest off. */
export interface Ellipse {
  far: At;
  /** From the middle of it to its side, halfway along. */
  side: At;
  /** How far from being a circle: 0 is one, and by 1 he would never come back. */
  e: number;
}

/** His two: out of the way of the bells behind a shield, and without one, down to where you are. `lap` is seconds round either. */
export interface Orbits {
  shut: Ellipse;
  open: Ellipse;
  lap: number;
}

/** How many places round it are looked at to find the nearest. */
const PLACES = 72;

const between = (a: Ellipse, b: Ellipse, t: number): Ellipse => ({
  far: [lerp(a.far[0], b.far[0], t), lerp(a.far[1], b.far[1], t)],
  side: [lerp(a.side[0], b.side[0], t), lerp(a.side[1], b.side[1], t)],
  e: lerp(a.e, b.e, t),
});

/** Where he is on it, `angle` being how far round its middle from the end nearest the sun. */
function place({ far, side, e }: Ellipse, angle: number): At {
  const along = (e - Math.cos(angle)) / (1 + e);
  const across = Math.sin(angle);
  return [SUN.x + far[0] * along + side[0] * across, SUN.y + far[1] * along + side[1] * across];
}

/** That angle, from how much of the area has been swept: Kepler's M = E - e sin E, which can only be solved by getting nearer. */
function angleAt(swept: number, e: number): number {
  let angle = swept + e * Math.sin(swept);
  for (let i = 0; i < 4; i++) angle -= (angle - e * Math.sin(angle) - swept) / (1 - e * Math.cos(angle));
  return angle;
}

export class Orbit {
  /** Area swept since he was last nearest the sun, as an angle: it only ever goes up steadily. */
  private swept = Math.PI;
  private angle = Math.PI;
  /** Which orbit it is: 0 the one behind a shield, 1 the other, and on his way between them, something of both. */
  private down = 0;
  private now: Ellipse;

  constructor(private readonly ways: Orbits) {
    this.now = ways.shut;
  }

  /** Where he ought to be. */
  get at(): At {
    return place(this.now, this.angle);
  }

  /** How fast he is going round, from 0 at the far end to 1 at the near one. By ear: twice as fast is always as much more. */
  get speed(): number {
    const { e } = this.now;
    return clamp(Math.log((1 + e) / (1 - e * Math.cos(this.angle))) / Math.log((1 + e) / (1 - e)), 0, 1);
  }

  /** From the far end, where he hangs. */
  startFar(): void {
    this.swept = this.angle = Math.PI;
  }

  /** On at the nearest place to this; if he is `open`, the nearest on the way out to the far end, so that he is always slowing down, towards where he can be got at. */
  join(x: number, y: number, open: boolean): void {
    const way = open ? this.ways.open : this.ways.shut;
    [this.now, this.down] = [way, open ? 1 : 0];
    const [from, round] = open ? [TAU * 0.28, TAU * 0.22] : [0, TAU];
    let best = Infinity;
    for (let i = 0; i <= PLACES; i++) {
      const angle = from + (round * i) / PLACES;
      const [px, py] = place(way, angle);
      const d = Math.hypot(px - x, py - y);
      if (d < best) [best, this.angle] = [d, angle];
    }
    this.swept = this.angle - way.e * Math.sin(this.angle);
  }

  /** `open` tips it down towards you; and up again. */
  update(open: boolean, dt: number): void {
    const { shut, open: low, lap } = this.ways;
    this.down += clamp((open ? 1 : 0) - this.down, -1.6 * dt, 1.6 * dt);
    this.now = this.down <= 0 ? shut : this.down >= 1 ? low : between(shut, low, this.down);
    this.swept = (this.swept + (TAU / lap) * dt) % TAU;
    this.angle = angleAt(this.swept, this.now.e);
  }
}
