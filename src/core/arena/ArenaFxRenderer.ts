/**
 * Draws the simulation-clocked arena spectacle held in ArenaFX.
 *
 * World-space passes (under the shake translate, clipped to the arena by the caller):
 *   reactive backdrop (orrery flare on boss hits / phase breaks, P3 heartbeat), shockwave rings,
 *   projectile-wipe pops, grinding sparks, chromatic fringe on the arena geometry.
 * Screen-space passes (identity transform): white flash and the red vignette pulse.
 * Everything glowing uses additive ("lighter") compositing with pre-baked sprites; no shadowBlur.
 */
import { Rectangle } from "@/core/Interfaces";
import { UNITS } from "@/core/Units";
import { ArenaFX, POP_LIFE, SHOCK_DURATION, SHOCK_REACH, shockRadius } from "./ArenaFX";
import { ArenaMood, ARENA_INNER, hash01, isFrameSolid } from "./ArenaMood";
import { ORBITS, ORRERY } from "./ArenaBackdrop";
import { bakedLayer, glowSprite, glowSpriteSized, vignetteSprite } from "./ArenaSprites";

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

/**
 * P3 heartbeat layer: dark blood bloom behind the orrery, light welling from the floor and a
 * dark-red vignette, baked into one source-over canvas so each beat is a single 1:1 blit.
 */
function heartbeatLayer(): HTMLCanvasElement {
  return bakedLayer("p3-heartbeat", (ctx, size) => {
    ctx.globalAlpha = 0.4;
    ctx.drawImage(glowSprite(150, 12, 28), ORRERY.x - 560, ORRERY.y - 520, 1120, 1040);
    ctx.globalAlpha = 0.28;
    ctx.drawImage(glowSprite(170, 10, 30), 60, 720, 880, 400);
    ctx.globalAlpha = 1;
    ctx.drawImage(vignetteSprite("rgba(96, 0, 16, 0.9)", 0.62), 0, 0, size, size);
  });
}

/** Dark-red vignette for the phase-break blood rush and the P3 pulse (source-over). */
function bloodVignetteLayer(): HTMLCanvasElement {
  return bakedLayer("blood-vignette", (ctx, size) => {
    ctx.drawImage(vignetteSprite("rgba(96, 0, 16, 0.9)", 0.62), 0, 0, size, size);
  });
}

