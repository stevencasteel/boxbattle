import { audio } from "@/audio/audio";
import { Carton } from "./carton";
import type { Game } from "@/game/game";
import { Rope } from "@/engine/rope";

/** One in the air, between him and your thread, or on its way back to him. */
export interface Leaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  /** Over and over: which side of it you can see. */
  turn: number;
  size: number;
  /** How red it still is. */
  red: number;
  t: number;
  /** Which way it goes first. */
  way: number;
  /** He is taking it back. */
  his: boolean;
}

const GAP = 15;
/** Seconds they take to find you again. */
const BACK = 0.7;

/**
 * Six fights, and each of them gives back one square, the last of what he took to make himself bigger. A box
 * has six faces. Nobody says so until the end.
 */
export class Companions {
  /** How many you have, and how many of those have been threaded. */
  n = 0;
  on = 0;
  leaves: Leaf[] = [];
  /** What they are on. Two points for the thread, and one for each of them. */
  tail = new Rope(0, 0, 8, GAP, 0.93);
  readonly carton: Carton;
  /** Which side of you it is on, sliding from one to the other. */
  private side = -1;
  private tieX = 0;
  private tieY = 0;
  /** 1 when it is tied to you; less while it is catching up. */
  private back = 1;
  /** Let go of. Seconds since. */
  slack = 0;

  constructor(private readonly g: Game) {
    this.carton = new Carton(g);
  }

  /** How many he is without. */
  get missing(): number {
    return this.n + this.leaves.filter((q) => q.his).length;
  }

  /** A fight is won: one comes loose from him, here. */
  win(x: number, y: number): void {
    const { player: p } = this.g;
    if (!this.n++) this.follow(p.x, p.y);
    this.leaves.push({
      x,
      y,
      vx: 420 * (Math.sign(p.x - x) || 1),
      vy: -330,
      a: 0.4,
      turn: 0,
      size: 46,
      red: 1,
      t: 0,
      way: Math.sign(p.x - x) || 1,
      his: false,
    });
  }

  /** The whole of it somewhere else, at once. */
  private follow(x: number, y: number): void {
    this.tail.shift(x - this.tieX, y - this.tieY);
    [this.tieX, this.tieY] = [x, y];
  }

  /** For somebody who has done all this before: he has to have them again, to begin with. */
  take(): void {
    const { carton: c, g } = this;
    if (!c.here) return;
    c.here = false;
    for (let i = 0; i < 6; i++)
      this.leaves.push({
        x: c.x + (i - 2.5) * 12,
        y: c.mouth[1] + 40,
        vx: (i - 2.5) * 130,
        vy: -520 - (i % 3) * 90,
        a: i,
        turn: i,
        size: 34,
        red: 0,
        t: -i * 0.07,
        way: i % 2 ? 1 : -1,
        his: true,
      });
    audio.paper.turnPage(c.x);
    g.wind.push(c.x, c.mouth[1], 0, -700, 260);
  }

  /** The far end of what you are trailing. */
  get end(): [number, number] {
    return [this.tail.x[this.on + 1], this.tail.y[this.on + 1]];
  }

  /** Off the thread, all of them, and the thread off you. */
  untie(): void {
    const { tail } = this;
    this.carton.lay(Array.from({ length: 6 }, (_, i) => [tail.x[i + 2], tail.y[i + 2]]));
    this.on = 0;
    this.slack = 0.01;
  }

  update(dt: number): void {
    const { g } = this;
    const { player: p } = g;
    this.carton.update(dt);
    for (const q of this.leaves) this.drift(q, dt);
    this.leaves = this.leaves.filter((q) => q.t < 9);
    if (this.slack) this.slack += dt;
    if (!this.n) return;

    this.side += (-p.face - this.side) * Math.min(1, 11 * dt);
    const [x, y] = [p.x + this.side * 19, p.y - 7 - p.pose.bob - p.pose.idling.lift];
    if (p.dead) this.back = 0;
    else if (!this.slack) {
      // They wait where you were, and then they come and find you.
      this.back = Math.min(1, this.back + dt / BACK);
      const k = this.back ** 3;
      if (k === 1 && Math.hypot(x - this.tieX, y - this.tieY) > 200) this.follow(x, y);
      this.tieX += (x - this.tieX) * k;
      this.tieY += (y - this.tieY) * k;
    }
    this.tail.step(this.tieX, this.tieY, dt, g.wind, p.dead || this.slack ? 700 : 480);
    // It lies along the floor behind you, when there is one.
    const floor = p.ground;
    if (!floor) return;
    const { x: tx, y: ty } = this.tail;
    for (let i = 1; i < tx.length; i++) if (tx[i] > floor.x && tx[i] < floor.x + floor.w) ty[i] = Math.min(ty[i], floor.y + floor.dip - 6);
  }

  /** Down like a leaf, folding itself up as it goes; and then it knows where it is going. */
  private drift(q: Leaf, dt: number): void {
    const { tail, g } = this;
    q.t += dt;
    if (q.t < 0) return;
    const k = Math.exp(-3 * dt);
    const swing = Math.sin(q.t * 4.6);
    q.vx = q.vx * k + swing * q.way * 640 * dt;
    q.vy = q.vy * k + (330 - Math.abs(swing) * 170) * dt;
    q.a += (swing * q.way * 0.55 - q.a) * 5 * dt;
    q.turn += (2.2 + 2.6 * Math.abs(swing)) * dt;
    if (!q.his) q.red = Math.max(0, 1.25 - q.t / 1.2);
    const small = q.his ? 34 : q.t < 0.85 ? 46 : q.t < 1.3 ? 23 : 12;
    if (small < q.size - 4 && q.size === Math.round(q.size)) audio.paper.fold(q.x);
    q.size = Math.abs(q.size - small) < 0.5 ? small : q.size + (small - q.size) * Math.min(1, 18 * dt);

    const { king } = g;
    const slot = this.on + 2;
    const [tx, ty] = q.his ? [king.x, king.y] : [tail.x[slot], tail.y[slot]];
    const pull = (q.t - (q.his ? 0.35 : 1.4)) * (q.his ? 16 : 7);
    if (pull > 0) {
      const u = 1 - Math.exp(-pull * dt);
      q.vx *= 1 - u;
      q.vy *= 1 - u;
      q.x += (tx - q.x) * u;
      q.y += (ty - q.y) * u;
    }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    if (pull <= 0 || Math.hypot(tx - q.x, ty - q.y) > (q.his ? 30 : 7)) return;
    q.t = 9;
    if (q.his) {
      king.struck(0, 0, 0);
      return;
    }
    this.on++;
    audio.paper.stitch(q.x);
    // A tug.
    for (let i = 2; i < tail.y.length; i++) tail.y[i] += 5;
    g.fx.burst(q.x, q.y, 3, g.backdrop.theme.text, 120);
  }

  shift(dx: number, dy: number): void {
    this.tail.shift(dx, dy);
    this.tieX += dx;
    this.tieY += dy;
    for (const q of this.leaves) {
      q.x += dx;
      q.y += dy;
    }
  }

  clear(): void {
    this.n = this.on = this.slack = 0;
    this.leaves.length = 0;
    this.back = 1;
    this.carton.here = false;
  }
}
