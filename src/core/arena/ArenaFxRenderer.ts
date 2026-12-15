/**
 * Draws the simulation-clocked arena spectacle held in ArenaFX.
 *
 * World-space passes (under the shake translate, clipped to the arena by the caller):
 *   reactive orrery (its line art flares and swells on every boss attack commit, boss hit and phase
 *   break), the floor-light stutter on heavy impacts, the dark edge pulse (phase-break inhale, P3
 *   heartbeat), ghost footholds while the arena morphs, the phase-break eclipse corona and plain
 *   stone debris (behind the entities), shockwave rings, projectile-wipe shatters, grinding sparks,
 *   a neutral echo fringe on the arena geometry.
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
import { ArenaMood, ARENA_INNER, ARENA_MOODS, edgeBreath, hash01, isFrameSolid } from "./ArenaMood";
import { archRimPath, NODE_TICK, nodeTickPath, ORBITS, orbitNode, ORRERY } from "./ArenaBackdrop";
import { glowSpriteSized, verticalRamp } from "./ArenaSprites";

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
function drawEdgeShade(ctx: CanvasRenderingContext2D, alpha: number, depth: number = EDGE, fill: string = EDGE_FILL, steps: number = EDGE_STEPS): void {
  const s = depth / steps;
  const stride = EDGE_STEPS / steps;
  ctx.save();
  ctx.fillStyle = fill;
  for (let k = 0; k < steps; k++) {
    const a = alpha * EDGE_ALPHA[Math.min(EDGE_STEPS - 1, (k * stride) | 0)];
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
/**
 * Phase-break bloom behind the boss: an eclipse corona per phase key light, baked 1:1. The core is
 * HOLLOW (the boss's new form stands in a dark disc) and the white-hot light starts just outside
 * the silhouette, so the form reads as a crisp backlit shape instead of dissolving in the flash.
 */
