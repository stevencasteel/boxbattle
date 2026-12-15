import { Player } from "@/entities/Player";
import { Projectile } from "@/entities/Projectile";
import { Boss } from "@/entities/Boss";
import { ObjectPool } from "./ObjectPool";
import { World } from "./World";
import { MinionVisuals } from "./visuals/MinionVisuals";
import { BossVisuals } from "./visuals/BossVisuals";
import { BaseMinion } from "@/entities/BaseMinion";
import { drawGlow } from "./visuals/GlowSprites";
import { DamageNumbers } from "./visuals/DamageNumbers";
import { prewarmVisualCaches } from "./visuals/VisualPrewarm";

/** Total on-screen life of a slash arc (the hitbox itself lives 0.09s). */
const SLASH_LIFE = 0.2;
/** Time for the leading edge to complete its sweep (~80% of the arc is out on the very first frame). */
const SLASH_SWEEP = 0.04;
const ARC_STEPS = 24;

const DEG = Math.PI / 180;

/** Elliptical crescent (local space, player centre at 0,0, facing +x). */
interface SlashShape { a0: number; a1: number; cx: number; cy: number; rx: number; ry: number; thick: number; }
// Airborne side cuts: a tall crescent in front of the square.
const SIDE_DOWN: SlashShape = { a0: -82 * DEG, a1: 68 * DEG, cx: -8, cy: -2, rx: 114, ry: 80, thick: 44 };
const SIDE_UP: SlashShape = { a0: 68 * DEG, a1: -82 * DEG, cx: -8, cy: -2, rx: 114, ry: 80, thick: 44 };
// Grounded side cuts: the same blade, rotated so its lower tip lands just above the floor line (the
// player's feet are 20px below its centre) instead of burying itself in the stone / spike pit.
const GROUND_DOWN: SlashShape = { a0: -100 * DEG, a1: 16 * DEG, cx: -8, cy: -10, rx: 114, ry: 82, thick: 44 };
const GROUND_UP: SlashShape = { a0: 16 * DEG, a1: -100 * DEG, cx: -8, cy: -10, rx: 114, ry: 82, thick: 44 };
const UP: SlashShape = { a0: -170 * DEG, a1: -10 * DEG, cx: 0, cy: -6, rx: 100, ry: 100, thick: 40 };
const DOWN: SlashShape = { a0: 10 * DEG, a1: 170 * DEG, cx: 0, cy: 6, rx: 100, ry: 100, thick: 40 };

/** Near-black under-band: the slash reads on a white-flashing boss, red bullets and dark stone alike. */
const SLASH_UNDER = "rgba(2, 12, 6, 0.9)";
const SLASH_BODY = "hsl(142, 88%, 50%)";
const SLASH_HOT = "hsl(136, 100%, 74%)";
const SLASH_LINE = "hsl(142, 100%, 72%)";
/** Additive smear copies and the core's bloom pass (green = player agency only). */
const SLASH_SMEAR = "hsl(140, 100%, 52%)";
const SLASH_CORE_GLOW = "hsl(130, 100%, 86%)";
const BLOOM_STAMPS = 6;

// Pre-allocated arc buffers: outer edge, inner edge and hot-band edge points (x, y interleaved).
const outerPts = new Float32Array((ARC_STEPS + 1) * 2);
const innerPts = new Float32Array((ARC_STEPS + 1) * 2);
const bandPts = new Float32Array((ARC_STEPS + 1) * 2);
const corePts = new Float32Array((ARC_STEPS + 1) * 2);
/** Lead / trail angles of the last crescent built (no allocation per frame). */
const arcState = { lead: 0, trail: 0 };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const easeInQuad = (v: number) => clamp01(v) * clamp01(v);

