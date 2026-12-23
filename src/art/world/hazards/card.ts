import { ink } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import { BONE, RED, mix, type Theme } from "@/game/palette";

/**
 * They are all made the same way, so that you can tell which end bites without being told: red card with a
 * point to it, dark as blood underneath, and what holds it, or turns it, is cut from the same card as the walls.
 */
export const BRIGHT = mix(RED, BONE, 0.4);

/** Card in the colours of the place: handles, posts and rivets. None of it hurts. */
export function fitting(ctx: Ctx, th: Theme, k = 0): void {
  ink(ctx, mix(mix(th.slab, th.haze, 0.25), th.wall, k), 0.4);
}
