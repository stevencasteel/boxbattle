/**
 * The crucible gives way: the phase-3 arena-collapse beat (cosmetic only: collision never changes).
 *
 * ~0.5s after the phase-3 break, hairline cracks start spidering through the outer masonry from a
 * handful of weak points in the vault and the side walls. At 1.75s (once the floor margins have
 * finished retreating) the first weak point gives with a low quake, and over the next ~1.5s the
 * others follow one by one: a slab of the vault or of a wall face breaks away with a burst of dust
 * and falls onto the ledges or the floor below, leaving a ragged black hole whose depths smoulder
 * with the same barely-there ember as the P3 edge pulse. From then on the room keeps crumbling:
 * grit pours from every vault breach, loose stones keep dropping out of the holes, and the rim of the
 * widened pit chips away, pebbles teetering on the edge and tumbling onto the spikes.
 *
 * Chromatic grammar: stone and dust are neutral grey (never a signal hue); the only colour is the
 * very dark, low-saturation ember deep inside the breaches. Everything falls behind the entities.
 *
 * Everything is a pure function of the collapse clock (fx.collapseAge) and static tables baked at
 * module load: no per-frame state, no allocation, deterministic for the QA captures. Every shape
 * family is one batched path.
 */
import { Rectangle } from "@/core/Interfaces";
import { ArenaFX, COLLAPSE_QUAKE_AT } from "./ArenaFX";
import { ARENA_INNER, hash01 } from "./ArenaMood";
import { glowSpriteSized, verticalRamp } from "./ArenaSprites";

const TAU = Math.PI * 2;
const GRAVITY = 1500;
const GRIT_GRAVITY = 640;
/** The rim of the widened pit starts to crumble once the floor margins have retreated. */
const RIM_START = 1.7;

/** Weak point in the outer masonry: 0 = vault (ceiling), 1 = left wall, 2 = right wall. */
type SiteKind = 0 | 1 | 2;
interface Site {
  kind: SiteKind;
  /** Centre along the face (x for the vault, y for a wall). */
  c: number;
  /** Extent along the face. */
  w: number;
  /** Depth the breach bites into the stone. */
  d: number;
  /** Seconds after the P3 break at which this slab breaks away. */
  at: number;
  /** Where falling stone from this site comes to rest (a ledge top or the floor), world y. */
  land: number;
}

/**
 * Breaches, in the order they give (one every ~0.3s from the quake on, so for ~3s there is always a
 * slab in the air). Every slab falls onto a ledge or the floor near a wall, never across the centre.
 */
const SITES: readonly Site[] = [
  { kind: 0, c: 172, w: 92, d: 32, at: COLLAPSE_QUAKE_AT, land: 428 }, // vault over the left catwalk
  { kind: 2, c: 572, w: 116, d: 30, at: 2.05, land: 918 }, // right wall, below its catwalk
  { kind: 0, c: 648, w: 100, d: 33, at: 2.35, land: 328 }, // vault over the right dissolving step
  { kind: 1, c: 618, w: 124, d: 31, at: 2.65, land: 918 }, // left wall
  { kind: 0, c: 352, w: 84, d: 30, at: 2.95, land: 328 }, // vault over the left dissolving step
  { kind: 2, c: 262, w: 96, d: 28, at: 3.25, land: 428 }, // right wall, above its catwalk
  { kind: 1, c: 236, w: 92, d: 29, at: 3.55, land: 428 }, // left wall, above its catwalk
  { kind: 0, c: 834, w: 90, d: 31, at: 3.85, land: 428 }, // vault over the right catwalk
  { kind: 1, c: 790, w: 100, d: 30, at: 4.15, land: 918 }, // left wall, low
  { kind: 2, c: 800, w: 96, d: 29, at: 4.45, land: 918 }, // right wall, low
];
const N = SITES.length;

/** Map a face coordinate (u along the face from the site centre, depth into the stone) to world. */
function faceToWorld(site: Site, u: number, depth: number, out: Float32Array, o: number): void {
  if (site.kind === 0) {
    out[o] = site.c + u;
    out[o + 1] = ARENA_INNER.top - depth;
  } else if (site.kind === 1) {
    out[o] = ARENA_INNER.left - depth;
    out[o + 1] = site.c + u;
  } else {
    out[o] = ARENA_INNER.right + depth;
    out[o + 1] = site.c + u;
  }
}

// ---------------------------------------------------------------------------------------------
// Baked geometry
// ---------------------------------------------------------------------------------------------

/**
 * Breach outline: HOLE_V points per site (world). Masonry breaks along its joints, so the bite is a
 * stepped run of missing blocks (shallow at the ends, deepest in the middle) with chipped corners.
 */
