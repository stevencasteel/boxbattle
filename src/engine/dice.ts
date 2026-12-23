/** Dice that always fall the same way from the same seed. The fight rolls these, and so does everything drawn by hand. */
export class Dice {
  constructor(private seed: number) {}

  /** Begin again from here. */
  reseed(n: number): void {
    this.seed = n | 0;
  }

  /** The next throw, from 0 up to 1. */
  roll(): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
