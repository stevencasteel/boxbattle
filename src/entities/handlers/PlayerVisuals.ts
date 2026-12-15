import { Software3DRenderer } from "../../core/visuals/Software3DRenderer";
import { Player } from "@/entities/Player";
import { PlayerFxRenderer } from "@/core/effects/PlayerFxRenderer";
import { UNITS } from "@/core/Units";
import { setVec } from "@/core/VecUtils";
import { TrigLUT } from "@/core/TrigLUT";
import { drawGlow } from "@/core/visuals/GlowSprites";

const PLAYER_GREEN = "hsl(142, 71%, 58%)";
// Per-frame scratch (no allocation in draw).
const healCounts = { back: 0, front: 0 };
const chargeCounts = { back: 0, front: 0 };
const FLASH_WHITE = "hsl(0, 0%, 100%)";
/** Dash: white-hot rim around a body tinted toward white (cools back to green over the dash). */
const DASH_RIM = "#ffffff";
/** Figure-ground for the square: a thin near-black band, then a 2px bright rim, then the body. */
const PLAYER_OUTLINE = "rgba(2, 10, 6, 0.92)";
/** Opaque outline ink for the overlay pass (its opacity is set through globalAlpha). */
const PLAYER_OUTLINE_INK = "rgb(2, 10, 6)";
/** Opacity of a layer drawn twice at `a` (the square used to be painted in both passes). */
const twice = (a: number) => 1 - (1 - a) * (1 - a);
const PLAYER_RIM = "hsl(138, 100%, 88%)";
const PLAYER_RIM_HURT = "hsl(0, 0%, 100%)";

const AURA_COLORS = [
  'hsla(280, 90%, 25%, 0.35)',
  'hsla(285, 95%, 45%, 0.55)',
  'hsla(290, 100%, 75%, 0.8)',
  'hsla(0, 0%, 100%, 0.95)'
];

const chargeGradCache = document.createElement("canvas");
chargeGradCache.width = 64;
chargeGradCache.height = 64;
const chargeGradCtx = chargeGradCache.getContext("2d")!;
const chargeGrad = chargeGradCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
chargeGrad.addColorStop(0.0, '#ffffff');
chargeGrad.addColorStop(0.3, 'hsl(142, 100%, 80%)');
chargeGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
chargeGradCtx.fillStyle = chargeGrad;
chargeGradCtx.fillRect(0, 0, 64, 64);

const chargeGradLvl2 = chargeGradCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
chargeGradLvl2.addColorStop(0.0, '#ffffff');
chargeGradLvl2.addColorStop(0.3, 'hsl(142, 100%, 75%)');
chargeGradLvl2.addColorStop(1.0, 'rgba(255,255,255,0)');
const chargeGradLvl2Canvas = document.createElement("canvas");
chargeGradLvl2Canvas.width = 64;
chargeGradLvl2Canvas.height = 64;
const chargeGradLvl2Ctx = chargeGradLvl2Canvas.getContext("2d")!;
chargeGradLvl2Ctx.fillStyle = chargeGradLvl2;
chargeGradLvl2Ctx.fillRect(0, 0, 64, 64);

const drawPt = { x: 0, y: 0 };

export class PlayerVisuals {
  private player: Player;

  constructor(player: Player) {
    this.player = player;
  }

  public updateRotation() {
    if (this.player.isCharging) return;

    if (this.player.isDashing) {
      // Hold a stretch along the dash axis while dashing (energy acting on the square, not a new shape).
      const dash = this.player.dashComponent;
      const horizontal = Math.abs(dash.dashDirectionX) >= Math.abs(dash.dashDirectionY);
      const diagonal = dash.dashDirectionX !== 0 && dash.dashDirectionY !== 0;
      // Held dash stretch (render-only, collision stays 40x40): ~1.3 along the dash, ~0.75 across.
      if (diagonal) setVec(this.player.targetVisualScale, 1.14, 0.88);
      else if (horizontal) setVec(this.player.targetVisualScale, 1.3, 0.75);
      else setVec(this.player.targetVisualScale, 0.75, 1.3);
      this.player.targetRotation = 0;
      return;
    }

    setVec(this.player.targetVisualScale, 1.0, 1.0);
    if (!this.player.physics.isGrounded) {
      this.player.targetRotation = Math.sign(this.player.velocity.x) * Math.min(0.08, (Math.abs(this.player.velocity.x) / 1000) * 0.08);
    } else {
      const moveAxis = this.player.inputReceiver.getAxis("MOVE_LEFT", "MOVE_RIGHT");
      this.player.targetRotation = moveAxis * 0.12;
    }
  }

