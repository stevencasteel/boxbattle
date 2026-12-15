import { Player } from "@/entities/Player";
import { Projectile } from "@/entities/Projectile";
import { Boss } from "@/entities/Boss";
import { BaseEntity } from "@/entities/BaseEntity";
import { ObjectPool } from "./ObjectPool";
import { World } from "./World";
import { MinionVisuals } from "./visuals/MinionVisuals";
import { BossVisuals } from "./visuals/BossVisuals";
import { BaseMinion } from "@/entities/BaseMinion";
import { drawGlow } from "./visuals/GlowSprites";
import { DamageNumbers } from "./visuals/DamageNumbers";

/** Total on-screen life of a slash arc (the hitbox itself lives 0.09s). */
const SLASH_LIFE = 0.2;
/** Time for the leading edge to complete its sweep (~80% of the arc is out on the very first frame). */
const SLASH_SWEEP = 0.04;
const ARC_STEPS = 22;

const DEG = Math.PI / 180;

interface SlashShape { a0: number; a1: number; cx: number; cy: number; rOut: number; thick: number; }
const SIDE_DOWN: SlashShape = { a0: -84 * DEG, a1: 74 * DEG, cx: -6, cy: 0, rOut: 110, thick: 44 };
const SIDE_UP: SlashShape = { a0: 74 * DEG, a1: -84 * DEG, cx: -6, cy: 0, rOut: 110, thick: 44 };
const UP: SlashShape = { a0: -170 * DEG, a1: -10 * DEG, cx: 0, cy: -6, rOut: 100, thick: 40 };
const DOWN: SlashShape = { a0: 10 * DEG, a1: 170 * DEG, cx: 0, cy: 6, rOut: 100, thick: 40 };

// Pre-allocated arc buffers: outer edge and inner edge points (x, y interleaved).
const outerPts = new Float32Array((ARC_STEPS + 1) * 2);
const innerPts = new Float32Array((ARC_STEPS + 1) * 2);
const bandPts = new Float32Array((ARC_STEPS + 1) * 2);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutCubic = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const easeInQuad = (v: number) => clamp01(v) * clamp01(v);