export class EntityRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    // Glow sprites, boss forms, minion prisms and numeral glyphs are baked now (title screen), so the
    // first hit / dash / phase-3 frame never stalls on a lazy bake.
    prewarmVisualCaches();
  }

  /** Set once renderForeground has been called: the overlay pass then owns the slash and damage numbers. */
  private foregroundWired = false;

  /**
   * Draw order (back to front): boss -> projectiles -> minions (above the bullet field, each carved out
   * by its own dark outline) -> the player's effects. The slash arc, the player square and damage
   * numbers live in the foreground pass, above the boss, minions and hit particles.
   */
  public renderEntities(world: World, projectilePool: ObjectPool<Projectile>, alpha: number): void {
    if (world.boss) {
      BossVisuals.draw(this.ctx, world.boss as Boss, alpha);
    }

    // The full active list exactly once (hostile shots are batched when the last one is drawn).
    const activeProjectiles = projectilePool.getActive();
    for (const proj of activeProjectiles) {
      proj.draw(this.ctx, alpha);
    }

    for (const minion of world.minions) {
      MinionVisuals.draw(this.ctx, minion as BaseMinion, alpha);
    }

    if (world.player) {
      const player = world.player as Player;
      if (!this.foregroundWired && !player.isDead && player.slashFxAge < SLASH_LIFE) {
        this.drawPlayerAttackVisual(player, alpha);
      }
      // Once the overlay pass is wired it paints the square (above particles and the player's own
      // effects), so this pass draws only the effects; translucent glitch ghost passes keep a full copy.
      player.visuals.draw(this.ctx, alpha, !this.foregroundWired || this.ctx.globalAlpha < 1);
    }

    // Damage numbers stop with the killing blow: the death cinematic owns the screen.
    if (!this.foregroundWired && world.boss && !world.boss.isDead) {
      DamageNumbers.draw(this.ctx, (world.boss as Boss).damagePops, alpha);
    }
  }

  /**
   * Overlay pass the world renderer calls AFTER particles: the slash arc (above the boss it is cutting),
   * then the player square on top of its own blade and the hit sparks, then the damage numbers.
   */
  public renderForeground(world: World, alpha: number): void {
    this.foregroundWired = true;
    const player = world.player as Player | null;
    if (player && !player.isDead) {
      if (player.slashFxAge < SLASH_LIFE) this.drawPlayerAttackVisual(player, alpha);
      player.visuals.drawForeground(this.ctx, alpha);
    }
    if (world.boss && !world.boss.isDead) {
      DamageNumbers.draw(this.ctx, (world.boss as Boss).damagePops, alpha);
    }
  }

  /**
   * Energy crescent built to read on ANY backdrop, including a boss flashing solid white:
   *   smear   — the two previous frames' blade positions, pushed outward and blended additively
   *             (a motion smear trailing the swing, brightest on the first frames);
   *   frame   — a near-black under-band (the crisp read on white / red / stone);
   *   body    — opaque green crescent, a mint hot band, then a WHITE core along the cutting edge;
   *   bloom   — additive green glow stamped along the arc plus a white-hot pass on the core;
   *   edge    — a 3.5px white leading edge and a flare at the tip (bigger on a connecting hit).
   */
  private drawPlayerAttackVisual(player: Player, alpha: number): void {
    const ctx = this.ctx;
    const age = player.slashFxAge + alpha / 60;
    if (age >= SLASH_LIFE) return;

    const dir = player.slashFxDirection;
    const down = player.slashFxCount % 2 === 1;
    const shape =
      dir === "up" ? UP
      : dir === "down" ? DOWN
      : player.slashFxGrounded ? (down ? GROUND_DOWN : GROUND_UP)
      : down ? SIDE_DOWN : SIDE_UP;
    const facing = player.slashFxFacing;

    const drawX = player.previousPosition.x + (player.position.x - player.previousPosition.x) * alpha;
    const drawY = player.previousPosition.y + (player.position.y - player.previousPosition.y) * alpha;

    const fade = 1 - clamp01((age - 0.09) / (SLASH_LIFE - 0.09));
    if (!this.buildCrescent(shape, age, fade, 1)) return;
    const ryK = shape.ry / shape.rx;

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.scale(facing, 1);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Smear: the blade one and two frames ago, flung outward (additive; brightest while the swing is fast).
    const smearK = 1 - clamp01((age - 0.07) / 0.09);
    if (smearK > 0.02) {
      ctx.globalCompositeOperation = "lighter";
      for (let k = 2; k >= 1; k--) {
        if (!this.buildCrescent(shape, age - k / 60, 1, 1 + 0.1 * k)) continue;
        ctx.globalAlpha = (k === 1 ? 0.4 : 0.2) * smearK;
        ctx.fillStyle = SLASH_SMEAR;
        this.traceBand(outerPts, innerPts);
        ctx.fill();
        // Each ghost frame keeps a crisp contour on its cutting edge: two stepped echoes, not a haze.
        ctx.globalAlpha = (k === 1 ? 1 : 0.6) * smearK;
        ctx.strokeStyle = SLASH_LINE;
        ctx.lineWidth = k === 1 ? 3 : 2;
        this.tracePolyline(outerPts, Math.floor(ARC_STEPS * 0.2), ARC_STEPS);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
      this.buildCrescent(shape, age, fade, 1);
    }

    // Layer 0: dark under-band (fill + 9px stroke = a ~4.5px near-black border all round).
    ctx.globalAlpha = 0.25 + 0.7 * fade;
    ctx.fillStyle = SLASH_UNDER;
    ctx.strokeStyle = SLASH_UNDER;
    ctx.lineWidth = 9;
    this.traceBand(outerPts, innerPts);
    ctx.fill();
    ctx.stroke();

    // Layer 1: opaque green crescent body (source-over: additive green vanishes on a white boss).
    ctx.globalAlpha = 0.2 + 0.78 * fade;
    ctx.fillStyle = SLASH_BODY;
    this.traceBand(outerPts, innerPts);
    ctx.fill();

    // Layer 2: mint hot band, then the white core hugging the cutting edge.
    ctx.globalAlpha = 0.25 + 0.75 * fade;
    ctx.fillStyle = SLASH_HOT;
    this.traceBand(outerPts, bandPts);
    ctx.fill();
    ctx.globalAlpha = Math.min(1, 0.15 + fade);
    ctx.fillStyle = "#ffffff";
    this.traceBand(outerPts, corePts);
    ctx.fill();

    // Bloom: green glow stamped along the blade, white-hot on the core (additive).
    ctx.globalCompositeOperation = "lighter";
    const span = arcState.lead - arcState.trail;
    ctx.globalAlpha = 0.42 * fade;
    for (let i = 1; i <= BLOOM_STAMPS; i++) {
      const w = i / (BLOOM_STAMPS + 0.5);
      const idx = Math.round(Math.pow(w, 0.8) * ARC_STEPS);
      const bx = (outerPts[idx * 2] + innerPts[idx * 2]) * 0.5;
      const by = (outerPts[idx * 2 + 1] + innerPts[idx * 2 + 1]) * 0.5;
      drawGlow(ctx, "player", bx, by, shape.thick * (0.7 + 0.6 * w));
    }
    ctx.globalAlpha = 0.55 * fade;
    ctx.strokeStyle = SLASH_CORE_GLOW;
    ctx.lineWidth = 7;
    this.tracePolyline(bandPts, Math.floor(ARC_STEPS * 0.35), ARC_STEPS);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";

    // Speed lines inside and outside the arc.
    ctx.globalAlpha = 0.6 * fade;
    ctx.strokeStyle = SLASH_LINE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(shape.cx, shape.cy, shape.rx - shape.thick * 0.95, shape.ry - shape.thick * 0.95 * ryK, 0, arcState.trail + span * 0.25, arcState.trail + span * 0.85, span < 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(shape.cx, shape.cy, shape.rx + 10, shape.ry + 10 * ryK, 0, arcState.trail + span * 0.45, arcState.trail + span * 0.92, span < 0);
    ctx.stroke();

    // Layer 3: white leading edge (full length thin, the front 55% a crisp 3.5px line).
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = 0.6 * fade;
    ctx.lineWidth = 1.8;
    this.tracePolyline(outerPts, 0, ARC_STEPS);
    ctx.stroke();
    ctx.globalAlpha = Math.min(1, 0.25 + fade);
    ctx.lineWidth = 3.5;
    this.tracePolyline(outerPts, Math.floor(ARC_STEPS * 0.45), ARC_STEPS);
    ctx.stroke();

    // Lead-tip flare: brightest while the blade is still travelling, bigger on a connecting hit.
    const tipX = outerPts[ARC_STEPS * 2];
    const tipY = outerPts[ARC_STEPS * 2 + 1];
    const travelling = 1 - clamp01(age / (SLASH_SWEEP + 0.04));
    const hit = player.slashFxHit || (player.meleeComponent.hasHitEnemyThisSwing && age < 0.12);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.max(travelling, hit ? fade : 0) * 0.9;
    drawGlow(ctx, "white", tipX, tipY, hit ? 30 : 16);
    drawGlow(ctx, "player", tipX, tipY, hit ? 52 : 30);
    if (hit) {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = fade;
      const r = 9 + (1 - fade) * 16;
      ctx.fillStyle = SLASH_UNDER;
      this.traceStar(tipX, tipY, r + 3, 4.5);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      this.traceStar(tipX, tipY, r, 2.5);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Fills the outer / inner / hot-band / core edge buffers for the crescent at `age` (radii scaled by
   * `grow` for the smear copies). Returns false when the arc is too short to draw.
   */
  private buildCrescent(shape: SlashShape, age: number, fade: number, grow: number): boolean {
    if (age < 0) return false;
    const sweep = shape.a1 - shape.a0;
    const lead = shape.a0 + sweep * easeOutCubic(age / SLASH_SWEEP);
    const trail = shape.a0 + sweep * easeInQuad((age - 0.025) / (SLASH_LIFE - 0.03));
    const span = lead - trail;
    if (Math.abs(span) < 0.02) return false;
    arcState.lead = lead;
    arcState.trail = trail;

    const thickScale = (0.55 + 0.45 * fade) * (grow > 1 ? 1 + (grow - 1) * 2.4 : 1);
    const ryK = shape.ry / shape.rx;
    const rx = shape.rx * grow;
    const ry = shape.ry * grow;

    // Outer arc + tapered inner edge (thick near the lead, a point at both ends).
    for (let i = 0; i <= ARC_STEPS; i++) {
      const w = i / ARC_STEPS;
      const ang = trail + span * w;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const shaped = Math.pow(w, 1.6);
      const taper = Math.pow(Math.sin(Math.PI * Math.min(0.999, shaped)), 0.75);
      const th = shape.thick * thickScale * taper;
      outerPts[i * 2] = shape.cx + c * rx;
      outerPts[i * 2 + 1] = shape.cy + s * ry;
      innerPts[i * 2] = shape.cx + c * (rx - th);
      innerPts[i * 2 + 1] = shape.cy + s * (ry - th * ryK);
      bandPts[i * 2] = shape.cx + c * (rx - th * 0.36);
      bandPts[i * 2 + 1] = shape.cy + s * (ry - th * 0.36 * ryK);
      corePts[i * 2] = shape.cx + c * (rx - th * 0.15);
      corePts[i * 2 + 1] = shape.cy + s * (ry - th * 0.15 * ryK);
    }
    return true;
  }

  /** Four-point glint star (long horizontal arm). */
  private traceStar(x: number, y: number, r: number, w: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x - r * 1.6, y);
    ctx.lineTo(x, y - w);
    ctx.lineTo(x + r * 1.6, y);
    ctx.lineTo(x, y + w);
    ctx.closePath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - w, y);
    ctx.closePath();
  }

  private traceBand(outer: Float32Array, inner: Float32Array): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(outer[0], outer[1]);
    for (let i = 1; i <= ARC_STEPS; i++) ctx.lineTo(outer[i * 2], outer[i * 2 + 1]);
    for (let i = ARC_STEPS; i >= 0; i--) ctx.lineTo(inner[i * 2], inner[i * 2 + 1]);
    ctx.closePath();
  }

  private tracePolyline(pts: Float32Array, from: number, to: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(pts[from * 2], pts[from * 2 + 1]);
    for (let i = from + 1; i <= to; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1]);
  }
}
