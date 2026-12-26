import type { Ctx } from "@/art/paper/pen";
import { TAU, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BLOOD, BONE, css, mix, type RGB } from "@/game/palette";
import { wander } from "@/engine/noise";

/** Torn paper: a ring of it going outwards when he comes apart, and what flutters down afterwards. The other side of that is red, if it is his. */
export function scraps(ctx: Ctx, g: Game, under: RGB = BLOOD): void {
  for (const s of g.fx.shocks) {
    const r = lerp(s.from, s.to, easeOut(s.t));
    const thick = 58 * (1 - s.t) ** 1.3;
    const n = 20;
    for (const [grow, color] of [
      [1.35, BLOOD],
      [1, BONE],
    ] as const) {
      ctx.fillStyle = css(color);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        // It tears as it goes: every piece is a smaller share of the circle than the last time you looked.
        const mid = ((i + wander(i * 3.7 + s.seed) * 0.3) / n) * TAU;
        const half = (TAU / n) * lerp(0.56, 0.2, s.t) * (0.8 + 0.4 * Math.abs(wander(i * 5.1 + s.seed)));
        const q = r + wander(i * 2.3 + s.seed) * 46 * s.t;
        const rough = (k: number) => 1 + wander(i * 9 + k * 1.7 + s.seed) * 0.5;
        for (let k = 0; k <= 4; k++) {
          const a = mid + (k / 2 - 1) * half;
          const o = q + thick * 0.5 * grow * rough(k) * (k % 4 ? 1 : 0.3);
          if (k) ctx.lineTo(s.x + Math.cos(a) * o, s.y + Math.sin(a) * o);
          else ctx.moveTo(s.x + Math.cos(a) * o, s.y + Math.sin(a) * o);
        }
        for (let k = 4; k >= 0; k--) {
          const a = mid + (k / 2 - 1) * half;
          const o = q - thick * 0.5 * grow * rough(k + 6) * (k % 4 ? 1 : 0.3);
          ctx.lineTo(s.x + Math.cos(a) * o, s.y + Math.sin(a) * o);
        }
        ctx.closePath();
      }
      ctx.fill();
    }
  }
  let last: RGB | null = null;
  let [front, back] = ["", ""];
  for (const s of g.fx.scraps) {
    if (s.color !== last) {
      last = s.color;
      [front, back] = [css(last), css(mix(last, under, 0.45))];
    }
    const face = Math.sin(s.turn);
    const q = s.size * Math.min(1, s.life * 3);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.a);
    ctx.scale(1, Math.abs(face) * 0.85 + 0.15);
    ctx.fillStyle = face > 0 ? front : back;
    ctx.beginPath();
    ctx.moveTo(-q * 0.5, -q * 0.4);
    ctx.lineTo(q * 0.45, -q * 0.5);
    ctx.lineTo(q * 0.55, q * 0.25);
    ctx.lineTo(q * 0.1, q * 0.5);
    ctx.lineTo(-q * 0.42, q * 0.38);
    ctx.fill();
    ctx.restore();
  }
}
