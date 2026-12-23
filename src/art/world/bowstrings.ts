import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { seen, type View } from "./view";
import { TAU, clamp, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import type { Bowstring } from "@/game/world/bowstrings";
import { L, R } from "@/game/tuning";

/** Bowstrings: the string itself, the pegs it is tied to, and where it is about to send you. */

/** How far off its line it is, `u` along it, for a string that has been let go of. */
function shiver(s: Bowstring, u: number, late = 0): number {
  const t = Math.max(0, s.since - late);
  const k = s.hum * Math.exp(-2.6 * t) * Math.min(30, s.len * 0.14);
  return k * (Math.sin(u * Math.PI) * Math.cos(t * 62) + 0.34 * Math.sin(u * TAU) * Math.sin(t * 131));
}

/** Adds the string to the path. */
function trace(ctx: Ctx, s: Bowstring, late = 0): void {
  ctx.beginPath();
  if (s.on) {
    // Pulled straight from each peg to where they are standing.
    const wide = 19 / s.len;
    ctx.moveTo(...s.at(0));
    ctx.lineTo(...s.at(Math.max(0, s.u - wide), s.sag - 1));
    ctx.lineTo(...s.at(Math.min(1, s.u + wide), s.sag - 1));
    ctx.lineTo(...s.at(1));
    return;
  }
  const loose = (1 - s.taut) * Math.min(60, s.len * 0.24);
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const [x, y] = s.at(u, shiver(s, u, late));
    // Slack, it hangs the way anything does: straight down.
    ctx.lineTo(x, y + loose * 4 * u * (1 - u));
  }
}

/** A tuning peg in a cut-out bracket, leaning the way it is pulled. */
function peg(ctx: Ctx, g: Game, s: Bowstring, end: 0 | 1, hue: RGB): void {
  const { theme: th } = g.backdrop;
  const [x, y] = s.at(end);
  const wall = x < L + 90 ? -1 : x > R - 90 && x < R + 60 ? 1 : 0;
  const pull = s.on ? s.sag / 74 : s.hum * Math.exp(-4 * s.since) * Math.cos(s.since * 62) * 0.5;
  // Pale, and with a dark line round it, like everything you can use.
  const body = mix(th.slab, BONE, 0.5);
  const line = css(mix(th.wall, INK, 0.3));
  ctx.save();
  ctx.translate(x, y);
  if (wall) {
    ctx.beginPath();
    ctx.moveTo(wall * (wall < 0 ? x - L + 4 : R - x + 4), -26);
    ctx.quadraticCurveTo(wall * 14, -20, -wall * 6, -12);
    ctx.lineTo(-wall * 6, 12);
    ctx.quadraticCurveTo(wall * 14, 20, wall * (wall < 0 ? x - L + 4 : R - x + 4), 40);
    ink(ctx, mix(th.slab, th.wall, 0.25), 0.4);
  } else {
    // Hung from somewhere out of sight, like everything else here.
    ctx.strokeStyle = css(mix(th.slab, BONE, 0.25), 0.5);
    ctx.lineWidth = 2;
    const lean = Math.max(-16, Math.min(16, g.wind.at(x, y - 50)[0] * 0.05)) + pull * (end ? 5 : -5);
    ctx.beginPath();
    for (const d of [-7, 7]) {
      ctx.moveTo(d, -8);
      ctx.quadraticCurveTo(d * 0.7 + lean, -50, d * 0.4, -96);
    }
    ctx.stroke();
  }
  // Inwards and down, by as much as it is being asked to hold.
  const along = Math.atan2(s.y1 - s.y, s.x1 - s.x);
  ctx.rotate(along + (end ? -1 : 1) * pull * 0.5);
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fillRect(-7, -14, 24, 44);
  // The handle, the post and the hole the string goes through.
  ctx.beginPath();
  ctx.moveTo(-6, -20);
  ctx.lineTo(6, -20);
  ctx.lineTo(8, 14);
  ctx.lineTo(-8, 14);
  ctx.closePath();
  ctx.ellipse(0, 25, 15, 11, 0, 0, TAU);
  ctx.strokeStyle = line;
  ctx.lineWidth = 6;
  ctx.stroke();
  ink(ctx, body, 0.35);
  ctx.beginPath();
  ctx.ellipse(0, 25, 15, 11, 0, 0, TAU);
  ink(ctx, mix(body, th.slab, 0.45), 0.4);
  inkOver(ctx, "shade", 0.3);
  disc(ctx, 0, 0, 6);
  ink(ctx, mix(BONE, hue, 0.2), 0.2);
  disc(ctx, 0, 0, 2.2);
  ctx.fillStyle = css(INK);
  ctx.fill();
  ctx.restore();
}

