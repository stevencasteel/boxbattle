import { UNITS } from "@/core/Units";
import { TrigLUT } from "@/core/TrigLUT";
import type { GhostFrame } from "@/entities/components/DashComponent";
import { drawGlow } from "@/core/visuals/GlowSprites";

const TAU = Math.PI * 2;
const DASH_BURST_LIFE = 0.28;
const GHOST_FILL = "hsl(142, 95%, 50%)";
const GHOST_EDGE = "hsl(140, 100%, 82%)";
const DASH_GREEN = "hsl(142, 100%, 68%)";
const HEAL_STROKE = "hsl(280, 100%, 75%)";

interface SegmentBuffer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

interface ChargeSegmentBuffer {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
}

const MAX_SEGMENTS = 256;

const healBackBuffer: SegmentBuffer[] = Array.from({ length: MAX_SEGMENTS }, () => ({ x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0 }));
const healFrontBuffer: SegmentBuffer[] = Array.from({ length: MAX_SEGMENTS }, () => ({ x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0 }));

const chargeBackBuffer: ChargeSegmentBuffer[] = Array.from({ length: MAX_SEGMENTS }, () => ({ x1: 0, y1: 0, x2: 0, y2: 0, color: "", width: 0 }));
const chargeFrontBuffer: ChargeSegmentBuffer[] = Array.from({ length: MAX_SEGMENTS }, () => ({ x1: 0, y1: 0, x2: 0, y2: 0, color: "", width: 0 }));

const ORBITS = [
  { psi: 0.1, phi: 0.38, speed: 0.005 },
  { psi: Math.PI / 4, phi: 0.52, speed: -0.004 },
  { psi: -Math.PI / 4, phi: 0.52, speed: 0.003 }
];

const ACTIVE_RINGS_LVL2 = [
  { orbitIndex: 0, color: "rgba(255, 255, 255, 0.85)" },
  { orbitIndex: 1, color: "rgba(140, 255, 175, 0.85)" },
  { orbitIndex: 2, color: "rgba(34, 197, 94, 0.95)" }
];

const ACTIVE_RINGS_LVL1 = [
  { orbitIndex: 0, color: "rgba(200, 255, 215, 0.65)" },
  { orbitIndex: 2, color: "rgba(34, 197, 94, 0.75)" }
];

export class PlayerFxRenderer {
  public static prepareHealSegments(
    nowTime: number,
    progress: number,
    outCounts: { back: number; front: number }
  ): void {
    const segmentsCount = 120;
    const loops = 4.0;
    const maxAngle = loops * Math.PI * 2;
    const rotationOffset = nowTime * 0.008;
    const coilHeight = progress * 67.2;

    let backIdx = 0;
    let frontIdx = 0;

    for (let i = 0; i < segmentsCount; i++) {
      const t1 = i / segmentsCount;
      const t2 = (i + 1) / segmentsCount;

      const angle1 = t1 * maxAngle + rotationOffset;
      const angle2 = t2 * maxAngle + rotationOffset;

      const r1 = (33.6 * (1 - t1 * 0.3)) + TrigLUT.sin(nowTime * 0.03 + t1 * 8) * 2;
      const r2 = (33.6 * (1 - t2 * 0.3)) + TrigLUT.sin(nowTime * 0.03 + t2 * 8) * 2;

      const x1 = r1 * TrigLUT.cos(angle1);
      const y1 = -t1 * coilHeight + r1 * TrigLUT.sin(angle1) * 0.28;

      const x2 = r2 * TrigLUT.cos(angle2);
      const y2 = -t2 * coilHeight + r2 * TrigLUT.sin(angle2) * 0.28;

      const midAngle = (angle1 + angle2) / 2;
      const isBehind = TrigLUT.sin(midAngle) < 0;

      const segmentAlpha = (1.0 - t1 * 0.25) * progress;

      if (isBehind) {
        if (backIdx < MAX_SEGMENTS) {
          const seg = healBackBuffer[backIdx];
          seg.x1 = x1;
          seg.y1 = y1;
          seg.x2 = x2;
          seg.y2 = y2;
          seg.alpha = segmentAlpha;
          backIdx++;
        }
      } else {
        if (frontIdx < MAX_SEGMENTS) {
          const seg = healFrontBuffer[frontIdx];
          seg.x1 = x1;
          seg.y1 = y1;
          seg.x2 = x2;
          seg.y2 = y2;
          seg.alpha = segmentAlpha;
          frontIdx++;
        }
      }
    }

    outCounts.back = backIdx;
    outCounts.front = frontIdx;
  }

