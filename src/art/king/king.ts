import { lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix } from "@/game/palette";
import { eyes } from "@/art/characters/player";
import { figure, shadow, type Figure } from "./figure";
import { boil, halo, ink } from "@/art/paper/ink";
import { stretch, type Ctx } from "@/art/paper/pen";

/** Him: with his points, asleep in the O, and with everything taken off. */

/** How he is standing, this instant. */
function posed(g: Game): Figure {
  const { king: k } = g;
  const { theme: th } = g.backdrop;
  const planning = k.warning !== null || k.pipes.some((p) => p.t < p.warn);
  return {
    form: k.form,
    r: k.r,
    time: g.time,
    spin: k.spin,
    limbs: k.limbs.map((l, i) => ({ a: k.angle(i), len: Math.max(0, l.len), bend: l.bend })),
    look: k,
    gone: Math.max(g.companions.missing, k.form.index),
    hurt: g.scene === "fight" ? 1 - g.duel.hp / g.duel.hpMax : 0,
    gape: k.gape,
    hot: k.flash > 0,
    warn: planning ? AMBER : undefined,
    clear: mix(th.field, th.wall, 0.6),
    was: k.was === k.form ? undefined : { form: k.was, changed: (i) => k.changed(i) },
    seed: boil(g.time),
  };
}

export function king(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const f = posed(g);
  // The less there is of him to see, the more there is round him.
  halo(ctx, x, y, k.r * 2.9, RED, f.hot ? 0.5 : [0.14, 0.16, 0.18, 0.26, 0.32, 0.46][k.form.index]);
  dangling(ctx, g);
  const put = (dx: number, dy: number, work: () => void) => {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    stretch(ctx, k.axis, k.st);
    ctx.scale(k.s, k.s);
    work();
    ctx.restore();
  };
  put(12, 18, () => shadow(ctx, f, "rgb(0 0 0 / 0.3)"));
  put(0, 0, () => figure(ctx, f));
}

/** The bits of thread and tape that he trails about. Behind him, so that they only show where they stick out. */
function dangling(ctx: Ctx, g: Game): void {
  const { king: k } = g;
  const { theme: th } = g.backdrop;
  ctx.lineCap = "round";
  for (const [j, { strand: q }] of k.scraps.entries()) {
    ctx.strokeStyle = css(th.field);
    ctx.lineWidth = 5;
    ctx.beginPath();
    q.trace(ctx);
    ctx.stroke();
    ctx.strokeStyle = css(mix(RED, BONE, 0.55));
    ctx.lineWidth = 1.8;
    ctx.stroke();
    const e = q.x.length - 1;
    ctx.save();
    ctx.translate(q.x[e], q.y[e]);
    ctx.rotate(q.lean);
    ctx.beginPath();
    if (j % 2) ctx.rect(-3, -5, 15, 9);
    else {
      ctx.moveTo(-2, -5);
      ctx.lineTo(14, -7);
      ctx.lineTo(9, 6);
      ctx.lineTo(-1, 5);
    }
    ctx.closePath();
    ctx.fillStyle = css(j % 2 ? mix(BONE, RED, 0.25) : mix(RED, BLOOD, 0.3));
    ctx.fill();
    ctx.restore();
  }
}

/** The eye in the O, before there is anyone around it. */
export function sleeper(ctx: Ctx, size: number, open: number, lookX: number, lookY: number, met: boolean): void {
  if (open < 0.03) return;
  const d = Math.hypot(lookX, lookY) || 1;
  const p = size * 0.44;
  const w = p * (1 + (1 - open) * 0.5);
  const h = p * open;
  const x = (lookX / d) * size * 0.16;
  const y = (lookY / d) * size * 0.16;
  ctx.fillStyle = css(RED);
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  // Once you have met him, you know what this is.
  if (met) eyes(ctx, x, y, p / 40, lookX / d, lookY / d, open, BONE);
}

/** What is left of him: the same size as you, with the same eyes. */
export function core(ctx: Ctx, g: Game, alpha: number): void {
  const c = g.core!;
  const w = c.size * (1 + (1 - c.sq) * 0.8);
  const h = c.size * c.sq;
  ctx.save();
  ctx.translate(lerp(c.px, c.x, alpha), lerp(c.py, c.y, alpha) + 20);
  ctx.fillStyle = "rgb(0 0 0 / 0.16)";
  ctx.fillRect(-w / 2 + 6, -h + 9, w, h);
  ctx.beginPath();
  ctx.rect(-w / 2, -h, w, h);
  ink(ctx, mix(RED, INK, c.calm * 0.12), 0.34);
  // Folded the way you are.
  ctx.beginPath();
  ctx.moveTo(w / 2, -h);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(-w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = css(BLOOD, 0.3);
  ctx.fill();
  eyes(ctx, 0, -h / 2, (c.sq * c.size) / 40, c.lookX, c.lookY, c.open, g.backdrop.theme.field);
  ctx.restore();
}
