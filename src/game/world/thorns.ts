import { SIZE } from "@/game/tuning";
import type { RoadPlan } from "./roads/plan";

/** Thorns: strips of them, on the faces of things. The ones along the bottom of everything are in bounds.ts. */

/** Which way they point: up, down, left or right. */
export type Way = "u" | "d" | "l" | "r";

/** How far they stick out. */
export const THORN = 26;

export interface Thorns {
  x: number;
  y: number;
  w: number;
  h: number;
  way: Way;
}

/** All of them on a road: the ones that are written down, and the ones that cover the faces of its blocks. */
export const thornsOn = (p: RoadPlan): Thorns[] => [
  ...(p.strips ?? []).map((t) => ({ ...t })),
  ...p.blocks.flatMap((b) =>
    [...(b.thorns ?? "")].map((c): Thorns => {
      const way = c as Way;
      if (way === "u") return { x: b.x, y: b.y - THORN, w: b.w, h: THORN, way };
      if (way === "d") return { x: b.x, y: b.y + b.h, w: b.w, h: THORN, way };
      if (way === "l") return { x: b.x - THORN, y: b.y, w: THORN, h: Math.min(b.h, SIZE * 2), way };
      return { x: b.x + b.w, y: b.y, w: THORN, h: b.h, way };
    })
  ),
];