  public static renderHealBuffer(ctx: CanvasRenderingContext2D, isBehind: boolean, count: number, progress: number): void {
    if (count === 0) return;
    const buffer = isBehind ? healBackBuffer : healFrontBuffer;

    ctx.save();

    // Additive violet coil (alpha carries the progress; no per-frame gradient allocation).
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.max(0, Math.min(1, progress * 0.9));
    ctx.strokeStyle = HEAL_STROKE;
    ctx.lineCap = "round";

    // Draw wider outer core glow
    ctx.beginPath();
    for (let s = 0; s < count; s++) {
      const seg = buffer[s];
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // Draw inner core path
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.restore();
  }

  public static prepareChargeSegments(
    nowTime: number,
    chargeTimer: number,
    playerHeight: number,
    outCounts: { back: number; front: number }
  ): void {
    const chargeProgress = Math.max(0, Math.min(1.0, chargeTimer / UNITS.CHARGE_LVL2_TIME));
    const isLvl2 = chargeTimer >= UNITS.CHARGE_LVL2_TIME;

    const baseRadius = (playerHeight * 0.35) + chargeProgress * 10;
    const localCenterX = 0;
    const localCenterY = -playerHeight / 2;

    const activeRings = isLvl2 ? ACTIVE_RINGS_LVL2 : ACTIVE_RINGS_LVL1;

    let backIdx = 0;
    let frontIdx = 0;

    for (let s = 0; s < activeRings.length; s++) {
      const ringConfig = activeRings[s];
      const orbit = ORBITS[ringConfig.orbitIndex];
      const segments = 32;
      const step = (Math.PI * 2) / segments;
      const rotationSpeed = orbit.speed * nowTime;
      const ringColor = ringConfig.color;

      const lineWidth = isLvl2 ? (s === 2 ? 2.5 : 1.5) : 1.2;

      for (let i = 0; i < segments; i++) {
        const theta1 = i * step + rotationSpeed;
        const theta2 = (i + 1) * step + rotationSpeed;

        const noise1 = TrigLUT.sin(theta1 * 5 + nowTime * 0.04) * 3 * chargeProgress;
        const noise2 = TrigLUT.sin(theta2 * 5 + nowTime * 0.04) * 3 * chargeProgress;

        const r1 = baseRadius + noise1 + s * 9.6 * chargeProgress;
        const r2 = baseRadius + noise2 + s * 9.6 * chargeProgress;

        const x0_1 = r1 * TrigLUT.cos(theta1);
        const y0_1 = r1 * TrigLUT.sin(theta1);
        
        const x1_1 = x0_1 * TrigLUT.cos(orbit.psi);
        const y1_1 = y0_1;
        const z1_1 = -x0_1 * TrigLUT.sin(orbit.psi);

        const x2_1 = x1_1;
        const y2_1 = y1_1 * TrigLUT.cos(orbit.phi) - z1_1 * TrigLUT.sin(orbit.phi);
        const z2_1 = y1_1 * TrigLUT.sin(orbit.phi) + z1_1 * TrigLUT.cos(orbit.phi);

        const x0_2 = r2 * TrigLUT.cos(theta2);
        const y0_2 = r2 * TrigLUT.sin(theta2);

        const x1_2 = x0_2 * TrigLUT.cos(orbit.psi);
        const y1_2 = y0_2;
        const z1_2 = -x0_2 * TrigLUT.sin(orbit.psi);

        const x2_2 = x1_2;
        const y2_2 = y1_2 * TrigLUT.cos(orbit.phi) - z1_2 * TrigLUT.sin(orbit.phi);
        const z2_2 = y1_2 * TrigLUT.sin(orbit.phi) + z1_2 * TrigLUT.cos(orbit.phi);

        const p1_x = localCenterX + x2_1;
        const p1_y = localCenterY + y2_1;
        const p1_z = z2_1;

        const p2_x = localCenterX + x2_2;
        const p2_y = localCenterY + y2_2;
        const p2_z = z2_2;

        const midZ = (p1_z + p2_z) / 2;

        if (midZ < 0) {
          if (backIdx < MAX_SEGMENTS) {
            const seg = chargeBackBuffer[backIdx];
            seg.x1 = p1_x;
            seg.y1 = p1_y;
            seg.x2 = p2_x;
            seg.y2 = p2_y;
            seg.color = ringColor;
            seg.width = lineWidth;
            backIdx++;
          }
        } else {
          if (frontIdx < MAX_SEGMENTS) {
            const seg = chargeFrontBuffer[frontIdx];
            seg.x1 = p1_x;
            seg.y1 = p1_y;
            seg.x2 = p2_x;
            seg.y2 = p2_y;
            seg.color = ringColor;
            seg.width = lineWidth;
            frontIdx++;
          }
        }
      }
    }

    outCounts.back = backIdx;
    outCounts.front = frontIdx;
  }

  public static renderChargeBuffer(ctx: CanvasRenderingContext2D, isBehind: boolean, count: number): void {
    if (count === 0) return;
    const buffer = isBehind ? chargeBackBuffer : chargeFrontBuffer;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    let currentStyle = "";
    let currentWidth = 1.0;

    ctx.beginPath();
    for (let s = 0; s < count; s++) {
      const seg = buffer[s];
      if (seg.color !== currentStyle || seg.width !== currentWidth) {
        if (s > 0) {
          ctx.stroke();
        }
        currentStyle = seg.color;
        currentWidth = seg.width;
        ctx.strokeStyle = currentStyle;
        ctx.lineWidth = currentWidth;
        ctx.beginPath();
      }
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Dash afterimages: flat additive green silhouettes of the player's pose, newest brightest,
   * ~19px apart (one per tick at dash speed). World space, drawn beneath the live body.
   */
  public static renderDashGhosts(ctx: CanvasRenderingContext2D, ghosts: ReadonlyArray<GhostFrame>, width: number, height: number): void {
    const n = ghosts.length;
    if (n === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "miter";
    for (let i = 0; i < n; i++) {
      const g = ghosts[i];
      const rank = (i + 1) / n;
      const a = Math.max(0, Math.min(1, g.opacity)) * (0.65 + 0.35 * rank);
      if (a <= 0.01) continue;
      // Older images shrink slightly so each one keeps a distinct edge.
      const shrink = 0.8 + 0.2 * rank;
      const w = width * g.scaleX * shrink;
      const h = height * g.scaleY * shrink;
      const x0 = g.x - w / 2;
      const y0 = g.y + height / 2 - h;
      ctx.globalAlpha = a * 0.7;
      ctx.fillStyle = GHOST_FILL;
      ctx.fillRect(x0, y0, w, h);
      ctx.globalAlpha = a;
      ctx.strokeStyle = GHOST_EDGE;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 1, y0 + 1, w - 2, h - 2);
    }
    ctx.restore();
  }

  /** Dash-start burst: green shock ring, white inner ring and a cone of streaks kicked out behind. */
  public static renderDashBurst(ctx: CanvasRenderingContext2D, age: number, x: number, y: number, dirX: number, dirY: number): void {
    if (age >= DASH_BURST_LIFE) return;
    const k = age / DASH_BURST_LIFE;
    const e = 1 - Math.pow(1 - k, 3);
    const fade = 1 - k;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    ctx.globalAlpha = fade * 0.8;
    drawGlow(ctx, "player", x, y, 18 + 46 * fade);

    ctx.globalAlpha = fade;
    ctx.strokeStyle = DASH_GREEN;
    ctx.lineWidth = 7 * fade + 1;
    ctx.beginPath();
    ctx.arc(x, y, 16 + 80 * e, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5 * fade + 0.5;
    ctx.beginPath();
    ctx.arc(x, y, 8 + 46 * e, 0, TAU);
    ctx.stroke();

    const back = Math.atan2(-dirY, -dirX);
    ctx.strokeStyle = GHOST_EDGE;
    ctx.lineWidth = 3 * fade + 1;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const ang = back + i * 0.34;
      const r0 = 16 + 34 * e;
      const r1 = r0 + 30 * fade + 10;
      ctx.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0);
      ctx.lineTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1);
    }
    ctx.stroke();
    ctx.restore();
  }

  /** Speed lines streaming off the trailing edge while dashing (local space, centre of the body at 0,0). */
  public static renderDashSpeedLines(ctx: CanvasRenderingContext2D, dirX: number, dirY: number, halfW: number, halfH: number, time: number): void {
    const back = Math.atan2(-dirY, -dirX);
    const c = Math.cos(back);
    const s = Math.sin(back);
    const horizontal = Math.abs(dirX) > Math.abs(dirY);
    const along = horizontal ? halfW : halfH;
    const across = horizontal ? halfH : halfW;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    // Comet wedge: a tapered green energy wake streaming off the trailing face.
    const wake = 128;
    ctx.globalAlpha = 0.38;
    ctx.fillStyle = GHOST_FILL;
    ctx.beginPath();
    ctx.moveTo(c * along - s * across, s * along + c * across);
    ctx.lineTo(c * (along + wake), s * (along + wake));
    ctx.lineTo(c * along + s * across, s * along - c * across);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = GHOST_EDGE;
    ctx.beginPath();
    ctx.moveTo(c * along - s * across * 0.45, s * along + c * across * 0.45);
    ctx.lineTo(c * (along + wake * 0.7), s * (along + wake * 0.7));
    ctx.lineTo(c * along + s * across * 0.45, s * along - c * across * 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = GHOST_EDGE;
    for (let i = 0; i < 5; i++) {
      const lane = (i - 2) * across * 0.5;
      const jitter = TrigLUT.sin(time * 0.05 + i * 1.7) * 8;
      const start = along + 6 + jitter;
      const len = 70 + ((i * 41) % 60);
      ctx.globalAlpha = 0.7 - Math.abs(i - 2) * 0.12;
      ctx.lineWidth = i % 2 === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(c * start - s * lane, s * start + c * lane);
      ctx.lineTo(c * (start + len) - s * lane, s * (start + len) + c * lane);
      ctx.stroke();
    }
    ctx.restore();
  }
}
