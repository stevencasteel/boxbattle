import { faces } from "@/art/characters/companions";
import { kin } from "@/art/characters/freed";
import { hypercube } from "@/art/characters/hypercube";
import { foe } from "@/art/characters/minions";
import { player, slash } from "@/art/characters/player";
import { points, shots } from "@/art/characters/shots";
import { solids, soon } from "@/art/characters/solids";
import { core } from "@/art/king/core";
import { king } from "@/art/king/king";
import { shield } from "@/art/king/shield";
import { changes, dimmed } from "@/art/king/transformation";
import { sparklight, workshop } from "@/art/king/workshop";
import { hud } from "@/art/overlay/hud";
import { word } from "@/art/overlay/speech";
import { shutters, surround } from "@/art/overlay/windowFrame";
import { blob } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { from, looking, ready, room } from "@/art/scenery/backdrop";
import { hanging } from "@/art/scenery/hanging/hanging";
import { motes } from "@/art/scenery/light";
import { drawSheet } from "@/art/scenery/parallax";
import { fit } from "@/art/scenery/prints";
import { bells } from "@/art/world/bells";
import { effects, flyers, streaks } from "@/art/world/effects";
import { hazards, spikes, thorns, wheels } from "@/art/world/hazards";
import { slabs, trail } from "@/art/world/ledges";
import type { View } from "@/art/world/view";
import { pipesOfWar, thread, warnings, whirl, wound } from "@/art/world/warnings";
import { lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { INK, RED, css, mix, type Theme } from "@/game/palette";
import { SIZE } from "@/game/tuning";

/** One whole frame, from the sky forward. This is the order everything goes on in; what each thing looks like is elsewhere. */

export function draw(ctx: Ctx, g: Game, scale: number, alpha: number): void {
  const { fx, theme } = g;
  fit(scale, theme);
  ready(g);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = css(g.wall);
  ctx.fillRect(0, 0, SIZE, SIZE);
  const [sx, sy] = [fx.shakeX, fx.shakeY].map((v) => Math.round(v * scale) / scale);
  ctx.translate(sx, sy);

  const cx = lerp(g.cam.px, g.cam.x, alpha);
  const cy = lerp(g.cam.py, g.cam.y, alpha);
  const look = looking(g, cx, cy, sx, sy);
  // Nothing is clipped to the window. The wall goes on last, over whatever sticks out.
  through(ctx, g, (th) => room(ctx, g, th, from(g, th, look)));
  // The flash is behind everyone: the world whites out and the figures stay sharp against it.
  if (fx.flash > 0) {
    ctx.fillStyle = css(theme.text, Math.min(1, fx.flash * 1.4));
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  // With his shield off he is the only thing there is to look at.
  if (g.dusk > 0.01) {
    ctx.fillStyle = css(mix(theme.wall, INK, 0.6), 0.42 * g.dusk);
    ctx.fillRect(0, 0, SIZE, SIZE);
    if (g.king.here && !g.road) halo(ctx, g.king.x - cx, g.king.y - cy, 330, RED, 0.34 * g.dusk);
  }
  dimmed(ctx, g);
  // The window stays where it is. The world goes past behind it.
  const above = g.scene === "fight" || !!g.road || g.scene === "turn";
  const behind = g.word && (!above || g.word.title);
  if (behind) word(ctx, g);
  pipesOfWar(ctx, g);
  ctx.save();
  ctx.translate(-cx, -cy);
  const view: View = { x0: cx, y0: cy, x1: cx + SIZE, y1: cy + SIZE };
  warnings(ctx, g);
  soon(ctx, g);
  // On the road he is a long way off, and running.
  const away = g.king.here && g.scene !== "turn" && !!g.road;
  if (away) {
    workshop(ctx, g, view, alpha);
    changes(ctx, g, alpha);
  }
  spikes(ctx, g, view);
  slabs(ctx, g, view);
  thorns(ctx, g, view);
  wheels(ctx, g, view, alpha);
  hazards(ctx, g, view, alpha);
  bells(ctx, g, view);
  if (g.road && g.slips > 1) trail(ctx, g, view);
  solids(ctx, g, alpha);
  for (const f of g.minions) foe(ctx, g, f, alpha);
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
  kin(ctx, g, alpha);
  faces(ctx, g, alpha);
  if (g.core) core(ctx, g, alpha);
  points(ctx, g, alpha);
  streaks(ctx, g);
  player(ctx, g, alpha);
  slash(ctx, g, alpha);
  if (away) sparklight(ctx, g);
  effects(ctx, g);
  ctx.restore();
  flyers(ctx, g);
  through(ctx, g, (th) => {
    const v = from(g, th, look);
    drawSheet(ctx, th, "front", v);
    hanging(ctx, g, th, "front", v);
    drawSheet(ctx, th, "close", v);
  });
  motes(ctx, g, cx + look.ox, cy + look.oy, true);
  if (g.word && !behind) word(ctx, g);
  if (g.shutter > 0) shutters(ctx, g);
  surround(ctx, g, scale);

  if (g.scene !== "title") hud(ctx, g);
}

/** Once for the place we are in; twice, one inside a spreading circle, when it is turning into another. */
function through(ctx: Ctx, g: Game, paint: (th: Theme) => void): void {
  if (!g.wipe) {
    paint(g.theme);
    return;
  }
  const { x, y, r, from } = g.wipe;
  paint(from);
  ctx.save();
  ctx.beginPath();
  if (r > 0) blob(ctx, x, y, r, 9, 3);
  ctx.clip();
  paint(g.theme);
  ctx.restore();
}
