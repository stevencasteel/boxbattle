import { sleeper } from "@/art/king/core";
import { ink, inkPattern } from "@/art/paper/ink";
import type { Ctx } from "@/art/paper/pen";
import type { Game } from "@/game/game";
import { INK, RED, css, mix } from "@/game/palette";
import { save } from "@/game/save";
import { traceLetter } from "@/game/story/wordmark";
import type { Bell } from "@/game/world/bells/bell";

/** How far the side of a letter goes back, across and down, and how many sheets there are in a big one and a small. */
const [ACROSS, DOWN] = [0.055, 0.08];
const thick = (w: number): number => (w > 100 ? 5 : 3);

/** A letter of the title, which rings like a bell and stands on the ground. */
export function letter(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g.backdrop;
  ctx.save();
  ctx.translate(b.x, b.y - b.lift + b.h / 2);
  ctx.rotate(b.a);
  // Falling letters stretch; landed ones squash from the foot up.
  const fall = b.lift > 0 ? Math.min(0.22, -b.liftV / 9000) : 0;
  ctx.scale(1 + b.sq * 0.8 - fall * 0.6, 1 - b.sq + fall);
  ctx.translate(0, -b.h / 2);
  const shape = (dx: number, dy: number) => {
    ctx.beginPath();
    traceLetter(ctx, b.letter!, -b.w / 2 + dx, -b.h / 2 + dy, b.w);
  };
  // Yours for as long as its pipe is.
  const mine = b.marks.length ? g.instruments.now.glow[b.marks[0]] : 0;
  const lit = b.falling ? 0 : Math.max(b.ring, mine);
  const color = mix(INK, th.lit, lit);
  shape(b.w * 0.09, b.w * 0.13);
  ctx.fillStyle = css(mix(th.slab, INK, 0.45), 0.34);
  ctx.fill("evenodd");
  // Sawn out of a thick piece of wood: the sides of it, from the back forward.
  ctx.fillStyle = css(mix(mix(color, INK, 0.4 + 0.36 * lit), th.tint, 0.32 * (1 - lit)));
  for (let n = thick(b.w), d = n; d > 0; d--) {
    shape((b.w * ACROSS * d) / n, (b.w * DOWN * d) / n);
    ctx.fill("evenodd");
  }
  shape(0, 0);
  ctx.fillStyle = css(color);
  ctx.fill("evenodd");
  // Pulled off a wooden block that has seen a lot of use.
  for (const [kind, much] of [
    ["bare", 0.3],
    ["gleam", 0.12],
  ] as const) {
    ctx.globalAlpha = much;
    ctx.fillStyle = inkPattern(ctx, kind);
    ctx.fill("evenodd");
  }
  ctx.globalAlpha = 1;
  if (b.letter === "O" && b.w > 100 && !b.falling) inmate(ctx, g, b);
  ctx.restore();
}

/** The O has somebody in it. */
function inmate(ctx: Ctx, g: Game, b: Bell): void {
  const { theme: th } = g.backdrop;
  const c = b.w * 0.34;
  ctx.beginPath();
  ctx.rect(-c / 2, -c / 2, c, c);
  // A light on in there, and the thickness of the wood on the two sides of the hole that you can see.
  ink(ctx, th.haze, 0.08);
  const [sx, sy] = [b.w * ACROSS, b.w * DOWN];
  ctx.fillStyle = css(mix(INK, th.tint, 0.46));
  ctx.beginPath();
  ctx.moveTo(-c / 2, -c / 2);
  ctx.lineTo(c / 2, -c / 2);
  ctx.lineTo(c / 2, sy - c / 2);
  ctx.lineTo(sx - c / 2, sy - c / 2);
  ctx.fill();
  ctx.fillStyle = css(mix(INK, th.tint, 0.26));
  ctx.beginPath();
  ctx.moveTo(-c / 2, -c / 2);
  ctx.lineTo(sx - c / 2, sy - c / 2);
  ctx.lineTo(sx - c / 2, c / 2);
  ctx.lineTo(-c / 2, c / 2);
  ctx.fill();
  // The more it is awake the more it fills the place, and the redder that gets.
  const throb = g.sleeper.stir * Math.max(0, 1 - (g.time - g.sleeper.throbbed) / 0.5);
  if (g.sleeper.stir) {
    ctx.fillStyle = css(RED, 0.16 * g.sleeper.stir + 0.3 * throb);
    ctx.fillRect(-c / 2, -c / 2, c, c);
  }
  sleeper(
    ctx,
    c * (1 + 0.3 * g.sleeper.stir + 0.25 * throb),
    g.sleeper.eye * (Math.sin(g.time * 0.9) > 0.985 ? 0.1 : 1),
    g.player.x - b.x,
    g.player.y - b.y,
    save.wins > 0
  );
}
