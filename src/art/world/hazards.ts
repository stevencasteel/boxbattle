import { box, cut } from "@/art/paper/edges";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { hash } from "@/engine/noise";
import { seen, type View } from "./view";
import { TAU, clamp, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { PAGE, PUNCH, type SwingingPage, type Punch, type Shears } from "@/game/world/hazards";
import { AMBER, BLOOD, BONE, INK, RED, css, mix, type RGB, type Theme } from "@/game/palette";
import { THORN } from "@/game/world/roads";
import type { Box } from "@/engine/shapes";
import { L, SIZE } from "@/game/tuning";
import { strings } from "./bowstrings";

/** Everything red that was here before you were. */

/** One row of thorns, from (0, 0) along x, pointing up. No two are the same length. */
function row(ctx: Ctx, th: Theme, len: number, tall: number, from = 0): void {
  const n = Math.max(2, Math.round(len / 23));
  const w = len / n;
  const top = (i: number): [number, number] => [(i + 0.5) * w + (hash(i + from) - 0.5) * 6, -tall * (0.9 + hash(i * 3 + from + 1) * 0.16)];
  const fill = (color: RGB, half: 0 | 1, k: number) => {
    ctx.fillStyle = css(color);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const [x, y] = top(i);
      const [l, r] = [(i - 0.08) * w, (i + 1.08) * w];
      ctx.moveTo(x, y);
      // Bent a little, like something that grew.
      if (half) ctx.lineTo(lerp(x, (l + r) / 2 + 2, k), y * (1 - k) + 1);
      else ctx.quadraticCurveTo(lerp(x, l, k * 0.6) + 2, y * (1 - k * 0.55), lerp(x, l, k), y * (1 - k) + 1);
      ctx.lineTo(lerp(x, r, k), y * (1 - k) + 1);
      ctx.closePath();
    }
    ctx.fill();
  };
  const k = Math.min(0.66, 21 / tall);
  fill(th.spike, 0, 1);
  fill(mix(th.spike, [0, 0, 0], 0.3), 1, 1);
  fill(th.spikeTip, 0, k);
  fill(mix(th.spikeTip, BLOOD, 0.5), 1, k);
}

/** The thorns along the bottom of everything. */
export function spikes(ctx: Ctx, g: Game, v: View): void {
  if (g.bounds.rise < 0.01) return;
  const { theme: th } = g.backdrop;
  const y = g.bounds.thorny + (1 - g.bounds.rise) * 90;
  if (y - 20 > v.y1) return;
  const first = Math.floor((v.x0 + L) / 23);
  // Another row behind, out of the light.
  ctx.save();
  ctx.translate(first * 23 - 11, y + 34);
  ctx.globalAlpha = 0.9;
  row(ctx, { ...th, spike: mix(th.spike, th.wall, 0.55), spikeTip: mix(th.spikeTip, th.wall, 0.62) }, 23 * 44, 56, first + 40);
  ctx.restore();
  // Thorns grow on something. Red all the way down would be a wall of danger where there is only a roof.
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, SIZE + 260);
  ink(ctx, th.slab, 0.4);
  ctx.beginPath();
  ctx.rect(v.x0 - 20, y + 40, SIZE + 40, 62);
  ink(ctx, th.spike, 0.5);
  ctx.save();
  ctx.translate(first * 23, y + 41);
  row(ctx, th, 23 * 43, 51, first);
  ctx.restore();
}

const TURN = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 } as const;

export function thorns(ctx: Ctx, g: Game, v: View): void {
  for (const t of g.arena.thorns) {
    if (!seen(v, t.x - 10, t.y - 10, t.w + 20, t.h + 20)) continue;
    ctx.save();
    // Rooted in the face behind them.
    if (t.way === "u") ctx.translate(t.x, t.y + t.h);
    else if (t.way === "d") ctx.translate(t.x + t.w, t.y);
    else if (t.way === "r") ctx.translate(t.x, t.y);
    else ctx.translate(t.x + t.w, t.y + t.h);
    ctx.rotate(TURN[t.way]);
    row(ctx, g.backdrop.theme, t.way === "u" || t.way === "d" ? t.w : t.h, THORN + 4, t.w + t.h);
    ctx.restore();
  }
}

