import type { RGB } from "./palette";
import type { King } from "./king";

/**
 * What can be seen of him turning into something else: a folded strip opening into a square, whatever closes over
 * him between one fight and the next, and all of it coming off again on the way down. When each of these happens
 * is in scenes.ts; what they look like is in render/changes.ts.
 */

/** Everything he has ever been made of, from the outside in. */
export type Layer = "obsidian" | "glass" | "steel" | "tin" | "card";
export const LAYERS: readonly Layer[] = ["obsidian", "glass", "steel", "tin", "card"];
export const LAYER: Record<Layer, RGB> = {
  obsidian: [22, 20, 33],
  glass: [58, 63, 98],
  steel: [150, 160, 184],
  tin: [172, 170, 176],
  card: [181, 87, 59],
};

/** What each of his eleven points is, in the order they come off him. The last is the first he ever made. */
export const SHED: readonly Layer[] = ["obsidian", "obsidian", "obsidian", "obsidian", "glass", "glass", "steel", "steel", "tin", "tin", "card"];

/** Him, folded up small: a quarter of his width, and then so many leaves of it open. */
export interface Strip {
  x: number;
  y: number;
  side: number;
  /** Leaves fallen open, 0 to 3, and in between while one is falling. */
  open: number;
}

/** Something closing over him. `t` is how much of him it has. */
export interface Skin {
  kind: "staples" | "glass" | "obsidian";
  t: number;
  /** Going, now that what is underneath is the same. */
  fade: number;
}

/** A place on him where something has just come off. */
export interface Peel {
  /** Which way from the middle, not counting how he has turned since. */
  a: number;
  /** Which of them this was. */
  i: number;
  t: number;
}

export class Changes {
  strip: Strip | null = null;
  skin: Skin | null = null;
  peels: Peel[] = [];
  /** How low the lights are, and how low they are going. */
  dim = 0;
  dimTo = 0;

  clear(): void {
    this.strip = this.skin = null;
    this.peels.length = this.dim = this.dimTo = 0;
  }

  update(dt: number): void {
    this.dim += (this.dimTo - this.dim) * (1 - Math.exp(-4.5 * dt));
    for (const p of this.peels) p.t += dt;
    const { skin } = this;
    if (!skin?.fade) return;
    skin.fade += dt / 0.35;
    if (skin.fade >= 1) this.skin = null;
  }

  peel(k: King, a: number): void {
    this.peels.push({ a: a - k.spin, i: this.peels.length, t: 0 });
  }
}
