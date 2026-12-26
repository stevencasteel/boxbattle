import { cut } from "@/art/paper/edges";
import { ink } from "@/art/paper/ink";
import type { Pt } from "@/art/paper/pen";
import { clamp } from "@/engine/math";
import type { Fold } from "@/game/inside/things/fold";
import { BONE, INK, RED, css, mix } from "@/game/palette";
import { SIZE } from "@/game/tuning";
import { draws } from "./draws";

/** The page itself, half of it over on top of the other half. What was under it is nothing at all. */
draws<Fold>("fold", (f, { ctx, th }) => {
  if (f.u < 0.004) return;
  const { edge, crease, way } = f;
  const wall = way > 0 ? -30 : SIZE + 30;
  const over = edge * way > crease * way;
  const stand = Math.sin(f.u * Math.PI);
  // Where it was.
  const gone = over ? crease : edge;
  ctx.fillStyle = css(mix(th.wall, INK, 0.75));
  ctx.fillRect(Math.min(wall, gone), -30, Math.abs(gone - wall), SIZE + 60);
  // Its shadow, on whatever it is coming down on.
  const ahead = edge + way * (18 + 130 * stand);
  ctx.fillStyle = "rgb(0 0 0 / 0.36)";
  ctx.fillRect(Math.min(edge, ahead), -30, Math.abs(ahead - edge), SIZE + 60);
  // Standing up, the edge of it is nearer to you than the crease.
  const near = 70 * stand;
  const sheet: Pt[] = [
    [crease, -30],
    [edge, -30 - near],
    [edge, SIZE + 30 + near],
    [crease, SIZE + 30],
  ];
  ctx.beginPath();
  cut(ctx, sheet, 3, 5);
  // The back of the page is plain, and the light goes across it as it turns.
  ink(ctx, over ? mix(mix(th.haze, BONE, 0.35), INK, 0.5 - 0.42 * f.u) : mix(th.slab, INK, 0.3 + 0.4 * stand), 0.4);
  // Where it bends.
  for (const [d, a] of [
    [10, 0.34],
    [26, 0.16],
    [48, 0.08],
  ]) {
    ctx.fillStyle = css(INK, a);
    ctx.fillRect(Math.min(crease, crease + way * d), -30, d, SIZE + 60);
  }
  const sharp = clamp((f.u - 0.12) * 5);
  if (!sharp) return;
  ctx.beginPath();
  const n = 34;
  const step = (SIZE + 60) / n;
  ctx.moveTo(edge - way * 5, -30);
  for (let i = 0; i < n; i++) {
    ctx.lineTo(edge + way * 17 * sharp, -30 + (i + 0.5) * step);
    ctx.lineTo(edge - way * 3, -30 + (i + 1) * step);
  }
  ctx.lineTo(edge - way * 9, SIZE + 30);
  ctx.lineTo(edge - way * 9, -30);
  ctx.closePath();
  ink(ctx, RED, 0.34);
});