const HOLE_BLOCKS = 4;
const HOLE_V = 2 + HOLE_BLOCKS * 2;
const BLOCK_DEPTH = [0.5, 1, 0.82, 0.58];
const holeXY = new Float32Array(N * HOLE_V * 2);
/** The smouldering depths: the same outline pulled toward the deepest point. */
const emberXY = new Float32Array(N * HOLE_V * 2);
/** The fallen slab: the outline relative to its centroid. */
const slabXY = new Float32Array(N * HOLE_V * 2);
const slabCX = new Float32Array(N);
const slabCY = new Float32Array(N);
const slabVX = new Float32Array(N);
const slabVY = new Float32Array(N);
const slabSpin = new Float32Array(N);
/** Seconds from the breach until the slab lands, and where it lands. */
const slabFall = new Float32Array(N);
const slabLandX = new Float32Array(N);
/** Half the slab's extent (for landing on its underside). */
const slabHalf = new Float32Array(N);

/** Cracks: flat polyline store; each crack grows from its first point between t0 and t1. */
const CRACK_MAX = 48;
const CRACK_PTS = 768;
const crackXY = new Float32Array(CRACK_PTS * 2);
const crackFrom = new Uint16Array(CRACK_MAX);
const crackCount = new Uint16Array(CRACK_MAX);
const crackT0 = new Float32Array(CRACK_MAX);
const crackT1 = new Float32Array(CRACK_MAX);
let cracks = 0;
let crackPts = 0;

/** Time for a body released at y0 with vertical speed vy to fall to y1 under g. */
function fallTime(y0: number, vy: number, y1: number, g: number): number {
  const dy = y1 - y0;
  return (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * dy))) / g;
}

/** Add a jagged crack running along the face from (u0, d0) by `len` in direction su, wandering in depth. */
function addCrack(site: Site, si: number, k: number, u0: number, d0: number, su: number, len: number, t0: number, t1: number): void {
  if (cracks >= CRACK_MAX) return;
  const segs = Math.max(3, Math.round(len / 15));
  if (crackPts + segs + 1 > CRACK_PTS) return;
  const tmp = new Float32Array(2);
  crackFrom[cracks] = crackPts;
  let u = u0;
  let d = d0;
  for (let j = 0; j <= segs; j++) {
    faceToWorld(site, u, d, tmp, 0);
    crackXY[crackPts * 2] = tmp[0];
    crackXY[crackPts * 2 + 1] = tmp[1];
    crackPts++;
    u += su * (len / segs) * (0.75 + hash01(si * 97 + k * 13 + j, 5) * 0.5);
    d += (hash01(si * 53 + k * 7 + j, 9) - 0.5) * 11;
    d = Math.max(5, Math.min(36, d));
  }
  crackCount[cracks] = segs + 1;
  crackT0[cracks] = t0;
  crackT1[cracks] = t1;
  cracks++;
}

