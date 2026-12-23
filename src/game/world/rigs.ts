import { audio } from "@/audio/audio";
import { TAU, clamp } from "@/engine/math";
import type { Slab } from "./ground";
import { plankLap } from "./timing";

/** What everything that hangs does about whoever is on it: how far down that takes it, and how far over. */

/** Whoever is walking about on it. */
export interface Walker {
  x: number;
  vx: number;
}

/** The deepest a ledge on a pulley goes, and one of a pair. Its feet stop just out of the thorns. Being slow is one thing. */
const DEEPEST = { pulley: 206, scale: 128 } as const;

/** One tick for all of them. `t` is the time by the clock everything in the world keeps. */
export function moveRigs(slabs: readonly Slab[], walker: Walker | null, t: number, dt: number): void {
  sag(slabs, dt);
  for (const s of slabs) {
    if (!s.rig || s.leaving) continue;
    const landed = s.loaded && !s.wasLoaded;
    s.wasLoaded = s.loaded;
    if (s.rig === "swing") swing(s, landed, walker, t, dt);
    else if (s.rig === "pulley") haul(s, landed, dt);
    else if (s.rig === "scale") balance(s, mate(slabs, s), landed, dt);
  }
}

/** How fast one rocks by its own reckoning, in radians a second. Everything it does is done at that rate, and then slowed to fit its lap. */
const ROCK = 1.9;

function swing(s: Slab, landed: boolean, walker: Walker | null, t: number, dt: number): void {
  const long = s.ty - s.loft;
  const turn = TAU / plankLap(audio.band.beatLength);
  const own = (dt * turn) / ROCK;
  if (landed && walker) s.rigV += walker.vx * 0.0007;
  const over = s.loaded && walker ? clamp((walker.x - s.x - s.w / 2) / (s.w / 2), -1, 1) : 0;
  s.rigV += (-(ROCK ** 2) * s.tilt - 0.55 * s.rigV + over * 0.2 + Math.sin(t * turn) * 0.035) * own;
  s.tilt = clamp(s.tilt + s.rigV * own, -0.2, 0.2);
  s.sunk = -(1 - Math.cos(s.tilt)) * long;
}

/** Down, faster and faster, with somebody on it. */
function sink(s: Slab, landed: boolean, deepest: number, dt: number): void {
  s.rigV = 26 + Math.abs(s.sunk) * 0.9 + (landed ? 30 : 0);
  s.sunk = Math.min(deepest, s.sunk + s.rigV * dt);
}

/** Back to where it hangs by itself. */
function rise(s: Slab, stiff: number, drag: number, dt: number): void {
  s.rigV += (-stiff * s.sunk - drag * s.rigV) * dt;
  s.sunk += s.rigV * dt;
}

function haul(s: Slab, landed: boolean, dt: number): void {
  if (s.loaded) sink(s, landed, DEEPEST.pulley, dt);
  else rise(s, 46, 7, dt);
}

/** The other end of the bar. */
const mate = (slabs: readonly Slab[], s: Slab): Slab | undefined =>
  slabs.find((o) => o !== s && o.rig === "scale" && o.of === s.of && !o.leaving);

/** With nobody on either, the one on the left moves them both. */
function balance(s: Slab, other: Slab | undefined, landed: boolean, dt: number): void {
  if (!other) return haul(s, landed, dt);
  if (s.loaded) sink(s, landed, DEEPEST.scale, dt);
  else if (!other.loaded && s.x < other.x) rise(s, 9, 1.6, dt);
  else return;
  [other.sunk, other.rigV] = [-s.sunk, -s.rigV];
}

/** The slats of a bridge: most in the middle, and least at the ends, where it is tied. */
function sag(slabs: readonly Slab[], dt: number): void {
  if (!slabs.some((s) => s.rig === "slat")) return;
  const row = slabs.filter((s) => s.rig === "slat" && !s.leaving);
  const n = row.length;
  const foot = row.findIndex((s) => s.loaded);
  const u = (foot + 0.5) / n;
  row.forEach((s, i) => {
    const to = foot < 0 ? 0 : 76 * u * (1 - u) * (i <= foot ? (i + 0.5) / (foot + 0.5) : (n - i - 0.5) / (n - foot - 0.5));
    s.rigV += (150 * (to - s.sunk) - 11 * s.rigV) * dt;
    s.sunk += s.rigV * dt;
  });
}
