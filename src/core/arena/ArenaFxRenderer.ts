/**
 * Draws the simulation-clocked arena spectacle held in ArenaFX.
 *
 * World-space passes (under the shake translate, clipped to the arena by the caller):
 *   reactive backdrop (orrery flare on boss hits / phase breaks), the dark edge pulse (phase-break
 *   inhale, P3 heartbeat), ghost footholds while the arena morphs, shockwave rings, projectile-wipe
 *   pops, grinding sparks, a neutral echo fringe on the arena geometry.
 * Screen-space passes (identity transform): the white flash.
 *
 * Chromatic grammar: nothing here tints the FIELD. Arena light is neutral/cool and escalates by
 * value (darker edges, brighter rims); only boss-owned things (the wipe ring's inner edge, wiped
 * bullets) carry red. Everything glowing uses additive ("lighter") compositing with pre-baked
 * sprites; no shadowBlur, no per-frame gradients, no full-canvas blends per frame.
 */
import { Rectangle } from "@/core/Interfaces";
import { UNITS } from "@/core/Units";
import { ArenaFX, POP_LIFE, SHOCK_DURATION, SHOCK_REACH, shockRadius } from "./ArenaFX";
import { ArenaMood, ARENA_INNER, ARENA_MOODS, hash01, isFrameSolid } from "./ArenaMood";
import { ORBITS, ORRERY } from "./ArenaBackdrop";
import { bakedLayer, glowSprite, glowSpriteSized } from "./ArenaSprites";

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
const IN_L = ARENA_INNER.left;
const IN_T = ARENA_INNER.top;
const IN_W = ARENA_INNER.right - ARENA_INNER.left;
const IN_H = ARENA_INNER.bottom - ARENA_INNER.top;

/**
 * Cool near-black box vignette, fully transparent inside the central field, so the per-frame pulse
 * only ever blits the four border bands (1:1, ~45% of the arena) instead of a full-canvas blend.
 */
