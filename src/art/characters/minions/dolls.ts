import type { Ctx } from "@/art/paper/pen";
import { TAU, clamp } from "@/engine/math";
import { DOLLS } from "@/game/court/minions/dolls";
import type { Minion } from "@/game/court/minions/minion";
import type { V3 } from "@/game/court/minions/sheet";
import { css } from "@/game/palette";
import { feels, giggle, mood, type Look } from "./look";

/** Three of them, holding hands, each with a face and a skirt. */

const { sheet } = DOLLS;
/** Half a side of the square it was. */
const SIZE = 28;

/** Arms out to whoever is on either side, skirt swinging out behind. */
function pose(f: Minion, _: number, i: number): V3[] {
  const me = f.dolls[i];
  const [prev, next] = [f.dolls[i - 1], f.dolls[i + 1]];
  const u = SIZE;
  const tilt = lean(f, i);
  const [c, s] = [Math.cos(-tilt), Math.sin(-tilt)];
  /** Half way to them, as far as it will stretch; with nobody there it is a hand held out, feeling about. */
  const hand = (to: typeof me | undefined, d: number): [number, number] => {
    if (!to) return [d * 0.98, -0.42 + Math.sin(f.age * (f.hp === 1 ? 14 : 3) + d) * 0.24];
    const [hx, hy] = [(to.x - me.x) / 2 / u, (to.y - me.y) / 2 / u];
    const long = Math.min(1, 2.4 / (Math.hypot(hx, hy) || 1)) * 1.02;
    return [(hx * c - hy * s) * long, (hx * s + hy * c) * long - 0.1 * (1 - long)];
  };
  // Whichever of them is to its left has its left hand.
  const flip = next ? next.x < me.x : !!prev && prev.x > me.x;
  const [left, right] = flip ? [hand(next, -1), hand(prev, 1)] : [hand(prev, -1), hand(next, 1)];
  const swing = clamp(Math.abs(f.arm - 50) / 70) * 0.25;
  return sheet.bent.map(([x, y, z], k): V3 => {
    if (k === 6) return [left[0], left[1], z];
    if (k === 12) return [right[0], right[1], z];
    const low = clamp(y / 0.8);
    return [x * (1 + f.sq * 0.4) + low * Math.sin(f.age * 5 + i) * 0.08, 0.86 - (0.86 - y) * (1 - f.sq * 0.6) + low * swing * 0.4, z];
  });
}

/** They hang outwards from the middle when they are going fast enough. */
function lean(f: Minion, i: number): number {
  const d = f.dolls[i];
  const fast = clamp((f.arm - 58) / 60);
  return clamp(Math.abs(d.x - f.x) / 60) * Math.sign(d.x - f.x) * -0.5 * fast + Math.sin(f.age * 2.6 + i * 2) * 0.09 + giggle(f) * 0.1;
}

function face(ctx: Ctx, f: Minion, at: V3[], look: [number, number], i: number): void {
  const s = SIZE;
  const [x, y] = [at[0][0] * s, (at[0][1] + 0.42) * s];
  const open = f.mode === "going" ? 0.15 : f.hp === 1 ? 1.3 : feels(f, i);
  // With one of them gone the others look round for it.
  const seen: [number, number] = f.hp < 3 && f.mode === "dazed" ? [Math.sin(f.t * 5 + i * 2), -0.2] : look;
  for (const d of [-1, 1]) {
    ctx.fillStyle = css(mood(f));
    const h = Math.max(1.6, 6.5 * open);
    ctx.fillRect(x + d * 3.6 + seen[0] * 1.8 - 1.6, y + seen[1] * 1.6 - h / 2, 3.2, h);
  }
  ctx.strokeStyle = css(mood(f), 0.9);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  if (f.mode === "aiming" || f.mode === "going" || f.glee > 0) ctx.arc(x + seen[0] * 1.8, y + 5, 2.6, 0, Math.PI);
  else ctx.arc(x + seen[0] * 1.8, y + 8.5, 2.6, Math.PI, TAU);
  ctx.stroke();
}

export const dolls: Look = { size: SIZE, pose, face, lean };
