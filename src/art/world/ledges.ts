import { box, cut, gouge } from "@/art/paper/edges";
import { emblem } from "@/art/paper/emblem";
import { halo } from "@/art/paper/halo";
import { ink, inkOver } from "@/art/paper/ink";
import { disc, type Ctx } from "@/art/paper/pen";
import { PLACES } from "@/art/scenery/places";
import { isDay } from "@/art/scenery/tones";
import { hash } from "@/engine/noise";
import type { Facing } from "@/art/scenery/place";
import { edge, front } from "./facing";
import { asNumber, still } from "./still";
import { seen, type View } from "./view";
import { TAU, clamp, lerp } from "@/engine/math";
import type { Pt } from "@/game/world/hazards/hazard";
import type { Slab } from "@/game/world/ground";
import type { Game } from "@/game/game";
import { BONE, INK, css, mix, type RGB, type Theme } from "@/game/palette";
import { below } from "@/game/world/roads/below";
import { way } from "@/game/world/roads/stretches";
import { L, R, SIZE } from "@/game/tuning";
import { LEFT, type Ward } from "@/game/world/wards";
import { wander } from "@/engine/noise";

/** Everything you stand on, or open. */

/** What is left to do, hung on the thing it will open. They go out as the scene fills up. */
function ring(ctx: Ctx, g: Game, x: number, y: number, w: Ward, r: number): void {
  const { theme: th } = g.backdrop;
  halo(ctx, x, y, r * 2.6, w.hue, 0.26 + 0.05 * Math.sin(g.time * 2.4));
  const size = Math.min(26, (r * 5.4) / w.n);
  for (let i = 0; i < w.n; i++) {
    const a = ((i + 0.5) / w.n) * TAU;
    ctx.save();
    ctx.translate(x + Math.sin(a) * r, y - Math.cos(a) * r);
    ctx.rotate(a);
    const on = !g.melody.alight(i);
    emblem(ctx, w.shape, size * (on ? 1 : 0.8));
    if (on) ink(ctx, w.hue, 0.3);
    else {
      ctx.strokeStyle = css(mix(th.slab, w.hue, 0.5), 0.8);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Card, thick enough to stand on, with its shadow on whatever is behind it. */
function board(ctx: Ctx, th: Theme, x: number, y: number, w: number, h: number, tone: RGB, seed: number, v: View): void {
  if (w < 2) return;
  // Only the part in the window: some of these are very big.
  const x0 = Math.max(x, v.x0 - 60);
  const x1 = Math.min(x + w, v.x1 + 60);
  const y0 = Math.max(y, v.y0 - 60);
  const y1 = Math.min(y + h, v.y1 + 90);
  ctx.fillStyle = `rgb(0 0 0 / ${isDay(th) ? 0.12 : 0.3})`;
  ctx.fillRect(x0 + 8, y0 + 13, x1 - x0, y1 - y0);
  const amp = h < 40 ? 1.1 : 2;
  const path = () => {
    // The wobble belongs to the place and not to the piece that happens to be showing.
    const s = 24;
    const e = (q: number, k: number) => wander(q / s + seed + k * 17) * amp;
    for (let q = x0; q < x1; q += s) ctx.lineTo(q, y0 + (y0 === y ? 0 : e(q, 0)));
    ctx.lineTo(x1, y0);
    for (let q = y0; q < y1; q += s) ctx.lineTo(x1 + (q > y0 ? e(q, 1) : 0), q);
    for (let q = x1; q > x0; q -= s) ctx.lineTo(q, y1 + e(q, 2));
    for (let q = y1; q > y0; q -= s) ctx.lineTo(x0 + e(q, 3), q);
    ctx.closePath();
  };
  ctx.beginPath();
  path();
  ink(ctx, tone, isDay(th) ? 0.26 : 0.5);
}

/** The bright line that means you can stand on it, laid on by hand. */
function lip(ctx: Ctx, color: RGB, x: number, y: number, w: number): void {
  if (w < 4) return;
  ctx.fillStyle = css(color);
  ctx.beginPath();
  ctx.moveTo(x - 1, y);
  ctx.lineTo(x + w + 1, y);
  const n = Math.max(2, Math.round(w / 34));
  for (let i = n; i >= 0; i--) ctx.lineTo(x + (i * w) / n, y + 4.6 + wander(x * 0.031 + i * 1.7) * 1.5);
  ctx.closePath();
  ctx.fill();
}

function block(ctx: Ctx, th: Theme, s: Slab, y: number, v: View): void {
  board(ctx, th, s.x, y, s.w, s.h, th.slab, s.w * 0.013 + s.h, v);
  if (s.w < 60 || s.h < 60) return;
  // The case of the organ: panels, so you can see how fast it goes by.
  const n = Math.max(1, Math.round(s.w / 92));
  const m = Math.max(1, Math.round(s.h / 170));
  const [pw, ph] = [s.w / n, s.h / m];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const x = s.x + i * pw + 12;
      const t = y + j * ph + 14;
      const [w, h] = [pw - 24, ph - 28];
      if (!seen(v, x, t, w, h)) continue;
      ctx.beginPath();
      cut(ctx, box(x, t, w, h), 1.2, i * 7 + j * 3);
      ctx.fillStyle = css(mix(th.slab, th.wall, 0.34));
      ctx.fill();
      inkOver(ctx, "shade", 0.34);
      // Lit on the two edges that face the sun, and a slot down the middle.
      ctx.fillStyle = css(mix(th.slab, th.haze, 0.55), 0.7);
      ctx.fillRect(x, t + h - 2, w, 3);
      ctx.fillRect(x + w - 2, t, 3, h);
      ctx.fillStyle = css(mix(th.slab, INK, 0.62), 0.8);
      ctx.beginPath();
      gouge(ctx, x + w / 2, t + h * 0.16, Math.PI / 2, h * 0.68, 5.5);
      ctx.fill();
    }
  }
}

/** Where something is going to be. */
function promise(ctx: Ctx, th: Theme, hue: RGB, x: number, y: number, w: number, h: number, time: number): void {
  ctx.strokeStyle = css(mix(hue, th.text, 0.2), 0.62);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([9, 9]);
  ctx.lineDashOffset = -time * 12;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = css(hue, 0.07);
  ctx.fillRect(x, y, w, h);
}

/** A skin stretched over a hole, and how much more of this it will take. */
function drum(ctx: Ctx, g: Game, s: Slab, y: number, v: View): void {
  const { theme: th } = g.backdrop;
  const hue = LEFT[s.hits - 1];
  // One more layer hanging under it for each strike after the next, with a scalloped edge.
  for (let i = s.hits - 1; i > 0; i--) {
    const drop = s.h + i * 13;
    const w = 38;
    const edge = (dy: number) => {
      ctx.beginPath();
      ctx.moveTo(s.x + 3, y + 8);
      const n = Math.round((s.w - 6) / w);
      const each = (s.w - 6) / n;
      ctx.lineTo(s.x + 3, y + drop - 7 + dy);
      for (let k = 0; k < n; k++)
        ctx.quadraticCurveTo(s.x + 3 + (k + 0.5) * each, y + drop + 9 + dy, s.x + 3 + (k + 1) * each, y + drop - 7 + dy);
      ctx.lineTo(s.x + s.w - 3, y + 8);
      ctx.closePath();
    };
    edge(6);
    ctx.fillStyle = "rgb(0 0 0 / .26)";
    ctx.fill();
    edge(0);
    ink(ctx, mix(LEFT[i], th.slab, 0.12), 0.34);
  }
  halo(ctx, s.x + s.w / 2, y + s.h, s.w * 0.42, hue, 0.2 + 0.06 * Math.sin(g.time * 3.4));
  board(ctx, th, s.x, y, s.w, s.h, mix(th.slab, hue, 0.42), 5, v);
  ctx.beginPath();
  ctx.rect(s.x, y + 5, s.w, s.h - 5);
  inkOver(ctx, "shine", 0.24);
  const hurt = 1 - s.hits / s.hitsMax;
  // Cracks, from the middle out, more of them each time.
  ctx.strokeStyle = css(mix(th.slab, INK, 0.75));
  ctx.lineCap = "round";
  const n = 2 + Math.round(hurt * 9);
  for (let i = 0; i < n; i++) {
    const at = s.x + s.w * (0.16 + 0.68 * hash(i * 1.7 + s.x));
    let [x, q] = [at, y + (i % 2 ? 2 : s.h)];
    ctx.lineWidth = 2 + hurt * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, q);
    for (let k = 0; k < 4; k++) {
      x += (hash(i * 5 + k) - 0.5) * 34;
      q += ((i % 2 ? 1 : -1) * (s.h * (0.5 + hurt * 0.5))) / 4;
      ctx.lineTo(x, q);
    }
    ctx.stroke();
  }
  lip(ctx, th.edge, s.x, y, s.w);
  for (let i = 0; i < s.hitsMax; i++) {
    const x = s.x + s.w / 2 + (i - (s.hitsMax - 1) / 2) * 30;
    ctx.save();
    ctx.translate(x, y + s.h / 2 + 3);
    emblem(ctx, g.melody.ward.shape, 24);
    if (i < s.hits) ink(ctx, LEFT[i], 0.25);
    else {
      ctx.strokeStyle = css(INK, 0.5);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** A floor of paper, off a roll: thin, pale, and with holes down the edge for something to pull it along by. */
function sheet(ctx: Ctx, th: Theme, s: Slab, y: number, v: View): void {
  board(ctx, th, s.x, y, s.w, s.h, mix(BONE, th.slab, 0.3), 5, v);
  ctx.fillStyle = css(mix(th.slab, th.wall, 0.5));
  ctx.beginPath();
  for (let x = Math.ceil((s.x + 12) / 34) * 34; x < s.x + s.w - 10; x += 34) ctx.ellipse(x, y + s.h * 0.6, 7, 4, 0, 0, TAU);
  ctx.fill("evenodd");
  lip(ctx, th.edge, s.x, y, s.w);
  // Curled a little where something has been through it.
  for (const [x, d] of [
    [s.x, 1],
    [s.x + s.w, -1],
  ] as const) {
    if (x < L + 4 || x > R - 4) continue;
    ctx.beginPath();
    ctx.moveTo(x + d * 16, y + 3);
    ctx.quadraticCurveTo(x, y + 4, x - d * 4, y + s.h + 13);
    ctx.lineTo(x + d * 14, y + s.h);
    ink(ctx, mix(BONE, th.slab, 0.12), 0.3);
  }
}

/** All of a thing, for when it is being printed, whatever the window happens to be showing. */
const ALL: View = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };
/** How far down the marks on the front of something solid may go, however thick it is. */
const MARKED = 210;

/** Nearly everything you stand on: what it is made of, and the line along the top of it. A door has something round it as well. */
function piece(ctx: Ctx, th: Theme, s: Slab, y: number, facing: Facing | undefined, door: RGB | null, v: View): void {
  if (s.id === "block" || door) {
    block(ctx, th, s, y, v);
    if (door) {
      ctx.beginPath();
      ctx.rect(s.x, y, s.w, s.h);
      ctx.strokeStyle = css(door);
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    if (s.thorny) return;
  } else {
    board(ctx, th, s.x, y, s.w, s.h, th.slab, s.id.charCodeAt(0), v);
    if (s.solid && s.w > 60 && facing && facing !== "tin") {
      front(ctx, th, facing, s, y);
      ctx.beginPath();
      ctx.rect(s.x, y + 26, s.w, s.h - 26);
      inkOver(ctx, "shade", 0.16);
    } else if (s.solid && s.w > 60) {
      // Ground: something under it.
      ctx.beginPath();
      ctx.rect(s.x, y + 26, s.w, s.h - 26);
      inkOver(ctx, "shade", isDay(th) ? 0.07 : 0.32);
      ctx.fillStyle = css(mix(th.slab, INK, 0.5), isDay(th) ? 0.2 : 0.5);
      ctx.beginPath();
      for (let i = 0; i < s.w / 30; i++)
        gouge(ctx, s.x + 8 + hash(i + s.id.charCodeAt(0)) * (s.w - 60), y + 14 + hash(i * 2.3) * 30, 0, 26 + hash(i * 3.1) * 34, 2.2, 2);
      ctx.fill();
    } else if (s.w > 30) {
      ctx.beginPath();
      ctx.rect(s.x, y + s.h * 0.62, s.w, s.h * 0.4);
      inkOver(ctx, "shade", 0.7);
      if (facing && facing !== "tin") edge(ctx, th, facing, s, y, 0);
    }
  }
  lip(ctx, th.edge, s.x, y, s.w);
}

export function slabs(ctx: Ctx, g: Game, v: View): void {
  const lock = g.road?.lock;
  const { theme: th } = g.backdrop;
  const { facing } = PLACES.get(th)!;
  for (const s of g.arena.slabs) {
    // Drawn with what turns it.
    if (s.id === "page" || s.id === "net") continue;
    const y = s.y + s.dip;
    if (s.needs && s.span && !g.arena.opened.has(s.needs)) {
      const x = s.x - s.span / 2;
      if (seen(v, x, y, s.span, s.h)) promise(ctx, th, g.melody.ward.hue, x, y, s.span, s.h, g.time);
      continue;
    }
    if (!seen(v, s.x - 80, y - 10, s.w + 160, s.h + (s.sinks ? SIZE : 20))) continue;
    if (s.sinks && !s.leaving) {
      // A piston: anything on a post like this is going down.
      board(ctx, th, s.x + s.w / 2 - 8, y + s.h, 16, SIZE, mix(th.slab, th.wall, 0.45), 3, v);
      ctx.fillStyle = css(th.edge, 0.4 + 0.5 * clamp(s.sunk / 60));
      ctx.beginPath();
      ctx.moveTo(s.x + s.w / 2 - 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2 + 9, y + s.h + 9);
      ctx.lineTo(s.x + s.w / 2, y + s.h + 19);
      ctx.fill();
    }
    if (s.id === "drum") {
      drum(ctx, g, s, y, v);
      continue;
    }
    const door = s.id === "door" ? mix(th.slab, g.melody.ward.hue, g.arena.opened.has(s.needs!) ? 0.3 : 0.62) : null;
    still(ctx, th, s, s.x - 8, y - 6, s.w + 24, Math.max(s.h + 26, s.solid ? MARKED : 0), door ? asNumber(door) : 0, (q) => {
      const showing = q === ctx ? v : ALL;
      if (s.id === "sheet") sheet(q, th, s, y, showing);
      else piece(q, th, s, y, facing, door, showing);
    });
    // Tin shines somewhere else when you move, so that part of it is never still.
    if (facing === "tin" && !(s.solid && s.w > 60) && s.w > 30 && s.id !== "sheet" && s.id !== "block" && !door)
      edge(ctx, th, facing, s, y, g.player.x);
  }
  if (lock?.opens && lock.at && !g.arena.opened.has(lock.opens) && seen(v, lock.at.x - 90, lock.at.y - 90, 180, 180))
    ring(ctx, g, lock.at.x, lock.at.y, lock.ward, 42);
}

/** Further than this is more than one bounce. */
const HOP = 330;

/** Between two things that are too far apart there are shears to come down on the back of, or it is the near end of a ledge you want. */
function across(g: Game, stops: Pt[]): Pt[] {
  const { plan, leg } = g.road!;
  const rest = plan.rests[leg];
  return stops.flatMap((b, i) => {
    const a = stops[i - 1];
    if (!a || !plan.dx || Math.hypot(b.x - a.x, b.y - a.y) <= HOP) return [b];
    const back = g.hazards.ofKind("shears").find((s) => s.at.x > a.x && s.tip(0)[0] < b.x);
    if (back) {
      // Whichever blade is on top, about two thirds of the way along it, wherever it is by now.
      const [x, y] = [-1, 1].map((k) => back.tip(k)).reduce((p, q) => (q[1] < p[1] ? q : p));
      return [{ x: lerp(back.at.x, x, 0.65), y: lerp(back.at.y, y, 0.65) }, b];
    }
    return [rest && b.x === rest.x ? { x: rest.x - plan.dx * (rest.w / 2 - 50), y: rest.y } : b];
  });
}

/** Stuck? This is the way: your own arc from one thing to the next, in your colour. */
export function trail(ctx: Ctx, g: Game, v: View): void {
  const { plan, leg } = g.road!;
  if (plan.dy > 0) return trailDown(ctx, g, v);
  const stops = across(g, way(plan, leg));
  ctx.fillStyle = css(g.backdrop.theme.lit, 0.5);
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1], stops[i]];
    if (Math.hypot(b.x - a.x, b.y - a.y) > HOP || !seen(v, Math.min(a.x, b.x), b.y - 200, Math.abs(b.x - a.x), 400)) continue;
    const rise = Math.max(40, 120 - Math.max(0, a.y - b.y) / 2);
    for (let k = 1; k < 9; k++) {
      const t = k / 9;
      // They run along it, so you can see which way.
      const near = 1 - Math.abs(((((g.time * 1.1 - i - t) % 3) + 3) % 3) - 0.5);
      disc(ctx, lerp(a.x, b.x, t), lerp(a.y, b.y, t) - 58 - 4 * rise * t * (1 - t), 3 + 2.5 * Math.max(0, near));
      ctx.fill();
    }
  }
}

/** The same going down, where the way is not from bell to bell: walk, jump, and let yourself fall. */
function trailDown(ctx: Ctx, g: Game, v: View): void {
  const stops = below(g);
  ctx.fillStyle = css(g.backdrop.theme.lit, 0.5);
  for (let i = 1; i < stops.length; i++) {
    const [a, b] = [stops[i - 1], stops[i]];
    const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
    if (!seen(v, Math.min(a.x, b.x), y0 - 200, Math.abs(b.x - a.x), y1 - y0 + 200)) continue;
    const rise = b.rise ?? 0;
    const n = Math.max(3, Math.round((Math.hypot(b.x - a.x, b.y - a.y) + rise) / 40));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      const near = 1 - Math.abs(((((g.time * 1.1 - i - t) % 3) + 3) % 3) - 0.5);
      disc(ctx, lerp(a.x, b.x, t), lerp(a.y, b.y, b.fall ? t * t : t) - 4 * rise * t * (1 - t), 3 + 2.5 * Math.max(0, near));
      ctx.fill();
    }
  }
}
