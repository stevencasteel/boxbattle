/**
 * Draws the simulation-clocked arena spectacle held in ArenaFX.
 *
 * World-space passes (under the shake translate, clipped to the arena by the caller):
 *   reactive backdrop (orrery flare on boss hits / phase breaks), the dark edge pulse (phase-break
 *   inhale, P3 heartbeat), ghost footholds while the arena morphs, the phase-break bloom and stone
 *   debris (behind the entities), shockwave rings, projectile-wipe pops, grinding sparks, a neutral
 *   echo fringe on the arena geometry.
 * Screen-space passes (identity transform): the white flash.
 *
 * Chromatic grammar: the break's light is the new phase's own key light (P1 moonlight, P2 ice,
 * P3 white), never a signal hue; only boss-owned things (the wipe ring's inner edge, wiped bullets)
 * carry red. Glows use pre-baked sprites blitted 1:1 (additive where light overlaps light); wide
 * strokes are source-over because additive path strokes cost ~2.5x in software raster. No
 * shadowBlur, no per-frame gradients, no per-frame allocation.
 */
import { Rectangle } from "@/core/Interfaces";
import { UNITS } from "@/core/Units";
import { ArenaFX, POP_LIFE, SHOCK_DURATION, SHOCK_REACH, shockRadius } from "./ArenaFX";
import { ArenaMood, ARENA_INNER, ARENA_MOODS, hash01, isFrameSolid } from "./ArenaMood";
import { ORBITS, ORRERY } from "./ArenaBackdrop";
import { glowSpriteSized } from "./ArenaSprites";

const S = UNITS.WORLD_SIZE;
const TAU = Math.PI * 2;

const orbitStroke = new Map<ArenaMood, string>();
function orbitColor(mood: ArenaMood): string {
  let c = orbitStroke.get(mood);
  if (!c) {
    const [r, g, b] = mood.orbitGlowRGB;
    c = `rgb(${r}, ${g}, ${b})`;
    orbitStroke.set(mood, c);
  }
  return c;
}

/** P3 heartbeat: a double thump (lub-dub) every ~1.05s, 0..1. */
export function heartbeat(t: number): number {
  const ph = (t % 1.05) / 1.05;
  const lub = Math.exp(-Math.pow((ph - 0.04) / 0.055, 2));
  const dub = 0.65 * Math.exp(-Math.pow((ph - 0.24) / 0.065, 2));
  return Math.min(1, lub + dub);
}

/** Depth of the dark edge band (world px) and the arena interior it frames. */
const EDGE = 168;
const EDGE_STEPS = 12;
const IN_L = ARENA_INNER.left;
const IN_T = ARENA_INNER.top;
const IN_W = ARENA_INNER.right - ARENA_INNER.left;
const IN_H = ARENA_INNER.bottom - ARENA_INNER.top;
const EDGE_FILL = "rgb(0, 1, 6)";
/** Opacity of each concentric ring of the box vignette: ease-out from the wall (k = 0) inward. */
const EDGE_ALPHA = new Float32Array(EDGE_STEPS);
for (let k = 0; k < EDGE_STEPS; k++) EDGE_ALPHA[k] = 0.9 * Math.pow(1 - (k + 0.5) / EDGE_STEPS, 1.7);

/**
 * Cool near-black box vignette built from concentric rings of solid fills (solid rgba fills are an
 * order of magnitude cheaper than image blits in software raster, and rings never overdraw). The
 * corners mitre like a picture frame; the central field is untouched.
 */
function drawEdgeShade(ctx: CanvasRenderingContext2D, alpha: number): void {
  const s = EDGE / EDGE_STEPS;
  ctx.save();
  ctx.fillStyle = EDGE_FILL;
  for (let k = 0; k < EDGE_STEPS; k++) {
    const a = alpha * EDGE_ALPHA[k];
    if (a < 0.01) break;
    const o = k * s;
    ctx.globalAlpha = a;
    ctx.fillRect(IN_L + o, IN_T + o, IN_W - o * 2, s);
    ctx.fillRect(IN_L + o, IN_T + IN_H - o - s, IN_W - o * 2, s);
    ctx.fillRect(IN_L + o, IN_T + o + s, s, IN_H - o * 2 - s * 2);
    ctx.fillRect(IN_L + IN_W - o - s, IN_T + o + s, s, IN_H - o * 2 - s * 2);
  }
  ctx.restore();
}

