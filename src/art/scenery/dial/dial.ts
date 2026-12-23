/**
 * The dial round the sun: an old instrument with his corners marked on it, and your square. His star is drawn on it
 * as you ring his bells. Very faint, behind everything, and nobody ever mentions it. Used by backdrop.ts.
 */

import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { moveToSheet, type Viewpoint } from "@/art/scenery/parallax";
import type { DialPlan } from "@/art/scenery/place";
import { isDay } from "@/art/scenery/tones";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, mix, type RGB, type Theme } from "@/game/palette";
import { SUN } from "@/game/tuning";
import { cycleNow } from "./clock";
import { duet } from "./duet";
import { corner, lineOf, scratch, type Line } from "./engraving";
import { RADIUS, RIM, YOURS, at, starOf, type Corners } from "./shape";

/** How much of his star there is, 0 to 1, and seconds since it was whole. */
let drawn = 0;
let whole = 99;
let last = 0;

/** The pen goes on as far as you have rung, and back again if you let one go. Once his shield is off, all of it is there. */
function drawOn(g: Game): void {
  const dt = clamp(g.time - last, 0, 0.1);
  last = g.time;
  if (!dt) return;
  whole += dt;
  const { exposed } = g.shield;
  const open = exposed || !!g.road?.unlocked;
  const to = open ? 1 : g.melody.lit.length / g.melody.ward.n;
  const was = drawn;
  const step = dt * (open ? 3 : 0.9);
  drawn += clamp(to - drawn, -dt * 1.4, step);
  if (drawn >= 1 && was < 1) whole = 0;
}

export function drawDial(ctx: Ctx, g: Game, th: Theme, plan: DialPlan, v: Viewpoint): void {
  const { corners: n } = plan;
  drawOn(g);
  const now = cycleNow(g, n);
  const l = lineOf(th, plan);
  const glint = isDay(th) ? l.color : mix(th.haze, BONE, 0.5);
  ctx.save();
  if (plan.on === "sky" || moveToSheet(ctx, th, plan.on, v)) {
    ctx.translate(SUN.x, SUN.y);
    // The rest of it is printed already. This comes up after the place has.
    ctx.globalAlpha = v.leaving ? clamp(1 - v.since * 2) : clamp((v.since - 0.5) / 1.2);
    // On the way home it is the two of you who draw it.
    const along = g.scene === "ending" ? 0 : g.scene === "home" && g.road ? g.road.along : 1;
    const settled = n === YOURS ? clamp((along - 0.86) / 0.1) : 1;
    if (settled < 1) duet(ctx, l, now, along, 0.5 * (1 - settled) * clamp(along * 30));
    // In the colour of the bells that draw it, and of the plates that go with them. At home it is only a line.
    const home = atHome(g);
    const inked =
      home || isDay(th)
        ? l
        : { color: mix(g.melody.ward.hue, BONE, 0.25), edge: mix(th.field, th.wall, 0.55), bold: plan.on === "sky" ? 1.5 : 1.05 };
    star(ctx, inked, n, home ? 1 : drawn, settled, g.time);
    touched(ctx, l, glint, n, now);
  }
  ctx.restore();
}

/** There is nobody to keep out any more, or there isn't yet. */
const atHome = (g: Game): boolean => g.scene === "title" || g.scene === "done" || g.scene === "home";

/** `much` of it, in one line. */
function star(ctx: Ctx, l: Line, n: Corners, much: number, alpha: number, time: number): void {
  if (much < 0.01 || alpha <= 0) return;
  const pts = starOf(n);
  const far = much * n;
  const all = Math.min(n - 1, Math.floor(far));
  const [[ax, ay], [bx, by]] = [pts[all], pts[all + 1]];
  const k = far - all;
  const pen = [ax + (bx - ax) * k, ay + (by - ay) * k] as const;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Whole, it rings: a line at both ends of its swing, and then still.
  const ring = Math.exp(-whole * 2.6);
  const trace = (bow: number) => () => {
    ctx.moveTo(...pts[0]);
    for (let i = 1; i <= all + 1; i++) {
      const [px, py] = pts[i - 1];
      const [x, y] = i > all ? pen : pts[i];
      // Each side of it bends like a string.
      const [mx, my] = [(px + x) / 2, (py + y) / 2];
      const d = Math.hypot(mx, my) || 1;
      if (bow) ctx.quadraticCurveTo(mx + (mx / d) * bow, my + (my / d) * bow, x, y);
      else ctx.lineTo(x, y);
    }
  };
  if (ring > 0.03) {
    const bow = Math.cos(time * 46) * ring * 9;
    scratch(ctx, l, 1.8, alpha * (0.34 * ring + 0.22), trace(bow));
    scratch(ctx, l, 1.8, alpha * (0.34 * ring + 0.22), trace(-bow));
  } else scratch(ctx, l, 2.4, 0.5 * alpha, trace(0));
}

/** Each corner takes the light as its beat goes by: his, and yours. */
function touched(ctx: Ctx, l: Line, glint: RGB, n: Corners, now: number): void {
  for (const [count, yours] of [
    [n, false],
    [YOURS, true],
  ] as const)
    for (let i = 0; i < count; i++) {
      // In beats of his since this one was.
      const since = ((((now - i / count) % 1) + 1) % 1) * n;
      const k = Math.exp(-since * 2.2);
      if (k < 0.04) continue;
      corner(ctx, { ...l, color: glint }, i / count, yours, k * 0.7);
      halo(ctx, ...at(i / count, yours ? RADIUS : RADIUS + RIM), 24, glint, k * 0.4 * l.bold);
    }
}
