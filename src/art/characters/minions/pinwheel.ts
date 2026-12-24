import type { Ctx } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { GUST, PINWHEEL } from "@/game/court/minions/pinwheel";
import type { Minion } from "@/game/court/minions/minion";
import type { V3 } from "@/game/court/minions/sheet";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix } from "@/game/palette";
import { bead, feels, giggle, mood, streamer, type Look } from "./look";

/** Four sails on a stick, and one eye in the middle of them. */

const { sheet } = PINWHEEL;
/** Half a side of the square it was. */
const SIZE = 32;

/** Round and round, and turned towards wherever it is going to blow. */
function pose(f: Minion, alpha: number): V3[] {
  const a = lerp(f.pa, f.a, alpha) + giggle(f) * 0.16;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const [cr, sr] = [Math.cos(f.roll), Math.sin(f.roll)];
  const thin = 0.74;
  return sheet.bent.map(([x, y, z]): V3 => {
    const [x1, y1] = [x * c - y * s, x * s + y * c];
    // Foreshortened along the way it is facing, and the middle of it stands out that way.
    const u = (x1 * cr + y1 * sr) * thin + z * 0.62;
    const v = -x1 * sr + y1 * cr;
    return [u * cr - v * sr, u * sr + v * cr, z * thin - (x1 * cr + y1 * sr) * 0.62];
  });
}

function face(ctx: Ctx, f: Minion, at: V3[], look: [number, number]): void {
  const [x, y] = [at[0][0] * SIZE, at[0][1] * SIZE];
  // Giddy: it is still going round in there.
  const seen: [number, number] = f.mode === "dazed" ? [Math.cos(f.t * 11), Math.sin(f.t * 11)] : look;
  bead(ctx, x, y, 9, seen, f.mode === "aiming" ? 1 - f.tell * 0.5 : f.mode === "going" ? 0.3 : feels(f), mood(f));
}

/** Pushed into the ground, or whatever there is, and it bends when it blows. */
function stick(ctx: Ctx, g: Game, f: Minion, x: number, y: number): void {
  const foot = Math.max(y + 60, g.arena.groundAt(f.homeX) ?? 1000);
  for (const [w, c, d] of [
    [7, mix(INK, g.backdrop.theme.wall, 0.4), 2],
    [4.4, mix(BONE, g.backdrop.theme.slab, 0.45), 0],
  ] as const) {
    ctx.strokeStyle = css(c);
    ctx.lineWidth = w;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.quadraticCurveTo(f.homeX + d, y + 60, f.homeX + d, foot);
    ctx.stroke();
  }
}

/** You can see it go: long curls of it, and scraps in it. */
function wind(ctx: Ctx, f: Minion, x: number, y: number): void {
  if (f.mode !== "going") return;
  const k = Math.min(1, f.t * 4, (GUST.lasts - f.t) * 3);
  if (k <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f.roll);
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const run = (f.t * 1.5 + i * 0.37) % 1;
    const from = 50 + run * 470;
    const long = 130 * Math.sin(run * Math.PI);
    const o = (i - 3) * 19;
    ctx.strokeStyle = css(BONE, 0.42 * k * Math.sin(run * Math.PI));
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    for (let q = 0; q <= 6; q++) ctx.lineTo(from + (q / 6) * long, o + wander(i * 7 + f.t * 3 + q * 0.4) * 9);
    ctx.stroke();
  }
  ctx.restore();
}

export const pinwheel: Look = {
  size: SIZE,
  pose,
  face,
  behind(ctx, g, f, color, x, y) {
    stick(ctx, g, f, x, y);
    streamer(ctx, f, color);
  },
  inFront: wind,
};
