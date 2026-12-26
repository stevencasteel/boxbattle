/**
 * What there would be inside THE HAND, if there were anything: where every joint of it is, in three dimensions, and where
 * that is on the page. Only sums. Nothing is drawn here.
 */

import { clamp, lerp } from "@/engine/math";
import type { HandPose } from "@/game/inside/bosses/poses";

/** Across, down, and towards you. */
export type V3 = readonly [number, number, number];

export interface Joint {
  at: V3;
  /** Half as thick as it is there. */
  r: number;
}
/** From the knuckle to the tip; and then the end of the red, which has no thickness. */
export type Finger = readonly [Joint, Joint, Joint, Joint, Joint];

/** Seen a little from above, so that a finger that points away from you is still a finger. */
const PITCH = 0.42;
/** And how much larger near things are. */
const NEAR = 1 / 1500;

/** Where each finger begins, which way it leans when they are spread, how long each bone is, and how thick. The back of the hand. */
const FINGERS = [
  { at: [-80, -100], fan: -0.3, lean: -0.05, long: [84, 56, 40], thick: [31, 28, 25.5, 21] },
  { at: [-25, -113], fan: -0.09, lean: -0.01, long: [95, 62, 43], thick: [32, 29, 26, 21.5] },
  { at: [32, -103], fan: 0.12, lean: 0.03, long: [86, 58, 41], thick: [30.5, 28, 25, 20.5] },
  { at: [83, -78], fan: 0.36, lean: 0.08, long: [64, 44, 35], thick: [27, 24, 21.5, 18] },
] as const;
const THUMB = { at: [-78, 44], long: [66, 62, 46], thick: [40, 33, 28, 22] } as const;
/** How far each joint goes in a fist. */
const FOLD = [1.42, 1.78, 1.05];
/** How far the red stands out from the end of a finger. */
export const NAIL = 34;
/** Where each of the four knuckles is. */
export const KNUCKLES = FINGERS.map(({ at }) => at);

const along = ([x, y, z]: V3, [u, v, w]: V3, k: number): V3 => [x + u * k, y + v * k, z + w * k];
export const minus = ([x, y, z]: V3, [u, v, w]: V3): V3 => [x - u, y - v, z - w];
export const size = ([x, y, z]: V3): number => Math.hypot(x, y, z);
export const unit = (v: V3): V3 => {
  const d = size(v) || 1;
  return [v[0] / d, v[1] / d, v[2] / d];
};

/** To where it is seen: turned over as far as `palm` says, and tipped a little towards you. */
export function seen(p: HandPose, [x, y, z]: V3): V3 {
  const a = clamp(p.palm) * Math.PI;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const u = (x * c + z * s) * p.which;
  const w = -x * s + z * c;
  const [k, q] = [Math.cos(PITCH), Math.sin(PITCH)];
  const [v, t] = [y * lerp(1, k, 0.35) + w * q, w * k - y * q * 0.15];
  const near = 1 + t * NEAR;
  return [u * near, v * near, t];
}
/** The same, for a direction. */
export const turned = (p: HandPose, d: V3): V3 => unit(minus(seen(p, d), seen(p, [0, 0, 0])));

function fingerOf(p: HandPose, i: number): V3[] {
  const f = FINGERS[i];
  const c = clamp(p.fingers[i + 1]);
  const lean = f.lean + f.fan * p.spread * (1 - c * 0.8);
  let at: V3 = [f.at[0], f.at[1], 0];
  const out = [at];
  let bend = 0;
  for (let j = 0; j < 3; j++) {
    // The middle one goes first, and the knuckle comes after.
    bend += FOLD[j] * (j ? c : c ** 1.35) + (j ? 0.05 : 0);
    at = along(at, [Math.sin(lean) * Math.cos(bend), -Math.cos(lean) * Math.cos(bend), -Math.sin(bend)], f.long[j]);
    out.push(at);
  }
  return out;
}

/** How much the thumb and the first finger have hold of something between them, or of each other. */
export function pinching(p: HandPose): number {
  const [t, i] = p.fingers;
  const inside = (v: number, from: number, to: number) => clamp((v - from) / 0.15) * clamp((to - v) / 0.12);
  return inside(t, 0.22, 0.92) * inside(i, 0.25, 0.97);
}

function thumbOf(p: HandPose, first: readonly V3[]): V3[] {
  const c = clamp(p.fingers[0]);
  const base: V3 = [THUMB.at[0], THUMB.at[1], -8 - 34 * c];
  // Out to the side, or in along the hand, or right across the front of the others.
  const out = lerp(lerp(0.62, 1.12, p.spread), -0.35, c);
  let at = base;
  const free = [at];
  for (let j = 0; j < 3; j++) {
    const a = out - j * lerp(0.1, 0.62, c);
    const deep = Math.sin(c * Math.PI * 0.5) * (j ? 0.32 : 0.62);
    at = along(at, unit([-Math.sin(a), -Math.cos(a), -deep]), THUMB.long[j]);
    free.push(at);
  }
  const k = pinching(p);
  if (k <= 0) return free;
  // Reaching for the first finger, until the point on the end of each of them is touching the other's.
  const [bent, tip] = [first[2], first[3]];
  // Wound right up to flick, it is only held behind the thumb.
  const red = NAIL * (p.sharp ?? 1) * clamp((0.86 - p.fingers[1]) / 0.2);
  const meet = along(tip, unit(minus(tip, bent)), FINGERS[0].thick[3] + red);
  const [a, b] = [THUMB.long[0], THUMB.long[1] + THUMB.long[2]];
  let last = unit(minus(meet, base));
  let knee = base;
  let end = base;
  // Which way it is pointing depends on where it has got to, and the other way about.
  for (let n = 0; n < 3; n++) {
    const to = minus(along(meet, last, -(THUMB.thick[3] + red)), base);
    const d = Math.min(size(to), (a + b) * 0.985);
    const way = unit(to);
    // Bent outwards, as far as it needs to be.
    const side = unit([-1 + way[0] * way[0], way[0] * way[1], way[0] * way[2]]);
    const u = (d * d + a * a - b * b) / (2 * d);
    const h = Math.sqrt(Math.max(0, a * a - u * u));
    knee = along(along(base, way, u), side, h);
    end = along(base, way, d);
    last = unit(minus(end, knee));
  }
  const held = [base, knee, along(knee, last, THUMB.long[1]), end];
  return free.map((q, i): V3 => [lerp(q[0], held[i][0], k), lerp(q[1], held[i][1], k), lerp(q[2], held[i][2], k)]);
}

/** All five, thumb first, as they are seen. */
export function bones(p: HandPose): Finger[] {
  const four = FINGERS.map((_, i) => fingerOf(p, i));
  const all = [thumbOf(p, four[0]), ...four];
  return all.map((pts, i) => {
    const thick = i ? FINGERS[i - 1].thick : THUMB.thick;
    const out = unit(minus(pts[3], pts[2]));
    const sharp = clamp(p.sharp ?? 1);
    return [...pts, along(pts[3], out, (thick[3] + NAIL) * sharp)].map((q, j): Joint => {
      const at = seen(p, q);
      return { at, r: (thick[j] ?? 0) * (1 + at[2] * NEAR) };
    }) as unknown as Finger;
  });
}
