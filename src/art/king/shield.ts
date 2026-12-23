/** The ring of plates round him that the bells take down, and the pieces of it as they fall. */

import { LIGHT } from "@/art/paper/fold";
import { halo } from "@/art/paper/halo";
import { plate, type PlateState } from "./plate";
import type { Ctx } from "@/art/paper/pen";
import { TAU, clamp, easeOut, lerp } from "@/engine/math";
import type { Game } from "@/game/game";
import { BONE, INK, RED, css, mix } from "@/game/palette";
import type { Plate } from "@/game/king/plate";
import { RIM } from "@/game/king/shield";

/** How much of a circle the biggest plate covers, either side of its middle. */
const WIDEST = 0.82;

/** Seconds a plate goes on ringing once the light of its bell is in it, and then takes to go to pieces. */
const RINGS = 0.13;
const FALLS = 0.3;
/** How near a bell you are when what it would break begins to stir. */
const NEAR = 170;

/** When each of them was last seen on him, because the game forgets one as soon as it is off. */
const seen = new WeakMap<Plate, number>();

interface Ring {
  g: Game;
  /** His middle, and how far out the ring is. */
  x: number;
  y: number;
  far: number;
  /** Half of what each plate covers, and the size of the shape on it. */
  half: number;
  size: number;
  /** The plate that the bell you are beside would break, and how near you are to it, 0 to 1. */
  due: number;
  stir: number;
}

/** What the nearest bell would break, if you are beside one. */
function dueOf(g: Game): { due: number; stir: number } {
  const { melody, player: p } = g;
  let [due, stir] = [-1, 0];
  if (g.shield.exposed) return { due, stir };
  for (const b of melody.wanted) {
    const near = 1 - Math.hypot(b.x - p.x, b.y - p.y) / NEAR;
    if (near > stir) [due, stir] = [b.marks.find((i) => !melody.lit.includes(i))!, near];
  }
  return { due, stir };
}

/**
 * What is between you and him: a plate to a bell, in the shape of the thing that is lighting up behind
 * you. When there are none left there is only him, and them on their way back.
 */
export function shield(ctx: Ctx, g: Game, alpha: number): void {
  const { king: k } = g;
  const { plates, solid: s } = g.shield;
  const n = plates.length;
  if (!n) return;
  const [x, y] = [lerp(k.px, k.x, alpha), lerp(k.py, k.y, alpha)];
  const step = TAU / n;
  const far = k.r * (g.shield.exposed ? RIM : lerp(3.4, RIM, easeOut(s)) * (1 + Math.sin(g.time * 2.2) * 0.012));
  const ring: Ring = {
    g,
    x,
    y,
    far,
    half: Math.min(step * 0.41, WIDEST),
    size: Math.min(n === 1 ? 52 : 40, far * step * 0.62),
    ...dueOf(g),
  };
  ctx.save();
  ctx.lineCap = "butt";
  cord(ctx, g);
  ctx.globalAlpha = g.shield.exposed ? 1 : clamp(s * 1.5);
  if (!g.shield.exposed) halo(ctx, x, y, far * 1.5, g.melody.ward.hue, 0.26);
  plates.forEach((p, i) => {
    if (p.on) standing(ctx, ring, p, i);
    else {
      gap(ctx, ring, i);
      going(ctx, ring, p, i);
      if (p.lies) lying(ctx, ring, p, i);
      else if (p.creep > 0) creeping(ctx, ring, p, i);
    }
  });
  ctx.restore();
}

