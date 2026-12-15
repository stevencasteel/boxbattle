import { World } from "@/core/World";
import { TrigLUT } from "@/core/TrigLUT";
import { ColorBank } from "./ColorBank";
import { glowSprite } from "./FxSprites";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";
import type { Player } from "@/entities/Player";

/**
 * Death cinematic (boss and player).
 *
 * Everything here is a pure function of the cinematic clock, so a frozen QA frame, hit-stop or a
 * paused game always renders the same picture and nothing is allocated per frame.
 *
 * Boss timeline (seconds since the killing blow; the blow itself is held by a 150ms hit-stop):
 *   0.00  killing blow at the corpse: a short white kick, explosion #1, first cracks. The dying shell
 *         immediately RISES and drifts to the arena centre (DEATH_CENTRE), arriving at 0.25s, so the
 *         rays and rings have the whole room instead of clipping into a floor corner
 *   0.13  explosion #2 (mid-flight)
 *   0.25  CORE BREACH (explosion #3) at the centre: the peak. A full-arena white flash held for exactly
 *         2 frames, then it is GONE: by 0.30s the field is dark (the arena dims to near-black) and only
 *         additive light remains: rays, the breach ring, the core bloom and white-hot facets
 *   0.25-1.40  the dying form presides at the centre: trembling, strobing white/red, cracks spreading,
 *              8 additive light rays slowly rotating out to ~640px
 *   1.40  final shatter: full-screen flash, 600px shockwave, the body bursts into shards
 *   1.40-4.0  afterglow and settling debris (RECORD_WIN at 2.0s, VICTORY at 7.2s stay in BattleDirector)
 * The living player is re-drawn crisp on top of the whole cinematic (never dimmed or washed out).
 */

// Arena interior (walls/ceiling are 40px, floor top at 920).
const ARENA_L = 40;
const ARENA_T = 40;
const ARENA_R = 960;
const ARENA_B = 920;
const FLOOR_Y = 918;

const T_SHATTER = 1.4;
/** Where the dying boss presides: the arena centre, clear of every wall, the floor and the pit. */
export const DEATH_CENTRE_X = 500;
export const DEATH_CENTRE_Y = 430;
/** Seconds for the shell to rise from the corpse to DEATH_CENTRE (lands exactly on the core breach). */
export const DEATH_RISE = 0.25;
const EXPLOSION_TIMES: ReadonlyArray<number> = [0.0, 0.13, 0.25];
/** Explosion centres in body units (x * width, y * height from the body centre). */
const EXPLOSION_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.0],
  [-0.24, -0.26],
  [0.26, 0.18],
];
/** Full-arena flash strength of explosions #1/#2 and how fast each dies (the peak is peakFlash). */
const EXPLOSION_FLASH: ReadonlyArray<number> = [0.5, 0.18, 0];
const EXPLOSION_FLASH_LIFE = 0.1;
/** The core breach: 2 frames of solid white, then a hard drop (PEAK_TAIL -> 0 over PEAK_FADE). */
const T_PEAK = 0.25;
const PEAK_HOLD = 2 / 60;
const PEAK_TAIL = 0.35;
const PEAK_FADE = 0.03;
/** Per explosion: shock-front reach and life. The kill and mid-flight pops stay small; the breach fills the room. */
const RING_MAX: ReadonlyArray<number> = [170, 210, 450];
const RING_LIFE: ReadonlyArray<number> = [0.24, 0.32, 0.65];
/** Field dim during the cinematic: near-black, so additive light is the only thing that reads. */
const DIM_MAX = 0.6;

const RAY_COUNT = 8;
const RAY_LENGTH = 640;
const RAY_SPIN = 0.22;

const SHARD_COUNT = 132;
const CRACK_COUNT = 10;

type Pt = { readonly x: number; readonly y: number };
/** The player's death uses its square; the boss uses the live monolith outline (feet at y = 0.5). */
const SQUARE_OUTLINE: ReadonlyArray<Pt> = [
  { x: -0.5, y: -0.5 }, { x: 0.5, y: -0.5 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.5 },
];

