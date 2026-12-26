/**
 * The two moments that everything else leads up to, as they would be on a poster: strips of card flying out from behind him when
 * his shield goes, and the splash you make when you come apart.
 */

import type { Ctx } from "@/art/paper/pen";
import { TAU, clamp, easeOut } from "@/engine/math";
import { hash } from "@/engine/noise";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** How many strips there are, and how far they get. */
const STRIPS = 22;
const REACH = 1300;
/** The only ring as wide as this is the one that his shield gives off: see `breach` in game/duel.ts. */
const WIDEST = 16;
/** What an edge of you is as long as, once it is off: see `shatter` in game/falls.ts. */
const EDGE = 38;

/** Behind everybody. */
export function rays(ctx: Ctx, g: Game): void {
  const { cam, fx, player: p } = g;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  const last = g.scene === "fight" && fx.rings.find((r) => r.width === WIDEST);
  if (last) strips(ctx, last.x, last.y, g.king.r, 1 - last.life / last.max, last.color);
  const mine = p.dead && fx.shards.find((s) => s.len === EDGE);
  if (mine) splash(ctx, g, p.x, p.y, 1 - mine.life / mine.max);
  ctx.restore();
}

/** Out at once; and then each is drawn in after itself, from the middle. */
function strips(ctx: Ctx, x: number, y: number, r: number, t: number, hue: Parameters<typeof mix>[0]): void {
  const out = easeOut(Math.min(1, t * 2.6)) * REACH;
  const gone = clamp((t - 0.45) / 0.55);
  ctx.translate(x, y);
  ctx.rotate(t * 0.12);
  for (const pale of [false, true]) {
    ctx.fillStyle = css(pale ? mix(hue, BONE, 0.6) : hue, (pale ? 0.42 : 0.3) * (1 - gone * gone));
    ctx.beginPath();
    for (let i = pale ? 1 : 0; i < STRIPS; i += 2) {
      const a = ((i + (hash(i * 3) - 0.5) * 0.5) / STRIPS) * TAU;
      const half = (0.05 + hash(i * 5 + 1) * 0.06) * (1 - gone * 0.7);
      const near = r * (1 + hash(i) * 0.4) + gone * gone * REACH * 0.5;
      const far = out * (0.62 + hash(i * 7) * 0.38);
      if (far <= near) continue;
      const at = (b: number, d: number): [number, number] => [Math.cos(b) * d, Math.sin(b) * d];
      ctx.moveTo(...at(a - half * 0.6, near));
      ctx.lineTo(...at(a - half, far));
      ctx.lineTo(...at(a + half * 0.9, far * (0.94 + hash(i * 11) * 0.12)));
      ctx.lineTo(...at(a + half * 0.6, near));
      ctx.closePath();
    }
    ctx.fill();
  }
}

/** The room goes dark, and there is a torn star of your colour where you were. */
function splash(ctx: Ctx, g: Game, x: number, y: number, t: number): void {
  const { theme: th } = g.backdrop;
  ctx.fillStyle = css(mix(th.wall, INK, 0.4), 0.5 * clamp(t * 12) * clamp((1 - t) * 3));
  ctx.fillRect(g.cam.x - 30, g.cam.y - 30, SIZE + 60, SIZE + 60);
  const size = easeOut(Math.min(1, t * 5)) * (1 - clamp((t - 0.3) / 0.7) ** 2);
  for (const [far, color, alpha] of [
    [150, mix(th.player, th.wall, 0.45), 0.9],
    [104, th.player, 0.9],
    [62, th.playerEdge, 1],
  ] as const) {
    const n = 26;
    ctx.fillStyle = css(color, alpha);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + hash(i + far) * 0.12 + 0.1;
      const d = far * size * (i % 2 ? 0.42 + hash(i * 3 + far) * 0.12 : 0.7 + hash(i * 5 + far) * 0.5);
      ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
  }
}