/** Where one was. */
function gap(ctx: Ctx, { g, x, y, far, half }: Ring, i: number): void {
  const a = g.shield.angle(i);
  ctx.strokeStyle = css(g.melody.ward.hue, g.shield.exposed ? 0.42 : 0.24);
  ctx.lineWidth = 2;
  if (g.shield.exposed) ctx.setLineDash([3, 9]);
  ctx.beginPath();
  ctx.arc(x, y, far, a - half * 0.8, a + half * 0.8);
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Plate `i`, its middle at (0, 0) and its outside upwards. `dim` is how dark it is, and `k` its size. */
function piece(ctx: Ctx, { g, half, size }: Ring, i: number, look: Partial<PlateState>, dim: number, k = 1): void {
  const { theme: th } = g.backdrop;
  const { ward } = g.melody;
  ctx.save();
  ctx.scale(k, k);
  if (dim) ctx.globalAlpha *= 1 - dim;
  plate(
    ctx,
    { ward, i, far: Math.round(g.king.r * RIM), half, size, dark: mix(th.field, th.wall, 0.6) },
    { pale: 0, leap: 0, broken: 0, time: g.time, ...look }
  );
  ctx.restore();
}

/** The light has got to it: one hard shiver, with all the sand on it back in its lines, and then it goes. */
function going(ctx: Ctx, ring: Ring, p: Plate, i: number): void {
  const { g, x, y, far } = ring;
  const since = g.time - (seen.get(p) ?? -9);
  if (p.lies || g.shield.exposed || since > RINGS + FALLS) return;
  const a = g.shield.angle(i);
  const shiver = since < RINGS ? Math.sin(g.time * 150) * 3 : 0;
  ctx.save();
  ctx.translate(x + Math.cos(a) * far, y + Math.sin(a) * far);
  ctx.rotate(a + Math.PI / 2);
  ctx.translate(shiver, 0);
  piece(ctx, ring, i, { pale: 0.35, broken: clamp((since - RINGS) / FALLS) }, 0);
  ctx.restore();
}

/** Round him, or slamming in: one after another, very quickly, when he has just been made to. */
function standing(ctx: Ctx, ring: Ring, p: Plate, i: number): void {
  const { g, x, y, far } = ring;
  const n = g.shield.plates.length;
  const nth = (i / n) * 0.2;
  const home = g.shield.exposed ? 1 : clamp((g.duel.snapped - 0.1 - nth) / 0.07);
  if (home <= 0) return;
  const a = g.shield.angle(i);
  // The last one standing knows it.
  seen.set(p, g.time);
  const light = g.lights.all.find((f) => f.to === "plate" && f.i === i);
  const leap = light ? 13 * Math.sin(Math.PI * Math.min(1, light.t * 0.8 + 0.1)) : i === ring.due ? 3.4 * ring.stir : 0;
  const last = n > 1 && g.melody.lit.length === n - 1 && !g.shield.exposed ? 0.5 + 0.5 * Math.sin(g.time * 9) : 0;
  const fresh = Math.max(clamp(1 - (g.duel.snapped - 0.17 - nth) / 0.16), clamp(1 - p.since / 0.22));
  const R = far * lerp(2.3, 1, home * home) * (1 + fresh * home * 0.05);
  ctx.save();
  ctx.translate(x + Math.cos(a) * R, y + Math.sin(a) * R);
  ctx.rotate(a + Math.PI / 2);
  // While he is open those that are back are only small, except the first time, when they are what you are watching.
  const pale = Math.max(last * 0.5, fresh, 0.28 * Math.max(0, Math.cos(a - LIGHT)));
  piece(ctx, ring, i, { pale, leap }, 0, g.shield.exposed && g.fight ? 0.55 : 1);
  ctx.restore();
}

/** On the floor, shivering, and then along it and up to him. */
function lying(ctx: Ctx, ring: Ring, p: Plate, i: number): void {
  const { g } = ring;
  const [x, y] = g.shield.at(i);
  const a = g.shield.angle(i) + Math.PI / 2;
  let turn = a - p.a;
  turn -= Math.round(turn / TAU) * TAU;
  const shiver = p.rattle * Math.sin(g.time * 70);
  // It rises a little off the floor as it makes up its mind.
  ctx.save();
  // Lying on its back it rests on its middle, and on its face, on its ends.
  const up = Math.cos(p.a);
  const sag = (1 - p.creep) * (up > 0 ? ring.far * (1 - Math.cos(ring.half)) * up : -0.45 * ring.size * up);
  ctx.translate(x + shiver * 1.6, y - sag - Math.abs(shiver) * 3);
  ctx.rotate(p.a + turn * p.creep ** 2 + shiver * 0.06);
  if (p.rattle) halo(ctx, 0, 0, 90, g.melody.ward.hue, 0.3);
  piece(ctx, ring, i, { leap: p.rattle * 4 }, p.rattle ? 0 : 0.3);
  ctx.restore();
}

/** The same thing, in little: out of the dark, a bit at a time, and it can still be sent back. */
function creeping(ctx: Ctx, ring: Ring, p: Plate, i: number): void {
  const { g, x, y, far } = ring;
  const a = g.shield.angle(i);
  const R = far * lerp(2.1, 1.04, p.creep);
  const near = g.shield.exposed ? 0.55 : lerp(0.6, 0.94, p.creep);
  ctx.save();
  ctx.globalAlpha *= clamp(0.25 + p.creep * 0.75) * clamp(p.creep * 6);
  ctx.translate(x + Math.cos(a) * R, y + Math.sin(a) * R);
  ctx.rotate(a + Math.PI / 2 + Math.sin(g.time * 24) * 0.05 * p.creep);
  piece(ctx, ring, i, {}, 0.35 * (1 - p.creep), near);
  ctx.restore();
}

/** What ties the first plate to the first bell: twisted from two strips of paper, his colour and the bell's. */
function cord(ctx: Ctx, g: Game): void {
  const { cord: q } = g.shield;
  if (!q) return;
  const { strand, taut } = q;
  const n = strand.x.length;
  const line = () => {
    ctx.beginPath();
    if (taut < 0.4) {
      strand.trace(ctx);
      return;
    }
    ctx.moveTo(strand.x[0], strand.y[0]);
    ctx.lineTo(strand.x[n - 1], strand.y[n - 1]);
  };
  ctx.lineCap = "round";
  for (const [wide, color, dash] of [
    [9, css(INK, 0.75), []],
    [5.5, css(mix(RED, BONE, 0.62 + 0.3 * taut)), []],
    [5.5, css(mix(g.melody.ward.hue, BONE, taut)), [7, 9]],
  ] as [number, string, number[]][]) {
    ctx.lineWidth = wide;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    line();
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // A knot at the bell's end, big enough to see.
  ctx.beginPath();
  ctx.arc(strand.x[n - 1], strand.y[n - 1], 7, 0, TAU);
  ctx.fillStyle = css(mix(RED, BONE, 0.62));
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = css(INK, 0.75);
  ctx.stroke();
}
