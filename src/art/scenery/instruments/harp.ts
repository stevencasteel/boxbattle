/** A harp with one string to a note. */

import { blob } from "@/art/paper/edges";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { disc } from "@/art/paper/pen";
import { part, sinceStruck, type Kit, type Piece } from "./kit";
import { TAU, clamp } from "@/engine/math";
import { wander } from "@/engine/noise";
import { BONE, css, mix } from "@/game/palette";

export function harp(k: Kit, ps: readonly Piece[]): void {
  const { ctx } = k;
  const t = ps[0].t;
  const neck = (x: number) => 196 + 74 * Math.sin((x - 90) * 0.0052) - (1 - t) * 420;
  const board = (x: number) => 640 + (x - 60) * 0.3 + (1 - t) * 520;
  ctx.save();
  const bow = (dy: number) => {
    for (let x = -240; x <= 1240; x += 40) ctx.lineTo(x, neck(x) - 22 + dy);
    for (let x = 1240; x >= -240; x -= 40) ctx.lineTo(x, neck(x) + 20 + dy + wander(x) * 2);
    ctx.closePath();
  };
  part(k, () => bow(0), k.body);
  const sound = () => {
    for (let x = -252; x <= 1252; x += 47) ctx.lineTo(x, board(x) + wander(x * 0.7) * 2);
    ctx.lineTo(1252, board(1252) + 80);
    ctx.lineTo(-252, board(-252) + 40);
    ctx.closePath();
  };
  part(k, sound, k.body);
  ctx.beginPath();
  sound();
  inkOver(ctx, "shade", 0.45 * k.hatch);
  ctx.lineCap = "round";
  for (const p of ps) {
    const y0 = neck(p.x) + 6;
    const y1 = board(p.x) + 12;
    // Pulled to one side and let go: how wide it is swinging, and where it is just now.
    const wide = 30 * Math.exp(-sinceStruck(p) * 1.9) + p.on * 1.6;
    const hum = wide * Math.sin(k.time * 74 + p.i);
    const swell = (q: number) => Math.sin(q * Math.PI) + 0.34 * Math.sin(q * TAU) * Math.sin(k.time * 31);
    halo(ctx, p.x, p.y, 120 + p.hit * 50, k.hue, (p.on * 0.4 + p.hit * 0.4) * k.glow * t);
    if (wide > 2.4) {
      // Too quick to see: only the shape it makes in the air.
      ctx.fillStyle = css(mix(k.hue, BONE, 0.2), 0.12 + 0.2 * clamp(wide / 30));
      ctx.beginPath();
      for (const way of [1, -1])
        for (let q = 0; q <= 12; q++) {
          const u = way > 0 ? q / 12 : 1 - q / 12;
          ctx.lineTo(p.x + way * wide * swell(u), y0 + (y1 - y0) * u);
        }
      ctx.fill();
    }
    for (const [w, c, a] of [
      [9, k.dim, 0.35],
      [2.5 + p.on * 4, mix(mix(k.lit, k.hue, p.on), BONE, p.hit * 0.6), 0.75 + p.on * 0.25],
    ] as const) {
      ctx.strokeStyle = css(c, a);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p.x, y0);
      for (let q = 1; q < 14; q++) ctx.lineTo(p.x + hum * swell(q / 14), y0 + ((y1 - y0) * q) / 14);
      ctx.lineTo(p.x, y1);
      ctx.stroke();
    }
    for (const y of [y0, y1]) {
      disc(ctx, p.x, y, 7);
      ctx.fillStyle = css(mix(k.lit, k.hue, p.on));
      ctx.fill();
    }
    const b = (9 + p.on * 9 + p.hit * 10) * t;
    ctx.beginPath();
    blob(ctx, p.x + hum * 0.6, p.y, b, 1.2, p.i);
    ink(ctx, mix(mix(k.lit, k.hue, p.on), BONE, p.on * 0.3 + p.hit * 0.4), 0.25);
  }
  ctx.restore();
}
