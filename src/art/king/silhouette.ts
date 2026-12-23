import type { Ctx } from "@/art/paper/pen";
import { wander } from "@/engine/noise";
import { outline } from "@/game/king/forms";

/** TEMP */

/**
 * Him, as he was in one of the fights; `R` from the middle to the farthest of his points. `block` is what he is
 * being carved out of, and between which two angles that is still all there is.
 */
export function him(q: Ctx, x: number, y: number, R: number, fight: number, a = 0, block?: readonly [number, number]): void {
  const most = Math.max(...outline(fight).map(([u, v]) => Math.hypot(u, v)));
  const pts = outline(fight).map(([u, v], i): readonly [number, number] => {
    const d = Math.hypot(u, v);
    const at = Math.atan2(v, u);
    const rough = block && at > block[0] && at < block[1] ? (most * (0.92 + wander(i * 0.7) * 0.05)) / d : 1;
    return [u * rough, v * rough];
  });
  const k = R / most;
  const [c, s] = [Math.cos(a) * k, Math.sin(a) * k];
  pts.forEach(([u, v], i) => {
    if (i) q.lineTo(x + u * c - v * s, y + u * s + v * c);
    else q.moveTo(x + u * c - v * s, y + u * s + v * c);
  });
  q.closePath();
}
