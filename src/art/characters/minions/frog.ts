import type { Ctx } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import { FROG } from "@/game/court/minions/frog";
import type { Minion } from "@/game/court/minions/minion";
import type { V3 } from "@/game/court/minions/sheet";
import { INK, RED, css, mix } from "@/game/palette";
import { bead, feels, mood, type Look } from "./look";

/** From in front: two eyes on top, and a mouth as wide as it is. */

const { sheet } = FROG;
/** Half a side of the square it was. */
const SIZE = 30;

/** Down on its feet, however tall it is being, and its back legs stay behind when it goes. */
function pose(f: Minion): V3[] {
  const flying = f.mode === "going";
  // They are down under it again in time to land on.
  const reach = 1 - clamp((f.t - 0.5) / 0.12);
  const k = 1 - f.sq;
  const wide = 1 + f.sq * 0.5;
  return sheet.bent.map(([x, y, z]): V3 => {
    const foot = clamp((y - 0.1) / 0.7);
    const lag = flying ? foot * clamp(Math.abs(f.vy) / 700) * reach : 0;
    return [x * wide * (1 - lag * 0.45) - f.vx * 0.0009 * lag, 0.8 - (0.8 - y) * k + lag * Math.sign(-f.vy) * 0.5, z];
  });
}

function face(ctx: Ctx, f: Minion, at: V3[], look: [number, number]): void {
  const s = SIZE;
  const open = f.mode === "dazed" ? 0.1 : f.mode === "aiming" ? 0.75 : f.mode === "going" ? 1.2 : feels(f);
  for (const [k, d] of [
    [3, 1],
    [9, -1],
  ])
    bead(ctx, (at[k][0] + d * 0.12) * s, (at[k][1] + 0.3 * (1 - f.sq)) * s, 7.5, look, open, mood(f), f.mode === "aiming" ? 0.35 * d : 0);
  // As wide as it is, and turned down at the ends.
  const y = (at[2][1] - 0.18 * (1 - f.sq)) * s;
  ctx.strokeStyle = css(mix(RED, INK, 0.7));
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-11, y);
  ctx.quadraticCurveTo(0, y + (f.mode === "going" || f.glee > 0 ? 8 : -4), 11, y);
  ctx.stroke();
}

export const frog: Look = {
  size: SIZE,
  pose,
  face,
  /** Nowhere to go but where it is? Then it is the same way down again, and half of it will do. */
  lane: ({ path }) => (path[0][0] === path[path.length - 1][0] ? path.slice(0, 11) : path),
};
