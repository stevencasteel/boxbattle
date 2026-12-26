/** One whole frame, from the sky forward. This is the order everything goes on in; what each thing looks like is elsewhere. */

import { lookAhead } from "@/art/inside/ahead";
import { companions } from "@/art/characters/companions";
import { freed } from "@/art/characters/freed";
import { minions } from "@/art/characters/minions/minions";
import { player, slash } from "@/art/characters/player";
import { points, shots } from "@/art/characters/shots";
import { hypercube } from "@/art/characters/solids/hypercube";
import { solidLanes, solids } from "@/art/characters/solids/solids";
import { doorLight } from "@/art/inside/door";
import { insideHud } from "@/art/inside/hud";
import { backWith, stage } from "@/art/inside/stage";
import { table } from "@/art/inside/table";
import { core } from "@/art/king/core";
import { partsAhead } from "@/art/king/ahead";
import { king } from "@/art/king/king";
import { shield } from "@/art/king/shield";
import { changes, dimmed } from "@/art/king/transformation";
import { sparklight, workshop } from "@/art/king/workshop";
import { hud } from "@/art/overlay/hud";
import { word } from "@/art/overlay/speech";
import { shutters, windowFrame } from "@/art/overlay/windowFrame";
import { blob } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { behind, inFront, viewpoint } from "@/art/scenery/backdrop";
import { motes } from "@/art/scenery/light";
import type { Viewpoint } from "@/art/scenery/parallax";
import { fitPrints, printAhead, printed } from "@/art/scenery/prints";
import { bells } from "@/art/world/bells/bells";
import { effects, lights, rings, streaks } from "@/art/world/effects";
import { hazards } from "@/art/world/hazards/hazards";
import { slabs, trail } from "@/art/world/ledges";
import { saws } from "@/art/world/saws";
import { spikes, thorns } from "@/art/world/thorns";
import { stillsFrom } from "@/art/world/still";
import type { View } from "@/art/world/view";
import { pipesOfWar, thread, warnings, whirl, wound } from "@/art/world/warnings";
import { lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { INK, RED, css, mix, type Theme } from "@/game/palette";
import { L, R, SIZE, T } from "@/game/tuning";

/** How far under the edge of the board anything is painted: more than the knife wanders. */
const UNDER = 6;

export function draw(ctx: Ctx, g: Game, scale: number, alpha: number): void {
  const { fx } = g;
  const { theme } = g.backdrop;
  fitPrints(scale, theme);
  lookAhead(g);
  const before = printed;
  printAhead(g);
  // Never two things printed in one frame.
  if (printed === before) partsAhead(g);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  const [sx, sy] = [fx.shakeX, fx.shakeY].map((v) => Math.round(v * scale) / scale);
  ctx.translate(sx, sy);

  const cx = lerp(g.cam.px, g.cam.x, alpha);
  const cy = lerp(g.cam.py, g.cam.y, alpha);
  const from = viewpoint(g, cx, cy, sx, sy);
  stillsFrom(scale, sx - cx, sy - cy);
  // The board goes on last, over whatever sticks out. There is no use in painting what will be under it, and a square of
  // whole pixels costs nothing to keep to.
  ctx.save();
  ctx.beginPath();
  const [left, top, right] = [L - UNDER, T - UNDER, R + UNDER].map((v) => Math.round(v * scale) / scale);
  ctx.rect(left, top, right - left, SIZE * 2);
  // A room that is about to be folded up is copied off here, all of it.
  if (!g.inside.stack.table) ctx.clip();
  through(ctx, g, (th) => behind(ctx, g, th, from));
  // The flash is behind everyone: the world whites out and the figures stay sharp against it.
  if (fx.flash > 0) {
    ctx.fillStyle = css(theme.text, Math.min(1, fx.flash * 1.4));
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  if (g.inside.on) {
    within(ctx, g, scale, alpha, cx, cy, from);
    return;
  }
  // With his shield off he is the only thing there is to look at.
  if (g.backdrop.dusk > 0.01) {
    ctx.fillStyle = css(mix(theme.wall, INK, 0.6), 0.42 * g.backdrop.dusk);
    ctx.fillRect(0, 0, SIZE, SIZE);
    if (g.king.here && !g.road) halo(ctx, g.king.x - cx, g.king.y - cy, 330, RED, 0.34 * g.backdrop.dusk);
  }
  if (g.scene === "fight" && g.king.here) ground(ctx, g, lerp(g.king.px, g.king.x, alpha) - cx, lerp(g.king.py, g.king.y, alpha) - cy);
  dimmed(ctx, g);
  // The window stays where it is. The world goes past behind it.
  const above = g.scene === "fight" || !!g.road || g.scene === "turn";
  const under = g.speech.word && (!above || g.speech.word.title);
  if (under) word(ctx, g);
  pipesOfWar(ctx, g);
  ctx.save();
  ctx.translate(-cx, -cy);
  const view: View = { x0: cx, y0: cy, x1: cx + SIZE, y1: cy + SIZE };
  warnings(ctx, g);
  solidLanes(ctx, g);
  // On the road he is a long way off, and running.
  const away = g.king.here && g.scene !== "turn" && !!g.road;
  if (away) {
    workshop(ctx, g, view, alpha);
    changes(ctx, g, alpha);
  }
  spikes(ctx, g, view);
  slabs(ctx, g, view);
  thorns(ctx, g, view);
  saws(ctx, g, view, alpha);
  hazards(ctx, g, view);
  bells(ctx, g, view);
  if (g.road?.lost) trail(ctx, g, view);
  solids(ctx, g, alpha);
  minions(ctx, g, alpha);
  // His shots come out from under him.
  shots(ctx, g, alpha);
  if (g.king.here && !away) {
    thread(ctx, g, alpha);
    king(ctx, g, alpha);
    whirl(ctx, g, alpha);
    wound(ctx, g, alpha);
    if (g.scene === "fight") shield(ctx, g, alpha);
    hypercube(ctx, g, alpha);
  }
  if (!away) changes(ctx, g, alpha);
  freed(ctx, g, alpha);
  doorLight(ctx, g);
  companions(ctx, g);
  if (g.core) core(ctx, g, alpha);
  points(ctx, g, alpha);
  rings(ctx, g, true);
  streaks(ctx, g);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  if (away) sparklight(ctx, g);
  effects(ctx, g);
  ctx.restore();
  lights(ctx, g);
  through(ctx, g, (th) => inFront(ctx, g, th, from));
  motes(ctx, g, from, true);
  if (g.speech.word && !under) word(ctx, g);
  if (g.falls.shutter > 0) shutters(ctx, g);
  ctx.restore();
  windowFrame(ctx, g, scale);

  if (g.scene !== "title") hud(ctx, g);
}

/** The same from here on, inside the box, where there is no king to draw. */
function within(ctx: Ctx, g: Game, scale: number, alpha: number, cx: number, cy: number, from: Viewpoint): void {
  backWith(() => {
    ctx.translate(cx, cy);
    behind(ctx, g, g.backdrop.theme, from);
    ctx.translate(-cx, -cy);
  });
  ctx.save();
  ctx.translate(-cx, -cy);
  stage(ctx, g, { x0: cx, y0: cy, x1: cx + SIZE, y1: cy + SIZE }, alpha);
  ctx.restore();
  inFront(ctx, g, g.backdrop.theme, from);
  motes(ctx, g, from, true);
  const { table: dealing } = g.inside.stack;
  if (dealing) table(ctx, g, dealing, scale);
  else if (g.speech.word) word(ctx, g);
  if (g.falls.shutter > 0) shutters(ctx, g);
  ctx.restore();
  windowFrame(ctx, g, scale);
  if (!dealing) insideHud(ctx, g);
}

/**
 * The dark he stands out against, wherever he goes. It is only on the scenery, and there is more of it while he is
 * open. Once he is black glass he is darker than anything behind him, and has his own glow for this.
 */
function ground(ctx: Ctx, g: Game, x: number, y: number): void {
  const { king: k } = g;
  const { theme: th, dusk } = g.backdrop;
  if (k.body.form.index < 5) halo(ctx, x, y, k.r * (3.4 + 0.6 * dusk), mix(th.wall, INK, 0.3), 0.75 + 0.25 * dusk);
}

/** Once for the place we are in; twice, one inside a spreading circle, when it is turning into another. */
function through(ctx: Ctx, g: Game, paint: (th: Theme) => void): void {
  if (!g.backdrop.wipe) {
    paint(g.backdrop.theme);
    return;
  }
  const { x, y, r, from } = g.backdrop.wipe;
  paint(from);
  ctx.save();
  ctx.beginPath();
  if (r > 0) blob(ctx, x, y, r, 9, 3);
  ctx.clip();
  paint(g.backdrop.theme);
  ctx.restore();
}
