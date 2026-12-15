import { World } from "@/core/World";
import { TrigLUT } from "@/core/TrigLUT";
import { ColorBank } from "./ColorBank";
import { glowSprite } from "./FxSprites";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";

/**
 * Death cinematic (boss and player).
 *
 * Everything here is a pure function of the cinematic clock, so a frozen QA frame, hit-stop or a
 * paused game always renders the same picture and nothing is allocated per frame.
 *
 * Boss timeline (seconds since the killing blow):
 *   0.00  killing blow: white flash, explosion #1 at the core, first cracks, light rays burst out
 *   0.13  explosion #2 (upper shoulder)          0.25  explosion #3 (lower flank)
 *   0.00-1.40  the boss stays at its last position in a dying form: trembling, strobing white/red,
 *              cracks spreading, 8 additive light rays slowly rotating out to ~640px
 *   1.40  final shatter: full-screen flash, 600px shockwave, the body bursts into shards
 *   1.40-4.0  afterglow and settling debris (RECORD_WIN at 2.0s, VICTORY at 7.2s stay in BattleDirector)
 */

// Arena interior (walls/ceiling are 40px, floor top at 920).
const ARENA_L = 40;
const ARENA_T = 40;
const ARENA_R = 960;
const ARENA_B = 920;
const FLOOR_Y = 918;

const T_SHATTER = 1.4;
const EXPLOSION_TIMES: ReadonlyArray<number> = [0.0, 0.13, 0.25];
/** Explosion centres in body units (x * width, y * height from the body centre). */
const EXPLOSION_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.0],
  [-0.24, -0.26],
  [0.26, 0.18],
];
const EXPLOSION_FLASH: ReadonlyArray<number> = [0.95, 0.1, 0.12];
const RING_MAX = 450;
const RING_LIFE = 0.65;

const RAY_COUNT = 8;
const RAY_LENGTH = 640;
const RAY_SPIN = 0.22;

