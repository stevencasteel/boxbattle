import { DT } from "@/engine/time";

/** Turns the time that has really gone by into ticks. It stops dead on a blow, and runs slowly after a big one. */
export class Clock {
  /** Seconds left of standing perfectly still. */
  private hold = 0;
  /** How fast time is running, and how many seconds longer before it picks up again. */
  private rate = 1;
  private slowFor = 0;
  /** Time that has gone by and not been played yet. */
  private owed = 0;
  /** The picture has been drawn right up to the last tick, and must not go back from there. */
  private caughtUp = false;

  /** Stopped for long enough that a sheet can be printed without anybody seeing it take longer. */
  get held(): boolean {
    return this.hold > 0.1;
  }

  freeze(s: number): void {
    this.hold = Math.max(this.hold, s);
  }

  /** Time runs thick for a moment, then catches up with itself. */
  slow(rate: number, s: number): void {
    this.rate = Math.min(this.rate, rate);
    this.slowFor = Math.max(this.slowFor, s);
  }

  clear(): void {
    this.hold = this.slowFor = 0;
    this.rate = 1;
  }

  /** Play whatever is due. Returns how far between ticks the picture should be drawn. */
  advance(dt: number, tick: () => void): number {
    if (this.hold > 0) {
      this.hold -= dt;
      this.caughtUp = true;
      return 1;
    }
    if (this.slowFor > 0) this.slowFor -= dt;
    else this.rate += (1 - this.rate) * (1 - Math.exp(-8 * dt));
    this.owed = Math.min(this.owed + dt * this.rate, 0.1);
    while (this.owed >= DT) {
      this.owed -= DT;
      this.caughtUp = false;
      tick();
      if (this.hold > 0) {
        this.owed = 0;
        this.caughtUp = true;
        return 1;
      }
    }
    return this.caughtUp ? 1 : this.owed / DT;
  }
}