/** Size of the orrery light swell (baked 1:1). */
const SWELL = 440;
/** Phase-break bloom behind the boss: one sprite per phase key light with a white-hot core, baked 1:1. */
const BLOOM = 420;
const bloomCache = new Map<ArenaMood, HTMLCanvasElement>();
function bloomSprite(mood: ArenaMood): HTMLCanvasElement {
  let c = bloomCache.get(mood);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = BLOOM;
  c.height = BLOOM;
  const ctx = c.getContext("2d")!;
  const [r, g, b] = mood.lightRGB;
  const h = BLOOM / 2;
  const grad = ctx.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.12, "rgba(255,255,255,0.92)");
  grad.addColorStop(0.3, `rgba(${r},${g},${b},0.5)`);
  grad.addColorStop(0.62, `rgba(${r},${g},${b},0.14)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, BLOOM, BLOOM);
  bloomCache.set(mood, c);
  return c;
}

let warmStep = 0;
const WARM_STEPS = 6;

/**
 * Bake the next deferred FX asset (phase-break blooms, orrery swells) so the first phase break
 * never pays for it. Returns true while work remains.
 */
export function prewarmArenaFxStep(): boolean {
  if (warmStep >= WARM_STEPS) return false;
  const step = warmStep++;
  if (step < 3) {
    bloomSprite(ARENA_MOODS[(step + 1) as 1 | 2 | 3]);
    if (step === 0) {
      glowSpriteSized(255, 50, 70, 34);
      glowSpriteSized(255, 244, 246, 60);
    }
  }
  else {
    const [r, g, b] = ARENA_MOODS[(step - 2) as 1 | 2 | 3].orbitGlowRGB;
    glowSpriteSized(r, g, b, SWELL);
  }
  return warmStep < WARM_STEPS;
}

/** Per-mood colour strings for the break FX (built once per mood, never per frame). */
interface BreakPalette {
  light: string;
  lightDim: string;
  debrisBody: string;
  debrisTrail: string;
}
const breakPalettes = new Map<ArenaMood, BreakPalette>();
function breakPalette(mood: ArenaMood): BreakPalette {
  let p = breakPalettes.get(mood);
  if (!p) {
    const [r, g, b] = mood.lightRGB;
    const [h, sat, l] = mood.stoneBase;
    p = {
      light: `rgb(${r}, ${g}, ${b})`,
      lightDim: `rgb(${(r * 0.62) | 0}, ${(g * 0.62) | 0}, ${(b * 0.62) | 0})`,
      debrisBody: `hsl(${h}, ${sat + 4}%, ${Math.min(52, l + 24)}%)`,
      debrisTrail: `rgba(${r}, ${g}, ${b}, 0.32)`,
    };
    breakPalettes.set(mood, p);
  }
  return p;
}

/** Orrery flare (boss hits, phase breaks, P3 heartbeat) behind the platforms. Caller clips to the arena. */
export function drawReactiveBackdrop(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  const beat = mood.heartbeat ? heartbeat(t) : 0;
  const hit = Math.min(1, fx.bossPulse * 0.55 + fx.phasePulse * 0.9);
  const flare = Math.min(1, hit + beat * 0.3);
  if (flare <= 0.02) return;
  ctx.save();
  // Cool light swelling from the orrery: boss hits, phase breaks and (P3) every heartbeat.
  // Baked at final size and blitted 1:1 (a scaled glow costs ~6x more in software raster).
  const swell = hit * 0.22 + beat * 0.09;
  if (swell > 0.008) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, swell);
    const [r, g, b] = mood.orbitGlowRGB;
    ctx.drawImage(glowSpriteSized(r, g, b, SWELL), ORRERY.x - SWELL / 2, ORRERY.y - SWELL / 2);
    ctx.globalCompositeOperation = "source-over";
  }
  // Orbit rings flare outward one after another (source-over strokes: additive path strokes are
  // ~3x slower in software raster and identical on a near-black field).
  ctx.strokeStyle = orbitColor(mood);
  ctx.lineWidth = 2;
  for (let i = 0; i < ORBITS.length; i++) {
    const lag = Math.max(0, Math.min(1, flare * 1.4 - i * 0.12));
    if (lag * 0.2 < 0.015) continue;
    const [rx, ry, rot] = ORBITS[i];
    ctx.globalAlpha = lag * 0.2;
    ctx.beginPath();
    ctx.ellipse(ORRERY.x, ORRERY.y, rx, ry, rot, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// Ambient motes: deterministic from the sim clock (no per-frame state), bounded per phase.
const MOTE_MAX = 54;
const moteSeed = new Float32Array(MOTE_MAX * 4);
for (let i = 0; i < MOTE_MAX; i++) {
  moteSeed[i * 4] = hash01(i, 11);
  moteSeed[i * 4 + 1] = hash01(i, 23);
  moteSeed[i * 4 + 2] = hash01(i, 37);
  moteSeed[i * 4 + 3] = hash01(i, 41);
}
const MOTE_COUNT = [0, 20, 34, 48];
const MOTE_COLOR = ["", "rgb(186, 214, 244)", "rgb(176, 236, 252)", "rgb(238, 242, 252)"];

/**
 * Living air, always neutral: P1 slow cool dust settling, P2 a heavier fall of cold ash, P3 dust
 * lifting through the light shafts (the room is being pulled upward). Additive, drawn behind the
 * stone; caller clips to the arena.
 */
export function drawAmbientMotes(ctx: CanvasRenderingContext2D, mood: ArenaMood, t: number): void {
  const count = MOTE_COUNT[mood.phase];
  const rising = mood.phase === 3;
  const heavy = mood.phase > 1;
  const span = ARENA_INNER.bottom - ARENA_INNER.top;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = MOTE_COLOR[mood.phase];
  for (let i = 0; i < count; i++) {
    const sx = moteSeed[i * 4];
    const sp = moteSeed[i * 4 + 1];
    const ss = moteSeed[i * 4 + 2];
    const sw = moteSeed[i * 4 + 3];
    const speed = rising ? 16 + ss * 30 : heavy ? 22 + ss * 34 : 7 + ss * 12;
    const prog = (sp + (t * speed) / span) % 1;
    const y = rising ? ARENA_INNER.bottom - prog * span : ARENA_INNER.top + prog * span;
    const x = ARENA_INNER.left + 20 + sx * (ARENA_INNER.right - ARENA_INNER.left - 40) + Math.sin(t * (0.6 + sw) + i) * (heavy ? 18 : 10);
    const fade = Math.sin(Math.PI * prog);
    ctx.globalAlpha = (heavy ? 0.36 : 0.22) * fade * (0.5 + 0.5 * sw);
    const size = heavy ? 1.3 + ss * 1.3 : 1.2 + ss;
    ctx.fillRect(x, y, size, heavy ? size * 1.6 : size);
  }
  ctx.restore();
}

/**
 * The break's light source, drawn BEHIND the entities: a white-hot core and a wide bloom in the new
 * phase's key light, centred on the boss. The boss stays a dark silhouette against it (backlit),
 * and the bloom is the flash remnant that still owns the frame a third of a second later.
 */
export function drawPhaseBloom(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood): void {
  // below ~0.1 the wide bloom is invisible on the field but still costs a 540px additive blit
  if (fx.shockAge < 0 || fx.flash <= 0.15) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, fx.flash * 1.9);
  ctx.drawImage(bloomSprite(mood), fx.shockX - BLOOM / 2, fx.shockY - BLOOM / 2);
  ctx.restore();
}

const STREAKS = 24;
const DUST = 120;
const streakLen = new Float32Array(STREAKS);
const streakCos = new Float32Array(STREAKS);
const streakSin = new Float32Array(STREAKS);
for (let i = 0; i < STREAKS; i++) {
  const ang = (i / STREAKS) * TAU + (hash01(i, 5) - 0.5) * 0.08;
  streakCos[i] = Math.cos(ang);
  streakSin[i] = Math.sin(ang);
  streakLen[i] = 0.45 + hash01(i, 9) * 0.55;
}

/**
 * Phase-break wipe ring racing out from the boss (drawn in front of the entities): a thick additive
 * front with a white-hot core and a cool edge in the new phase's key light, speed streaks riding
 * it and a thin boss-red inner edge (attribution only).
 */
export function drawShockwave(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood): void {
  if (fx.shockAge < 0) return;
  const age = fx.shockAge;
  const x = fx.shockX;
  const y = fx.shockY;
  const pal = breakPalette(mood);
  ctx.save();
  // Wide bodies are source-over (identical on the dark field at ~40% of the raster cost of an
  // additive stroke); the white-hot core is additive while young, so it burns over the bloom.
  ctx.globalCompositeOperation = "source-over";
  ctx.lineCap = "round";

  // Leading wipe ring.
  const u1 = Math.min(1, age / SHOCK_DURATION);
  if (u1 < 1) {
    const r = Math.max(2, shockRadius(age, 0, SHOCK_REACH, SHOCK_DURATION));
    const fade = 1 - u1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    // cool edge (wide, in the phase's key light) -> white-hot core
    ctx.strokeStyle = pal.lightDim;
    ctx.globalAlpha = 0.34 * fade;
    ctx.lineWidth = 30 * fade + 6;
    ctx.stroke();
    ctx.strokeStyle = pal.light;
    ctx.globalAlpha = 0.85 * Math.pow(fade, 0.6);
    ctx.lineWidth = 14 * fade + 3;
    ctx.stroke();
    if (age < 0.6) ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = "rgb(255, 255, 255)";
    ctx.globalAlpha = Math.pow(fade, 0.4);
    ctx.lineWidth = 6 * fade + 2;
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    // thin boss-red inner edge trailing the front
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r - 26 - 16 * fade), 0, TAU);
    ctx.strokeStyle = "rgb(255, 46, 76)";
    ctx.globalAlpha = 0.8 * fade;
    ctx.lineWidth = 3;
    ctx.stroke();
    // speed streaks riding the front (outward) and trailing it (inward), while it is still hot
    if (fade > 0.6) {
      ctx.beginPath();
      for (let i = 0; i < STREAKS; i++) {
        const c = streakCos[i];
        const s = streakSin[i];
        const out = 8 + 44 * streakLen[i] * fade;
        const back = 16 + 54 * streakLen[i] * fade;
        ctx.moveTo(x + c * (r - back), y + s * (r - back));
        ctx.lineTo(x + c * (r + out), y + s * (r + out));
      }
      ctx.strokeStyle = "rgb(236, 244, 255)";
      ctx.globalAlpha = 0.55 * fade;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // Trailing echo ring (thinner: a ripple, not a second wall).
  const delay = 0.12;
  const dur2 = 1.25;
  const u2 = (age - delay) / dur2;
  if (u2 > 0 && u2 < 0.55) {
    const r2 = Math.max(2, shockRadius(age, delay, 880, dur2));
    const fade = 1 - u2;
    ctx.beginPath();
    ctx.arc(x, y, r2, 0, TAU);
    ctx.strokeStyle = "rgb(240, 246, 255)";
    ctx.globalAlpha = 0.7 * fade;
    ctx.lineWidth = 3.5 * fade + 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Stone knocked loose by the break: shards hurled out of the boss's burst and chunks falling from
 * the vault, each a small irregular slab with a lit edge and a short motion trail, plus dust where
 * the vault broke. One fill path, one stroke path, one trail path for the whole pool.
 */
export function drawDebris(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood): void {
  if (fx.debrisAlive === 0 && fx.dustCount === 0) return;
  const pal = breakPalette(mood);
  const n = fx.debrisCapacity;
  ctx.save();
  // dust bursting from the vault where stone broke away (1:1 pre-sized puffs, drifting down)
  if (fx.dustCount > 0) {
    const dust = glowSpriteSized(120, 128, 142, DUST);
    for (let i = 0; i < fx.dustCount; i++) {
      const a = fx.dustAge[i];
      if (a < 0 || a > 1.1) continue;
      ctx.globalAlpha = 0.4 * (1 - a / 1.1);
      ctx.drawImage(dust, Math.round(fx.dustX[i] - DUST / 2), Math.round(30 + a * 50 - DUST * 0.3));
    }
  }
  if (fx.debrisAlive > 0 && fx.shockAge >= 0 && fx.shockAge < 0.6) {
    // motion trails while the burst is fresh
    ctx.globalAlpha = 1;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      if (fx.debrisLife[i] <= 0) continue;
      const vx = fx.debrisVX[i];
      const vy = fx.debrisVY[i];
      if (vx * vx + vy * vy < 90000) continue;
      ctx.moveTo(fx.debrisX[i], fx.debrisY[i]);
      ctx.lineTo(fx.debrisX[i] - fx.debrisVX[i] * 0.035, fx.debrisY[i] - fx.debrisVY[i] * 0.035);
    }
    ctx.strokeStyle = pal.debrisTrail;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (fx.debrisAlive > 0) {
    // slab bodies
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const life = fx.debrisLife[i];
      if (life <= 0) continue;
      const size = fx.debrisSize[i] * Math.min(1, life / 0.35);
      shardPath(ctx, fx.debrisX[i], fx.debrisY[i], size, fx.debrisRot[i], fx.debrisShape[i], false);
    }
    ctx.fillStyle = pal.debrisBody;
    ctx.fill();
    // lit edge (the face catching the phase's key light)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const life = fx.debrisLife[i];
      if (life <= 0) continue;
      const size = fx.debrisSize[i] * Math.min(1, life / 0.35);
      shardPath(ctx, fx.debrisX[i], fx.debrisY[i], size, fx.debrisRot[i], fx.debrisShape[i], true);
    }
    ctx.strokeStyle = mood.rimLight;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

/** Irregular 4-5 sided shard (or just its lit leading edge). No allocation. */
function shardPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number, shape: number, edgeOnly: boolean): void {
  const sides = shape > 0.5 ? 5 : 4;
  const step = TAU / sides;
  const ax = x + Math.cos(rot) * size;
  const ay = y + Math.sin(rot) * size;
  if (edgeOnly) {
    const a1 = rot + step * (1 + (shape - 0.5) * 0.4);
    const r1 = size * (0.62 + shape * 0.3);
    ctx.moveTo(ax, ay);
    ctx.lineTo(x + Math.cos(a1) * r1, y + Math.sin(a1) * r1);
    return;
  }
  ctx.moveTo(ax, ay);
  for (let k = 1; k < sides; k++) {
    const jitter = hash01(k, (shape * 997) | 0) - 0.5;
    const a = rot + step * (k + jitter * 0.4);
    const r = size * (0.55 + hash01(k + 3, (shape * 613) | 0) * 0.5);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
}

/**
 * Every wiped bullet freezes as a hot ember when the front passes, cracks (a shivering white glint)
 * for a beat, then bursts: white core flash, an expanding ring, a star glint and red shards. The
 * bursts are staggered around the ring so the wipe reads as a cascade. Glows are per-pop blits;
 * every stroke family is batched into a single path for the whole pool.
 */
export function drawWipePops(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  if (fx.popAge < 0 || fx.popCount === 0) return;
  const age = fx.popAge;
  const n = fx.popCount;
  // pre-sized sprites: 1:1 blits (resampling a 128px sprite per pop costs more than the blend)
  const red = glowSpriteSized(255, 50, 70, 34);
  const white = glowSpriteSized(255, 244, 246, 60);
  let frozen = 0;
  let bursting = 0;
  ctx.save();
  // ---- glows (additive, per-pop alpha) ----
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) {
    const local = age - fx.popDelay[i];
    const x = fx.popX[i];
    const y = fx.popY[i];
    if (local < 0) {
      frozen++;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(red, Math.round(x - 17), Math.round(y - 17));
    } else if (local <= POP_LIFE) {
      bursting++;
      const fade = 1 - local / POP_LIFE;
      ctx.globalAlpha = fade * fade;
      ctx.drawImage(white, Math.round(x - 30), Math.round(y - 30));
    }
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.lineCap = "round";
  if (frozen > 0) {
    // ember cores + crack glints growing (and shivering) as each burst approaches; the glints are
    // axis-aligned, so they are plain rect fills (no path stroking)
    ctx.fillStyle = "rgb(255, 240, 244)";
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local >= 0) continue;
      const crack = Math.max(0, 1 + local / 0.16);
      const x = fx.popX[i] + Math.sin(fx.time * 95 + i * 1.7) * 1.6 * crack;
      const y = fx.popY[i];
      ctx.globalAlpha = 1;
      ctx.fillRect(x - 3, y - 3, 6, 6);
      if (crack <= 0) continue;
      const len = 4 + 14 * crack;
      ctx.globalAlpha = 0.55 + 0.45 * crack;
      ctx.fillRect(x - len, y - 0.8, len * 2, 1.6);
      ctx.fillRect(x - 0.8, y - len, 1.6, len * 2);
    }
  }
  if (bursting > 0) {
    // expanding rings
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = "rgb(255, 240, 244)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local < 0 || local > POP_LIFE * 0.8) continue;
      const k = local / POP_LIFE;
      const r = 6 + 40 * (1 - Math.pow(1 - k, 3));
      ctx.moveTo(fx.popX[i] + r, fx.popY[i]);
      ctx.arc(fx.popX[i], fx.popY[i], r, 0, TAU);
    }
    ctx.stroke();
    // star glints (shrinking; axis-aligned rect fills)
    ctx.fillStyle = "rgb(255, 255, 255)";
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local < 0 || local > POP_LIFE) continue;
      const k = local / POP_LIFE;
      const g = 6 + 46 * (1 - k) * (1 - k);
      const x = fx.popX[i];
      const y = fx.popY[i];
      ctx.globalAlpha = Math.min(1, (1 - k) * 1.4);
      ctx.fillRect(x - g, y - 1, g * 2, 2);
      ctx.fillRect(x - 1, y - g * 0.7, 2, g * 1.4);
    }
    // boss-red shards flung outward from each burst
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = "rgb(255, 64, 92)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local < 0 || local > POP_LIFE * 0.85) continue;
      const k = local / POP_LIFE;
      const r = 6 + 40 * (1 - Math.pow(1 - k, 3));
      const x = fx.popX[i];
      const y = fx.popY[i];
      for (let sh = 0; sh < 3; sh++) {
        const ang = (sh * TAU) / 3 + i * 0.9;
        const c = Math.cos(ang);
        const sn = Math.sin(ang);
        ctx.moveTo(x + c * r * 0.8, y + sn * r * 0.8);
        ctx.lineTo(x + c * (r * 1.45 + 8), y + sn * (r * 1.45 + 8));
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Sparks shed by stone grinding into its new layout (pale and tiny: no signal hue). */
export function drawGrindSparks(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  const n = fx.sparkCapacity;
  let any = false;
  for (let i = 0; i < n; i++) {
    if (fx.sparkLife[i] > 0) {
      any = true;
      break;
    }
  }
  if (!any) return;
  ctx.save();
  ctx.lineCap = "round";
  // two passes: hot orange body, white core (single path each)
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const life = fx.sparkLife[i];
      if (life <= 0) continue;
      const k = life / fx.sparkMax[i];
      const tail = pass === 0 ? 0.035 : 0.018;
      ctx.moveTo(fx.sparkX[i], fx.sparkY[i]);
      ctx.lineTo(fx.sparkX[i] - fx.sparkVX[i] * tail * (0.4 + k), fx.sparkY[i] - fx.sparkVY[i] * tail * (0.4 + k));
    }
    ctx.strokeStyle = pass === 0 ? "rgb(170, 176, 196)" : "rgb(255, 250, 240)";
    ctx.lineWidth = pass === 0 ? 2.6 : 1.2;
    ctx.globalAlpha = pass === 0 ? 0.55 : 1;
    ctx.stroke();
  }
  ctx.restore();
}

/** Echo pulse: the arena's geometry double-images (neutral cool/white) after a phase break. */
export function drawChromaFringe(ctx: CanvasRenderingContext2D, fx: ArenaFX, solids: readonly Rectangle[], oneways: readonly Rectangle[]): void {
  if (fx.chroma <= 0.01) return;
  const c = fx.chroma;
  const d = 3 + 9 * c;
  ctx.save();
  ctx.lineJoin = "miter";
  ctx.lineWidth = 2.5;
  for (let pass = 0; pass < 2; pass++) {
    const dx = pass === 0 ? -d : d;
    const dy = pass === 0 ? d * 0.25 : -d * 0.25;
    ctx.strokeStyle = pass === 0 ? "rgb(96, 104, 138)" : "rgb(220, 228, 248)";
    ctx.globalAlpha = (pass === 0 ? 0.7 : 0.45) * c;
    ctx.beginPath();
    ctx.rect(ARENA_INNER.left + dx, ARENA_INNER.top + dy, ARENA_INNER.right - ARENA_INNER.left, ARENA_INNER.bottom - ARENA_INNER.top);
    for (const r of solids) {
      if (r.width < 2 || r.height < 2 || isFrameSolid(r.x, r.y, r.width, r.height)) continue;
      ctx.rect(r.x + dx, r.y + dy, r.width, r.height);
    }
    for (const r of oneways) {
      if (r.width < 2) continue;
      ctx.rect(r.x + dx, r.y + dy, r.width, r.height);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Screen-space white flash (phase break impact): near-white for the first 3-4 frames, then a veil
 * with a steep (4th-power) falloff that hands the field back its new colour quickly, while the
 * bloom behind the boss carries the remnant.
 */
export function drawFlash(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  const f2 = fx.flash * fx.flash;
  const a = f2 * f2 * 0.94;
  if (a <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = "#f6f9ff";
  ctx.fillRect(0, 0, S, S);
  ctx.restore();
}

/**
 * Dark edge pulse behind the stone (caller clips to the arena): the phase-break "inhale" (the room
 * darkens from the edges in as the crucible shifts) and the P3 heartbeat, which tightens the edges
 * on every lub-dub. Value only: it deepens the field so every entity separates further from it.
 * Skipped entirely between beats; when drawn it is four 1:1 border-band blits.
 */
export function drawVignettePulse(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  const beat = mood.heartbeat ? heartbeat(t) : 0;
  const a = Math.min(1, beat * 0.7 + fx.phasePulse * 0.85);
  if (a <= 0.02) return;
  drawEdgeShade(ctx, a);
}

/**
 * Ghost footholds while the arena morphs: where the new stone will stand, as a faint neutral slab
 * with a lit walkable top edge. Not yellow: a foothold is information, not a threat.
 */
export function drawMorphPreview(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  const n = fx.previewCount;
  if (n === 0 || !fx.morphing) return;
  const k = fx.morphLinear;
  // fades in fast, holds, then hands over to the arriving stone
  const alpha = Math.min(1, k / 0.12) * (1 - Math.max(0, (k - 0.7) / 0.3));
  if (alpha <= 0.01) return;
  const p = fx.previewRects;
  ctx.save();
  ctx.globalAlpha = alpha * 0.1;
  ctx.fillStyle = "rgb(200, 212, 236)";
  for (let i = 0; i < n; i++) ctx.fillRect(p[i * 4], p[i * 4 + 1], p[i * 4 + 2], p[i * 4 + 3]);
  ctx.globalAlpha = alpha * 0.32;
  ctx.strokeStyle = "rgb(200, 212, 236)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.rect(p[i * 4] + 0.5, p[i * 4 + 1] + 0.5, p[i * 4 + 2] - 1, p[i * 4 + 3] - 1);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.85;
  ctx.fillStyle = "rgb(236, 242, 252)";
  for (let i = 0; i < n; i++) ctx.fillRect(p[i * 4], p[i * 4 + 1], p[i * 4 + 2], 2);
  ctx.restore();
}
