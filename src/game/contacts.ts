import { inBox, type Box } from "@/engine/shapes";
import { stings } from "@/game/court/minions/minions";
import type { Game } from "./game";
import { PLAYER } from "./tuning";

/** Everything that hurts you if you touch it. One thing at a time: the first that does is the only one that does. */
export function contacts(g: Game): void {
  const { player: p, king, arena } = g;
  if (p.dead) return;
  const h = PLAYER.hurtHalf;
  const box: Box = { x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h };
  for (const w of arena.saws) if (inBox(w.x, w.y, w.r * 0.84, box) && p.hurt(w.x, w.y)) return;
  if (pricked(g)) return;
  if (king.live && !king.harmless && inBox(king.x, king.y, king.r * 0.74, box) && p.hurt(king.x, king.y)) return;
  const bite = g.hazards.touch(box) ?? g.solids.touch(box);
  if (bite && p.hurt(bite.x, bite.y)) return;
  if (king.pipeHits(box.x0, box.x1) && p.hurt(p.x, p.y - 60)) return;
  for (const f of g.court.minions) if (stings(f, p.x, p.y, h) && p.hurt(f.x, f.y)) return;
  for (const s of g.shots) {
    // Yours, or not down yet, or stuck fast.
    // Drawn from under him before it is anywhere. You are shown it first.
    if (s.kind === "wave" && s.age < 0.1) continue;
    if (s.mode === "struck" || s.mode === "hang" || s.mode === "stuck") continue;
    if (!inBox(s.x, s.y, s.r * 0.75, box) || !p.hurt(s.x, s.y)) continue;
    // His points go on their way; they are still his.
    if (s.kind !== "point") s.alive = false;
    return;
  }
}

/** Which way each kind of thorn points. */
const POINTS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] } as const;

/** Thorns only bite what is coming at them. Brushing past on the way out is free. */
function pricked({ player: p, arena }: Game): boolean {
  const thorn = arena.pricks(p.x - 17, p.y - 17, p.x + 17, p.y + 17, 10);
  if (!thorn) return false;
  const [x, y] = POINTS[thorn.way];
  return p.vx * x + p.vy * y <= 0 && p.hurt(p.x - x * 40, p.y - y * 60);
}