{
  for (let i = 0; i < N; i++) {
    const s = SITES[i];
    // ---- breach outline (face corner -> stepped bite of missing blocks -> face corner) ----
    let sx = 0;
    let sy = 0;
    let deepest = 0;
    let deepI = 0;
    const flip = hash01(i, 90) > 0.5;
    let u = -s.w / 2;
    const set = (v: number, uu: number, depth: number) => {
      faceToWorld(s, uu, depth, holeXY, (i * HOLE_V + v) * 2);
      if (depth > deepest) {
        deepest = depth;
        deepI = v;
      }
      sx += holeXY[(i * HOLE_V + v) * 2];
      sy += holeXY[(i * HOLE_V + v) * 2 + 1];
    };
    set(0, u, 0);
    for (let b = 0; b < HOLE_BLOCKS; b++) {
      const bw = (s.w / HOLE_BLOCKS) * (0.8 + hash01(i * 11 + b, 7) * 0.4);
      const u1 = b === HOLE_BLOCKS - 1 ? s.w / 2 : Math.min(s.w / 2 - 6, u + bw);
      const depth = s.d * BLOCK_DEPTH[flip ? HOLE_BLOCKS - 1 - b : b] * (0.9 + hash01(i * 7 + b, 3) * 0.1);
      const chip = 2 + hash01(i * 5 + b, 13) * 4;
      set(1 + b * 2, u + chip, depth);
      set(2 + b * 2, u1 - chip * 0.5, depth - hash01(i * 3 + b, 17) * 4);
      u = u1;
    }
    set(HOLE_V - 1, s.w / 2, 0);
    sx /= HOLE_V;
    sy /= HOLE_V;
    // ember: the outline pulled 55% toward the deepest point
    const dx = holeXY[(i * HOLE_V + deepI) * 2];
    const dy = holeXY[(i * HOLE_V + deepI) * 2 + 1];
    let half = 0;
    for (let v = 0; v < HOLE_V; v++) {
      const o = (i * HOLE_V + v) * 2;
      emberXY[o] = dx + (holeXY[o] - dx) * 0.45;
      emberXY[o + 1] = dy + (holeXY[o + 1] - dy) * 0.45;
      slabXY[o] = holeXY[o] - sx;
      slabXY[o + 1] = holeXY[o + 1] - sy;
      half = Math.max(half, Math.abs(slabXY[o]), Math.abs(slabXY[o + 1]));
    }
    slabCX[i] = sx;
    slabCY[i] = sy;
    slabHalf[i] = half * 0.6;
    const h = hash01(i, 77);
    if (s.kind === 0) {
      slabVX[i] = (h - 0.5) * 70;
      slabVY[i] = 40;
    } else {
      // a wall slab peels away from the face before it drops
      slabVX[i] = (s.kind === 1 ? 1 : -1) * (80 + h * 70);
      slabVY[i] = -60 - h * 40;
    }
    slabSpin[i] = (hash01(i, 31) - 0.5) * 6;
    slabFall[i] = fallTime(sy, slabVY[i], s.land - slabHalf[i], GRAVITY);
    slabLandX[i] = sx + slabVX[i] * slabFall[i];

    // ---- cracks: two runs along the face out of the weak point, plus a branch to the face edge ----
    const t0 = Math.max(0.45, s.at - 1.25);
    const t1 = s.at - 0.04;
    const midD = s.d * 0.6;
    addCrack(s, i, 0, -s.w * 0.3, midD, -1, 70 + hash01(i, 1) * 80, t0, t1);
    addCrack(s, i, 1, s.w * 0.3, midD, 1, 60 + hash01(i, 2) * 80, t0 + 0.1, t1 + 0.2);
    // later spidering out of the open breach (keeps growing after it gives)
    addCrack(s, i, 2, s.w * 0.54, s.d * 0.3, 1, 30 + hash01(i, 4) * 30, s.at, s.at + 0.9);
  }
}

/** Pit-rim cracks and the chipped notch, relative to the rim corner (x mirrored per side; +x = into the pit). */
const RIM_CRACK: readonly (readonly number[])[] = [
  [0, 5, -12, 12, -20, 27, -38, 35, -50, 55, -64, 63],
  [-20, 27, -16, 47, -25, 70],
  [-38, 35, -44, 22, -60, 14],
];
const RIM_NOTCH: readonly number[] = [0, 2, -7, 7, -4, 14, -10, 20, -5, 28, 0, 33];

/** Pebbles teetering and falling off each pit rim. */
const PEBBLES = 7;
const pebPeriod = new Float32Array(PEBBLES);
const pebOff = new Float32Array(PEBBLES);
const pebSize = new Float32Array(PEBBLES);
const pebIn = new Float32Array(PEBBLES);
const pebVX = new Float32Array(PEBBLES);
for (let j = 0; j < PEBBLES; j++) {
  pebPeriod[j] = 0.8 + hash01(j, 61) * 0.7;
  pebOff[j] = hash01(j, 67);
  // every third pebble is a real chunk of the rim
  pebSize[j] = j % 3 === 0 ? 7 + hash01(j, 71) * 3 : 3.2 + hash01(j, 71) * 2.4;
  pebIn[j] = 2 + hash01(j, 73) * 9;
  pebVX[j] = 22 + hash01(j, 79) * 46;
}
const PEB_TEETER = 0.18;
/** Then it rolls over the lip before it drops. */
const PEB_ROLL = 0.08;

/** Grit pouring from a vault breach: grains per stream and their cycle. */
const GRAINS = 12;
const GRAIN_PERIOD = 1.05;

/** Loose stones that keep dropping out of each breach after it gives. */
const RUBBLE_DELAY = 0.55;

// ---------------------------------------------------------------------------------------------
// Colours (neutral stone and dust; the ember comes from the mood)
// ---------------------------------------------------------------------------------------------

const HOLE_FILL = "rgb(2, 2, 4)";
const HOLE_EDGE = "rgba(206, 212, 226, 0.5)";
const CRACK_DARK = "rgba(0, 0, 0, 0.88)";
const CRACK_CATCH = "rgba(200, 208, 224, 0.28)";
const STONE_BODY = "hsl(220, 5%, 35%)";
const STONE_SHADE = "hsl(222, 8%, 6%)";
const STONE_EDGE = "rgba(206, 212, 224, 0.42)";
const GRIT = "rgb(158, 160, 168)";
const DUST_RGB: readonly [number, number, number] = [122, 124, 132];
/** Dust puffs are pre-sized sprites blitted 1:1 (a puff "grows" by stepping up a size). */
const DUST_SIZES = [36, 56, 84, 116, 148] as const;
const VEIL_TOP = "rgba(132, 134, 142, 0.55)";
const VEIL_END = "rgba(132, 134, 142, 0)";