function edgeShadeLayer(): HTMLCanvasElement {
  return bakedLayer("edge-shade", (ctx) => {
    const band = (x0: number, y0: number, x1: number, y1: number, x: number, y: number, w: number, h: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(0, 1, 6, 0.9)");
      g.addColorStop(0.45, "rgba(0, 1, 6, 0.42)");
      g.addColorStop(1, "rgba(0, 1, 6, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    };
    band(0, IN_T, 0, IN_T + EDGE, IN_L, IN_T, IN_W, EDGE);
    band(0, IN_T + IN_H, 0, IN_T + IN_H - EDGE, IN_L, IN_T + IN_H - EDGE, IN_W, EDGE);
    band(IN_L, 0, IN_L + EDGE, 0, IN_L, IN_T, EDGE, IN_H);
    band(IN_L + IN_W, 0, IN_L + IN_W - EDGE, 0, IN_L + IN_W - EDGE, IN_T, EDGE, IN_H);
  });
}

let warmStep = 0;

/**
 * Bake one deferred FX asset per call during calm frames (edge shade, phase-break bloom, orrery
 * flares) so the first phase break never pays for them. Returns true while work remains.
 */
export function prewarmArenaFx(frame: number): boolean {
  if (warmStep >= 5) return false;
  if (frame < 40 || frame % 4 !== 2) return true;
  const step = warmStep++;
  if (step === 0) edgeShadeLayer();
  else if (step === 1) glowSpriteSized(255, 240, 244, 560);
  else {
    const [r, g, b] = ARENA_MOODS[(step - 1) as 1 | 2 | 3].orbitGlowRGB;
    glowSpriteSized(r, g, b, 520);
  }
  return warmStep < 5;
}

/** Blit only the four border bands of the edge-shade layer (the centre is transparent by design). */
function drawEdgeShade(ctx: CanvasRenderingContext2D, alpha: number): void {
  const layer = edgeShadeLayer();
  const midH = IN_H - EDGE * 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(layer, IN_L, IN_T, IN_W, EDGE, IN_L, IN_T, IN_W, EDGE);
  ctx.drawImage(layer, IN_L, IN_T + IN_H - EDGE, IN_W, EDGE, IN_L, IN_T + IN_H - EDGE, IN_W, EDGE);
  ctx.drawImage(layer, IN_L, IN_T + EDGE, EDGE, midH, IN_L, IN_T + EDGE, EDGE, midH);
  ctx.drawImage(layer, IN_L + IN_W - EDGE, IN_T + EDGE, EDGE, midH, IN_L + IN_W - EDGE, IN_T + EDGE, EDGE, midH);
  ctx.restore();
}

/** Orrery flare (boss hits, phase breaks, P3 heartbeat) behind the platforms. Caller clips to the arena. */
export function drawReactiveBackdrop(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  const beat = mood.heartbeat ? heartbeat(t) : 0;
  const hit = Math.min(1, fx.bossPulse * 0.55 + fx.phasePulse * 0.9);
  const flare = Math.min(1, hit + beat * 0.3);
  if (flare <= 0.02) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Cool light swelling from the orrery: boss hits, phase breaks and (P3) every heartbeat.
  const swell = hit * 0.2 + beat * 0.08;
  if (swell > 0.008) {
    ctx.globalAlpha = Math.min(1, swell);
    const [r, g, b] = mood.orbitGlowRGB;
    ctx.drawImage(glowSpriteSized(r, g, b, 520), ORRERY.x - 260, ORRERY.y - 260);
  }
  ctx.strokeStyle = orbitColor(mood);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < ORBITS.length; i++) {
    // Each orbit flares a beat after the inner one: the pulse travels outward.
    const lag = Math.max(0, Math.min(1, flare * 1.4 - i * 0.12));
    if (lag <= 0) continue;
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
const MOTE_COLOR = ["", "rgb(190, 210, 235)", "rgb(186, 196, 218)", "rgb(206, 214, 234)"];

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
 * Phase-break wipe ring(s) racing out from the boss: a white-hot pressure front with a thin
 * boss-red inner edge (attribution), never a red wash over the field.
 */
export function drawShockwave(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  if (fx.shockAge < 0) return;
  const age = fx.shockAge;
  const x = fx.shockX;
  const y = fx.shockY;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // Boss-centred white bloom while the flash is hot (baked at final size: blitted 1:1).
  if (fx.flash > 0) {
    ctx.globalAlpha = fx.flash;
    ctx.drawImage(glowSpriteSized(255, 240, 244, 560), x - 280, y - 280);
  }

  // Leading wipe ring.
  const u1 = Math.min(1, age / SHOCK_DURATION);
  if (u1 < 1) {
    const r = shockRadius(age, 0, SHOCK_REACH, SHOCK_DURATION);
    const fade = 1 - u1;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r), 0, TAU);
    ctx.strokeStyle = "rgb(196, 206, 230)";
    ctx.globalAlpha = 0.16 * fade;
    ctx.lineWidth = 56 * fade + 10;
    ctx.stroke();
    ctx.strokeStyle = "rgb(255, 255, 255)";
    ctx.globalAlpha = Math.pow(fade, 0.55);
    ctx.lineWidth = 10 * fade + 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r - 14 - 18 * fade), 0, TAU);
    ctx.strokeStyle = "rgb(255, 46, 76)";
    ctx.globalAlpha = 0.7 * fade;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // jagged shards riding the front
    ctx.beginPath();
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * TAU + 0.07;
      const len = (i % 3 === 0 ? 46 : 22) * fade + 6;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      ctx.moveTo(x + c * (r + 4), y + s * (r + 4));
      ctx.lineTo(x + c * (r + 4 + len), y + s * (r + 4 + len));
    }
    ctx.strokeStyle = "rgb(236, 240, 250)";
    ctx.globalAlpha = 0.8 * fade;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Trailing echo ring (pale, thin: a ripple, not a second wall).
  const delay = 0.16;
  const dur2 = 1.2;
  const u2 = (age - delay) / dur2;
  if (u2 > 0 && u2 < 1) {
    const r2 = shockRadius(age, delay, 820, dur2);
    const fade = 1 - u2;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r2), 0, TAU);
    ctx.strokeStyle = "rgb(190, 200, 225)";
    ctx.globalAlpha = 0.12 * fade;
    ctx.lineWidth = 26 * fade + 6;
    ctx.stroke();
    ctx.strokeStyle = "rgb(236, 240, 250)";
    ctx.globalAlpha = 0.4 * fade;
    ctx.lineWidth = 3 * fade + 1.2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Every wiped bullet hangs as a hot ember until the ring reaches it, then pops. */
export function drawWipePops(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  if (fx.popAge < 0 || fx.popCount === 0) return;
  const age = fx.popAge;
  const red = glowSprite(255, 50, 70);
  const white = glowSprite(255, 240, 240);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < fx.popCount; i++) {
    const x = fx.popX[i];
    const y = fx.popY[i];
    const local = age - fx.popDelay[i];
    if (local < 0) {
      // frozen ember, shivering as the ring approaches
      ctx.globalAlpha = 0.85;
      ctx.drawImage(red, x - 14, y - 14, 28, 28);
      ctx.fillStyle = "rgb(255, 230, 235)";
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, TAU);
      ctx.fill();
      continue;
    }
    if (local > POP_LIFE) continue;
    const k = local / POP_LIFE;
    const ease = 1 - Math.pow(1 - k, 3);
    const fade = 1 - k;
    const r = 5 + 30 * ease;
    ctx.globalAlpha = fade * fade;
    ctx.drawImage(white, x - 26, y - 26, 52, 52);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = "rgb(255, 235, 240)";
    ctx.lineWidth = 3.5 * fade + 0.8;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
    // four shards flung diagonally
    ctx.strokeStyle = "rgb(255, 70, 95)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let s = 0; s < 4; s++) {
      const ang = Math.PI / 4 + (s * Math.PI) / 2 + i;
      const c = Math.cos(ang);
      const sn = Math.sin(ang);
      ctx.moveTo(x + c * r * 0.7, y + sn * r * 0.7);
      ctx.lineTo(x + c * (r * 1.35 + 6), y + sn * (r * 1.35 + 6));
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
  ctx.globalCompositeOperation = "lighter";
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
  ctx.globalCompositeOperation = "lighter";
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

/** Screen-space white flash (phase break impact). */
export function drawFlash(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  if (fx.flash <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.pow(fx.flash, 1.7) * 0.92;
  ctx.fillStyle = "#ffffff";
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
