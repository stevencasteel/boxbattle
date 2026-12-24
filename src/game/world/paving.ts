import { FLOOR } from "@/game/tuning";
import { hangBell, type Bell } from "./bells/bell";
import { roadBell } from "./bells/road";
import { LEDGE_H, lay, slab, type Layout, type Slab } from "./ground";
import type { RoadPlan } from "./roads/plan";
import { tally } from "./roads/stretches";
import type { Hung } from "./wards";

/** How one place becomes the next: the road that is laid out of a corner, and the corner at the far end of it. */

/** What there is to put down, all at once. */
export interface Paving {
  slabs: Slab[];
  bells: Bell[];
}

/** One road, from what is written down about it. */
export function pavingOf(p: RoadPlan): Paving {
  const marks = tally(p);
  const slabs: Slab[] = [];
  /** `from` is where it slides up from as the road opens, if it isn't there already. */
  const put = (id: string, solid: boolean, at: { x: number; y: number; w: number; h: number }, more: Partial<Slab> = {}, from = at.y) =>
    slabs.push({ ...slab(id, "road", solid, at.x, from, at.w, at.h), ty: at.y, ...more });

  for (const b of p.blocks) {
    if (b.door) put("door", true, b, { needs: b.door.when, slides: b.door });
    else put("block", true, b, { thorny: !!b.thorns?.includes("u") }, b.from);
  }
  if (p.step) put("step", false, { ...p.step, h: LEDGE_H }, {}, FLOOR);
  p.planks?.forEach((q) => put("plank", false, { ...q, h: LEDGE_H }));
  p.drums?.forEach((d, i) => {
    // A floor of paper isn't for breaking. Not by you.
    if (d.paper) put("sheet", true, d, { marks: marks.drums[i] });
    else put("drum", true, d, { hits: d.hits, hitsMax: d.hits, marks: marks.drums[i] });
  });
  p.rests.forEach((r, i) => {
    const { x, y, w, needs = null } = r;
    // One that isn't there yet comes out from its middle.
    put(`rest${i}`, false, needs ? { x, y, w: 0, h: LEDGE_H } : { x: x - w / 2, y, w, h: LEDGE_H }, { needs, span: w });
  });
  return { slabs, bells: p.bells.map((b, i) => roadBell(b, marks.bells[i])) };
}

/** The next corner, that far off, just as it will be when somebody gets there. */
export const cornerAhead = (next: Layout, set: readonly Hung[], ox: number, oy: number): Paving => ({
  slabs: next.slabs.map((s) => lay(s, "next", ox, oy)),
  bells: set.map((h) => hangBell(h, "next", 1, ox, oy)),
});
