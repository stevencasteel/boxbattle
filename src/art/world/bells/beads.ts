import { ink } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { BONE, INK, css, mix, type Theme } from "@/game/palette";
import type { Bell } from "@/game/world/bells/bell";
import { LEFT, PETALS } from "@/game/world/wards";
import type { Dressing } from "./look";

/** A bell that has to be struck more than once: a layer of petals round it, and a bead under it, for each time that is left. */
export const beads: Dressing = {
  behind(ctx, g, b, { layers, beat, full }) {
    // Those that are left jump when one goes.
    const pop = 1 + b.ring * 0.16 + beat * 0.03;
    for (let i = layers; i > 0; i--) {
      ctx.save();
      ctx.scale(pop, pop);
      petals(ctx, i, g.time * (i % 2 ? 0.5 : -0.36) + i, b.ring, 1 - full, g.backdrop.theme);
      ctx.restore();
    }
  },
  beside(ctx, g, b, { y }) {
    if (b.beadsFull) string(ctx, g.backdrop.theme, b, y);
  },
};

/** How far out layer `i` of a bell comes. The one in the middle is the bell. */
const REACH = [21, 31, 41] as const;

/**
 * One layer of paper petals, folded shut round what is inside. There is one for each strike it will take
 * after the next, each its own colour and size; they go round slowly, each the other way from the last.
 */
function petals(ctx: Ctx, i: number, turn: number, flash: number, dull: number, th: Theme): void {
  const n = PETALS[i];
  const [r, color] = [REACH[i], mix(mix(LEFT[i], th.field, dull * 0.45), BONE, flash * 0.6)];
  const half = Math.PI / n;
  const trace = () => {
    for (let k = 0; k < n; k++) {
      const a = turn + k * half * 2;
      if (!k) ctx.moveTo(Math.cos(a - half) * r * 0.8, Math.sin(a - half) * r * 0.8);
      ctx.bezierCurveTo(
        Math.cos(a - half * 0.8) * r * 1.16,
        Math.sin(a - half * 0.8) * r * 1.16,
        Math.cos(a + half * 0.8) * r * 1.16,
        Math.sin(a + half * 0.8) * r * 1.16,
        Math.cos(a + half) * r * 0.8,
        Math.sin(a + half) * r * 0.8
      );
    }
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(4, 7);
  ctx.beginPath();
  trace();
  ctx.fillStyle = "rgb(0 0 0 / .3)";
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  trace();
  ink(ctx, color, 0.3);
  // Folds, and the dark it is folded round.
  ctx.strokeStyle = css(mix(color, INK, 0.5), 0.75);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = turn + (k * 2 + 1) * half;
    ctx.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
  }
  ctx.stroke();
  disc(ctx, 0, 0, REACH[i - 1] + 2.5);
  ctx.fillStyle = css(mix(color, INK, 0.72));
  ctx.fill();
}

/** All the beads there ever were, in a curve under it. The ones that have been used are only rings. */
function string(ctx: Ctx, th: Theme, b: Bell, y: number): void {
  for (let i = 0; i < b.beadsFull; i++) {
    const a = Math.PI / 2 - (i - (b.beadsFull - 1) / 2) * 0.4;
    const [px, py] = [b.x + Math.cos(a) * 56, y + Math.sin(a) * 56];
    disc(ctx, px, py, 7.5);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
    ctx.fill();
    if (i < b.beads) {
      disc(ctx, px, py, 6.5);
      ink(ctx, LEFT[i], 0.2);
    } else {
      ctx.strokeStyle = css(LEFT[i], 0.4);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}