  /**
   * The square itself (local space: feet at 0,0, already rotated): near-black band, 2px bright rim,
   * then the lit body. Always drawn above the player's own effects.
   *
   * `overlay`: the single copy drawn by the foreground pass. The square used to be painted twice (once
   * with its effects, once above the particles), so its translucent layers (the outline band, the
   * i-frame blink) take the opacity of two stacked copies: the look is unchanged at half the cost.
   */
  private drawSquare(ctx: CanvasRenderingContext2D, bodyOpacity: number, dashing: boolean, overlay: boolean) {
    // Mid-dash the yaw is capped: a flat, stretched silhouette reads as speed (a tumbling box does not).
    const yawV = (this.player.velocity.x / 1120) * 0.35;
    const bodyYaw = 0.15 * this.player.facingDirection + (dashing ? Math.max(-0.12, Math.min(0.12, yawV)) : yawV);
    const bodyPitch = 0.08 + (this.player.velocity.y / 1200) * 0.22;
    const pw = this.player.size.width;
    const ph = this.player.size.height;
    const psx = this.player.visualScale.x;
    const psy = this.player.visualScale.y;
    const hurtFlash = this.player.health.isFlashing();
    const box = Software3DRenderer.BOX_GEOMETRY;
    // Heat: 1 at launch, cooling to 0 as the dash ends (the body burns white-hot, then greens again).
    const heat = dashing ? Math.max(0, Math.min(1, this.player.dashComponent.dashTimer / UNITS.DASH_DURATION)) : 0;
    const body = hurtFlash ? FLASH_WHITE : dashing ? Software3DRenderer.hsl(140, 100, Math.round(70 + 12 * heat)) : PLAYER_GREEN;
    const layerOpacity = overlay ? twice(bodyOpacity) : bodyOpacity;
    if (overlay) {
      Software3DRenderer.drawSilhouette(ctx, box, 0, 0, pw, ph, psx, psy, bodyYaw, bodyPitch, 0, PLAYER_OUTLINE_INK, twice(bodyOpacity * 0.9 * 0.92), "feet", dashing ? 10 : 8);
    } else {
      Software3DRenderer.drawSilhouette(ctx, box, 0, 0, pw, ph, psx, psy, bodyYaw, bodyPitch, 0, PLAYER_OUTLINE, bodyOpacity * 0.9, "feet", dashing ? 10 : 8);
    }
    Software3DRenderer.drawSilhouette(
      ctx, box, 0, 0, pw, ph, psx, psy, bodyYaw, bodyPitch, 0,
      hurtFlash ? PLAYER_RIM_HURT : dashing ? DASH_RIM : PLAYER_RIM, layerOpacity, "feet", dashing ? 5 : 4
    );
    Software3DRenderer.drawGeometry(ctx, box, 0, 0, pw, ph, psx, psy, bodyYaw, bodyPitch, 0, body, layerOpacity, "feet");
    if (dashing && !hurtFlash) {
      // White-hot: an additive white pass over the lit body (mint-white at launch, cooling to green).
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      Software3DRenderer.drawSilhouette(ctx, box, 0, 0, pw, ph, psx, psy, bodyYaw, bodyPitch, 0, DASH_RIM, bodyOpacity * (0.18 + 0.42 * heat), "feet", 0);
      ctx.restore();
    }
  }