/** Collapse clock interpolated inside the current tick (-1 = intact). */
function collapseClock(fx: ArenaFX, alpha: number): number {
  return fx.collapseAge < 0 ? -1 : fx.collapseAge + alpha / 60;
}

/** Pre-bake the dust sprites and grit veil (called from the renderer's idle warm-up). */
export function prewarmCollapse(): void {
  for (const size of DUST_SIZES) glowSpriteSized(DUST_RGB[0], DUST_RGB[1], DUST_RGB[2], size);
  verticalRamp(VEIL_TOP, VEIL_END);
}

/** A dust puff of roughly `size` centred on (x, y): the nearest pre-sized sprite, blitted 1:1. */
function puff(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number): void {
  if (alpha < 0.015) return;
  let k = 0;
  while (k < DUST_SIZES.length - 1 && DUST_SIZES[k] < size) k++;
  const d = DUST_SIZES[k];
  ctx.globalAlpha = alpha;
  ctx.drawImage(glowSpriteSized(DUST_RGB[0], DUST_RGB[1], DUST_RGB[2], d), Math.round(x - d / 2), Math.round(y - d / 2));
}

/** Dust sheet shaken from the whole vault by the quake: solid bands (cheaper than a stretched ramp). */
const SHEET_BANDS = 6;
const SHEET_FILL = "rgb(120, 122, 130)";

function polygon(ctx: CanvasRenderingContext2D, xy: Float32Array, o: number, n: number): void {
  ctx.moveTo(xy[o], xy[o + 1]);
  for (let v = 1; v < n; v++) ctx.lineTo(xy[o + v * 2], xy[o + v * 2 + 1]);
  ctx.closePath();
}

/** The widened pit (the widest hazard), or null. */
function pitOf(hazards: readonly Rectangle[]): Rectangle | null {
  let best: Rectangle | null = null;
  for (const h of hazards) if (h.width >= 120 && (!best || h.width > best.width)) best = h;
  return best;
}

/** Whole segments of a crack that has been growing since t0 (it reaches its full length at t1). */
function segsDone(a: number, t0: number, t1: number, n: number): number {
  if (a <= t0) return 0;
  return Math.floor(Math.min(1, (a - t0) / (t1 - t0)) * (n - 1) + 1e-6);
}

/**
 * What of the collapse is already marked onto a cached arena map. Marks are only ever added (a
 * crack only grows, a breach never closes), so each one is drawn exactly once.
 */
export class CollapseMarks {
  public readonly crackSegs = new Uint16Array(CRACK_MAX);
  public readonly rimSegs = new Uint8Array(RIM_CRACK.length * 2);
  public readonly holes = new Uint8Array(N);
  public rimChipped = false;

  public reset(): void {
    this.crackSegs.fill(0);
    this.rimSegs.fill(0);
    this.holes.fill(0);
    this.rimChipped = false;
  }
}

/**
 * Mark the masonry (cracks, breaches, the chipped pit rim) onto `ctx`: every mark that has completed
 * by collapse time `a` and is not yet in `marks` is drawn, once. The arena map is cached, so the
 * collapse costs nothing per frame once marked; cracks advance a whole segment at a time (stone
 * cracks in ticks), which is what lets them be drawn incrementally without ever overdrawing.
 */
