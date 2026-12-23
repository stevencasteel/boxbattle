import type { Game } from "../game";
import { AMBER, BLOOD, BONE, INK, RED, css, mix } from "../palette";
import { LIGHT, face } from "./fold";
import { eyes } from "./hero";
import { figure, shadow, type Figure } from "./him/figure";
import { boil, halo, ink } from "./ink";
import { TAU, clamp, easeOut, lerp, stretch, type Ctx } from "./pen";
import { plate } from "./plate";

/** Him: with his points, behind his shield, asleep in the O, and with everything taken off. */

/** How he is standing, this instant. */
function posed(g: Game): Figure {
  const { king: k, theme: th } = g;
  const planning = k.warning !== null || k.pipes.some((p) => p.t < p.warn);
  return {
    form: k.form,
    r: k.r,
    time: g.time,
    spin: k.spin,
    limbs: k.limbs.map((l, i) => ({ a: k.angle(i), len: Math.max(0, l.len), bend: l.bend })),
    look: k,
    gone: Math.max(g.faces.missing, k.form.index),
    hurt: g.scene === "fight" ? 1 - g.hp / g.hpMax : 0,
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
  const { king: k, theme: th } = g;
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

/**
 * What is between you and him: a plate to a bell, in the shape of the thing that is lighting up behind
 * you. When there are none left there is only him.
 */
export function shield(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k, ward: w, theme: th } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const step = TAU / w.n;
  const turn = k.spin * 0.4 - Math.PI / 2;
  if (g.exposed) {
    // It is coming back. What you can see of it is how long you have left.
    ctx.lineWidth = 3;
    ctx.strokeStyle = css(w.hue, 0.5);
    ctx.setLineDash([3, 9]);
    for (let i = g.shown; i < w.n; i++) {
      ctx.beginPath();
      ctx.arc(x, y, k.r * 1.6, turn + (i + 0.12) * step, turn + (i + 0.88) * step);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    return;
  }
  const s = g.shield;
  if (s < 0.02) return;
  /** One after another, very quickly, when he has just been made to. */
  const slam = (i: number) => clamp((g.snapped - 0.1 - (i / w.n) * 0.2) / 0.07);
  const near = k.r * lerp(3.4, 1.6, easeOut(s)) * (1 + Math.sin(g.time * 2.2) * 0.012);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = clamp(s * 1.5);
  halo(ctx, 0, 0, near * 1.5, w.hue, 0.26);
  ctx.lineCap = "butt";
  const size = Math.min(40, (near * step) * 0.62);
  for (let i = 0; i < w.n; i++) {
    const a = turn + (i + 0.5) * step;
    if (g.alight(i)) {
      // Off. The place where it was.
      ctx.strokeStyle = css(w.hue, 0.24);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, near, a - step * 0.3, a + step * 0.3);
      ctx.stroke();
      continue;
    }
    // The last one standing knows it.
    const home = slam(i);
    if (home <= 0) continue;
    const last = g.lit === w.n - 1 ? 0.5 + 0.5 * Math.sin(g.time * 9) : 0;
    const fresh = clamp(1 - (g.snapped - 0.17 - (i / w.n) * 0.2) / 0.16);
    const c = mix(face(w.hue, a), BONE, Math.max(last * 0.4, fresh));
    const R = near * lerp(2.3, 1, home * home) * (1 + fresh * home * 0.05);
    const arc = (from: number, wide: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.arc(0, 0, from, a - step * 0.41, a + step * 0.41);
      ctx.stroke();
    };
    arc(R, 15, css(mix(th.field, th.wall, 0.6)));
    arc(R, 8, css(mix(c, mix(th.wall, w.hue, 0.4), Math.cos(a - LIGHT) > 0 ? 0 : 0.28)));
    arc(R - 2.4, 2, css(BONE, 0.5));
    ctx.save();
    ctx.rotate(a + Math.PI / 2);
    ctx.translate(0, -R);
    plate(ctx, w.shape, size + 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.6));
    ctx.fill();
    plate(ctx, w.shape, size);
    ink(ctx, c, 0.34);
    ctx.restore();
  }
  ctx.restore();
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
  eyes(ctx, 0, -h / 2, (c.sq * c.size) / 40, c.lookX, c.lookY, c.open, g.theme.field);
  ctx.restore();
}
