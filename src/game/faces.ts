import type { Game } from "./game";

/**
 * Six fights, and each of them gives back one square, the last of what he took to make himself bigger. A box
 * has six faces. Nobody says so until the end.
 */
export class Faces {
  /** How many you have. */
  n = 0;

  constructor(private readonly g: Game) {}

  /** A fight is won: one comes loose from him, here. */
  win(_x: number, _y: number): void {
    this.n++;
  }

  update(_dt: number): void {}

  shift(_dx: number, _dy: number): void {}

  clear(): void {
    this.n = 0;
    void this.g;
  }
}