export function bakeCollapseMarks(ctx: CanvasRenderingContext2D, a: number, hazards: readonly Rectangle[], ember: string | null, marks: CollapseMarks): void {
  if (a < 0.4) return;
  ctx.save();
  ctx.lineCap = "butt";
  ctx.lineJoin = "bevel";

  // ---- hairline cracks spidering through the masonry (dark cut + a pale catch-light below it) ----
  let fresh = false;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    const dx = pass === 0 ? 0 : 0.8;
    const dy = pass === 0 ? 0 : 1.4;
    for (let c = 0; c < cracks; c++) {
      const done = segsDone(a, crackT0[c], crackT1[c], crackCount[c]);
      const from = crackFrom[c];
      for (let j = marks.crackSegs[c]; j < done; j++) {
        fresh = true;
        const p = (from + j) * 2;
        ctx.moveTo(crackXY[p] + dx, crackXY[p + 1] + dy);
        ctx.lineTo(crackXY[p + 2] + dx, crackXY[p + 3] + dy);
      }
      if (pass === 1) marks.crackSegs[c] = Math.max(marks.crackSegs[c], done);
    }
    if (!fresh) break;
    ctx.strokeStyle = pass === 0 ? CRACK_DARK : CRACK_CATCH;
    ctx.lineWidth = pass === 0 ? 2.6 : 1;
    ctx.stroke();
  }

  // ---- open breaches: a ragged black bite, smouldering deep inside, its broken lip catching light ----
  fresh = false;
  ctx.beginPath();
  for (let i = 0; i < N; i++) {
    if (a < SITES[i].at || marks.holes[i]) continue;
    fresh = true;
    polygon(ctx, holeXY, i * HOLE_V * 2, HOLE_V);
  }
  if (fresh) {
    ctx.fillStyle = HOLE_FILL;
    ctx.fill();
    ctx.strokeStyle = HOLE_EDGE;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (ember) {
      ctx.beginPath();
      for (let i = 0; i < N; i++) if (a >= SITES[i].at && !marks.holes[i]) polygon(ctx, emberXY, i * HOLE_V * 2, HOLE_V);
      ctx.fillStyle = ember;
      ctx.globalAlpha = 0.5;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < N; i++) if (a >= SITES[i].at) marks.holes[i] = 1;
  }

  // ---- the pit rim: a chipped bite out of each pit-facing face and cracks running back into the slab ----
  const pit = pitOf(hazards);
  if (pit && a > RIM_START) {
    const ry = pit.y;
    if (!marks.rimChipped) {
      marks.rimChipped = true;
      ctx.beginPath();
      for (let side = 0; side < 2; side++) {
        const dir = side === 0 ? 1 : -1;
        const rx = side === 0 ? pit.x : pit.x + pit.width;
        ctx.moveTo(rx, ry + RIM_NOTCH[1]);
        for (let v = 1; v < RIM_NOTCH.length / 2; v++) ctx.lineTo(rx + dir * RIM_NOTCH[v * 2], ry + RIM_NOTCH[v * 2 + 1]);
        ctx.closePath();
      }
      ctx.fillStyle = HOLE_FILL;
      ctx.fill();
      ctx.strokeStyle = HOLE_EDGE;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    fresh = false;
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      const ox = pass === 0 ? 0 : 0.8;
      const oy = pass === 0 ? 0 : 1.3;
      for (let side = 0; side < 2; side++) {
        const dir = side === 0 ? 1 : -1;
        const rx = side === 0 ? pit.x : pit.x + pit.width;
        for (let l = 0; l < RIM_CRACK.length; l++) {
          const line = RIM_CRACK[l];
          const n = line.length / 2;
          const slot = side * RIM_CRACK.length + l;
          const start = RIM_START + l * 0.18;
          const done = segsDone(a, start, start + 0.9, n);
          for (let j = marks.rimSegs[slot]; j < done; j++) {
            fresh = true;
            ctx.moveTo(rx + dir * (line[j * 2] + ox), ry + line[j * 2 + 1] + oy);
            ctx.lineTo(rx + dir * (line[j * 2 + 2] + ox), ry + line[j * 2 + 3] + oy);
          }
          if (pass === 1) marks.rimSegs[slot] = Math.max(marks.rimSegs[slot], done);
        }
      }
      if (!fresh) break;
      ctx.strokeStyle = pass === 0 ? CRACK_DARK : CRACK_CATCH;
      ctx.lineWidth = pass === 0 ? 2.4 : 1;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Per-frame stone motion on the outer masonry (inside the shake translate, unclipped): a slab about
 * to give cracks open around its outline and shudders for the last ~0.35s before it breaks away.
 */
export function drawCollapseStone(ctx: CanvasRenderingContext2D, fx: ArenaFX, t: number, alpha: number): void {
  const a = collapseClock(fx, alpha);
  if (a < COLLAPSE_QUAKE_AT - 0.4 || a > SITES[N - 1].at) return;
  let any = false;
  ctx.beginPath();
  for (let i = 0; i < N; i++) {
    const pre = SITES[i].at - a;
    if (pre <= 0 || pre > 0.35) continue;
    any = true;
    const sh = Math.sin(t * 90 + i) * 1.2 * (1 - pre / 0.35);
    const o = i * HOLE_V * 2;
    ctx.moveTo(holeXY[o] + sh, holeXY[o + 1]);
    for (let v = 1; v < HOLE_V; v++) ctx.lineTo(holeXY[o + v * 2] + sh, holeXY[o + v * 2 + 1]);
  }
  if (!any) return;
  ctx.save();
  ctx.lineJoin = "bevel";
  ctx.strokeStyle = CRACK_DARK;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Rotated slab outline (no allocation). */
function slabPath(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, rot: number, scale: number, off: number): void {
  const c = Math.cos(rot) * scale;
  const s = Math.sin(rot) * scale;
  const o = i * HOLE_V * 2;
  ctx.moveTo(x + slabXY[o] * c - slabXY[o + 1] * s + off, y + slabXY[o] * s + slabXY[o + 1] * c + off);
  for (let v = 1; v < HOLE_V; v++) {
    const px = slabXY[o + v * 2];
    const py = slabXY[o + v * 2 + 1];
    ctx.lineTo(x + px * c - py * s + off, y + px * s + py * c + off);
  }
  ctx.closePath();
}

/** Small irregular stone (4-5 sides) around (x, y). */
function stonePath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, seed: number): void {
  const sides = seed > 0.5 ? 5 : 4;
  const step = TAU / sides;
  ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
  for (let k = 1; k < sides; k++) {
    const a = rot + step * (k + (hash01(k, (seed * 997) | 0) - 0.5) * 0.4);
    const rr = r * (0.6 + hash01(k + 3, (seed * 613) | 0) * 0.45);
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

/** Face-centre world position of a site (where its dust bursts). */
const siteFX = new Float32Array(N);
const siteFY = new Float32Array(N);
{
  const tmp = new Float32Array(2);
  for (let i = 0; i < N; i++) {
    faceToWorld(SITES[i], 0, 2, tmp, 0);
    siteFX[i] = tmp[0];
    siteFY[i] = tmp[1];
  }
}

/** Loose stone k of site i for its cycle n: start x along the face, size, sideways speed. */
function rubbleOf(i: number, n: number, out: Float32Array): void {
  const s = SITES[i];
  const h1 = hash01(i * 131 + n, 17);
  const h2 = hash01(i * 131 + n, 19);
  const u = (h1 - 0.5) * s.w * 0.7;
  if (s.kind === 0) {
    out[0] = s.c + u;
    out[1] = ARENA_INNER.top + 2;
    out[3] = (h2 - 0.5) * 40;
  } else {
    out[0] = s.kind === 1 ? ARENA_INNER.left + 3 : ARENA_INNER.right - 3;
    out[1] = s.c + u;
    out[3] = (s.kind === 1 ? 1 : -1) * (30 + h2 * 60);
  }
  out[2] = 5 + hash01(i * 131 + n, 23) * 6.5;
}

const scratch = new Float32Array(4);

/** Fragments that break off each slab as it tears free (thrown wider, landing beside it). */
const FRAGS = 3;
const fragX = new Float32Array(N * FRAGS);
const fragY = new Float32Array(N * FRAGS);
const fragVX = new Float32Array(N * FRAGS);
const fragVY = new Float32Array(N * FRAGS);
const fragR = new Float32Array(N * FRAGS);
const fragFall = new Float32Array(N * FRAGS);
for (let i = 0; i < N; i++) {
  const s = SITES[i];
  for (let f = 0; f < FRAGS; f++) {
    const k = i * FRAGS + f;
    const h1 = hash01(k, 83);
    const h2 = hash01(k, 89);
    const spread = (f - 1) * 0.5 + (h1 - 0.5) * 0.4;
    fragR[k] = 4.5 + hash01(k, 97) * 5;
    if (s.kind === 0) {
      fragX[k] = s.c + spread * s.w * 0.6;
      fragY[k] = ARENA_INNER.top + 4;
      fragVX[k] = spread * 150;
      fragVY[k] = 20 + h2 * 90;
    } else {
      const out = s.kind === 1 ? 1 : -1;
      fragX[k] = s.kind === 1 ? ARENA_INNER.left + 2 : ARENA_INNER.right - 2;
      fragY[k] = s.c + spread * s.w * 0.6;
      fragVX[k] = out * (110 + h2 * 150);
      fragVY[k] = -90 + spread * 140;
    }
    fragFall[k] = fallTime(fragY[k], fragVY[k], s.land - fragR[k], GRAVITY);
  }
}

/**
 * Falling masonry, pouring grit, dust and the crumbling pit rim (drawn behind the entities, after
 * the platforms, inside the shake translate). Bounded: 10 slabs, ~10 loose stones, 4 grit streams,
 * 14 pebbles, ~24 dust puffs at most.
 */
export function drawCollapseFalls(ctx: CanvasRenderingContext2D, fx: ArenaFX, hazards: readonly Rectangle[], t: number, alpha: number): void {
  const a = collapseClock(fx, alpha);
  if (a < COLLAPSE_QUAKE_AT - 0.05) return;
  ctx.save();

  // ---- the quake: a sheet of dust shaken loose from the whole vault, settling as it sinks ----
  const q = a - COLLAPSE_QUAKE_AT;
  if (q >= 0 && q < 1.4) {
    const strength = 0.2 * (1 - q / 1.4) * Math.min(1, q / 0.1);
    const bandH = 14 + q * 22;
    ctx.fillStyle = SHEET_FILL;
    for (let b = 0; b < SHEET_BANDS; b++) {
      ctx.globalAlpha = strength * (1 - b / SHEET_BANDS);
      ctx.fillRect(ARENA_INNER.left, ARENA_INNER.top + b * bandH, ARENA_INNER.right - ARENA_INNER.left, bandH);
    }
  }

  // ---- grit pouring from every open vault breach (a thin veil and falling grains) ----
  const veil = verticalRamp(VEIL_TOP, VEIL_END);
  ctx.fillStyle = GRIT;
  for (let i = 0; i < N; i++) {
    const s = SITES[i];
    if (s.kind !== 0 || a < s.at) continue;
    const since = a - s.at;
    const flow = Math.max(0.42, 1 - since / 6) * Math.min(1, since / 0.15);
    const len = Math.min(s.land - ARENA_INNER.top - 4, 60 + since * 420);
    ctx.globalAlpha = 0.68 * flow;
    ctx.drawImage(veil, s.c - 8, ARENA_INNER.top, 16, len);
    ctx.drawImage(veil, s.c - 2, ARENA_INNER.top, 4, len * 0.8);
    for (let g = 0; g < GRAINS; g++) {
      const ph = (since / GRAIN_PERIOD + g / GRAINS) % 1;
      const tau = ph * GRAIN_PERIOD;
      if (tau > since) continue;
      const y = ARENA_INNER.top + 1 + 0.5 * GRIT_GRAVITY * tau * tau;
      if (y > s.land - 2) continue;
      const x = s.c + (hash01(i * 17 + g, 5) - 0.5) * s.w * 0.36 + Math.sin(t * 3 + g) * 1.5;
      ctx.globalAlpha = 0.9 * flow * (1 - ph * 0.55);
      ctx.fillRect(x, y, 2, 3.6);
    }
  }

  // ---- dust bursting where each slab tore free, and where it (and its loose stones) landed ----
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < N; i++) {
    const s = SITES[i];
    const age = a - s.at;
    if (age < 0) continue;
    if (age < 1.1) {
      const k = age / 1.1;
      const size = 50 + 100 * (1 - Math.pow(1 - k, 2));
      const drift = s.kind === 0 ? 10 + 24 * k : 0;
      const push = s.kind === 1 ? 12 + 26 * k : s.kind === 2 ? -12 - 26 * k : 0;
      puff(ctx, siteFX[i] + push, siteFY[i] + drift, size, 0.62 * Math.pow(1 - k, 1.3));
    }
    const land = age - slabFall[i];
    if (land >= 0 && land < 0.8) {
      const k = land / 0.8;
      const w = 60 + 90 * (1 - Math.pow(1 - k, 2));
      puff(ctx, slabLandX[i], s.land - w * 0.22, w, 0.55 * Math.pow(1 - k, 1.3));
    }
  }

  // ---- fragments thrown off each slab as it tears free, then loose stones still dropping out of
  //      the open breaches (one at a time per breach) ----
  ctx.globalAlpha = 1;
  let anyStone = false;
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    for (let k = 0; k < N * FRAGS; k++) {
      const tau = a - SITES[(k / FRAGS) | 0].at;
      if (tau < 0 || tau > fragFall[k]) continue;
      anyStone = true;
      const r = fragR[k];
      const x = fragX[k] + fragVX[k] * tau;
      const y = fragY[k] + fragVY[k] * tau + 0.5 * GRAVITY * tau * tau;
      const rot = hash01(k, 3) * TAU + tau * 8;
      if (pass === 2) {
        ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
        ctx.lineTo(x + Math.cos(rot + 1.7) * r * 0.8, y + Math.sin(rot + 1.7) * r * 0.8);
      } else {
        const off = pass === 0 ? 1.4 : 0;
        stonePath(ctx, x + off, y + off, r, rot, hash01(k, 7));
      }
    }
    for (let i = 0; i < N; i++) {
      const s = SITES[i];
      const since = a - s.at - RUBBLE_DELAY;
      if (since < 0) continue;
      const period = 1.15 + hash01(i, 41) * 0.6;
      const n = Math.floor(since / period);
      const tau = since - n * period;
      rubbleOf(i, n, scratch);
      const x0 = scratch[0];
      const y0 = scratch[1];
      const r = scratch[2];
      const vx = scratch[3];
      const tl = fallTime(y0, 0, s.land - r, GRAVITY);
      if (tau > tl) {
        // landing puff (small)
        if (pass === 0 && tau - tl < 0.45) {
          const k = (tau - tl) / 0.45;
          puff(ctx, x0 + vx * tl, s.land - 10, 30 + 30 * k, 0.4 * (1 - k));
          ctx.globalAlpha = 1;
        }
        continue;
      }
      anyStone = true;
      const x = x0 + vx * tau;
      const y = y0 + 0.5 * GRAVITY * tau * tau;
      const rot = hash01(i, n + 3) * TAU + tau * 7;
      const off = pass === 0 ? 1.4 : 0;
      if (pass === 2) {
        ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
        ctx.lineTo(x + Math.cos(rot + 1.7) * r * 0.8, y + Math.sin(rot + 1.7) * r * 0.8);
      } else stonePath(ctx, x + off, y + off, r, rot, hash01(i, n));
    }
    if (!anyStone) break;
    if (pass === 2) {
      ctx.strokeStyle = STONE_EDGE;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.fillStyle = pass === 0 ? STONE_SHADE : STONE_BODY;
      ctx.fill();
    }
  }

  // ---- the slabs themselves, tumbling away from the wall / out of the vault ----
  let anySlab = false;
  for (let pass = 0; pass < 3; pass++) {
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const tau = a - SITES[i].at;
      if (tau < 0 || tau > slabFall[i]) continue;
      anySlab = true;
      const x = slabCX[i] + slabVX[i] * tau;
      const y = slabCY[i] + slabVY[i] * tau + 0.5 * GRAVITY * tau * tau;
      const rot = slabSpin[i] * tau;
      // the slab breaks up a little as it falls (shrinks into the dust)
      const scale = 1 - 0.18 * (tau / slabFall[i]);
      slabPath(ctx, i, x, y, rot, scale, pass === 0 ? 2 : 0);
    }
    if (!anySlab) break;
    if (pass === 2) {
      ctx.strokeStyle = STONE_EDGE;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else {
      ctx.fillStyle = pass === 0 ? STONE_SHADE : STONE_BODY;
      ctx.fill();
    }
  }

  // ---- the pit rim crumbling: pebbles teeter on the edge, then tumble onto the spikes ----
  const pit = pitOf(hazards);
  if (pit && a > RIM_START) {
    const since = a - RIM_START;
    const ry = pit.y;
    const floorY = Math.min(pit.y + pit.height, pit.y + 40) - 4;
    for (let pass = 0; pass < 3; pass++) {
      ctx.beginPath();
      for (let side = 0; side < 2; side++) {
        const dir = side === 0 ? 1 : -1;
        const rx = side === 0 ? pit.x : pit.x + pit.width;
        for (let j = 0; j < PEBBLES; j++) {
          const p = pebPeriod[j];
          const ph = (since / p + pebOff[j] + side * 0.37) % 1;
          const tau = ph * p;
          if (tau > since) continue;
          const r = pebSize[j];
          let x = rx - dir * pebIn[j];
          let y = ry - r * 0.7;
          let rot = hash01(j, side) * TAU;
          if (tau < PEB_TEETER) {
            x += Math.sin(t * 70 + j) * 0.9;
          } else if (tau < PEB_TEETER + PEB_ROLL) {
            const f = (tau - PEB_TEETER) / PEB_ROLL;
            x += dir * (pebIn[j] + 3) * f;
            rot += f * 2.2;
          } else {
            const f = tau - PEB_TEETER - PEB_ROLL;
            x = rx + dir * (3 + pebVX[j] * f);
            y += 0.5 * GRAVITY * f * f;
            rot += 2.2 + f * 9;
            if (y > floorY) {
              if (pass === 0) {
                // a puff of grit where it hits the spikes
                const k = Math.min(1, (y - floorY) / 60);
                puff(ctx, x, floorY - 6, 36, 0.3 * (1 - k));
                ctx.globalAlpha = 1;
              }
              continue;
            }
          }
          if (pass === 2) {
            ctx.moveTo(x + Math.cos(rot) * r, y + Math.sin(rot) * r);
            ctx.lineTo(x + Math.cos(rot + 1.7) * r * 0.8, y + Math.sin(rot + 1.7) * r * 0.8);
          } else stonePath(ctx, x + (pass === 0 ? 1.2 : 0), y + (pass === 0 ? 1.2 : 0), r, rot, hash01(j, 5 + side));
        }
      }
      if (pass === 2) {
        ctx.strokeStyle = STONE_EDGE;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = pass === 0 ? STONE_SHADE : STONE_BODY;
        ctx.fill();
      }
    }
    // a low haze of grit hanging over each crumbling rim
    const haze = 0.2 * Math.min(1, since / 0.4);
    puff(ctx, pit.x, ry - 10, 56, haze);
    puff(ctx, pit.x + pit.width, ry - 10, 56, haze);
  }
  ctx.restore();
}
