import type { Ctx } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import { DART } from "@/game/court/minions/dart";
import type { Minion } from "@/game/court/minions/minion";
import type { V3 } from "@/game/court/minions/sheet";
import { css, type RGB } from "@/game/palette";
import { bead, feels, giggle, mood, streamer, type Look } from "./look";

/** An aeroplane, with one eye and a tail like a kite. */

const { sheet } = DART;
/** Half a side of the square it was. */
const SIZE = 34;

/** Wings up a little from the keel, and then the whole of it banked, tipped and turned round. */
function pose(f: Minion, alpha: number): V3[] {
  const flap = 0.22 + clamp(Math.abs(f.vy) / 900) * 0.25 + Math.sin(f.age * 9) * 0.05;
  // Waggles its wings when it is pleased.
  const roll = f.roll + giggle(f) * 0.35;
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const nose = lerp(f.pa, f.a, alpha);
  const [cp, sp] = [Math.cos(nose), Math.sin(nose)];
  const yaw = Math.acos(clamp((f.yaw + 1) / 2) * 2 - 1);
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const [ce, se] = [Math.cos(0.8), Math.sin(0.8)];
  return sheet.bent.map(([x, y, low]): V3 => {
    const out = Math.max(0, Math.abs(y) - 0.2);
    // The wingtips are behind the rest of it, in everything it does.
    const z = (Math.min(0.2, Math.abs(y)) - 0.2) * 2.3 + out * flap + low * 0.6;
    const w = Math.sign(y) * (out + Math.min(0.2, Math.abs(y)) * 0.2);
    const [y1, z1] = [w * cr - z * sr, w * sr + z * cr];
    const [x2, z2] = [x * cp - z1 * sp, x * sp + z1 * cp];
    const [x3, y3] = [x2 * cy - y1 * sy, x2 * sy + y1 * cy];
    return [x3, y3 * se - z2 * ce, y3 * ce + z2 * se];
  });
}

function face(ctx: Ctx, f: Minion, at: V3[], look: [number, number]): void {
  const [a, b] = [at[0], at[2]];
  const s = SIZE;
  bead(
    ctx,
    lerp(a[0], b[0], 0.95) * s,
    (lerp(a[1], b[1], 0.95) - 0.06) * s,
    5.2,
    look,
    f.mode === "aiming" ? 0.62 : f.mode === "going" ? 1.1 : feels(f),
    mood(f),
    f.mode !== "idle" ? 0.28 * f.way : 0
  );
}

/** Bows on the tail, like a kite. */
function bows(ctx: Ctx, f: Minion, color: RGB): void {
  const { x, y } = f.tail!;
  ctx.fillStyle = css(color);
  for (const i of [2, 4]) {
    const a = Math.atan2(y[i] - y[i - 1], x[i] - x[i - 1]);
    const [c, s] = [Math.cos(a) * 3, Math.sin(a) * 3];
    ctx.beginPath();
    ctx.moveTo(x[i] - s * 2 - c, y[i] + c * 2 - s);
    ctx.lineTo(x[i] - s * 2 + c, y[i] + c * 2 + s);
    ctx.lineTo(x[i] + s * 2 - c, y[i] - c * 2 - s);
    ctx.lineTo(x[i] + s * 2 + c, y[i] - c * 2 + s);
    ctx.fill();
  }
}

export const dart: Look = {
  size: SIZE,
  pose,
  face,
  behind(ctx, _, f, color) {
    streamer(ctx, f, color);
    bows(ctx, f, color);
  },
};
