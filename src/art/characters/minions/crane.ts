import type { Ctx } from "@/art/paper/pen";
import { clamp, lerp } from "@/engine/math";
import { CRANE } from "@/game/court/minions/crane";
import type { Minion } from "@/game/court/minions/minion";
import type { V3 } from "@/game/court/minions/sheet";
import { BONE, INK, RED, css, mix } from "@/game/palette";
import { bead, feels, giggle, type Look } from "./look";

/** A bird, with two wings it can put round something, and a beak with a tongue in it. */

const { sheet } = CRANE;
/** Half a side of the square it was. */
const SIZE = 36;

/** Wings up, wings down, or both of them round the front of whatever it is sitting on. */
function pose(f: Minion): V3[] {
  const held = f.mode === "perched" ? clamp(-f.roll * 1.6 - 0.2) : 0;
  const nag = f.gag > 0 ? Math.sin(f.age * 30) * 0.08 : giggle(f) * 0.07;
  const out = f.gag > 0 ? 0.2 : 0;
  const yaw = Math.abs(f.yaw) < 0.25 ? 0.25 * Math.sign(f.yaw || 1) : f.yaw;
  return sheet.bent.map(([x, y, z], i): V3 => {
    const near = i === 4 || i === 11 ? 1 : i === 8 || i === 12 ? -1 : 0;
    if (near) {
      // The tip of a wing is always a little behind the middle of it.
      const tip = i < 10;
      const [w, long] = tip ? [f.a, 1.3] : [f.roll, 0.72];
      const flap: V3 = [x - 0.1, 0.05 - Math.sin(w * 1.1 + 0.15) * long, near * (0.2 + Math.cos(w) * long * 0.6)];
      const hug: V3 = tip ? [near * -0.26, 1.42, 0.75] : [near * -0.86, 0.72 + f.sq * 0.5, 0.5];
      [x, y, z] = [lerp(flap[0], hug[0], held), lerp(flap[1], hug[1], held), lerp(flap[2], hug[2], held)];
    }
    if (i === 1 || i === 2 || i === 10) {
      x += out + nag;
      y += Math.sin(f.age * 2.3) * 0.05 + out * 0.5 - nag * 0.6;
    }
    if (i === 6) y += Math.sin(f.age * 2.3 - 1) * 0.07 + nag * 1.6;
    return [x * yaw * (1 + f.sq * 0.3), 0.44 - (0.44 - y) * (1 - f.sq * 0.6), z];
  });
}

function face(ctx: Ctx, f: Minion, at: V3[], look: [number, number]): void {
  const s = SIZE;
  const [h, b, n] = [at[1], at[2], at[10]];
  if (f.gag > 0 && f.mode === "perched") {
    // The lower half of a beak, and what is in it.
    const wag = Math.sin(f.age * 38) * 3;
    ctx.fillStyle = css(mix(RED, INK, 0.45));
    ctx.beginPath();
    ctx.moveTo(n[0] * s, n[1] * s);
    ctx.lineTo(h[0] * s * 0.94, h[1] * s + 9);
    ctx.lineTo(lerp(n[0], h[0], 0.4) * s, lerp(n[1], h[1], 0.4) * s);
    ctx.fill();
    ctx.strokeStyle = css(mix(RED, BONE, 0.55));
    ctx.lineWidth = 3.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(lerp(n[0], h[0], 0.4) * s, lerp(n[1], h[1], 0.4) * s + 3);
    ctx.lineTo(h[0] * s * 1.06, h[1] * s + 5 + wag);
    ctx.stroke();
  }
  bead(
    ctx,
    (h[0] * 0.24 + b[0] * 0.44 + n[0] * 0.32) * s,
    (h[1] * 0.24 + b[1] * 0.44 + n[1] * 0.32) * s,
    5,
    look,
    f.mode === "dazed" ? 1.3 : f.gag > 0 ? 0.3 : feels(f),
    BONE,
    f.mode === "perched" && f.gag <= 0 ? 0.3 * f.way : 0
  );
}

export const crane: Look = { size: SIZE, pose, face };