export class EntityRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  /** Set once renderForeground has been called: the overlay pass then owns the damage numbers. */
  private foregroundWired = false;

  /**
   * Draw order (back to front): boss -> minions -> projectiles -> the player's slash arc -> the player
   * (always above its own effects and above bullets, so the square never disappears) -> damage numbers.
   */
  public renderEntities(world: World, projectilePool: ObjectPool<Projectile>, alpha: number): void {
    if (world.boss) {
      BossVisuals.draw(this.ctx, world.boss as Boss, alpha);
    }

    for (const minion of world.minions) {
      MinionVisuals.draw(this.ctx, minion as BaseMinion, alpha);
    }

    const activeProjectiles = projectilePool.getActive();
    for (const proj of activeProjectiles) {
      proj.draw(this.ctx, alpha);
    }

    if (world.player) {
      const player = world.player as Player;
      if (!player.isDead && player.slashFxAge < SLASH_LIFE) {
        this.drawPlayerAttackVisual(player, alpha);
      }
      (world.player as BaseEntity).draw(this.ctx, alpha);
    }

    // Damage numbers stop with the killing blow: the death cinematic owns the screen.
    if (!this.foregroundWired && world.boss && !world.boss.isDead) {
      DamageNumbers.draw(this.ctx, (world.boss as Boss).damagePops, alpha);
    }
  }

  /**
   * Optional overlay pass for the world renderer to call AFTER particles: redraws the player square on
   * top of hit sparks / impact flashes and draws the damage numbers above everything in the arena.
   */
  public renderForeground(world: World, alpha: number): void {
    this.foregroundWired = true;
    if (world.player && !world.player.isDead) {
      (world.player as Player).visuals.drawForeground(this.ctx, alpha);
    }
    if (world.boss && !world.boss.isDead) {
      DamageNumbers.draw(this.ctx, (world.boss as Boss).damagePops, alpha);
    }
  }

  /**
   * Crisp two-layer crescent: an additive green body with a bright inner band, and a 3px white leading
   * edge that sweeps through the swing in ~4 frames, then the tail chases it and the arc burns out.
   */
  private drawPlayerAttackVisual(player: Player, alpha: number): void {
    const ctx = this.ctx;
    const age = player.slashFxAge + alpha / 60;
    if (age >= SLASH_LIFE) return;

    const dir = player.slashFxDirection;
    const shape = dir === "up" ? UP : dir === "down" ? DOWN : player.slashFxCount % 2 === 1 ? SIDE_DOWN : SIDE_UP;
    const facing = player.slashFxFacing;

    const drawX = player.previousPosition.x + (player.position.x - player.previousPosition.x) * alpha;
    const drawY = player.previousPosition.y + (player.position.y - player.previousPosition.y) * alpha;

    const sweep = shape.a1 - shape.a0;
    const lead = shape.a0 + sweep * easeOutCubic(age / SLASH_SWEEP);
    const trail = shape.a0 + sweep * easeInQuad((age - 0.025) / (SLASH_LIFE - 0.03));
    const span = lead - trail;
    if (Math.abs(span) < 0.02) return;

    const fade = 1 - clamp01((age - 0.09) / (SLASH_LIFE - 0.09));
    const thickScale = 0.55 + 0.45 * fade;

    // Build outer arc + tapered inner edge (thick near the lead, a point at both ends).
    for (let i = 0; i <= ARC_STEPS; i++) {
      const w = i / ARC_STEPS;
      const ang = trail + span * w;
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const shaped = Math.pow(w, 1.6);
      const taper = Math.pow(Math.sin(Math.PI * Math.min(0.999, shaped)), 0.75);
      const th = shape.thick * thickScale * taper;
      outerPts[i * 2] = shape.cx + c * shape.rOut;
      outerPts[i * 2 + 1] = shape.cy + s * shape.rOut;
      innerPts[i * 2] = shape.cx + c * (shape.rOut - th);
      innerPts[i * 2 + 1] = shape.cy + s * (shape.rOut - th);
      bandPts[i * 2] = shape.cx + c * (shape.rOut - th * 0.38);
      bandPts[i * 2 + 1] = shape.cy + s * (shape.rOut - th * 0.38);
    }

    ctx.save();
    ctx.translate(drawX, drawY);
    ctx.scale(facing, 1);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Layer 1: green crescent body.
    ctx.globalAlpha = 0.62 * fade + 0.1;
    ctx.fillStyle = "hsl(142, 90%, 48%)";
    this.traceBand(outerPts, innerPts);
    ctx.fill();

    // Layer 2: hot inner band hugging the edge.
    ctx.globalAlpha = 0.85 * fade + 0.1;
    ctx.fillStyle = "hsl(140, 100%, 74%)";
    this.traceBand(outerPts, bandPts);
    ctx.fill();

    // Speed lines inside the arc.
    ctx.globalAlpha = 0.5 * fade;
    ctx.strokeStyle = "hsl(142, 100%, 70%)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(shape.cx, shape.cy, shape.rOut - shape.thick * 0.95, trail + span * 0.25, trail + span * 0.85, span < 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(shape.cx, shape.cy, shape.rOut + 7, trail + span * 0.45, trail + span * 0.92, span < 0);
    ctx.stroke();

    // Layer 3: 3px white leading edge (full length faint, the front 55% crisp).
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = 0.55 * fade;
    ctx.lineWidth = 1.6;
    this.tracePolyline(outerPts, 0, ARC_STEPS);
    ctx.stroke();
    ctx.globalAlpha = Math.min(1, 0.25 + fade);
    ctx.lineWidth = 3;
    this.tracePolyline(outerPts, Math.floor(ARC_STEPS * 0.45), ARC_STEPS);
    ctx.stroke();

    // Lead-tip flare: brightest while the blade is still travelling, bigger on a connecting hit.
    const tipX = outerPts[ARC_STEPS * 2];
    const tipY = outerPts[ARC_STEPS * 2 + 1];
    const travelling = 1 - clamp01(age / (SLASH_SWEEP + 0.04));
    const hit = player.slashFxHit || (player.meleeComponent.hasHitEnemyThisSwing && age < 0.12);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.max(travelling, hit ? fade : 0);
    drawGlow(ctx, "white", tipX, tipY, hit ? 30 : 16);
    drawGlow(ctx, "player", tipX, tipY, hit ? 44 : 26);
    if (hit) {
      const r = 10 + (1 - fade) * 18;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(tipX - r * 1.6, tipY);
      ctx.lineTo(tipX, tipY - 2.5);
      ctx.lineTo(tipX + r * 1.6, tipY);
      ctx.lineTo(tipX, tipY + 2.5);
      ctx.closePath();
      ctx.moveTo(tipX, tipY - r);
      ctx.lineTo(tipX + 2.5, tipY);
      ctx.lineTo(tipX, tipY + r);
      ctx.lineTo(tipX - 2.5, tipY);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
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
