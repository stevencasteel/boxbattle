import { halo } from "@/art/paper/halo";
import { disc, type Ctx } from "@/art/paper/pen";
import { TAU, lerp } from "@/engine/math";
import { hash } from "@/engine/noise";
import type { Game } from "@/game/game";
import { BONE, css, mix, type RGB } from "@/game/palette";

/** What flies about when something is hit: rings, shards, streaks, and the notes on their way to where they go. */

export function streaks(ctx: Ctx, g: Game): void {
  for (const s of g.fx.streaks) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    if (len < 4) continue;
    ctx.save();
    ctx.translate(s.x1, s.y1);
    ctx.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0));
    const h = 28 * s.life;
    ctx.fillStyle = css(s.color, 0.45 * s.life);
    ctx.beginPath();
    ctx.moveTo(0, -h / 2);
    ctx.lineTo(-len * (0.4 + 0.6 * s.life), 0);
    ctx.lineTo(0, h / 2);
    ctx.fill();
    ctx.restore();
  }
}

/** Any ring that goes farther than this is something happening to the room, and passes behind you. */
const WIDE = 100;

/** Rings of paper, cut out with scissors, a snip at a time, and thinner in some places than in others. The `wide` ones, or the rest. */
export function rings(ctx: Ctx, g: Game, wide: boolean): void {
  for (const r of g.fx.rings) {
    if (r.to > WIDE !== wide) continue;
    const t = r.life / r.max;
    const half = Math.max(0.5, r.width * t) / 2;
    // The same snips for as long as it lasts, however big it gets.
    const n = Math.round(12 + Math.min(r.to, 460) / 16);
    const slip = 0.4 * half + r.r * 0.008;
    ctx.fillStyle = css(r.color, Math.min(1, t * 1.6));
    ctx.beginPath();
    for (const side of [1, -1]) {
      for (let i = 0; i < n; i++) {
        const at = i + side * n + r.seed;
        const a = ((i + hash(at) * 0.5) / n) * TAU;
        const q = Math.max(0, r.r + side * half + (hash(at + 0.5) - 0.5) * 2 * slip);
        if (i) ctx.lineTo(r.x + Math.cos(a) * q, r.y + Math.sin(a) * q);
        else ctx.moveTo(r.x + Math.cos(a) * q, r.y + Math.sin(a) * q);
      }
      ctx.closePath();
    }
    ctx.fill("evenodd");
  }
}

export function effects(ctx: Ctx, g: Game): void {
  const { fx } = g;
  rings(ctx, g, false);
  // There may be hundreds, but they come out of things in handfuls, and a handful is all one colour.
  let last: RGB | null = null;
  for (const s of fx.shards) {
    // The splinters of you, when you come apart, are drawn as what they are: see characters/torn.ts.
    if (g.player.dead && s.color === g.backdrop.theme.player) continue;
    const t = Math.min(1, (s.life / s.max) * 1.8);
    const c = Math.cos(s.a);
    const n = Math.sin(s.a);
    const l = (s.len / 2) * t;
    const w = (s.wide / 2) * t;
    if (s.color !== last) ctx.fillStyle = css((last = s.color));
    ctx.beginPath();
    ctx.moveTo(s.x + c * l, s.y + n * l);
    ctx.lineTo(s.x - c * l - n * w, s.y - n * l + c * w);
    ctx.lineTo(s.x - c * l + n * w, s.y - n * l - c * w);
    ctx.fill();
  }
}

export function lights(ctx: Ctx, g: Game): void {
  const { cam } = g;
  const { ward } = g.melody;
  const toKing = mix(ward.hue, BONE, 0.5);
  const toPiece = mix(ward.hue, g.backdrop.theme.lit, 0.25);
  for (const f of g.lights.all) {
    if (f.delay > 0) continue;
    if (f.to === "plate") {
      // Hard and straight, with a tail on it.
      const [x, y] = [f.x - cam.x, f.y - cam.y];
      ctx.strokeStyle = css(toKing, 0.8);
      ctx.lineWidth = 9;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(lerp(f.sx, f.x, 0.45) - cam.x, lerp(f.sy, f.y, 0.45) - cam.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      halo(ctx, x, y, 80, ward.hue, 0.7);
      ctx.fillStyle = css(BONE);
      disc(ctx, x, y, 11);
      ctx.fill();
      continue;
    }
    const c = f.to === "king" ? toKing : toPiece;
    halo(ctx, f.x, f.y, 44, c, 0.5);
    ctx.fillStyle = css(c);
    disc(ctx, f.x, f.y, f.to === "king" ? 10 - f.t * 3 : 7);
    ctx.fill();
  }
}