const BLOOM = 420;
/** Radius of the dark core the boss stands in (just outside its silhouette). */
const BLOOM_HOLE = 0.27;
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
  grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
  grad.addColorStop(BLOOM_HOLE, `rgba(${r},${g},${b},0)`);
  grad.addColorStop(BLOOM_HOLE + 0.08, `rgba(${r},${g},${b},0.34)`);
  grad.addColorStop(BLOOM_HOLE + 0.14, "rgba(255,255,255,0.72)");
  grad.addColorStop(BLOOM_HOLE + 0.24, `rgba(${r},${g},${b},0.4)`);
  grad.addColorStop(0.72, `rgba(${r},${g},${b},0.11)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, BLOOM, BLOOM);
  bloomCache.set(mood, c);
  return c;
}
/** Dark backplate under the corona's core: separates the new form from the light by value. */
const BACKPLATE = 240;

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
      glowSpriteSized(0, 0, 0, BACKPLATE);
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
}
const breakPalettes = new Map<ArenaMood, BreakPalette>();
function breakPalette(mood: ArenaMood): BreakPalette {
  let p = breakPalettes.get(mood);
  if (!p) {
    const [r, g, b] = mood.lightRGB;
    p = {
      light: `rgb(${r}, ${g}, ${b})`,
      lightDim: `rgb(${(r * 0.62) | 0}, ${(g * 0.62) | 0}, ${(b * 0.62) | 0})`,
    };
    breakPalettes.set(mood, p);
  }
  return p;
}

/** Debris is plain stone in every phase: neutral grey slabs with a pale lit edge (no phase tint). */
const DEBRIS_BODY = "hsl(214, 6%, 42%)";
const DEBRIS_SHADE = "hsl(216, 7%, 24%)";
const DEBRIS_EDGE = "hsl(210, 10%, 80%)";
const DEBRIS_TRAIL = "rgba(190, 196, 206, 0.3)";

/** Seconds between successive orbits answering a combat beat (inner ring first: a ripple outward). */
const RING_LAG = 0.03;
/** Share of a beat every orbit takes instantly; the ripple carries the rest outward ring by ring. */
const RING_BASE = 0.62;
/** How far (world px) the orrery line art swells on a full-strength beat. */
const ORBIT_GROW = 3.5;
/** Peak opacity of a flaring orbit / node tick / graduation tick (from a ~0.06 baked baseline). */
const RING_PEAK = 0.34;
const NODE_PEAK = 0.5;
const GRAD_PEAK = 0.3;
/** Node marker (hollow tick) position and unit normal on each orbit (matches the baked backdrop). */
const nodeX = new Float32Array(ORBITS.length);
const nodeY = new Float32Array(ORBITS.length);
const nodeNX = new Float32Array(ORBITS.length);
const nodeNY = new Float32Array(ORBITS.length);
/** Ripple order of each orbit (by size): inner rings answer a beat first. */
const ringOrder = new Uint8Array(ORBITS.length);
{
  const node = new Float32Array(4);
  for (let i = 0; i < ORBITS.length; i++) {
    const [rx, ry] = ORBITS[i];
    orbitNode(i, 0, node);
    nodeX[i] = node[0];
    nodeY[i] = node[1];
    nodeNX[i] = node[2];
    nodeNY[i] = node[3];
    let order = 0;
    for (let k = 0; k < ORBITS.length; k++) if (ORBITS[k][0] + ORBITS[k][1] < rx + ry) order++;
    ringOrder[i] = order;
  }
}
const TICKS = 72;
const tickCos = new Float32Array(TICKS);
const tickSin = new Float32Array(TICKS);
for (let i = 0; i < TICKS; i++) {
  tickCos[i] = Math.cos((i / TICKS) * TAU);
  tickSin[i] = Math.sin((i / TICKS) * TAU);
}

/**
 * The arena answers the fight (caller clips to the arena; drawn behind the stone). The orrery rests
 * as a whisper of grey line art; it wakes only as a REACTION:
 *  - every boss attack commit and every boss hit, its rings flare and swell ~3px, ring by ring from
 *    the centre outward (a ripple), its hollow node ticks and graduation ticks catch the light and
 *    the near arches' rims brighten; the flare is brief (a ~0.34s ebb) and stays neutral grey;
 *  - phase breaks drive the same art plus a soft neutral swell at the centre; the P3 heartbeat only
 *    nudges it (the finale is dark).
 * Value only, never red and never the minion cyan. Source-over strokes: additive path strokes are
 * ~3x slower in software raster and look identical on the dark field.
 */
export function drawReactiveBackdrop(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  const beat = mood.heartbeat ? heartbeat(t) * 0.12 : 0;
  const legacy = Math.min(1, fx.bossPulse * 0.3 + fx.phasePulse * 0.62);
  const react = fx.reactLevel(0);
  const flare = Math.min(1, Math.max(react, legacy) + beat);
  // the outermost ring answers last: keep drawing while it is still lit
  const tail = fx.reactLevel(RING_LAG * (ORBITS.length - 1));
  if (flare <= 0.03 && tail <= 0.03) return;
  ctx.save();
  // Neutral light swelling from the orrery (baked at final size, blitted 1:1): phase breaks only.
  // Commits and hits are carried by the line art alone (cheaper, crisper, and it keeps the field dark).
  const swell = legacy * 0.16;
  if (swell > 0.008) {
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, swell);
    const [r, g, b] = mood.orbitGlowRGB;
    ctx.drawImage(glowSpriteSized(r, g, b, SWELL), ORRERY.x - SWELL / 2, ORRERY.y - SWELL / 2);
    ctx.globalCompositeOperation = "source-over";
  }
  const col = orbitColor(mood);
  ctx.strokeStyle = col;
  ctx.lineCap = "round";
  // Orbit rings: each answers a beat a little after the one inside it, swelling outward as it flares.
  let nodesLit = 0;
  for (let i = 0; i < ORBITS.length; i++) {
    const [rx, ry, rot] = ORBITS[i];
    const order = ringOrder[i];
    const beatLvl = Math.max(react * RING_BASE, fx.reactLevel(order * RING_LAG));
    const lvl = Math.min(1, Math.max(beatLvl, legacy - order * 0.08) + beat);
    if (lvl < 0.03) continue;
    nodesLit = Math.max(nodesLit, lvl);
    const g = ORBIT_GROW * lvl;
    ctx.beginPath();
    ctx.ellipse(ORRERY.x, ORRERY.y, rx + g, ry + g, rot, 0, TAU);
    // one stroke per orbit (path tessellation, not fill area, dominates the cost of an ellipse)
    ctx.globalAlpha = RING_PEAK * lvl;
    ctx.lineWidth = 1.2 + 0.7 * lvl;
    ctx.stroke();
  }
  // Hollow node ticks ride the swollen orbits (one batched stroke, never a filled disc).
  if (nodesLit > 0.03) {
    ctx.globalAlpha = NODE_PEAK * nodesLit;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const g = ORBIT_GROW * nodesLit;
    for (let i = 0; i < ORBITS.length; i++) {
      nodeTickPath(ctx, nodeX[i] + nodeNX[i] * g, nodeY[i] + nodeNY[i] * g, nodeNX[i], nodeNY[i], NODE_TICK + 2 * nodesLit);
    }
    ctx.stroke();
  }
  // Graduation ticks on the great circle (r 292) flare with it in the ripple.
  const tl = Math.min(1, Math.max(react * RING_BASE, fx.reactLevel(RING_LAG * 3), legacy) + beat);
  if (tl > 0.04) {
    const g = ORBIT_GROW * tl;
    ctx.globalAlpha = GRAD_PEAK * tl;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < TICKS; i++) {
      const r0 = 292 + g;
      const r1 = (i % 6 === 0 ? 308 : 299) + g * 1.4;
      ctx.moveTo(ORRERY.x + tickCos[i] * r0, ORRERY.y + tickSin[i] * r0);
      ctx.lineTo(ORRERY.x + tickCos[i] * r1, ORRERY.y + tickSin[i] * r1);
    }
    ctx.stroke();
  }
  // The near arches' inner rims catch the same light, last (they are the outermost line art).
  const al = Math.min(1, Math.max(react * RING_BASE, tail, legacy) + beat);
  if (al > 0.04) {
    ctx.strokeStyle = mood.rimLight;
    ctx.globalAlpha = Math.min(1, 0.3 * al);
    ctx.lineWidth = 2;
    ctx.beginPath();
    archRimPath(ctx, -1, 2 * al);
    archRimPath(ctx, 1, 2 * al);
    ctx.stroke();
  }
  ctx.restore();
}

/** Floor glow ramp per mood (1x64, stretched): transparent above, the phase's key light at the floor. */
const floorRamps = new Map<ArenaMood, HTMLCanvasElement>();
function floorRamp(mood: ArenaMood): HTMLCanvasElement {
  let c = floorRamps.get(mood);
  if (!c) {
    const [r, g, b] = mood.lightRGB;
    c = verticalRamp(`rgba(${r}, ${g}, ${b}, 0)`, `rgba(${r}, ${g}, ${b}, 0.5)`, `rgba(${r}, ${g}, ${b}, 0.08)`);
    floorRamps.set(mood, c);
  }
  return c;
}
const FLOOR_GLOW_H = 170;

/**
 * Heavy impacts (slams, swipes, lunges, the phase break): the floor light stutters like a struck
 * lamp. A low band of the phase's key light washes up from the floor and the floor's lit lip
 * flashes, gated by a deterministic 30Hz stutter. Value only. Caller clips to the arena.
 */
export function drawFloorFlicker(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood): void {
  const f = fx.impactLevel();
  if (f < 0.02) return;
  ctx.save();
  // source-over: a stretched additive ramp costs ~20x more in software raster, and pale light over
  // the near-black field reads the same
  ctx.globalAlpha = Math.min(1, f * 0.85);
  ctx.drawImage(floorRamp(mood), IN_L, ARENA_INNER.bottom - FLOOR_GLOW_H, IN_W, FLOOR_GLOW_H);
  ctx.globalAlpha = Math.min(1, f * 1.2);
  ctx.fillStyle = mood.rimLight;
  ctx.fillRect(IN_L, ARENA_INNER.bottom - 3, IN_W, 3);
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
 * The break's light source, drawn BEHIND the entities and centred on the boss (it follows the
 * boss): a dark backplate under an eclipse corona in the new phase's key light. The boss's new form
 * stands in the dark core, rim-lit by the corona, so it reads as a crisp silhouette at the very
 * moment the flash remnant still owns the frame.
 */
export function drawPhaseBloom(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, bossX: number, bossY: number): void {
  // below ~0.1 the wide bloom is invisible on the field but still costs a 420px additive blit
  if (fx.shockAge < 0 || fx.flash <= 0.12) return;
  const k = Math.min(1, fx.flash * 1.9);
  ctx.save();
  ctx.globalAlpha = Math.min(0.8, k * 0.95);
  ctx.drawImage(glowSpriteSized(0, 0, 0, BACKPLATE), Math.round(bossX - BACKPLATE / 2), Math.round(bossY - BACKPLATE / 2));
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = k;
  ctx.drawImage(bloomSprite(mood), Math.round(bossX - BLOOM / 2), Math.round(bossY - BLOOM / 2));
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
export function drawDebris(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  if (fx.debrisAlive === 0 && fx.dustCount === 0) return;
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
    ctx.strokeStyle = DEBRIS_TRAIL;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (fx.debrisAlive > 0) {
    // slab bodies: a dark under-shade offset below each shard, then the stone face
    for (let pass = 0; pass < 2; pass++) {
      const off = pass === 0 ? 1.6 : 0;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const life = fx.debrisLife[i];
        if (life <= 0) continue;
        const size = fx.debrisSize[i] * Math.min(1, life / 0.35);
        shardPath(ctx, fx.debrisX[i] + off, fx.debrisY[i] + off, size, fx.debrisRot[i], fx.debrisShape[i], false);
      }
      ctx.fillStyle = pass === 0 ? DEBRIS_SHADE : DEBRIS_BODY;
      ctx.fill();
    }
    // lit edge (the face catching the phase's key light)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const life = fx.debrisLife[i];
      if (life <= 0) continue;
      const size = fx.debrisSize[i] * Math.min(1, life / 0.35);
      shardPath(ctx, fx.debrisX[i], fx.debrisY[i], size, fx.debrisRot[i], fx.debrisShape[i], true);
    }
    ctx.strokeStyle = DEBRIS_EDGE;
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

/** Shards thrown by each wiped bullet, and the spark flecks that fly further. */
const POP_SHARDS = 4;
/** Fraction of a burst's life its shards stay white-hot before cooling to boss red. */
const POP_HOT = 0.2;
const POP_FLECKS = 3;
const SHARD_STEP = TAU / POP_SHARDS;
const FLECK_STEP = TAU / POP_FLECKS;
/** Golden-angle spin per pop so neighbouring bursts never line up into a pattern. */
const POP_SPIN = 2.39996;

/**
 * Projectile wipe, read as the boss's ammunition shattering (never as a lock-on reticle: no rings,
 * no crosshair glints). The front freezes each bullet as a small boss-red ember that shivers while a
 * single jagged white crack grows across it; then it bursts: a brief soft white flash, four
 * shards (white-hot for their first frames, then red) flung outward and sinking, and pale flecks.
 * Staggered around the ring so the wipe reads as a cascade. Glows are per-pop 1:1 blits; every
 * shape family is one batched path for the whole pool.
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
      ctx.globalAlpha = 0.7;
      ctx.drawImage(red, Math.round(x - 17), Math.round(y - 17));
    } else if (local <= POP_LIFE) {
      bursting++;
      const flash = 1 - local / (POP_LIFE * 0.4);
      if (flash > 0) {
        ctx.globalAlpha = flash * flash * 0.85;
        ctx.drawImage(white, Math.round(x - 30), Math.round(y - 30));
      }
    }
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (frozen > 0) {
    // frozen ember: a small red shard (the bullet's own diamond), shivering harder as it cracks
    ctx.fillStyle = "rgb(255, 96, 116)";
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local >= 0) continue;
      const crack = Math.max(0, 1 + local / 0.16);
      const x = fx.popX[i] + Math.sin(fx.time * 95 + i * 1.7) * 1.6 * crack;
      const y = fx.popY[i];
      ctx.moveTo(x, y - 6.5);
      ctx.lineTo(x + 3.6, y);
      ctx.lineTo(x, y + 6.5);
      ctx.lineTo(x - 3.6, y);
      ctx.closePath();
    }
    ctx.fill();
    // one jagged white crack growing across each ember as its burst approaches
    ctx.strokeStyle = "rgb(255, 246, 240)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local >= 0) continue;
      const crack = 1 + local / 0.16;
      if (crack <= 0) continue;
      const x = fx.popX[i] + Math.sin(fx.time * 95 + i * 1.7) * 1.6 * crack;
      const y = fx.popY[i];
      const len = 2 + 7 * crack;
      ctx.moveTo(x - len * 0.6, y - len * 0.75);
      ctx.lineTo(x - 0.8, y - 0.6);
      ctx.lineTo(x + 1.4, y + 1.2);
      ctx.lineTo(x + len * 0.55, y + len * 0.8);
    }
    ctx.stroke();
  }
  if (bursting > 0) {
    // shards: thin slivers flung outward (decelerating, then sinking), shrinking to nothing; white-hot
    // for their first frames, then boss red. Two batched fills (hot, then red).
    for (let pass = 0; pass < 2; pass++) {
      const hot = pass === 0;
      let any = 0;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const local = age - fx.popDelay[i];
        if (local < 0 || local > POP_LIFE) continue;
        const k = local / POP_LIFE;
        if (hot !== k < POP_HOT) continue;
        any++;
        const out = 4 + 40 * (1 - Math.pow(1 - k, 2.5));
        const size = 1.2 + 6.5 * (1 - k);
        const sink = 46 * k * k;
        const x = fx.popX[i];
        const y = fx.popY[i];
        for (let sh = 0; sh < POP_SHARDS; sh++) {
          const ang = i * POP_SPIN + sh * SHARD_STEP + (((i * 7 + sh * 13) % 11) / 11 - 0.5) * 0.7;
          const c = Math.cos(ang);
          const sn = Math.sin(ang);
          const bx = x + c * out;
          const by = y + sn * out + sink;
          ctx.moveTo(bx + c * size * 1.9, by + sn * size * 1.9);
          ctx.lineTo(bx - sn * size * 0.42, by + c * size * 0.42);
          ctx.lineTo(bx + sn * size * 0.42, by - c * size * 0.42);
          ctx.closePath();
        }
      }
      if (any > 0) {
        ctx.fillStyle = hot ? "rgb(255, 238, 232)" : "rgb(255, 64, 92)";
        ctx.fill();
      }
    }
    // pale flecks thrown further than the shards, falling and fading
    ctx.fillStyle = "rgb(236, 240, 248)";
    for (let i = 0; i < n; i++) {
      const local = age - fx.popDelay[i];
      if (local < 0 || local > POP_LIFE) continue;
      const k = local / POP_LIFE;
      const out = 8 + 64 * (1 - Math.pow(1 - k, 2));
      const sink = 90 * k * k;
      ctx.globalAlpha = 1 - k;
      for (let f = 0; f < POP_FLECKS; f++) {
        const ang = i * POP_SPIN + 0.5 + f * FLECK_STEP;
        ctx.fillRect(fx.popX[i] + Math.cos(ang) * out - 1, fx.popY[i] + Math.sin(ang) * out + sink - 1, 2, 2);
      }
    }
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

/** Depth (world px) of the P3 slow edge pulse and of the ember the walls smoulder with. */
const PULSE_DEPTH_MIN = 70;
const PULSE_DEPTH_MAX = 150;
const EMBER_DEPTH = 34;

/**
 * Dark edge pulse behind the stone (caller clips to the arena): the phase-break "inhale" (the room
 * darkens from the edges in as the crucible shifts) and, in P3, a slow breath in which the walls
 * close in (the shade swells inward over ~1.7s and ebbs) under the heartbeat, which tightens the
 * edges on every lub-dub. As the walls close in, the stone right at the edge smoulders with a very
 * dark, low-saturation ember (no red ever reaches the field). Value first: it deepens the field so
 * every entity separates further from it. Solid ring fills only (no blits, no gradients).
 */
export function drawVignettePulse(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  const beat = mood.heartbeat ? heartbeat(t) : 0;
  const inhale = fx.phasePulse * 0.85;
  if ((globalThis as unknown as { __dbgMask?: number }).__dbgMask! & 1) return; // TEMP-PROFILE
  if (mood.edgeEmber) {
    const breath = edgeBreath(t);
    const depth = PULSE_DEPTH_MIN + (PULSE_DEPTH_MAX - PULSE_DEPTH_MIN) * breath;
    drawEdgeShade(ctx, Math.min(1, 0.4 + 0.5 * breath + beat * 0.35 + inhale), depth, EDGE_FILL, 8);
    drawEdgeShade(ctx, 0.16 + 0.3 * breath + beat * 0.1, EMBER_DEPTH, mood.edgeEmber, 4);
    return;
  }
  const a = Math.min(1, beat * 0.7 + inhale);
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