const SHARD_COUNT = 124;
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
  ox: number; // spawn offset in body units
  oy: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  rot: number;
  tone: 0 | 1 | 2; // 0 white-hot, 1 bright, 2 dark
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
  // 26 per explosion, the rest in the final shatter.
  const group = i < 26 ? 0 : i < 50 ? 1 : i < 74 ? 2 : 3;
  const birth = group < 3 ? EXPLOSION_TIMES[group] : T_SHATTER;
  const off: readonly [number, number] = group < 3 ? EXPLOSION_OFFSETS[group] : [0, 0];
  const a = rng() * Math.PI * 2;
  const big = group === 3;
  const speed = (big ? 380 : 260) + rng() * (big ? 820 : 620);
  SHARDS.push({
    birth,
    ox: off[0] + (rng() - 0.5) * (big ? 0.7 : 0.25),
    oy: off[1] + (rng() - 0.5) * (big ? 0.9 : 0.25),
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed - (big ? 260 : 180),
    size: (big ? 6 : 4) + rng() * (big ? 13 : 9),
    spin: (rng() * 2 - 1) * 14,
    rot: rng() * Math.PI * 2,
    tone: (i % 5 === 0 ? 0 : i % 3 === 0 ? 2 : 1) as 0 | 1 | 2,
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
  rayId: ColorBank.id("hsl(352, 100%, 78%)"),
  ringOuter: "hsl(350, 100%, 58%)",
  ringInner: "#ffffff",
  shardTones: ["#fff1f3", "hsl(352, 92%, 60%)", "hsl(346, 80%, 34%)"],
};

const PLAYER_PALETTE: Palette = {
  body: "hsl(142, 72%, 50%)",
  bodyDark: "hsl(142, 70%, 26%)",
  hot: "#f2fff6",
  glowId: ColorBank.id("hsl(142, 90%, 58%)"),
  rayId: ColorBank.id("hsl(142, 100%, 66%)"),
  ringOuter: "hsl(276, 80%, 62%)",
  ringInner: "#ffffff",
  shardTones: ["#f2fff6", "hsl(142, 80%, 56%)", "hsl(142, 70%, 28%)"],
};

const easeOutCubic = (x: number) => 1 - (1 - x) * (1 - x) * (1 - x);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export class CinematicDeathRenderer {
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
    // Player shapes are centred; the boss monolith pivots on its feet like the live renderer.
    const cx = bossDeathPos.x;
    const cy = bossDeathPos.y;
    const scale = isPlayer ? 0.7 : 1;

    ctx.save();

    // Everything except the full-screen flash stays inside the arena.
    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
    ctx.clip();

    this.drawDim(ctx, t);

    ctx.globalCompositeOperation = "lighter";
    this.drawBloom(ctx, t, cx, cy, w, pal, scale);
    this.drawRays(ctx, t, cx, cy - h * 0.06, pal, scale);
    this.drawRings(ctx, t, cx, cy, w, h, pal, scale);
    this.drawShatterWave(ctx, t, cx, cy, pal, scale);
    ctx.globalCompositeOperation = "source-over";

    this.drawShards(ctx, t, cx, cy, w, h, pal, scale);
    if (t < T_SHATTER) {
      this.drawDyingBody(ctx, t, cx, cy, w, h, pal, outline, isPlayer);
    }

    this.drawFlash(ctx, t);

    ctx.restore();

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // The world holds its breath: the arena dims so the light from the cracks dominates.
  // -------------------------------------------------------------------------
  private static drawDim(ctx: CanvasRenderingContext2D, t: number) {
    let a: number;
    if (t < T_SHATTER) a = 0.38 * easeOutCubic(clamp01(t / 0.18));
    else a = 0.38 * (1 - clamp01((t - T_SHATTER) / 1.2));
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
      g.addColorStop(0.1, `rgba(${rgb}, 1)`);
      g.addColorStop(0.55, `rgba(${rgb}, 0.55)`);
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
  private static drawRings(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, w: number, h: number, pal: Palette, scale: number) {
    const glow = glowSprite(pal.glowId, true);
    for (let i = 0; i < EXPLOSION_TIMES.length; i++) {
      const tau = t - EXPLOSION_TIMES[i];
      if (tau < 0 || tau > RING_LIFE) continue;
      const k = tau / RING_LIFE;
      const ex = cx + EXPLOSION_OFFSETS[i][0] * w;
      const ey = cy + EXPLOSION_OFFSETS[i][1] * h;
      const r = 6 + RING_MAX * scale * easeOutCubic(k);
      const fade = 1 - k;

      // Fireball bloom at the explosion centre.
      if (glow && tau < 0.3) {
        const br = (44 + 86 * easeOutCubic(clamp01(tau / 0.1))) * scale;
        ctx.globalAlpha = clamp01(0.9 * (1 - tau / 0.3));
        ctx.drawImage(glow, ex - br, ey - br, br * 2, br * 2);
      }

      ctx.globalAlpha = 0.55 * fade;
      ctx.strokeStyle = pal.ringOuter;
      ctx.lineWidth = 4 + 18 * fade;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.95 * fade;
      ctx.strokeStyle = pal.ringInner;
      ctx.lineWidth = 1.5 + 4 * fade;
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
    const ember = clamp01(0.35 + life * 0.65);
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
    ctx.strokeStyle = strobe ? pal.hot : pal.bodyDark;
    ctx.lineWidth = 2.5;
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
  // 124 shards with gravity, drag and spin (closed form; no simulation state).
  // -------------------------------------------------------------------------
  private static drawShards(ctx: CanvasRenderingContext2D, t: number, cx: number, cy: number, w: number, h: number, pal: Palette, scale: number) {
    const g = 980;
    const kDrag = 1.4;
    for (let tone = 0; tone < 3; tone++) {
      ctx.globalCompositeOperation = tone === 0 ? "lighter" : "source-over";
      ctx.fillStyle = pal.shardTones[tone];
      ctx.beginPath();
      let any = false;
      for (let i = 0; i < SHARD_COUNT; i++) {
        const s = SHARDS[i];
        if (s.tone !== tone) continue;
        const tau = t - s.birth;
        if (tau <= 0 || tau > 2.6) continue;
        const e = 1 - Math.exp(-kDrag * tau);
        const x = cx + s.ox * w + (s.vx * scale * e) / kDrag;
        let y = cy + s.oy * h + ((s.vy * scale + g / kDrag) * e) / kDrag - (g * tau) / kDrag;
        if (y > FLOOR_Y) y = FLOOR_Y;
        const size = s.size * scale * (tau > 1.8 ? clamp01((2.6 - tau) / 0.8) : 1);
        if (size < 0.5) continue;
        const r = s.rot + s.spin * tau;
        ctx.moveTo(x + TrigLUT.cos(r) * size, y + TrigLUT.sin(r) * size);
        ctx.lineTo(x + TrigLUT.cos(r + 2.2) * size * 0.55, y + TrigLUT.sin(r + 2.2) * size * 0.55);
        ctx.lineTo(x + TrigLUT.cos(r + 3.7) * size * 0.85, y + TrigLUT.sin(r + 3.7) * size * 0.85);
        ctx.closePath();
        any = true;
      }
      if (any) {
        ctx.globalAlpha = 1;
        ctx.fill();
      }
    }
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
      if (tau >= 0 && tau < 0.3) a = Math.max(a, EXPLOSION_FLASH[i] * (1 - tau / 0.3));
    }
    const st = t - T_SHATTER;
    if (st >= 0 && st < 0.4) a = Math.max(a, 1 - st / 0.4);
    if (a <= 0.01) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = a;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
    ctx.globalAlpha = 1;
  }
}