// ---------------------------------------------------------------------------
// Deterministic seeded tables (built once).
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Shard {
  birth: number;
  /** Explosion group (0-2 staggered explosions, 3 = final shatter): picks the launch anchor. */
  group: number;
  ox: number; // spawn offset in body units
  oy: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  rot: number;
  tone: 0 | 1 | 2; // 0 white-hot, 1 bright, 2 dark
  /** Facet aspect (length / width) of the crystal kite. */
  stretch: number;
}

interface Crack {
  birth: number;
  angle: number;
  length: number; // body units
  kink1: number;
  kink2: number;
}

const rng = mulberry32(0xb055);
const SHARDS: Shard[] = [];
for (let i = 0; i < SHARD_COUNT; i++) {
  // 26 / 24 / 32 per explosion (the core breach throws the most), the rest in the final shatter.
  const group = i < 26 ? 0 : i < 50 ? 1 : i < 82 ? 2 : 3;
  const birth = group < 3 ? EXPLOSION_TIMES[group] : T_SHATTER;
  const off: readonly [number, number] = group < 3 ? EXPLOSION_OFFSETS[group] : [0, 0];
  const a = rng() * Math.PI * 2;
  const big = group === 3;
  const breach = group === 2;
  const speed = (big ? 380 : breach ? 620 : 420) + rng() * (big ? 820 : breach ? 900 : 700);
  SHARDS.push({
    birth,
    group,
    ox: off[0] + (rng() - 0.5) * (big ? 0.7 : 0.3),
    oy: off[1] + (rng() - 0.5) * (big ? 0.9 : 0.3),
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed - (big ? 260 : 200),
    size: (big ? 8 : 8) + rng() * (big ? 14 : 12),
    spin: (rng() * 2 - 1) * 9,
    rot: rng() * Math.PI * 2,
    tone: (i % 5 === 0 ? 0 : i % 3 === 0 ? 2 : 1) as 0 | 1 | 2,
    stretch: 1.6 + rng() * 1.2,
  });
}

const CRACK_BIRTHS = [0.0, 0.0, 0.04, 0.12, 0.12, 0.22, 0.36, 0.6, 0.85, 1.1];
const CRACKS: Crack[] = [];
for (let i = 0; i < CRACK_COUNT; i++) {
  CRACKS.push({
    birth: CRACK_BIRTHS[i],
    angle: (i / CRACK_COUNT) * Math.PI * 2 + (rng() - 0.5) * 0.5,
    length: 0.36 + rng() * 0.22,
    kink1: (rng() - 0.5) * 0.5,
    kink2: (rng() - 0.5) * 0.6,
  });
}
const RAY_ANGLES: number[] = [];
const RAY_WIDTHS: number[] = [];
for (let i = 0; i < RAY_COUNT; i++) {
  RAY_ANGLES.push((i / RAY_COUNT) * Math.PI * 2 + (rng() - 0.5) * 0.45 - Math.PI / 2);
  RAY_WIDTHS.push(34 + rng() * 46);
}

// ---------------------------------------------------------------------------
// Palettes (interned once; all strings constant).
// ---------------------------------------------------------------------------
interface Palette {
  body: string;
  bodyDark: string;
  hot: string;
  glowId: number;
  rayId: number;
  ringOuter: string;
  ringInner: string;
  shardTones: readonly [string, string, string];
}

const BOSS_PALETTE: Palette = {
  body: "hsl(350, 88%, 40%)",
  bodyDark: "hsl(345, 60%, 12%)",
  hot: "#fff3f5",
  glowId: ColorBank.id("hsl(352, 100%, 62%)"),
  // Beams are pure white light (the old pink tint read as washed out).
  rayId: ColorBank.id("#ffffff"),
  ringOuter: "hsl(352, 95%, 52%)",
  ringInner: "#ffffff",
  shardTones: ["#ffffff", "hsl(352, 92%, 56%)", "hsl(346, 82%, 36%)"],
};

