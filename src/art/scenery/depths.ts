/**
 * The six sheets of card a place is made of, from something a very long way off to the edges of whatever you are
 * looking through. They go by at different speeds, so the world has a depth to it even though the window never moves
 * in or out.
 */

import { FAR } from "@/game/tuning";

interface Sheet {
  /** How fast it goes by: 1 is as fast as what you stand on. */
  readonly speed: number;
  /** How much it stirs in the draught. */
  readonly sway: number;
  /** How far it slides as you cross the room, when the window can't. */
  readonly lean: number;
  /** Seconds after the page is turned that it begins to stand up. */
  readonly rises: number;
  /** How finely it is printed. The farthest and the closest are out of focus. */
  readonly grain: number;
  /** How much paler it is towards its foot, so that whatever is in front has something to stand against. */
  readonly mist: number;
  /** How strongly the edges that face the sun catch it. */
  readonly rim: number;
  /** How much of the light round the sun gets as far as the front of it. */
  readonly bathed: number;
}

export type Depth = "deep" | "far" | "mid" | "near" | "front" | "close";
/** The farthest first. `near` is the last one behind the fight. */
export const DEPTHS: Record<Depth, Sheet> = {
  deep: { speed: 0.12, sway: 0, lean: 1, rises: 0.06, grain: 0.6, mist: 0.55, rim: 0.22, bathed: 0.34 },
  far: { speed: FAR, sway: 2, lean: 3, rises: 0.13, grain: 1, mist: 0.5, rim: 0.4, bathed: 0.3 },
  mid: { speed: 0.5, sway: 4, lean: 6, rises: 0.23, grain: 1, mist: 0.34, rim: 0.6, bathed: 0.2 },
  near: { speed: 0.75, sway: 6, lean: 10, rises: 0.33, grain: 1, mist: 0, rim: 0.55, bathed: 0.08 },
  front: { speed: 1.25, sway: 11, lean: 15, rises: 0.4, grain: 1, mist: 0, rim: 0.4, bathed: 0 },
  close: { speed: 1.6, sway: 14, lean: 21, rises: 0.42, grain: 0.17, mist: 0, rim: 0, bathed: 0 },
};
