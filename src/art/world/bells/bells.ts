import { halo } from "@/art/paper/halo";
import type { Ctx } from "@/art/paper/pen";
import { isDay } from "@/art/scenery/tones";
import { clamp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, css, mix, type Theme } from "@/game/palette";
import { T } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import { LEFT } from "@/game/world/wards";
import { rigs } from "../rigs";
import { seen, type View } from "../view";
import { beads } from "./beads";
import { body, type Coat } from "./body";
import { bound } from "./bound";
import { glint } from "./glint";
import { hat } from "./hat";
import { letter } from "./letter";
import { lookAt, type Dressing, type Look } from "./look";
import { rail } from "./rail";
import { swinging } from "./swinging";
import { tag } from "./tag";

/**
 * Every bell there is, and what hangs beside them. A new kind of bell is a file here that says what it adds to a plain
 * one, and a line in this list; the last goes on top. How they behave is in game/world/bells/.
 */
const DRESSINGS: readonly Dressing[] = [rail, swinging, bound, glint, tag, hat, beads];

export function bells(ctx: Ctx, g: Game, v: View): void {
  rigs(ctx, g, v);
  for (const b of g.arena.bells) for (const d of DRESSINGS) d.under?.(ctx, g, b, v);
  for (const b of g.arena.bells) {
    if (b.born <= 0 || !seen(v, b.x - 120, b.y - 800, 240, 1600)) continue;
    if (b.letter) letter(ctx, g, b);
    else hung(ctx, g, b, lookAt(g, b));
  }
}

/** One bell on its thread, and everything it has on. */
function hung(ctx: Ctx, g: Game, b: Bell, look: Look): void {
  const { theme: th } = g.backdrop;
  const { y, layers } = look;
  glow(ctx, th, b, look);
  // A bell that swings pulls its thread over; any other only shivers it.
  const from = b.swing ? b.home.x : b.x;
  const shiver = Math.sin(b.a) * Math.min(90, y - b.hook);
  ctx.save();
  ctx.translate(b.x - shiver, y);
  thread(ctx, th, b, from - b.x + shiver, b.hook - y);
  // From its crown.
  ctx.translate(0, -26);
  ctx.rotate(tilt(g, b, look, Math.atan2(from - b.x, y - b.hook)));
  ctx.translate(0, 26);
  ctx.scale(1 + b.sq, 1 - b.sq);
  for (const d of DRESSINGS) d.behind?.(ctx, g, b, look);
  const k = (layers ? 0.74 : b.beads ? 1.14 : 1) * (1 + b.ring * 0.16);
  body(ctx, g, b, k, coat(th, b, look));
  for (const d of DRESSINGS) d.front?.(ctx, g, b, look);
  ctx.restore();
  for (const d of DRESSINGS) d.beside?.(ctx, g, b, look);
}

/** The brightest thing about is one that has yet to be rung. */
function glow(ctx: Ctx, th: Theme, b: Bell, { y, hue, layers, rung, due, ebb, idle, beat, asks }: Look): void {
  if (b.beads) {
    halo(ctx, b.x, y, 84 + layers * 26 + b.ring * 60 + beat * 14, LEFT[layers], 0.5 + beat * 0.16);
    return;
  }
  const color = rung || due ? hue : b.rest > 0 ? th.haze : mix(th.text, hue, 0.12);
  const strong = idle ? 0 : due ? 0.34 + beat * 0.14 + asks * 0.24 : rung ? 0.24 * (1 - ebb) : b.rest > 0 ? 0.1 : 0.2;
  halo(ctx, b.x, y, 74 + b.ring * 70 + beat * 16 + asks * 34, color, strong + b.ring * 0.4);
}

/** Up to where it is tied, at (x, y) from here. On the road that is a bar. */
function thread(ctx: Ctx, th: Theme, b: Bell, x: number, y: number): void {
  if (b.rail) return;
  ctx.strokeStyle = css(th.text, b.swing ? 0.42 : 0.26);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x / 2 - b.av * 14, y / 2, 0, -29);
  if (b.hook !== T) {
    ctx.moveTo(x - 11, y);
    ctx.lineTo(x + 11, y);
  }
  ctx.stroke();
}

/** Leaning with its thread, blown about, wondering, or saying no. */
function tilt(g: Game, b: Bell, { y, asks }: Look, lean: number): number {
  const [ax] = g.wind.at(b.x, y);
  const no = b.refusing > 0 ? Math.sin(b.refusing * 34) * Math.min(1, b.refusing * 3) * 0.42 : 0;
  const want = asks * Math.sign(g.player.x - b.x) * (0.2 + 0.07 * Math.sin(g.time * 7));
  return b.tip + lean + clamp(ax * 0.0015, -0.3, 0.3) - want + no;
}

/** One with a piece of its own wears the mark of it, full of light once it has been rung. */
function coat(th: Theme, b: Bell, { hue, counts, rung, idle, full, ebb }: Look): Coat {
  const dull = mix(th.field, th.text, 0.26);
  const marked = (counts || idle) && !b.rail && (b.of !== "road" || !b.beadsFull);
  const lit = mix(mix(hue, BONE, 0.35 + b.ring * 0.4), th.field, ebb * 0.7);
  const waiting = mix(th.field, hue, isDay(th) ? 0.6 : 0.3);
  return {
    color: idle ? dull : b.held ? mix(th.text, th.slab, 0.5) : rung ? mix(th.field, hue, 0.5) : th.text,
    mark: !marked ? null : idle ? mix(dull, th.field, 0.45) : rung ? lit : waiting,
    rim: rung ? mix(hue, th.field, ebb * 0.7) : null,
    full,
    ebb,
  };
}