const PLAYER_PALETTE: Palette = {
  body: "hsl(142, 72%, 50%)",
  bodyDark: "hsl(142, 70%, 26%)",
  hot: "#f2fff6",
  glowId: ColorBank.id("hsl(142, 90%, 58%)"),
  rayId: ColorBank.id("hsl(142, 100%, 80%)"),
  ringOuter: "hsl(276, 80%, 62%)",
  ringInner: "#ffffff",
  shardTones: ["#f2fff6", "hsl(142, 80%, 56%)", "hsl(142, 70%, 28%)"],
};

const easeOutCubic = (x: number) => 1 - (1 - x) * (1 - x) * (1 - x);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const SHARD_OUTLINE = "#0b0306";

/** Core-breach flash strength at cinematic time t (boss only). */
function peakFlash(t: number): number {
  const tau = t - T_PEAK;
  if (tau < 0) return 0;
  if (tau < PEAK_HOLD) return 1;
  const k = clamp01((tau - PEAK_HOLD) / PEAK_FADE);
  return PEAK_TAIL * (1 - k) * (1 - k);
}

/**
 * The dying boss shell's centre at cinematic time t: it lifts off the corpse (vertical leads, an
 * ease-out launch) and drifts across (smoothstep) to DEATH_CENTRE, arriving exactly on the breach.
 * Pure function of t, shared with BattleDirector so particle bursts land on the shell.
 */
export function bossDeathAnchor(t: number, fromX: number, fromY: number, out: { x: number; y: number }): { x: number; y: number } {
  const k = clamp01(t / DEATH_RISE);
  const ex = k * k * (3 - 2 * k);
  const ey = easeOutCubic(k);
  out.x = fromX + (DEATH_CENTRE_X - fromX) * ex;
  out.y = fromY + (DEATH_CENTRE_Y - fromY) * ey;
  return out;
}

export class CinematicDeathRenderer {
  /** Builds the cinematic's glow sprites up front so the killing-blow frame never builds canvases. */
  public static prewarm(): void {
    glowSprite(BOSS_PALETTE.glowId, true);
    glowSprite(PLAYER_PALETTE.glowId, true);
    glowSprite(BOSS_PALETTE.rayId, true);
  }

  /** Scratch anchors (no per-frame allocation): current shell, and the origin of each explosion. */
  private static anchor = { x: 0, y: 0 };
  private static burstX = new Float32Array(EXPLOSION_TIMES.length + 1);
  private static burstY = new Float32Array(EXPLOSION_TIMES.length + 1);

