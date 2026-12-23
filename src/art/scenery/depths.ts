import type { Depth } from "./place";
import { FAR } from "@/game/tuning";

/** TEMP */

/** How fast each sheet goes by. */
export const SPEED = { deep: 0.12, far: FAR, mid: 0.5, near: 0.75, front: 1.25, close: 1.6 } as const;

/** How much each of them stirs in the draught. */
export const DRIFT: Record<Depth, number> = { deep: 0, far: 2, mid: 4, near: 6, front: 11, close: 14 };

/** And how far it slides as you cross the room, when the window can't. */
export const LEAN: Record<Depth, number> = { deep: 1, far: 3, mid: 6, near: 10, front: 15, close: 21 };

/** Seconds after the page is turned that each begins to stand up, and how long it takes. */
export const RISE: Record<Depth, number> = { deep: 0.06, far: 0.13, mid: 0.23, near: 0.33, front: 0.4, close: 0.42 };

/** The farthest and the closest are out of focus, and so don't need printing very finely. */
export const GRAIN: Record<Depth, number> = { deep: 0.6, far: 1, mid: 1, near: 1, front: 1, close: 0.17 };

/** Mist: every sheet is paler towards its foot, so that the one in front of it always has something to stand against. */
export const MIST: Record<Depth, number> = { deep: 0.55, far: 0.5, mid: 0.34, near: 0, front: 0, close: 0 };

/** How strongly the edges that face the sun catch it. */
export const RIM: Record<Depth, number> = { deep: 0.22, far: 0.4, mid: 0.6, near: 0.55, front: 0.4, close: 0 };
