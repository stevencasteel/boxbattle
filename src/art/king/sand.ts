/** The sand on a plate of his shield: lying in the figure of its note, or leaping about while the plate rings. */

import type { Ctx } from "@/art/paper/pen";
import { fromStill } from "@/engine/chladni";
import { TAU, lerp } from "@/engine/math";
import { hash, rng } from "@/engine/noise";
import { BONE, INK, css, mix, type RGB } from "@/game/palette";

/** The part of a plate that sand can lie on: a piece of a ring, about (0, 0), with its middle straight up. */
export interface Bed {
  /** Which note. */
  i: number;
  /** Half the angle it covers, and how far out it begins and ends. */
  half: number;
  inner: number;
  outer: number;
}

interface Grain {
  /** Where it lies: an angle, and how far out. */
  a: number;
  r: number;
  size: number;
  /** How pale it is, 0 to 1. */
  pale: number;
}

/** Half as thick as a line of it is. */
const THICK = 1.8;
/** One grain in this many is enough while they are moving. */
const THINNED = 3;

const beds = new Map<string, Grain[]>();

/** Every grain rolls about until it finds somewhere that keeps still. */
function grainsOf({ i, half, inner, outer }: Bed): Grain[] {
  const key = `${i}/${half.toFixed(3)}/${inner}/${outer}`;
  let all = beds.get(key);
  if (all) return all;
  if (beds.size > 60) beds.clear();
  beds.set(key, (all = []));
  const roll = rng(i * 17 + 5);
  const deep = outer - inner;
  const long = half * (inner + outer);
  for (let k = long * deep * 1.5; k > 0; k--) {
    const [u, v] = [roll(), roll()];
    const still = Math.exp(-((fromStill(i, u, v, long, deep) / THICK) ** 2));
    if (roll() > still) continue;
    all.push({ a: (u - 0.5) * 2 * half - Math.PI / 2, r: lerp(inner, outer, v), size: 0.9 + roll() * 0.9, pale: roll() });
  }
  return all;
}

/** Lying still. For painting on a plate once, and keeping. */
export function layGrains(ctx: Ctx, bed: Bed, hue: RGB): void {
  for (const { a, r, size, pale } of grainsOf(bed)) {
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
    ctx.fillStyle = css(INK, 0.35);
    ctx.fillRect(x - size / 2 + 0.5, y - size / 2 + 0.8, size, size);
    ctx.fillStyle = css(mix(hue, BONE, 0.6 + pale * 0.4));
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
  }
}

/** In the air, over a plate that is ringing: `leap` is how far any of them gets from where it lies. Any that lie under the shape in the middle, `boss` across each way, stay there. */
export function tossGrains(ctx: Ctx, bed: Bed, hue: RGB, leap: number, boss: number, time: number): void {
  const all = grainsOf(bed);
  ctx.beginPath();
  for (let k = 0; k < all.length; k += THINNED) {
    const { a, r, size } = all[k];
    if (Math.abs(a + Math.PI / 2) * r < boss) continue;
    // Each is thrown up again whenever it comes down, and never the same way twice.
    const t = time * 11 + hash(k) * 7;
    const nth = Math.floor(t);
    const up = 4 * (t - nth) * (1 - t + nth) * leap;
    const way = hash(k + nth * 31) * TAU;
    const s = size * 1.35;
    ctx.rect(Math.cos(a) * r + Math.cos(way) * up - s / 2, Math.sin(a) * r + Math.sin(way) * up * 0.7 - up * 0.6 - s / 2, s, s);
  }
  ctx.fillStyle = css(mix(hue, BONE, 0.8));
  ctx.fill();
}
