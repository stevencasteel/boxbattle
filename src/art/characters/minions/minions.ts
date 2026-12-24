import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { lane } from "@/art/world/warnings";
import { clamp, easeOut, lerp } from "@/engine/math";
import { LOCK, type Minion } from "@/game/court/minions/minion";
import { BIRTH, MINIONS, bodies, type MinionKind } from "@/game/court/minions/minions";
import type { Game } from "@/game/game";
import { BONE, RED, mix, type RGB } from "@/game/palette";
import { crane } from "./crane";
import { dart } from "./dart";
import { dolls } from "./dolls";
import { paper, unfolding } from "./foldedSquare";
import { frog } from "./frog";
import type { Look } from "./look";
import { pinwheel } from "./pinwheel";

/** His court: every kind of minion there is to look at, and how any of them is drawn. Each kind has a file here. */
export const LOOKS: Record<MinionKind, Look> = { dart, frog, pinwheel, crane, dolls };

export function minions(ctx: Ctx, g: Game, alpha: number): void {
  const all = g.court.minions;
  if (!all.length) return;
  // What any of them is about to do goes down first, so that nobody is underneath it.
  for (const f of all)
    if (f.tell > 0 && f.path.length) lane(ctx, g, { pts: LOOKS[f.kind].lane?.(f) ?? f.path, w: f.wide }, f.tell, f.tell >= LOCK);
  const gap = mix(g.backdrop.theme.field, g.backdrop.theme.wall, 0.6);
  for (const f of all)
    if (f.age < BIRTH) thrown(ctx, f, alpha, gap);
    else folded(ctx, g, f, alpha, gap);
}

/** On its way from his hand, turning over as it goes, and it can see what is coming. */
function thrown(ctx: Ctx, f: Minion, alpha: number, gap: RGB): void {
  const u = 1 - clamp((f.age - 0.12) / (BIRTH - 0.2));
  const { size, pose } = LOOKS[f.kind];
  unfolding(ctx, MINIONS[f.kind].sheet, pose(f, 1, 0), f.x + (f.px - f.x) * (1 - alpha), f.y + (f.py - f.y) * (1 - alpha), {
    u,
    size: size * lerp(1, 0.6, easeOut(u)),
    spin: u * 4 * f.way,
    gap,
    scared: true,
    look: [f.homeX > f.x ? 0.6 : -0.6, 0.5],
  });
}

const wayTo = (x: number, y: number, to: { x: number; y: number }): [number, number] => {
  const d = Math.hypot(to.x - x, to.y - y) || 1;
  return [(to.x - x) / d, (to.y - y) / d];
};

function folded(ctx: Ctx, g: Game, f: Minion, alpha: number, gap: RGB): void {
  const look = LOOKS[f.kind];
  const color = f.flash > 0 ? BONE : RED;
  bodies(f).forEach(([x0, y0], i) => {
    const { px, py } = f.dolls[i] ?? f;
    const [x, y] = [x0 + (px - x0) * (1 - alpha), y0 + (py - y0) * (1 - alpha)];
    halo(ctx, x, y, f.r * 3, RED, 0.16);
    look.behind?.(ctx, g, f, color, x, y);
    ctx.save();
    ctx.translate(x, y);
    if (look.lean) ctx.rotate(look.lean(f, i));
    const at = look.pose(f, alpha, i);
    // Something held as tight as it will go.
    if (f.tell > LOCK) ctx.translate(Math.sin(f.age * 90) * 1.6, 0);
    paper(ctx, MINIONS[f.kind].sheet, at, look.size, color, gap);
    const [toX, toY] = wayTo(x, y, g.player);
    const [kx, ky] = wayTo(x, y, g.king);
    look.face(ctx, f, at, [lerp(toX, kx, f.glance), lerp(toY, ky, f.glance)], i);
    ctx.restore();
    look.inFront?.(ctx, f, x, y);
  });
}
