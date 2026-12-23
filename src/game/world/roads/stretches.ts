import type { RoadPlan } from "./plan";

/** Working things out about a road, a stretch at a time: what lights which pieces, and the way through. */

/** How far along the road this is. */
const along = (p: RoadPlan, q: { x: number; y: number }) => q.x * p.dx + q.y * p.dy;
/** Which stretch this is on. */
const legOf = (p: RoadPlan, q: { x: number; y: number }) => p.rests.filter((r) => along(p, r) < along(p, q)).length;

/**
 * Which pieces each thing lights. Everything that has to be struck to open a stretch has its own, and
 * something that has to be struck more than once, or in more than one place, has that many.
 */
export function tally(p: RoadPlan): { bells: number[][]; drums: number[][]; shed: number[][] } {
  const next: number[] = p.locks.map(() => 0);
  const take = (q: { x: number; y: number }, n: number): number[] => {
    const leg = Math.min(p.locks.length - 1, legOf(p, q));
    // On the way home it is only a square, over and over.
    if (p.dx < 0) return [next[leg]++ % p.locks[leg].ward.n];
    return Array.from({ length: n }, () => next[leg]++);
  };
  const bells = p.bells.map((b) => take(b, b.rail?.length ?? b.hits ?? 1));
  const drums = (p.drums ?? []).map((d) => take(d, d.hits));
  // Where there are floors to break, those are what count. After that there is only him.
  const shed = (p.shed ?? []).map((q) => (p.drums?.some((d) => legOf(p, d) === legOf(p, q)) ? [] : take(q, 1)));
  return { bells, drums, shed };
}

/** What there is to stand on or bounce off on one stretch of a road, in the order you come to it. */
export function way(p: RoadPlan, leg: number): { x: number; y: number }[] {
  const from = leg ? p.rests[leg - 1] : p.from;
  const to = p.rests[leg];
  const stones = p.bells.flatMap((b) => (b.rail ? b.rail.map(([x, y]) => ({ x, y })) : [b]));
  const strung = (p.hazards ?? []).flatMap((h) => (h.kind === "string" && !h.quick ? [{ x: (h.x + h.x1) / 2, y: (h.y + h.y1) / 2 }] : []));
  const between = [...stones, ...strung, ...p.saws].filter(
    (q) => along(p, q) > along(p, from) + 20 && (!to || along(p, q) < along(p, to) + 10)
  );
  return [from, ...between.sort((a, b) => along(p, a) - along(p, b)), ...(to ? [to] : [])];
}
