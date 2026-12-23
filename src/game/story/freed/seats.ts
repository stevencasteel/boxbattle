import type { Game } from "@/game/game";
import { L, R } from "@/game/tuning";
import type { Slab } from "@/game/world/ground";
import { HALF, type Little } from "./little";

/** Where the freed ones can watch from, and which of those places each of them gets. */

/** Somewhere out of the way to watch from: an end of a ledge, or round the edge of the window, like somebody in the wings. */
export interface Seat {
  slab: Slab | null;
  side: number;
  y: number;
}

/** Where on the screen that is. */
export function seatAt({ slab, side, y }: Seat): [number, number] {
  if (slab) return [side < 0 ? slab.x + 16 : slab.x + slab.w - 16, slab.y + slab.dip - HALF];
  return [side < 0 ? L + 2 : R - 2, y];
}

/** The best of what is free: near, and nowhere that you are. Nothing, if there is nothing. */
export function seatFor({ player: p, arena }: Game, k: Little, all: readonly Little[]): Seat | null {
  const free: Seat[] = [];
  // Not if it is the only one there is. You need that.
  const slabs = arena.slabs.filter((q) => q.of === "here" && !q.leaving && q.w > 90);
  if (slabs.length > 1) for (const slab of slabs) for (const side of [-1, 1]) free.push({ slab, side, y: 0 });
  for (const y of [330, 430, 530]) for (const side of [-1, 1]) free.push({ slab: null, side, y });
  const taken = (s: Seat) =>
    all.some((o) => o !== k && o.seat && o.doing !== "leaving" && o.seat.slab === s.slab && o.seat.side === s.side && o.seat.y === s.y);
  // Those who were holding hands sit as near to each other as they can.
  const pals = k.kind === "dolls" ? all.filter((o) => o !== k && o.kind === "dolls" && o.seat) : [];
  const cost = (s: Seat) => {
    const [x, y] = seatAt(s);
    return (
      Math.hypot(x - k.x, y - k.y) +
      (Math.hypot(x - p.x, y - p.y) < 190 ? 900 : 0) +
      (s.slab ? 0 : 160) +
      pals.reduce((sum, o) => sum + Math.hypot(x - seatAt(o.seat!)[0], y - seatAt(o.seat!)[1]), 0) * 1.5
    );
  };
  return free.filter((s) => !taken(s)).sort((a, b) => cost(a) - cost(b))[0] ?? null;
}
