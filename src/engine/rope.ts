/** Whatever is blowing: `Air`, or a part of it. */
export interface Breeze {
  at(x: number, y: number): readonly [number, number];
}

/**
 * Something that hangs: a thread, a ribbon, a tail, a row of flags. A few points a fixed way apart, the first
 * of them tied to something. It falls, it is blown about, and it is always a little behind.
 */
export class Rope {
  /** x and y of each, from where it is tied to its loose end. */
  readonly x: number[];
  readonly y: number[];
  private readonly px: number[];
  private readonly py: number[];

  constructor(
    x: number,
    y: number,
    n: number,
    /** Between one point and the next. */
    private readonly gap: number,
    /** How much of its speed it keeps from one tick to the next: heavy things more than paper. */
    private readonly keep = 0.96
  ) {
    this.x = Array.from({ length: n }, () => x);
    this.y = Array.from({ length: n }, (_, i) => y + i * gap);
    this.px = [...this.x];
    this.py = [...this.y];
  }

  /** One tick. `end`, if the other end is tied as well. */
  step(x: number, y: number, dt: number, air: Breeze | null, gravity = 1500, end?: readonly [number, number]): void {
    const n = this.x.length;
    const [ax, ay] = air ? air.at(this.x[n >> 1], this.y[n >> 1]) : [0, 0];
    for (let i = 1; i < n; i++) {
      const [vx, vy] = [(this.x[i] - this.px[i]) * this.keep, (this.y[i] - this.py[i]) * this.keep];
      this.px[i] = this.x[i];
      this.py[i] = this.y[i];
      this.x[i] += vx + ax * dt * dt;
      this.y[i] += vy + (gravity + ay) * dt * dt;
    }
    for (let k = 0; k < 4; k++) {
      this.x[0] = this.px[0] = x;
      this.y[0] = this.py[0] = y;
      if (end) [this.x[n - 1], this.y[n - 1]] = end;
      for (let i = 1; i < n; i++) {
        const [dx, dy] = [this.x[i] - this.x[i - 1], this.y[i] - this.y[i - 1]];
        const d = Math.hypot(dx, dy) || 1;
        const pull = (d - this.gap) / d / (i === 1 ? 1 : 2);
        this.x[i] -= dx * pull;
        this.y[i] -= dy * pull;
        if (i === 1) continue;
        this.x[i - 1] += dx * pull;
        this.y[i - 1] += dy * pull;
      }
    }
  }

  shift(dx: number, dy: number): void {
    for (let i = 0; i < this.x.length; i++) {
      this.x[i] += dx;
      this.px[i] += dx;
      this.y[i] += dy;
      this.py[i] += dy;
    }
  }

  /** Adds itself to the path, from the tied end, as one smooth line. */
  trace(ctx: CanvasRenderingContext2D): void {
    const n = this.x.length;
    ctx.moveTo(this.x[0], this.y[0]);
    for (let i = 1; i < n - 1; i++)
      ctx.quadraticCurveTo(this.x[i], this.y[i], (this.x[i] + this.x[i + 1]) / 2, (this.y[i] + this.y[i + 1]) / 2);
    ctx.lineTo(this.x[n - 1], this.y[n - 1]);
  }

  /** Which way the loose end is pointing. */
  get lean(): number {
    const n = this.x.length;
    return Math.atan2(this.y[n - 1] - this.y[n - 2], this.x[n - 1] - this.x[n - 2]);
  }
}
