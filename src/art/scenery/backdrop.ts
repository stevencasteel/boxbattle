import { player } from "@/art/characters/player";
import type { Ctx } from "@/art/paper/pen";
import { hanging } from "@/art/scenery/hanging/hanging";
import { drawOrgan } from "@/art/scenery/instruments/instruments";
import { motes, shafts } from "./light";
import { drawSheet, type Look } from "./parallax";
import { prepare, printNext, reprint, snap } from "./prints";
import { drawSky } from "./sun";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { THEMES, type Theme } from "@/game/palette";
import { FAR } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { ROADS } from "@/game/world/roads";

/** TEMP */

/** Where you are in the room, a little behind where you really are. */
let leanX = 0;

let leanY = 0;

let since = 0;

/** What the scenery needs to know. */
export function looking(g: Game, cx: number, cy: number, sx: number, sy: number): Look {
  const { player: p, road, time } = g;
  const k = 1 - Math.exp(-4 * clamp(time - since));
  since = time;
  leanX += ((road ? 0 : (p.x - 500) / 460) - leanX) * k;
  leanY += ((road ? 0 : (p.y - 600) / 460) - leanY) * k;
  const long = road ? road.plan.long * (road.plan.dx + road.plan.dy) : 0;
  return { cx, cy, ox: g.gone.x, oy: g.gone.y, time, sx, sy, nx: leanX, ny: leanY, up: g.staged, leaving: false, long };
}

/** The place being left folds away again. Not at the end: there the light only changes. */
export const from = (g: Game, th: Theme, v: Look): Look =>
  g.wipe?.from !== th ? v : g.theme === THEMES.light ? { ...v, up: 99 } : { ...v, leaving: true };

/** Scenery is printed before anyone needs it, one sheet a frame, while there is something else to look at. */
let printed: Theme | null = null;

export function ready(g: Game): void {
  if (g.theme !== printed) {
    printed = g.theme;
    prepare(g.theme, ...next(g.theme));
  }
  beat++;
  if (beat % 3 === 0 && reprint()) {
    printed = null;
    return;
  }
  // In the middle of anything, only while the world is holding its breath.
  const busy = g.scene === "fight" || g.scene === "road";
  if (busy ? g.held : beat % 4 === 0) printNext();
}

let beat = 0;

const ORDER: readonly Theme[] = [
  THEMES.light,
  ...FIGHTS.flatMap((a, i) => [a.theme, ...(FIGHTS[i + 1]?.corner === a.corner ? [] : ROADS[a.corner].themes)]),
];

const next = (th: Theme): Theme[] => {
  const i = ORDER.indexOf(th);
  return i < 0 ? [] : [...new Set(ORDER.slice(i + 1, i + 3))].filter((t) => t !== th);
};

/** Everything behind the fight, from the sky forward. */
export function room(ctx: Ctx, g: Game, th: Theme, look: Look): void {
  ctx.save();
  // The sky is too far away to be shaken.
  ctx.translate(-look.sx, -look.sy);
  drawSky(ctx, th, g.sun);
  ctx.restore();
  drawSheet(ctx, th, "deep", look);
  drawSheet(ctx, th, "far", look);
  hanging(ctx, g, th, "far", look);
  organs(ctx, g, th, look, true);
  shafts(ctx, g, th);
  drawSheet(ctx, th, "mid", look);
  hanging(ctx, g, th, "mid", look);
  motes(ctx, g, look.cx + look.ox, look.cy + look.oy, false);
  organs(ctx, g, th, look, false);
  drawSheet(ctx, th, "near", look);
  hanging(ctx, g, th, "near", look);
}

/** What fills up as you play. On the road it is a part of the distance, and goes by as slowly as that does. */
function organs(ctx: Ctx, g: Game, th: Theme, look: Look, far: boolean): void {
  for (const o of [g.organWas, g.organ]) {
    if (!o || o.far !== far) continue;
    const [x, y] = [snap((o.home.x - look.cx) * FAR), snap((o.home.y - look.cy) * FAR)];
    ctx.save();
    ctx.translate(x - look.sx * 0.45, y - look.sy * 0.45);
    if (o === g.organ) drawOrgan(ctx, o, th, g.time, g.pulse, g.jolt, x, y);
    else drawOrgan(ctx, o, th, g.time, NONE, NONE, x, y);
    ctx.restore();
  }
}

const NONE = new Array<number>(16).fill(0);