  public static render(
    ctx: CanvasRenderingContext2D,
    world: World,
    bossDeathTimer: number,
    bossDeathPos: { x: number; y: number },
    alpha: number = 0
  ): void {
    const t = bossDeathTimer + alpha * (1 / 60);
    const isPlayer = !!(world.player && world.player.isDead);
    const subject = isPlayer ? world.player : world.boss;
    const w = subject ? subject.size.width : 48;
    const h = subject ? subject.size.height : 48;
    const pal = isPlayer ? PLAYER_PALETTE : BOSS_PALETTE;
    const outline = isPlayer ? SQUARE_OUTLINE : Software3DRenderer.BOSS_OUTLINE;
    const scale = isPlayer ? 0.7 : 1;

    // The player dies where it stands; the boss shell rises to the arena centre (see bossDeathAnchor).
    const fromX = bossDeathPos.x;
    const fromY = bossDeathPos.y;
    let cx = fromX;
    let cy = fromY;
    const bx = this.burstX;
    const by = this.burstY;
    for (let i = 0; i <= EXPLOSION_TIMES.length; i++) {
      bx[i] = fromX;
      by[i] = fromY;
    }
    if (!isPlayer) {
      const a = this.anchor;
      bossDeathAnchor(t, fromX, fromY, a);
      cx = a.x;
      cy = a.y;
      for (let i = 0; i < EXPLOSION_TIMES.length; i++) {
        bossDeathAnchor(EXPLOSION_TIMES[i], fromX, fromY, a);
        bx[i] = a.x;
        by[i] = a.y;
      }
      bossDeathAnchor(T_SHATTER, fromX, fromY, a);
      bx[EXPLOSION_TIMES.length] = a.x;
      by[EXPLOSION_TIMES.length] = a.y;
    }

    ctx.save();

    // Everything stays inside the arena.
    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
    ctx.clip();

    this.drawDim(ctx, t, isPlayer);
    // The core-breach peak washes the arena white for exactly two frames *under* the dying form, its
    // facets and the beams, so they stay crisp silhouettes against it; then the field is dark again.
    if (!isPlayer) this.fillArena(ctx, peakFlash(t));

    ctx.globalCompositeOperation = "lighter";
    if (!isPlayer) this.drawRiseTrail(ctx, t, fromX, fromY, cx, cy);
    this.drawBloom(ctx, t, cx, cy, w, pal, scale);
    this.drawRays(ctx, t, cx, cy - h * 0.06, pal, scale);
    this.drawRings(ctx, t, w, h, pal, scale);
    this.drawShatterWave(ctx, t, bx[EXPLOSION_TIMES.length], by[EXPLOSION_TIMES.length], pal, scale);
    ctx.globalCompositeOperation = "source-over";

    this.drawShards(ctx, t, w, h, pal, scale);
    if (t < T_SHATTER) {
      this.drawDyingBody(ctx, t, cx, cy, w, h, pal, outline, isPlayer);
    }

    this.drawFlash(ctx, t);

    ctx.restore();

    // The living player is never part of the wash: re-draw the square crisp above the whole cinematic.
    if (!isPlayer && world.player && !world.player.isDead) {
      (world.player as Player).visuals.drawForeground(ctx, alpha);
    }

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // The shell's flight from the corpse to the centre: a hot additive wake that fades once it arrives.
  // -------------------------------------------------------------------------
  private static drawRiseTrail(ctx: CanvasRenderingContext2D, t: number, fromX: number, fromY: number, x: number, y: number) {
    const fade = t < DEATH_RISE ? 1 : 1 - clamp01((t - DEATH_RISE) / 0.22);
    if (fade <= 0) return;
    const dx = x - fromX;
    const dy = y - fromY;
    if (dx * dx + dy * dy < 64) return;
    const glow = glowSprite(BOSS_PALETTE.glowId, true);
    if (!glow) return;
    // Afterglow of the shell's flight: soft hot blooms strung along the path, swelling toward the head.
    const n = 8;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1);
      const r = 16 + 40 * k;
      ctx.globalAlpha = (0.12 + 0.4 * k * k) * fade;
      ctx.drawImage(glow, fromX + dx * k - r, fromY + dy * k - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // The world holds its breath: the arena dims so the light from the cracks dominates.
  // -------------------------------------------------------------------------
  private static drawDim(ctx: CanvasRenderingContext2D, t: number, isPlayer: boolean) {
    const max = isPlayer ? 0.38 : DIM_MAX;
    let a: number;
    if (t < T_SHATTER) a = max * easeOutCubic(clamp01(t / 0.18));
    else a = max * (1 - clamp01((t - T_SHATTER) / 1.2));
    if (a <= 0.01) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = a;
    ctx.fillStyle = "#050308";
    ctx.fillRect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // Light rays bursting from the cracks, slowly rotating, flaring before the shatter.
  // -------------------------------------------------------------------------
  private static rayGradients = new Map<number, CanvasGradient>();
  private static rayGradientOwner: CanvasRenderingContext2D | null = null;

  /** One cached gradient per ray colour, built along +x and reused under each ray's rotation. */
  private static rayGradient(ctx: CanvasRenderingContext2D, colorId: number): CanvasGradient {
    if (this.rayGradientOwner !== ctx) {
      this.rayGradients.clear();
      this.rayGradientOwner = ctx;
    }
    let g = this.rayGradients.get(colorId);
    if (!g) {
      const c = ColorBank.rgb(colorId);
      const rgb = `${c.r}, ${c.g}, ${c.b}`;
      g = ctx.createLinearGradient(0, 0, RAY_LENGTH, 0);
      g.addColorStop(0, "rgba(255, 255, 255, 1)");
      g.addColorStop(0.12, `rgba(${rgb}, 1)`);
      g.addColorStop(0.6, `rgba(${rgb}, 0.6)`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      this.rayGradients.set(colorId, g);
    }
    return g;
  }

  private static drawRays(ctx: CanvasRenderingContext2D, t: number, x: number, y: number, pal: Palette, scale: number) {
    const fadeOut = t < T_SHATTER ? 1 : clamp01(1 - (t - T_SHATTER) / 0.45);
    if (fadeOut <= 0) return;
    const gradient = this.rayGradient(ctx, pal.rayId);
    const grow = easeOutCubic(clamp01(t / 0.2));
    const preFlare = t < T_SHATTER ? clamp01((t - (T_SHATTER - 0.35)) / 0.35) : 1 - clamp01((t - T_SHATTER) / 0.2);
    const count = scale < 1 ? 6 : RAY_COUNT;
    for (let i = 0; i < count; i++) {
      const born = clamp01((t - i * 0.015) / 0.12);
      if (born <= 0) continue;
      const angle = RAY_ANGLES[i] + t * RAY_SPIN * (i % 2 === 0 ? 1 : -0.6);
      const flicker = 0.78 + 0.22 * Math.sin(t * 23 + i * 1.7);
      const len = RAY_LENGTH * scale * grow * (0.82 + 0.18 * Math.sin(i * 2.1 + t * 3)) * (1 + preFlare * 0.25);
      const width = RAY_WIDTHS[i] * scale * (1 + preFlare * 1.2);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      // Gradient wedge (stretched along x so one cached gradient serves every length).
      ctx.scale(len / RAY_LENGTH, 1);
      ctx.globalAlpha = clamp01(flicker * born * fadeOut);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(6, -2);
      ctx.lineTo(RAY_LENGTH, -width / 2);
      ctx.lineTo(RAY_LENGTH, width / 2);
      ctx.lineTo(6, 2);
      ctx.closePath();
      ctx.fill();
      // Thin white-hot spine close to the core.
      ctx.globalAlpha = clamp01(0.5 * born * fadeOut);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(4, -1.5);
      ctx.lineTo(RAY_LENGTH * 0.6, -width * 0.07);
      ctx.lineTo(RAY_LENGTH * 0.6, width * 0.07);
      ctx.lineTo(4, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // -------------------------------------------------------------------------
  // Three staggered explosions, each with an expanding additive ring (0 -> 450px).
  // -------------------------------------------------------------------------
  private static drawRings(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, pal: Palette, scale: number) {
    const glow = glowSprite(pal.glowId, true);
    for (let i = 0; i < EXPLOSION_TIMES.length; i++) {
      const tau = t - EXPLOSION_TIMES[i];
      const life = RING_LIFE[i];
      if (tau < 0 || tau > life) continue;
      const k = tau / life;
      // Each explosion rings out from where the shell was when it went off.
      const ex = this.burstX[i] + EXPLOSION_OFFSETS[i][0] * w;
      const ey = this.burstY[i] + EXPLOSION_OFFSETS[i][1] * h;
      const r = 6 + RING_MAX[i] * scale * easeOutCubic(k);
      const fade = 1 - k;

      // Fireball bloom at the explosion centre.
      if (glow && tau < 0.3) {
        const br = (44 + 86 * easeOutCubic(clamp01(tau / 0.1))) * scale;
        ctx.globalAlpha = clamp01(0.9 * (1 - tau / 0.3));
        ctx.drawImage(glow, ex - br, ey - br, br * 2, br * 2);
      }

      // A single crisp white shock front (the particle bursts already carry the coloured rings; a
      // wide additive red halo here turned pink under the peak flash and stacked into a target).
      ctx.globalAlpha = 0.9 * fade;
      ctx.strokeStyle = pal.ringInner;
      ctx.lineWidth = 1.5 + 4 * fade;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // -------------------------------------------------------------------------
  // Final shatter: arena-wide shockwave and a lens-flare cross.
  // -------------------------------------------------------------------------
  private static drawShatterWave(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, pal: Palette, scale: number) {
    const tau = t - T_SHATTER;
    if (tau < 0 || tau > 0.9) return;
    const k = tau / 0.9;
    const fade = 1 - k;
    const r = 10 + 640 * scale * easeOutCubic(k);
    ctx.globalAlpha = 0.6 * fade;
    ctx.strokeStyle = pal.ringOuter;
    ctx.lineWidth = 6 + 30 * fade;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = pal.ringInner;
    ctx.lineWidth = 2 + 6 * fade;
    ctx.stroke();

    // Lens-flare cross that pinches shut.
    if (tau < 0.4) {
      const p = tau / 0.4;
      const len = 520 * scale * (1 - p * p);
      const thick = 10 * (1 - p) + 1;
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = pal.ringInner;
      ctx.fillRect(cx - len, cy - thick / 2, len * 2, thick);
      ctx.fillRect(cx - thick / 2, cy - len * 0.6, thick, len * 1.2);
    }
  }

  // -------------------------------------------------------------------------
  // The dying body: trembling silhouette strobing white/red with blazing cracks.
  // -------------------------------------------------------------------------
  private static drawDyingBody(
    ctx: CanvasRenderingContext2D,
    t: number,
    cx: number,
    cy: number,
    w: number,
    h: number,
    pal: Palette,
    outline: ReadonlyArray<Pt>,
    isPlayer: boolean
  ) {
    const life = t / T_SHATTER;
    const tremble = 2 + life * 6;
    const jx = Math.sin(t * 71.3) * tremble;
    const jy = Math.cos(t * 57.1) * tremble * 0.6;
    // Swells as the pressure builds, then implodes just before the shatter.
    const implode = clamp01((t - (T_SHATTER - 0.16)) / 0.16);
    const swell = (1 + 0.1 * easeOutCubic(clamp01(t / 0.25)) + life * 0.08) * (1 - implode * 0.22);
    const bw = w * swell;
    const bh = h * swell;
    const originX = cx + jx;
    // Boss outline pivots on its feet (same as the live renderer); the player square is centred.
    const feetY = isPlayer ? cy + jy : cy + h / 2 + jy;
    const yOff = isPlayer ? 0 : -0.5;

    const tracePath = () => {
      ctx.beginPath();
      for (let i = 0; i < outline.length; i++) {
        const px = originX + outline[i].x * bw;
        const py = feetY + (outline[i].y + yOff) * bh;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    // Body: a charred shell glowing red from within; a hard white strobe flickers through it and the
    // whole silhouette turns white-hot as the shatter approaches.
    const strobe = (t * 15) % 1 < 0.42 ? 1 : 0;
    const ember = clamp01(0.72 + life * 0.28);
    const whiteHot = clamp01((life - 0.55) * 1.6 + strobe * 0.7);

    tracePath();
    ctx.globalAlpha = 1;
    ctx.fillStyle = pal.bodyDark;
    ctx.fill();
    ctx.globalAlpha = ember;
    ctx.fillStyle = pal.body;
    ctx.fill();
    if (whiteHot > 0) {
      ctx.globalAlpha = whiteHot;
      ctx.fillStyle = pal.hot;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.lineJoin = "round";
    // Searing rim: a wide additive halo hugging the silhouette, then a crisp edge.
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = pal.ringOuter;
    ctx.globalAlpha = 0.55 + 0.25 * strobe;
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    // Crisp near-black contour so the silhouette survives the white peak flash behind it.
    ctx.strokeStyle = strobe && t > T_PEAK + 0.2 ? pal.hot : SHARD_OUTLINE;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Cracks: clipped to the silhouette, additive red glow with a white core.
    const bodyCx = originX;
    const bodyCy = isPlayer ? feetY : feetY + (Software3DRenderer.BOSS_CORE.y - 0.5) * bh;
    const size = (bw + bh) * 0.5;
    ctx.save();
    tracePath();
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < CRACK_COUNT; i++) {
        const c = CRACKS[i];
        const grow = clamp01((t - c.birth) / 0.12);
        if (grow <= 0) continue;
        const len = c.length * size * grow;
        const a = c.angle;
        const ca = TrigLUT.cos(a);
        const sa = TrigLUT.sin(a);
        const nx = -sa;
        const ny = ca;
        ctx.moveTo(bodyCx, bodyCy);
        ctx.lineTo(bodyCx + ca * len * 0.35 + nx * c.kink1 * size * 0.2, bodyCy + sa * len * 0.35 + ny * c.kink1 * size * 0.2);
        ctx.lineTo(bodyCx + ca * len * 0.7 + nx * c.kink2 * size * 0.2, bodyCy + sa * len * 0.7 + ny * c.kink2 * size * 0.2);
        ctx.lineTo(bodyCx + ca * len, bodyCy + sa * len);
      }
      if (pass === 0) {
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = pal.ringOuter;
        ctx.lineWidth = 12;
      } else {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.4 + life * 2.5;
      }
      ctx.stroke();
    }
    ctx.restore();

    // The core blazes: a white-hot diamond where every crack converges.
    const coreR = 5 + life * 7 + strobe * 3;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(bodyCx, bodyCy - coreR * 1.4);
    ctx.lineTo(bodyCx + coreR, bodyCy);
    ctx.lineTo(bodyCx, bodyCy + coreR * 1.4);
    ctx.lineTo(bodyCx - coreR, bodyCy);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // Crystal facets: gravity, drag and spin in closed form (no simulation state). Each facet is an
  // elongated kite with a near-black outline, a red body by tone and a white-hot core, trailing a short
  // white motion streak while it is still fast. Batched per pass: ~6 path draws for all 132 facets.
  // -------------------------------------------------------------------------
  private static shardX = new Float32Array(SHARD_COUNT);
  private static shardY = new Float32Array(SHARD_COUNT);
  private static shardS = new Float32Array(SHARD_COUNT);
  private static shardR = new Float32Array(SHARD_COUNT);
  private static shardVX = new Float32Array(SHARD_COUNT);
  private static shardVY = new Float32Array(SHARD_COUNT);
  private static shardLive = new Uint8Array(SHARD_COUNT);

  private static kite(ctx: CanvasRenderingContext2D, i: number, k: number) {
    const s = SHARDS[i];
    const x = this.shardX[i];
    const y = this.shardY[i];
    const size = this.shardS[i] * k;
    const r = this.shardR[i];
    const c = TrigLUT.cos(r);
    const sn = TrigLUT.sin(r);
    const len = size * s.stretch * 0.5;
    const wid = size * 0.42;
    ctx.moveTo(x + c * len, y + sn * len);
    ctx.lineTo(x - sn * wid + c * len * 0.1, y + c * wid + sn * len * 0.1);
    ctx.lineTo(x - c * len * 0.62, y - sn * len * 0.62);
    ctx.lineTo(x + sn * wid + c * len * 0.1, y - c * wid + sn * len * 0.1);
    ctx.closePath();
  }

  private static drawShards(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, pal: Palette, scale: number) {
    const g = 980;
    const kDrag = 1.4;
    let any = false;
    for (let i = 0; i < SHARD_COUNT; i++) {
      const s = SHARDS[i];
      const tau = t - s.birth;
      this.shardLive[i] = 0;
      if (tau <= 0 || tau > 2.6) continue;
      // Facets fly from where the shell was when their explosion went off.
      const ox = this.burstX[s.group];
      const oy = this.burstY[s.group];
      const e = 1 - Math.exp(-kDrag * tau);
      const x = ox + s.ox * w + (s.vx * scale * e) / kDrag;
      let y = oy + s.oy * h + ((s.vy * scale + g / kDrag) * e) / kDrag - (g * tau) / kDrag;
      if (y > FLOOR_Y) y = FLOOR_Y;
      const size = s.size * scale * (tau > 1.8 ? clamp01((2.6 - tau) / 0.8) : 1);
      if (size < 0.8) continue;
      const decay = Math.exp(-kDrag * tau);
      this.shardX[i] = x;
      this.shardY[i] = y;
      this.shardS[i] = size;
      this.shardR[i] = s.rot + s.spin * tau;
      this.shardVX[i] = s.vx * scale * decay;
      this.shardVY[i] = (s.vy * scale + g / kDrag) * decay - g / kDrag;
      this.shardLive[i] = 1;
      any = true;
    }
    if (!any) return;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Motion streaks behind fast facets (additive white).
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    for (let i = 0; i < SHARD_COUNT; i++) {
      if (!this.shardLive[i]) continue;
      const vx = this.shardVX[i];
      const vy = this.shardVY[i];
      const sp = Math.sqrt(vx * vx + vy * vy);
      if (sp < 160) continue;
      const len = Math.min(70, sp * 0.06);
      ctx.moveTo(this.shardX[i], this.shardY[i]);
      ctx.lineTo(this.shardX[i] - (vx / sp) * len, this.shardY[i] - (vy / sp) * len);
    }
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = pal.ringInner;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";

    // Near-black outline under every facet.
    ctx.beginPath();
    for (let i = 0; i < SHARD_COUNT; i++) if (this.shardLive[i]) this.kite(ctx, i, 1);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = SHARD_OUTLINE;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Bodies by tone.
    for (let tone = 0; tone < 3; tone++) {
      ctx.beginPath();
      let n = 0;
      for (let i = 0; i < SHARD_COUNT; i++) {
        if (!this.shardLive[i] || SHARDS[i].tone !== tone) continue;
        this.kite(ctx, i, 1);
        n++;
      }
      if (n === 0) continue;
      ctx.fillStyle = pal.shardTones[tone];
      ctx.fill();
    }

    // White-hot cores.
    ctx.beginPath();
    for (let i = 0; i < SHARD_COUNT; i++) if (this.shardLive[i] && SHARDS[i].tone !== 0) this.kite(ctx, i, 0.42);
    ctx.fillStyle = pal.hot;
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  // -------------------------------------------------------------------------
  // White-hot core bloom and the post-shatter afterglow.
  // -------------------------------------------------------------------------
  private static drawBloom(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, w: number, pal: Palette, scale: number) {
    const sprite = glowSprite(pal.glowId, true);
    if (!sprite) return;
    let intensity: number;
    let radius: number;
    if (t < T_SHATTER) {
      intensity = 0.55 + 0.25 * Math.sin(t * 19) + 0.2 * (t / T_SHATTER);
      radius = (w * 1.2 + 50) * scale * (1 + 0.35 * (t / T_SHATTER));
      // The breach blooms wide on the dark field, then settles back to the core glow.
      const breach = t - T_PEAK;
      if (breach >= 0 && breach < 0.45 && scale >= 1) {
        const k = breach / 0.45;
        intensity = Math.max(intensity, 1 - 0.35 * k);
        radius = Math.max(radius, 330 - 160 * easeOutCubic(k));
      }
    } else {
      const k = clamp01((t - T_SHATTER) / 2.4);
      intensity = 1 - k;
      radius = (240 - 120 * k) * scale;
    }
    if (intensity <= 0) return;
    ctx.globalAlpha = clamp01(intensity);
    ctx.drawImage(sprite, cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.globalAlpha = 1;
  }

  // -------------------------------------------------------------------------
  // Full-screen (whole arena) white flashes, each fading over ~300ms.
  // -------------------------------------------------------------------------
  private static drawFlash(ctx: CanvasRenderingContext2D, t: number) {
    let a = 0;
    for (let i = 0; i < EXPLOSION_TIMES.length; i++) {
      const tau = t - EXPLOSION_TIMES[i];
      if (tau >= 0 && tau < EXPLOSION_FLASH_LIFE) a = Math.max(a, EXPLOSION_FLASH[i] * (1 - tau / EXPLOSION_FLASH_LIFE));
    }
    const st = t - T_SHATTER;
    if (st >= 0 && st < 0.4) a = Math.max(a, 1 - st / 0.4);
    this.fillArena(ctx, a);
  }

  private static fillArena(ctx: CanvasRenderingContext2D, a: number) {
    if (a <= 0.01) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
    ctx.globalAlpha = 1;
  }
}