// --- saws --------------------------------------------------------------------------------------------------------

/** Round, because they turn; toothed, because they bite. */
export function wheels(ctx: Ctx, g: Game, v: View, alpha: number): void {
  const { theme: th } = g.backdrop;
  for (const w of g.arena.wheels) {
    const x = lerp(w.px, w.x, alpha);
    const y = lerp(w.py, w.y, alpha);
    const { ax = 0, ay = 0, orbit = 0 } = w.def;
    const span = Math.max(ax, ay, orbit * 2) + w.r + 20;
    const hx = w.def.x + w.ox;
    const hy = w.def.y + w.oy;
    if (!seen(v, hx - span, hy - span, span * 2, span * 2)) continue;
    // The slot it runs in.
    const track = () => {
      ctx.beginPath();
      if (orbit) ctx.arc(hx, hy, orbit, 0, TAU);
      else {
        ctx.moveTo(hx - ax, hy - ay);
        ctx.lineTo(hx + ax, hy + ay);
      }
      ctx.stroke();
    };
    ctx.lineCap = "round";
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.5);
    ctx.lineWidth = 9;
    track();
    ctx.strokeStyle = css(th.text, 0.2);
    ctx.lineWidth = 2;
    track();
    const teeth = 11;
    const saw = (r: number, deep: number) => {
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * TAU;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.1) * (r - deep),
          Math.sin(a + 0.1) * (r - deep),
          Math.cos(a + 0.2) * (r - deep),
          Math.sin(a + 0.2) * (r - deep)
        );
      }
      ctx.closePath();
    };
    const r = w.r * (1.18 + w.kick * 0.12);
    ctx.save();
    ctx.translate(x + 7, y + 11);
    ctx.rotate(w.a);
    saw(r, 10);
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.save();
    ctx.rotate(w.a);
    saw(r + 6, 9);
    ctx.fillStyle = css(mix(th.field, th.wall, 0.5));
    ctx.fill();
    saw(r, 11);
    ink(ctx, mix(RED, BONE, clamp(w.kick * 3 - 2.2)), 0.42);
    ctx.restore();
    // The light stays where it is while it turns.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r - 11, 0, TAU);
    ctx.clip();
    ctx.fillStyle = css(mix(RED, BONE, 0.4), 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, r, -2.9, -1.7);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.fillStyle = css(BLOOD, 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0.1, 1.5);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
    disc(ctx, 0, 0, w.r * 0.54);
    ink(ctx, BLOOD, 0.4);
    ctx.rotate(w.a);
    ctx.fillStyle = css(mix(BLOOD, INK, 0.45));
    for (let i = 0; i < 4; i++) {
      disc(ctx, Math.cos((i * TAU) / 4) * w.r * 0.36, Math.sin((i * TAU) / 4) * w.r * 0.36, w.r * 0.075);
      ctx.fill();
    }
    disc(ctx, 0, 0, w.r * 0.17);
    ink(ctx, BONE, 0.2);
    ctx.restore();
  }
}

// --- things that move ----------------------------------------------------------------------------------------------

/**
 * They are all made the same way, so that you can tell which end bites without being told: red card with a
 * point to it, dark as blood underneath, and what holds it, or turns it, is cut from the same card as the walls.
 */
const BRIGHT = mix(RED, BONE, 0.4);

/** Card in the colours of the place: handles, posts and rivets. None of it hurts. */
function fitting(ctx: Ctx, th: Theme, k = 0): void {
  ink(ctx, mix(mix(th.slab, th.haze, 0.25), th.wall, k), 0.4);
}