/** Your own arc, in your colour, with you at the end of it. */
function aim(ctx: Ctx, th: Theme, dots: readonly [number, number][], k: number, time: number): void {
  if (dots.length < 2) return;
  dots.forEach(([x, y], i) => {
    const u = i / dots.length;
    // It runs along, so there is no doubt which way.
    const run = 1 - Math.abs(((((time * 2.2 - i * 0.16) % 1) + 1) % 1) - 0.5) * 2;
    ctx.fillStyle = css(th.lit, k * (0.95 - u * 0.35));
    disc(ctx, x, y, (4.6 - u * 1.8) * (0.8 + 0.45 * run));
    ctx.fill();
  });
  const [x, y] = dots[dots.length - 1];
  ctx.strokeStyle = css(th.lit, k * 0.9);
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 15, y - 15, 30, 30);
}

function one(ctx: Ctx, g: Game, s: Bowstring): void {
  const { player: p } = g;
  const { theme: th } = g.backdrop;
  const { hue } = g.melody.ward;
  const lively = s.hum * Math.exp(-2.2 * s.since);
  const tight = s.on ? s.draw : 0;
  ctx.lineCap = ctx.lineJoin = "round";
  // Thinner the harder it is pulled.
  const w = lerp(5.4, 2.6, tight);
  ctx.save();
  ctx.translate(7, 12);
  trace(ctx, s);
  ctx.strokeStyle = "rgb(0 0 0 / .26)";
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.restore();
  if (lively > 0.05 && !s.on) {
    // It is in more than one place at once.
    for (const late of [0.017, 0.034]) {
      trace(ctx, s, late);
      ctx.strokeStyle = css(hue, 0.5 * clamp(lively * 1.4));
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  trace(ctx, s);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.9);
  ctx.lineWidth = w + 5;
  ctx.stroke();
  const color =
    s.taut < 1 ? mix(th.slab, BONE, 0.35 + 0.65 * s.taut) : mix(mix(BONE, hue, clamp(lively * 1.3) * 0.8), th.lit, tight * 0.55);
  ctx.strokeStyle = css(color);
  ctx.lineWidth = w;
  ctx.stroke();
  peg(ctx, g, s, 0, hue);
  peg(ctx, g, s, 1, hue);
  if (s.on) {
    const [x, y] = s.at(s.u, s.sag);
    halo(ctx, x, y, 60 + 50 * tight, th.lit, 0.2 + 0.4 * tight);
    aim(ctx, th, s.flight(p), 0.4 + 0.6 * tight, g.time);
  } else if (s.taut === 1 && !p.string && !p.ground && s.cool <= 0 && p.vy > -200) {
    // Coming down on it: where it goes, if you let it have all of it.
    const { mid } = s;
    const d = (p.x - mid.x) * s.nx + (p.y - mid.y) * s.ny;
    const k = clamp(1.5 - d / 150) * clamp(2.2 - Math.abs(p.x - mid.x) / (s.len / 2));
    if (d > 0 && k > 0.02)
      aim(ctx, th, s.flight({ x: mid.x + s.nx * (21 - s.deep), y: mid.y + s.ny * (21 - s.deep) }, s.power), k * 0.5, g.time);
  }
}

export function strings(ctx: Ctx, g: Game, v: View): void {
  for (const s of g.hazards.strings) {
    if (s.after > 0) continue;
    if (seen(v, s.x - 60, Math.min(s.y, s.y1) - 110, s.x1 - s.x + 120, Math.abs(s.y1 - s.y) + 220)) one(ctx, g, s);
  }
}