/** Orrery flare (boss hits, phase breaks, P3 heartbeat) behind the platforms. Caller clips to the arena. */
export function drawReactiveBackdrop(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  const beat = mood.heartbeat ? heartbeat(t) : 0;
  const hit = Math.min(1, fx.bossPulse * 0.55 + fx.phasePulse * 0.9);
  const flare = Math.min(1, hit + beat * 0.3);
  if (flare <= 0.02) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (hit > 0.04) {
    ctx.globalAlpha = hit * 0.22;
    const [r, g, b] = mood.orbitGlowRGB;
    ctx.drawImage(glowSpriteSized(r, g, b, 640), ORRERY.x - 320, ORRERY.y - 320);
  }
  ctx.strokeStyle = orbitColor(mood);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < ORBITS.length; i++) {
    // Each orbit flares a beat after the inner one: the pulse travels outward.
    const lag = Math.max(0, Math.min(1, flare * 1.4 - i * 0.12));
    if (lag <= 0) continue;
    const [rx, ry, rot] = ORBITS[i];
    ctx.globalAlpha = lag * 0.38;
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
const MOTE_COUNT = [0, 20, 38, 54];
const MOTE_COLOR = ["", "rgb(190, 210, 235)", "rgb(255, 150, 60)", "rgb(255, 80, 50)"];

/**
 * Living air: P1 slow cool dust settling, P2 embers rising off the molten seams, P3 a denser
 * storm of blood-red embers. Additive, drawn behind the stone; caller clips to the arena.
 */
export function drawAmbientMotes(ctx: CanvasRenderingContext2D, mood: ArenaMood, t: number): void {
  const count = MOTE_COUNT[mood.phase];
  const rising = mood.phase > 1;
  const span = ARENA_INNER.bottom - ARENA_INNER.top;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = MOTE_COLOR[mood.phase];
  for (let i = 0; i < count; i++) {
    const sx = moteSeed[i * 4];
    const sp = moteSeed[i * 4 + 1];
    const ss = moteSeed[i * 4 + 2];
    const sw = moteSeed[i * 4 + 3];
    const speed = rising ? 34 + ss * 70 : 7 + ss * 12;
    const prog = (sp + (t * speed) / span) % 1;
    const y = rising ? ARENA_INNER.bottom - prog * span : ARENA_INNER.top + prog * span;
    const x = ARENA_INNER.left + 20 + sx * (ARENA_INNER.right - ARENA_INNER.left - 40) + Math.sin(t * (0.6 + sw) + i) * (rising ? 22 : 10);
    const fade = Math.sin(Math.PI * prog);
    ctx.globalAlpha = (rising ? 0.55 : 0.22) * fade * (0.5 + 0.5 * sw);
    const size = rising ? 1.5 + ss * 1.5 : 1.2 + ss;
    ctx.fillRect(x, y, size, rising ? size * 3 : size);
  }
  ctx.restore();
}

/** Phase-break wipe ring(s) racing out from the boss. */
export function drawShockwave(ctx: CanvasRenderingContext2D, fx: ArenaFX): void {
  if (fx.shockAge < 0) return;
  const age = fx.shockAge;
  const x = fx.shockX;
  const y = fx.shockY;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // Boss-centred bloom while the flash is hot (baked at final size: blitted 1:1).
  if (fx.flash > 0) {
    ctx.globalAlpha = fx.flash;
    ctx.drawImage(glowSpriteSized(255, 230, 235, 560), x - 280, y - 280);
    ctx.globalAlpha = fx.flash * 0.8;
    ctx.drawImage(glowSpriteSized(255, 40, 70, 1100), x - 550, y - 550);
  }

  // Leading wipe ring.
  const u1 = Math.min(1, age / SHOCK_DURATION);
  if (u1 < 1) {
    const r = shockRadius(age, 0, SHOCK_REACH, SHOCK_DURATION);
    const fade = 1 - u1;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r), 0, TAU);
    ctx.strokeStyle = "rgb(255, 50, 80)";
    ctx.globalAlpha = 0.26 * fade;
    ctx.lineWidth = 90 * fade + 14;
    ctx.stroke();
    ctx.strokeStyle = "rgb(255, 238, 242)";
    ctx.globalAlpha = Math.pow(fade, 0.55);
    ctx.lineWidth = 12 * fade + 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r - 22 - 30 * fade), 0, TAU);
    ctx.strokeStyle = "rgb(255, 60, 90)";
    ctx.globalAlpha = 0.75 * fade;
    ctx.lineWidth = 4;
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
    ctx.strokeStyle = "rgb(255, 210, 220)";
    ctx.globalAlpha = 0.8 * fade;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Trailing echo ring.
  const delay = 0.16;
  const dur2 = 1.75;
  const u2 = (age - delay) / dur2;
  if (u2 > 0 && u2 < 1) {
    const r2 = shockRadius(age, delay, 820, dur2);
    const fade = 1 - u2;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, r2), 0, TAU);
    ctx.strokeStyle = "rgb(255, 70, 100)";
    ctx.globalAlpha = 0.2 * fade;
    ctx.lineWidth = 46 * fade + 8;
    ctx.stroke();
    ctx.strokeStyle = "rgb(255, 225, 230)";
    ctx.globalAlpha = 0.75 * fade;
    ctx.lineWidth = 4 * fade + 1.5;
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

/** Sparks shed by stone grinding into its new layout. */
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
    ctx.strokeStyle = pass === 0 ? "rgb(255, 120, 40)" : "rgb(255, 240, 210)";
    ctx.lineWidth = pass === 0 ? 3 : 1.4;
    ctx.globalAlpha = pass === 0 ? 0.8 : 1;
    ctx.stroke();
  }
  ctx.restore();
}

/** Chromatic pulse: the arena's geometry splits into red/cyan fringes after a phase break. */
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
    ctx.strokeStyle = pass === 0 ? "rgb(255, 30, 60)" : "rgb(20, 200, 255)";
    ctx.globalAlpha = 0.7 * c;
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
 * Blood light behind the stone (caller clips to the arena): the P3 heartbeat (dark bloom + red
 * vignette, low luminance so red projectiles and the boss still out-shine it) and the phase-break
 * blood rush. One 1:1 blit per frame.
 */
export function drawVignettePulse(ctx: CanvasRenderingContext2D, fx: ArenaFX, mood: ArenaMood, t: number): void {
  if (mood.heartbeat) {
    const a = Math.min(1, 0.3 + 0.36 * heartbeat(t) + fx.phasePulse * 0.4);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.drawImage(heartbeatLayer(), 0, 0);
    ctx.restore();
    return;
  }
  const a = Math.min(1, fx.phasePulse * 0.6);
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.drawImage(bloodVignetteLayer(), 0, 0);
  ctx.restore();
}