function page(ctx: Ctx, g: Game, p: SwingingPage): void {
  const { theme: th } = g.backdrop;
  const { x0, x1, y0 } = p.span;
  const [w, y] = [x1 - x0, y0 + PAGE.thorns + PAGE.h / 2];
  // It hangs from whichever wall is nearer.
  const left = x0 < 500;
  const u = clamp(p.t / PAGE.turn);
  // Half way over you see the whole of it. It goes a bit too far, and comes back.
  const a = Math.PI * (u < 1 ? u * u * (3 - 2 * u) : 1);
  const wag = p.t < PAGE.turn ? 0 : Math.exp(-6 * (p.t - PAGE.turn)) * Math.sin((p.t - PAGE.turn) * 24) * 0.05;
  const up = p.thorny ? -Math.cos(a) : Math.cos(a);
  const h = PAGE.h + Math.sin(a) * 52;
  ctx.save();
  ctx.translate(left ? x0 : x1, y + p.dip);
  ctx.rotate((left ? 1 : -1) * (wag + p.dip * 0.0016));
  const from = left ? 0 : -w;
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fillRect(from + 8, -h / 2 + 13, w, h);
  // `up` is 1 with the thorns on top, -1 with them underneath.
  ctx.save();
  ctx.translate(left ? from : 0, 0);
  if (up < 0) ctx.rotate(Math.PI);
  else ctx.translate(left ? 0 : -w, 0);
  ctx.translate(left && up < 0 ? -w : 0, -h / 2 + 2);
  row(ctx, th, w, Math.max(5, Math.abs(up) * (PAGE.thorns + 4)), w + p.span.y0);
  ctx.restore();
  ctx.beginPath();
  cut(ctx, box(from, -h / 2, w, h), 1.4, x0 * 0.01 + 3);
  ink(ctx, mix(th.slab, th.haze, 0.2 + 0.25 * Math.sin(a)), 0.4);
  if (h > PAGE.h + 4) {
    // The side the thorns grow out of goes by.
    ctx.beginPath();
    ctx.rect(from + 14, -h / 2 + 8, w - 28, h - 16);
    ctx.fillStyle = css(mix(RED, BLOOD, 0.5), 0.6 * Math.sin(a));
    ctx.fill();
    inkOver(ctx, "shade", 0.4);
  }
  // The card side has the bright line on it that means you can stand there; the other is red to the root.
  const lip = (up < 0 ? -1 : 1) * (h / 2 - 2);
  ctx.fillStyle = css(mix(th.slab, th.edge, clamp(0.55 - up)));
  ctx.fillRect(from - 1, lip - 2.2, w + 2, 4.6);
  ctx.fillStyle = css(th.spike);
  ctx.fillRect(from + 4, -lip - 2, w - 8, 4);
  ctx.restore();
  // The rod it turns on, and the rings.
  const edge = left ? x0 : x1;
  const inward = left ? 1 : -1;
  for (const d of [22, 46]) {
    ctx.beginPath();
    ctx.ellipse(edge + inward * d, y + p.dip * 0.4, 6, 17 + Math.sin(a) * 18, 0, 0, TAU);
    ctx.lineWidth = 7;
    ctx.strokeStyle = css(mix(th.wall, INK, 0.3), 0.8);
    ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = css(mix(th.haze, BONE, 0.45));
    ctx.stroke();
  }
}

/** One blade of the two, from the rivet along x, with its edge towards +y. */
function blade(ctx: Ctx, len: number, color: RGB, edge: RGB): void {
  ctx.beginPath();
  ctx.moveTo(-14, -15);
  ctx.quadraticCurveTo(len * 0.5, -21, len + 5, 1);
  ctx.quadraticCurveTo(len * 0.5, 14, -14, 17);
  ctx.closePath();
  ink(ctx, color, 0.42);
  ctx.beginPath();
  ctx.moveTo(18, 13);
  ctx.quadraticCurveTo(len * 0.5, 14, len + 5, 1);
  ctx.quadraticCurveTo(len * 0.5, 3, 18, 6);
  ctx.closePath();
  ctx.fillStyle = css(edge);
  ctx.fill();
}

