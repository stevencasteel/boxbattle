import { SIZE } from "./tuning";

/**
 * How large the picture is on the glass. The world is as many units across on a phone as on a wall, so whatever has to
 * be read off it (what you have left, what he has left, what he says) asks here how large it should be.
 * Nothing that decides what happens may ask: that has to be the same on everybody's screen.
 */
export class Glass {
  /** Units to a pixel: about 1 on a desk, more than 2 on a phone. */
  private unit = 1;

  /** The picture is this many pixels wide, as the page counts them. */
  fit(width: number): void {
    // While the page is being put together it may have no width at all.
    this.unit = SIZE / Math.max(280, width);
  }

  /** So many units, unless that comes out under so many pixels. */
  atLeast(units: number, pixels: number): number {
    return Math.max(units, pixels * this.unit);
  }

  /** From the edge of the frame to whatever hangs there: the same all round. */
  get margin(): number {
    return this.atLeast(8, 6);
  }

  /** How large your square is, and how thick his bars are. Yours is what matters. */
  get health(): number {
    return this.atLeast(28, 24);
  }
  get bar(): number {
    return this.atLeast(14, 8);
  }

  /** Down here is out from under his bars. */
  get under(): number {
    return this.margin * 2 + this.bar;
  }

  /** And this far from the middle, to either side, is in from your square. */
  get beside(): number {
    return SIZE / 2 - this.margin * 2 - this.health;
  }

  /** Is a strip that goes this far to either side of the middle, with its top that far down, clear of your square? */
  clears(half: number, top: number): boolean {
    return half <= this.beside || top >= this.margin * 2 + this.health;
  }
}
