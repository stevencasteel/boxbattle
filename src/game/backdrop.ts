import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import type { Game } from "./game";
import { THEMES, mix, type RGB, type Theme } from "./palette";
import { PHASES, SUN } from "./tuning";

/** How big it is at each corner, and back at home. */
const SUNS = [...PHASES.map((p) => p.sun), 132, SUN.near];

/** The colours of the place we are in, how it turns into the next, and how much light there is. */
export class Backdrop {
  theme: Theme = THEMES.light;
  /** A change of place spreads as a circle; outside it is still the old one. */
  wipe: { x: number; y: number; r: number; from: Theme } | null = null;
  /** The wall runs off the canvas and becomes the page, so its colour is shared with the document. */
  wall: RGB = THEMES.light.wall;
  /** Radius of the sun. It is as far away as he is. */
  sun: number = SUN.near;
  /** Pieces of him you have sent back to it. */
  private sparks = 0;
  /** How far it has gone dark round him, 0 to 1, for as long as his shield is off. */
  dusk = 0;
  /** When this place folded up out of the page. */
  private since = -99;

  constructor(private readonly g: Game) {}

  /** Seconds this place has been here. */
  get age(): number {
    return this.g.time - this.since;
  }

  /** The sun hangs in the window, not in the world. */
  get sunAt(): { x: number; y: number } {
    const { cam } = this.g;
    return { x: SUN.x + cam.x, y: SUN.y + cam.y };
  }

  clear(): void {
    this.wipe = null;
    this.dusk = this.sparks = 0;
  }

  /** Turn into another place, spreading out from here. */
  change(to: Theme, x: number, y: number): void {
    if (to === this.theme) return;
    const { cam, time } = this.g;
    this.wipe = { x: x - cam.x, y: y - cam.y, r: 0, from: this.theme };
    this.theme = to;
    this.since = time;
    // Home doesn't leap out at anybody.
    if (to !== THEMES.light) audio.paper.popUp();
  }

  /** Be there already. */
  set(to: Theme): void {
    this.since = this.g.time - 99;
    this.wipe = null;
    this.theme = to;
    this.wall = to.wall;
  }

  /** A piece of him has gone back into the light. */
  feed(): void {
    this.sparks++;
  }

  update(): void {
    const { exposed } = this.g.shield;
    this.wall = mix(this.wall, this.theme.wall, 1 - Math.exp(-5 * DT));
    this.dusk += ((exposed ? 1 : 0) - this.dusk) * (1 - Math.exp(-(exposed ? 7 : 4) * DT));
    this.sun += (this.sunSize() - this.sun) * (1 - Math.exp(-2.6 * DT));
    if (!this.wipe) return;
    this.wipe.r += (500 + this.wipe.r * 3.2) * DT;
    if (this.wipe.r > 1500) this.wipe = null;
  }

  private sunSize(): number {
    const { scene, king, lap, road } = this.g;
    if (scene === "title" || scene === "done" || scene === "home" || (scene === "intro" && !king.here)) return SUN.near;
    const i = Math.floor(lap);
    // On the way down it is you who brings it back.
    if (i === 2 && road) return SUNS[2] + (SUNS[3] - SUNS[2]) * Math.min(1, this.sparks / 10);
    return SUNS[i] + ((SUNS[i + 1] ?? SUNS[i]) - SUNS[i]) * (lap - i);
  }
}