function shears(ctx: Ctx, g: Game, s: Shears): void {
  const { theme: th } = g.backdrop;
  const { len, a } = s.def;
  const { x, y } = s.at;
  const flat = Math.abs(Math.cos(a)) > 0.5;
  if (flat) {
    // A post to hold it up.
    ctx.beginPath();
    ctx.rect(x - 13, y, 26, SIZE);
    fitting(ctx, th, 0.35);
    inkOver(ctx, "shade", 0.4);
  }
  if (s.warn) {
    // All of where they are about to be.
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, len + 4, a - s.wide - 0.05, a + s.wide + 0.05);
    ctx.closePath();
    ctx.fillStyle = css(AMBER, 0.12 + 0.16 * s.warn);
    ctx.fill();
    ctx.strokeStyle = css(AMBER, 0.9);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 9]);
    ctx.beginPath();
    ctx.arc(x, y, len + 4, a - s.wide, a + s.wide);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const shake = s.warn ? Math.sin(g.time * 90) * 0.012 * (0.4 + s.warn) : 0;
  const tone = (c: RGB) => mix(mix(c, AMBER, s.warn * 0.4), BONE, clamp(s.kick * 2 - 1.2));
  // Whichever is on top, or to the left, has the light on it.
  const lower = Math.cos(a) - Math.sin(a) > 0 ? 1 : -1;
  for (const shadow of [true, false]) {
    for (const k of [lower, -lower]) {
      ctx.save();
      ctx.translate(x + (shadow ? 9 : 0), y + (shadow ? 14 : 0));
      ctx.rotate(a + k * (s.gape * s.wide + 0.035) + shake * k + s.kick * 0.05 * Math.sin(s.kick * 20));
      ctx.scale(1, -k);
      // The handle goes the other way, on the other side.
      ctx.beginPath();
      ctx.moveTo(8, 12);
      ctx.quadraticCurveTo(-40, 18, -58, 6);
      ctx.ellipse(-92, 26, 44, 30, 0.35, -0.6, TAU - 0.6);
      ctx.ellipse(-92, 26, 27, 16, 0.35, 0, TAU, true);
      if (shadow) {
        ctx.fillStyle = "rgb(0 0 0 / .28)";
        ctx.fill("evenodd");
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.quadraticCurveTo(len * 0.5, -20, len + 5, 1);
        ctx.quadraticCurveTo(len * 0.5, 14, 0, 16);
        ctx.fill();
      } else {
        ctx.fillStyle = css(mix(mix(th.slab, th.haze, 0.25), th.wall, k === lower ? 0.3 : 0));
        ctx.fill("evenodd");
        // The lower one is in its own shade.
        blade(ctx, len, tone(k === lower ? mix(RED, BLOOD, 0.72) : RED), tone(k === lower ? mix(RED, BLOOD, 0.2) : BRIGHT));
      }
      ctx.restore();
    }
  }
  disc(ctx, x, y, 11);
  fitting(ctx, th);
  ctx.strokeStyle = css(mix(th.wall, INK, 0.4));
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - 4);
  ctx.lineTo(x + 6, y + 4);
  ctx.stroke();
}

