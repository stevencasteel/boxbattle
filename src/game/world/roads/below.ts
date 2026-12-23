import type { Game } from "@/game/game";
import { FLOOR, L, R } from "@/game/tuning";
import { PUNCH_HALF, type Punch } from "../hazards/punch";

/**
 * The way down one stretch, as things are now: where you are, standing, at each place on it. It goes as far as the
 * next floor that is still shut, shows what to do there, and goes on once that has given way.
 */

export interface Step {
  x: number;
  y: number;
  /** How high you go on the way to it, */
  rise?: number;
  /** and whether you only fall. */
  fall?: boolean;
}

/** How high the middle of you is when you stand. */
const UP = 21;

export function below(g: Game): Step[] {
  const { plan, leg } = g.road!;
  const way: Step[] = [];
  const go = (x: number, y: number, rise = 0, fall = false) => way.push({ x, y: y - UP, rise, fall });
  const drop = (x: number, y: number) => go(x, y, 0, true);
  const floor = (y: number) => g.arena.slabs.find((s) => s.of === "road" && s.hits > 0 && Math.abs(s.y - y) < 30);
  /** Down through a drum; or, if it is still there, a bounce on it, and no farther. */
  const drum = (x: number, y: number, rise = 0): boolean => {
    go(x, y, rise, !rise);
    if (!floor(y)) return true;
    go(x - 30, y);
    go(x + 30, y, 130);
    return false;
  };

  if (leg === 0) {
    go(plan.from.x, plan.from.y + UP);
    drop(780, 1340);
    go(620, 1340);
    if (!drum(200, 1352, 150)) return way;
    drop(260, 1760);
    go(400, 1760);
    if (!drum(800, 1772, 150)) return way;
    drop(780, 2180);
    // Over the saw, and out by the door.
    go(400, 2180, 170);
    go(340, 2180);
    drop(190, 2480);
  } else if (leg === 1) {
    let x = plan.rests[0].x;
    go(x, plan.rests[0].y);
    go(300, 2480);
    /** Each floor of paper: where to stand for the punch, and between what it is safe to have the hole. */
    const paper = [
      { y: 2880, stand: 420, from: L, to: R },
      { y: 3290, stand: 500, from: 340, to: 660 },
      { y: 3760, stand: 300, from: L, to: 560 },
    ];
    for (const [i, { y, stand, from, to }] of paper.entries()) {
      // Past the thorns before going across.
      if (i === 2) drop(x, 3560);
      // The holes are what is left between the pieces of it.
      const pieces = g.arena.slabs.filter((s) => s.id === "sheet" && Math.abs(s.y - y) < 5).sort((a, b) => a.x - b.x);
      let near: number | null = null;
      let end = L;
      for (const s of [...pieces, { x: R, w: 0 }]) {
        const [a, b] = [Math.max(end, from), Math.min(s.x, to)];
        end = s.x + s.w;
        if (b - a < 44) continue;
        const at = Math.max(a + 22, Math.min(b - 22, stand));
        if (near === null || Math.abs(at - stand) < Math.abs(near - stand)) near = at;
      }
      if (near === null) {
        // Stand there until it has made up its mind, and then get out from under it.
        const it = g.hazards.ofKind("punch")[i] as Punch;
        const coming = (it.mode === "warn" || it.mode === "down") && it.x >= from && it.x <= to;
        const at = coming ? it.x : stand;
        const aside = at > stand + 100 || at + PUNCH_HALF + 80 > to ? -1 : 1;
        go(at, y, i ? 0 : 60, i > 0);
        go(at + aside * 140, y, 60);
        return way;
      }
      x = near;
      // Over the hole first, and then straight down through it, clear of the edges.
      go(x, y - 100, i ? 0 : 60, i > 0);
      drop(x, y + 70);
    }
    drop(Math.max(90, Math.min(390, x)), 3950);
  } else if (leg === 2) {
    go(plan.rests[1].x, plan.rests[1].y);
    go(400, 3950);
    if (!drum(500, 4380, 90)) return way;
    if (!drum(380, 4640)) return way;
    if (!drum(620, 4900)) return way;
    drop(560, 5060);
  } else {
    go(plan.rests[2].x, plan.rests[2].y);
    go(610, 5060);
    // What is left of him, as much of it as has been hung and not yet rung.
    const marks = g.road!.shedMarks;
    for (const [i, q] of plan.shed!.entries())
      if (i < g.road!.shed && q.y > plan.rests[2].y && marks[i].some((m) => !g.melody.lit.includes(m)))
        go(q.x, q.y - 40, way.length > 2 ? 110 : 0, way.length <= 2);
    drop(500, FLOOR + plan.long);
  }
  return way;
}
