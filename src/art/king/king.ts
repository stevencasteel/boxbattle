/** Him in a fight: how he is standing this frame, his halo, his shadow, and the bits of tape he trails. */

import { figure, shadow, shape, type Figure } from "./figure";
import { boil } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { stretch, type Ctx } from "@/art/paper/pen";
import { lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { AMBER, BLOOD, BONE, RED, css, mix } from "@/game/palette";

/** How he is standing, this instant. */
function posed(g: Game): Figure {
  const { king: k } = g;
  const { airs } = k;
  const { theme: th } = g.backdrop;
  const planning = k.warning !== null || k.pipes.some((p) => p.t < p.warn);
  return {
    form: k.body.form,
    r: k.r,
    time: g.time,
    spin: k.body.spin + airs.lean,
    limbs: k.body.limbs.map((l, i) => ({
      a: k.body.limbAngle(i) + airs.lean,
      len: Math.max(0, l.len + (i === airs.point && !l.away ? airs.out : 0)),
      bend: l.bend,
    })),
    look: airs.look,
    gone: Math.max(g.companions.missing, k.body.form.index),
    hurt: g.scene === "fight" ? 1 - g.duel.hp / g.duel.hpMax : 0,
    gape: k.body.gape,
    hot: k.flash > 0,
    warn: planning ? AMBER : undefined,
    clear: mix(th.field, th.wall, 0.6),
    was: k.body.formerly === k.body.form ? undefined : { form: k.body.formerly, changed: (i) => k.body.limbChanged(i) },
    seed: boil(g.time),
  };
}

/** Him, wherever he has got to, with his halo and his shadow. */
export function king(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  const x = lerp(k.px, k.x, alpha);
  const y = lerp(k.py, k.y, alpha);
  const f = posed(g);
  const all = shape(f);
  // The less there is of him to see, the more there is round him.
  halo(ctx, x, y, k.r * 2.9, RED, f.hot ? 0.5 : [0.14, 0.16, 0.18, 0.26, 0.32, 0.46][k.body.form.index]);
  dangling(ctx, g);
  const put = (dx: number, dy: number, work: () => void) => {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    stretch(ctx, k.body.stretchAxis, k.body.stretch);
    stretch(ctx, Math.PI / 2, k.airs.tall);
    ctx.scale(k.body.size * k.airs.size, k.body.size * k.airs.size);
    work();
    ctx.restore();
  };
  put(12, 18, () => shadow(ctx, f, all, "rgb(0 0 0 / 0.3)"));
  put(0, 0, () => figure(ctx, f, all));
}

/** The bits of thread and tape that he trails about. Behind him, so that they only show where they stick out. */
function dangling(ctx: Ctx, g: Game): void {
  const { king: k } = g;
  const { theme: th } = g.backdrop;
  ctx.lineCap = "round";
  for (const [j, { strand: q }] of k.body.scraps.entries()) {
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