function punch(ctx: Ctx, g: Game, p: Punch): void {
  const { theme: th } = g.backdrop;
  const { x, y } = p;
  const paper = p.span.y1;
  const half = PUNCH.half;
  // The rail.
  ctx.beginPath();
  ctx.rect(p.span.x0 + 10, y + 16, p.span.x1 - p.span.x0 - 20, 12);
  fitting(ctx, th, 0.5);
  const foot = y + 98 + (paper - y - 98) * p.drop;
  if (p.mode === "warn" || (p.mode === "look" && p.t > 0.05)) {
    const sure = p.mode === "warn";
    const k = sure ? 0.5 + 0.5 * clamp(p.t / PUNCH.warn) : 0.35 * clamp(p.t * 2);
    if (sure) {
      ctx.fillStyle = css(AMBER, 0.1 + 0.14 * k);
      ctx.fillRect(x - half, foot, half * 2, paper - foot);
    }
    // The ring it will cut, closing in as it makes up its mind.
    const wide = sure ? 1 + 0.5 * (1 - clamp(p.t / 0.18)) : 1;
    ctx.strokeStyle = css(AMBER, sure ? 1 : k);
    ctx.lineWidth = sure ? 5 : 3;
    if (!sure) ctx.setLineDash([9, 9]);
    ctx.beginPath();
    ctx.ellipse(x, paper + 2, half * wide, 15 * wide, 0, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const lean = Math.max(-0.12, Math.min(0.12, -p.vx * 0.0004)) + (p.mode === "warn" ? Math.sin(g.time * 80) * 0.008 : 0);
  ctx.save();
  ctx.translate(x, y + 20);
  ctx.rotate(lean);
  ctx.translate(-x, -y - 20);
  // The die: red, round, and sharp all along the bottom.
  const die = (dx: number, dy: number) => {
    ctx.beginPath();
    ctx.moveTo(x - half + dx, y + 70 + dy);
    ctx.lineTo(x + half + dx, y + 70 + dy);
    ctx.lineTo(x + half + dx, foot - 13 + dy);
    const n = 8;
    for (let i = n; i > 0; i--) {
      const at = x - half + (i * half * 2) / n + dx;
      ctx.lineTo(at - half / n, foot + 2 + dy);
      ctx.lineTo(at - (half * 2) / n, foot - 13 + dy);
    }
    ctx.closePath();
  };
  die(9, 12);
  ctx.fillStyle = "rgb(0 0 0 / .28)";
  ctx.fill();
  die(0, 0);
  ink(ctx, mix(RED, AMBER, p.mode === "warn" ? 0.3 * clamp(p.t / PUNCH.warn) : 0), 0.42);
  // Round, so it is dark down one side and bright down the other.
  const tall = foot - 14 - (y + 70);
  ctx.fillStyle = css(BLOOD, 0.75);
  ctx.fillRect(x + half * 0.42, y + 70, half * 0.58, tall);
  ctx.fillStyle = css(BRIGHT, 0.7);
  ctx.fillRect(x - half * 0.8, y + 70, half * 0.2, tall);
  ctx.fillStyle = css(BLOOD);
  ctx.fillRect(x - half, foot - 22, half * 2, 7);
  // The cupboard it comes out of, with a lever that goes down as it does.
  ctx.beginPath();
  cut(ctx, box(x - 80, y, 160, 84), 1.6, 5);
  ctx.save();
  ctx.translate(9, 12);
  ctx.fillStyle = "rgb(0 0 0 / .25)";
  ctx.fill();
  ctx.restore();
  fitting(ctx, th);
  ctx.beginPath();
  cut(ctx, box(x - 66, y + 13, 132, 58), 1.4, 9);
  ctx.fillStyle = css(mix(th.slab, th.wall, 0.4));
  ctx.fill();
  inkOver(ctx, "shade", 0.4);
  for (const [dx, dy] of [
    [-73, 7],
    [73, 7],
    [-73, 77],
    [73, 77],
  ]) {
    disc(ctx, x + dx, y + dy, 3.6);
    ctx.fillStyle = css(mix(th.haze, BONE, 0.4));
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x - 52, y + 42);
  ctx.rotate(-0.5 + p.drop * 0.75 + (p.mode === "warn" ? -0.16 * clamp(p.t / PUNCH.warn) : 0));
  ctx.beginPath();
  cut(ctx, box(0, -7, 112, 14), 1.2, 2);
  fitting(ctx, th);
  disc(ctx, 112, 0, 13);
  fitting(ctx, th, 0.2);
  disc(ctx, 0, 0, 9);
  ink(ctx, mix(th.haze, BONE, 0.4), 0.2);
  ctx.restore();
  ctx.restore();
  const { chad } = p;
  if (!chad) return;
  // What it cut out, falling flat, and then not so flat.
  ctx.save();
  ctx.translate(chad.x + Math.sin(chad.a) * 14, chad.y);
  ctx.rotate(Math.sin(chad.a * 1.3) * 0.5);
  ctx.beginPath();
  ctx.ellipse(0, 0, half - 3, 12 + Math.abs(Math.sin(chad.a)) * 36, 0, 0, TAU);
  ink(ctx, mix(BONE, th.slab, 0.2), 0.3);
  ctx.restore();
}

/** Blades, presses, pages, strings: whatever g.hazards has. Drawn between the ledges and the bells. */
export function hazards(ctx: Ctx, g: Game, v: View, _alpha: number): void {
  const near = ({ x0, y0, x1, y1 }: Box) => seen(v, x0 - 60, y0 - 60, x1 - x0 + 120, y1 - y0 + 200);
  const { pages, shears: pairs, punches } = g.hazards;
  for (const p of pages) if (near(p.span)) page(ctx, g, p);
  for (const s of pairs) if (near(s.span)) shears(ctx, g, s);
  for (const p of punches) if (near(p.span)) punch(ctx, g, p);
  strings(ctx, g, v);
}