  /** Interpolated draw position of the square, including the render-only melee recoil kick. */
  private drawPos(alpha: number, out: { x: number; y: number }) {
    const p = this.player;
    out.x = p.previousPosition.x + (p.position.x - p.previousPosition.x) * alpha + p.hitRecoilX;
    out.y = p.previousPosition.y + (p.position.y - p.previousPosition.y) * alpha;
  }

  private bodyOpacity(nowTime: number): number {
    // I-frame shimmer: a steady blink while invincible that accelerates in the last 0.35s,
    // so the player can read exactly when they become vulnerable again.
    const iFrames = this.player.health.getInvincibilityRemaining();
    if (iFrames > 0 && !this.player.health.isFlashing()) {
      const hz = iFrames < 0.35 ? 22 : 10;
      return Math.sin(nowTime * 0.001 * hz * Math.PI * 2) > 0 ? 1.0 : 0.3;
    }
    return 1.0;
  }

  /**
   * The square alone, for the overlay pass above particles (the entity pass then draws only the
   * player's effects: see `draw(..., withSquare = false)`).
   */
  public drawForeground(ctx: CanvasRenderingContext2D, alpha?: number) {
    if (this.player.isDead) return;
    const alphaVal = alpha !== undefined ? alpha : 1.0;
    this.drawPos(alphaVal, drawPt);
    ctx.save();
    ctx.translate(drawPt.x, drawPt.y + this.player.size.height / 2);
    ctx.rotate(this.player.previousRotation + (this.player.rotation - this.player.previousRotation) * alphaVal);
    this.drawSquare(ctx, this.bodyOpacity(performance.now()), this.player.isDashing, true);
    ctx.restore();
  }

