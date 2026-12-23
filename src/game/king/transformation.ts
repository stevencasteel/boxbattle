import { FORMS, type Form } from "./forms";
import type { King } from "./king";
import type { RGB } from "@/game/palette";

/**
 * What can be seen of him turning into something else: a folded strip opening into a square, whatever closes over
 * him between one fight and the next, and all of it coming off again on the way down. When each of these happens
 * is in story/scenes; what they look like is in art/king/transformation.ts.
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
export const SHED: readonly Layer[] = [
  "obsidian",
  "obsidian",
  "obsidian",
  "obsidian",
  "glass",
  "glass",
  "steel",
  "steel",
  "tin",
  "tin",
  "card",
];

/** And which of his forms that was, for as long as there is any of it on him. */
const FORM_OF: Record<Layer, Form> = { obsidian: FORMS[5], glass: FORMS[4], steel: FORMS[3], tin: FORMS[2], card: FORMS[0] };

/** The form he was in when he stuck on the `i`th of them. The last is on every one of them, so any will do. */
export const wornAt = (i: number): Form => (i === SHED.length - 1 ? FORMS[5] : FORM_OF[SHED[i]]);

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

export class Transformation {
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
    this.peels = this.peels.filter((p) => p.t < 1);
    const { skin } = this;
    if (!skin?.fade) return;
    skin.fade += dt / 0.35;
    if (skin.fade >= 1) this.skin = null;
  }

  /**
   * The `i`th of his points comes off, and with the last of each sort he is back to what he was before it.
   * Returns where it was.
   */
  peel(k: King, i: number): { x: number; y: number; a: number } {
    // There were fewer of them, farther down.
    const at = k.body.loseLimb(k.body.limbs.length - SHED.length + i);
    this.peels.push({ a: at.a - k.body.spin, i, t: 0 });
    const next = SHED[i + 1];
    if (next && next !== SHED[i]) {
      k.body.form = k.body.formerly = FORM_OF[next];
      k.body.limbs = k.body.limbs.slice(-k.body.form.limbs.length);
      k.body.sizeV += 2;
    }
    return at;
  }
}