  /**
   * The player's effects and (with `withSquare`) the square between its back and front effects. The
   * world renderer passes `withSquare = false` once its foreground pass draws the square on top, so the
   * square is painted exactly once per frame.
   */
  public draw(ctx: CanvasRenderingContext2D, alpha?: number, withSquare = true) {
    if (this.player.isDead) return;

    const alphaVal = alpha !== undefined ? alpha : 1.0;
    this.drawPos(alphaVal, drawPt);
    const drawX = drawPt.x;
    const drawY = drawPt.y;

    const dash = this.player.dashComponent;
    const halfW = (this.player.size.width * this.player.visualScale.x) / 2;
    const halfH = (this.player.size.height * this.player.visualScale.y) / 2;
    PlayerFxRenderer.renderDashBurst(ctx, dash.burstAge + alphaVal / 60, dash.burstX, dash.burstY, dash.burstDirX, dash.burstDirY, dash.burstGrounded);
    // Afterimages: hollow mint echoes behind the body, only while dashing (killed on dash end).
    if (dash.isDashing) {
      PlayerFxRenderer.renderDashGhosts(
        ctx, dash.ghosts, this.player.size.width, this.player.size.height,
        drawX, drawY + this.player.size.height / 2 - halfH, halfW, halfH,
        dash.dashDirectionX, dash.dashDirectionY, alphaVal / 60
      );
    }

    if (this.player.doubleJumpDiskTimer > 0) {
      const p = 1.0 - this.player.doubleJumpDiskTimer / 0.22;
      const alphaDisk = (1.0 - p) * 0.8;
      const radius = 18 + p * 44;

      ctx.save();
      ctx.translate(this.player.doubleJumpDiskPos.x, this.player.doubleJumpDiskPos.y);

      ctx.strokeStyle = Software3DRenderer.hsla(142, 71, 58, alphaDisk);
      ctx.lineWidth = 2.5;

      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = Software3DRenderer.hsla(142, 100, 80, alphaDisk * 0.5);
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 0.6, radius * 0.6 * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }

    const feetY = drawY + this.player.size.height / 2;

    const nowTime = performance.now();
    healCounts.back = healCounts.front = 0;
    chargeCounts.back = chargeCounts.front = 0;

    if (this.player.isHealing) {
      const progress = Math.max(0, Math.min(1.0, (UNITS.HEAL_DURATION - this.player.healComponent.healTimer) / UNITS.HEAL_DURATION));
      PlayerFxRenderer.prepareHealSegments(nowTime, progress, healCounts);
    }

    if (this.player.isCharging) {
      PlayerFxRenderer.prepareChargeSegments(nowTime, this.player.chargeTimer, this.player.size.height, chargeCounts);
    }

    const bodyOpacity = this.bodyOpacity(nowTime);

    const dashing = this.player.isDashing;
    if (dashing) {
      // Centre of the stretched body (feet-pivoted: it sits on the floor line).
      const bodyCY = drawY + this.player.size.height / 2 - halfH;
      const heat = Math.max(0, Math.min(1, dash.dashTimer / UNITS.DASH_DURATION));
      ctx.save();
      ctx.translate(drawX, bodyCY);
      PlayerFxRenderer.renderDashSpeedLines(ctx, dash.dashDirectionX, dash.dashDirectionY, halfW, halfH, nowTime);
      // White-hot bloom hugging the body (additive, compact: the square stays the crispest thing here).
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.5;
      drawGlow(ctx, "player", 0, 0, 58);
      ctx.globalAlpha = 0.35 + 0.4 * heat;
      drawGlow(ctx, "white", 0, 0, 30 + 8 * heat);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(drawX, feetY);
    ctx.rotate(this.player.previousRotation + (this.player.rotation - this.player.previousRotation) * alphaVal);

    if (this.player.isHealing) {
      ctx.save();
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      const progress = Math.max(0, Math.min(1.0, (UNITS.HEAL_DURATION - this.player.healComponent.healTimer) / UNITS.HEAL_DURATION));
      PlayerFxRenderer.renderHealBuffer(ctx, true, healCounts.back, progress);
      ctx.restore();
    }

    if (this.player.isCharging) {
      ctx.save();
      ctx.lineCap = "round";
      PlayerFxRenderer.renderChargeBuffer(ctx, true, chargeCounts.back);
      ctx.restore();
    }

    if (withSquare) this.drawSquare(ctx, bodyOpacity, dashing, false);

    if (dashing) {
      // White-hot leading face: the dash reads as a charge of pure energy in its travel direction.
      const w = this.player.size.width * this.player.visualScale.x;
      const h = this.player.size.height * this.player.visualScale.y;
      const fx = dash.dashDirectionX;
      const fy = dash.dashDirectionY;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "#ffffff";
      ctx.lineCap = "round";
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (Math.abs(fx) >= Math.abs(fy)) {
        const ex = (fx >= 0 ? 1 : -1) * (w / 2);
        ctx.moveTo(ex, -h + 2);
        ctx.lineTo(ex, -2);
      } else {
        const ey = fy < 0 ? -h : 0;
        ctx.moveTo(-w / 2 + 2, ey);
        ctx.lineTo(w / 2 - 2, ey);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (this.player.healingCharges === this.player.maxHealingCharges) {
      ctx.save();
      const orbitTime = nowTime * 0.0028;
      ctx.fillStyle = "hsla(280, 100%, 75%, 0.45)";
      const numSparks = 3;
      const radius = 28;
      const centerLocalY = -this.player.size.height / 2;
      for (let i = 0; i < numSparks; i++) {
        const angle = orbitTime + (i * Math.PI * 2) / numSparks;
        const rx = Math.cos(angle) * radius;
        const ry = centerLocalY + Math.sin(angle) * radius * 0.35;
        ctx.fillRect(rx - 2.5, ry - 2.5, 5, 5);
      }
      ctx.restore();
    }

    const localCenterX = 0;
    const localCenterY = -this.player.size.height / 2;

    if (this.player.isHealing) {
      ctx.save();
      const progress = Math.max(0, Math.min(1.0, (UNITS.HEAL_DURATION - this.player.healComponent.healTimer) / UNITS.HEAL_DURATION));
      const baseW = this.player.size.width * (1.15 + progress * 0.75);
      const baseH = this.player.size.height * (1.1 + progress * 0.55);

      ctx.globalCompositeOperation = "lighter";

      AURA_COLORS.forEach((color, layerIdx) => {
        ctx.fillStyle = color;
        ctx.beginPath();

        const scaleFactor = 1.0 - layerIdx * 0.22;
        const width = baseW * scaleFactor;
        const height = baseH * scaleFactor;

        const bottomY = 0;
        const topY = -height;

        ctx.moveTo(-width / 2, bottomY);

        const leftSteps = 8;
        for (let j = 1; j <= leftSteps; j++) {
          const t = j / leftSteps;
          const currentY = bottomY - height * t;
          const angle = nowTime * 0.055 + j * 2.3 + layerIdx * 1.5;
          const spikeDist = (12 + progress * 16) * (1 - t * 0.5) * TrigLUT.sin(angle);
          const currentX = -width / 2 * (1 - t) + spikeDist;
          ctx.lineTo(currentX, currentY);
        }

        ctx.lineTo(0, topY);

        const rightSteps = 8;
        for (let j = rightSteps - 1; j >= 0; j--) {
          const t = j / rightSteps;
          const currentY = bottomY - height * t;
          const angle = nowTime * 0.055 + j * 2.3 + layerIdx * 1.5 + Math.PI;
          const spikeDist = (12 + progress * 16) * (1 - t * 0.5) * TrigLUT.sin(angle);
          const currentX = width / 2 * (1 - t) + spikeDist;
          ctx.lineTo(currentX, currentY);
        }

        ctx.lineTo(width / 2, bottomY);
        ctx.closePath();
        ctx.fill();
      });

      ctx.restore();

      ctx.save();
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      PlayerFxRenderer.renderHealBuffer(ctx, false, healCounts.front, progress);
      ctx.restore();
    }

    if (this.player.isCharging) {
      const chargeProgress = Math.max(0, Math.min(1.0, this.player.chargeTimer / UNITS.CHARGE_LVL2_TIME));
      const isLvl2 = this.player.chargeTimer >= UNITS.CHARGE_LVL2_TIME;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const coreRadius = (8 + chargeProgress * 14);
      const gradCanvas = isLvl2 ? chargeGradLvl2Canvas : chargeGradCache;
      ctx.drawImage(gradCanvas, localCenterX - coreRadius, localCenterY - coreRadius, coreRadius * 2, coreRadius * 2);

      ctx.save();
      ctx.lineCap = "round";
      PlayerFxRenderer.renderChargeBuffer(ctx, false, chargeCounts.front);
      ctx.restore();

      if (chargeProgress > 0.5) {
        const dischargeCount = isLvl2 ? 3 : 1;
        ctx.strokeStyle = isLvl2 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(132, 239, 158, 0.8)';
        ctx.lineWidth = isLvl2 ? 1.5 : 1.0;

        for (let d = 0; d < dischargeCount; d++) {
          if (TrigLUT.random() < 0.35) {
            const startAngle = TrigLUT.random() * Math.PI * 2;
            const rMax = (this.player.size.height * 0.35) + 20 * chargeProgress;

            ctx.beginPath();
            const cx = localCenterX + TrigLUT.cos(startAngle) * rMax;
            const cy = localCenterY + TrigLUT.sin(startAngle) * rMax;
            ctx.moveTo(cx, cy);

            const steps = 3;
            for (let s = 1; s <= steps; s++) {
              const t = s / steps;
              const nextAngle = startAngle + (TrigLUT.random() * 0.6 - 0.3);
              const nextRadius = rMax * (1.0 - t);
              const targetX = localCenterX + TrigLUT.cos(nextAngle) * nextRadius;
              const targetY = localCenterY + TrigLUT.sin(nextAngle) * nextRadius;

              ctx.lineTo(targetX, targetY);
            }
            ctx.stroke();
          }
        }
      }

      ctx.restore();
    }

    ctx.restore();
  }
}
