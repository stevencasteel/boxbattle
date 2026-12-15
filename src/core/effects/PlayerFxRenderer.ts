import { UNITS } from "@/core/Units";
import { TrigLUT } from "@/core/TrigLUT";
import type { GhostFrame } from "@/entities/components/DashComponent";
import { drawGlow } from "@/core/visuals/GlowSprites";

const DASH_BURST_LIFE = 0.28;
const GHOST_FILL = "hsl(142, 100%, 60%)";
const GHOST_SHADOW = "rgba(2, 12, 6, 0.85)";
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
   * Dash afterimages: DISCRETE fading squares along the dash path (pure squares, ~20px of clear air
   * between them, newest brightest and largest). Any afterimage whose box touches the live body's
   * (stretched) box is skipped, so the trail never smears over the square itself. World space, drawn
   * beneath the live body: a dark border, an additive green body, a bright edge and a white top lip.
   */
  public static renderDashGhosts(
    ctx: CanvasRenderingContext2D, ghosts: ReadonlyArray<GhostFrame>, width: number, height: number,
    bodyX: number, bodyCY: number, bodyHalfW: number, bodyHalfH: number
  ): void {
    const n = ghosts.length;
    if (n === 0) return;
    const half = height / 2;
    ctx.save();
    ctx.lineJoin = "miter";
    for (let i = 0; i < n; i++) {
      const g = ghosts[i];
      const life = Math.max(0, Math.min(1, g.opacity));
      if (life <= 0.03) continue;
      // Afterimages shrink a little as they fade (a comet tail, never a block of colour).
      const size = width * g.scale * (0.84 + 0.16 * life);
      const hs = size / 2;
      const cy = g.feet ? g.y + half - hs : g.y;
      if (Math.abs(g.x - bodyX) < bodyHalfW + hs + 3 && Math.abs(cy - bodyCY) < bodyHalfH + hs + 3) continue;
      const x0 = g.x - hs;
      const y0 = cy - hs;

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = life * 0.7;
      ctx.fillStyle = GHOST_SHADOW;
      ctx.fillRect(x0 - 2, y0 - 2, size + 4, size + 4);

      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = Math.min(1, 0.2 + life * 0.9);
      ctx.fillStyle = GHOST_FILL;
      ctx.fillRect(x0, y0, size, size);

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = Math.min(1, life * 1.1);
      ctx.strokeStyle = GHOST_EDGE;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 1, y0 + 1, size - 2, size - 2);
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = life * 0.8;
      ctx.fillRect(x0 + 2, y0 + 2, size - 4, 2);
    }
    ctx.restore();
  }

  /**
   * Dash-start kick, anchored at the launch point and thrown BEHIND it: a white-hot core flash, a
   * compact shock ring, a fan of nine radial spokes opening backward and (from the ground) a skid of
   * floor sparks. Nothing is drawn ahead of the launch point, so it never covers the departing body.
   */
  public static renderDashBurst(ctx: CanvasRenderingContext2D, age: number, x: number, y: number, dirX: number, dirY: number, grounded: boolean): void {
    if (age >= DASH_BURST_LIFE) return;
    const k = age / DASH_BURST_LIFE;
    // Fast-out expansion: most of the burst's reach is there within the first few frames.
    const e = 1 - Math.pow(1 - k, 4);
    const fade = 1 - k;
    const back = Math.atan2(-dirY, -dirX);
    const bx = x - dirX * 10;
    const by = y - dirY * 10;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    // White-hot core flash where the square pushed off (brightest on the freeze frames).
    ctx.globalAlpha = fade * fade;
    drawGlow(ctx, "white", bx, by, 40 * (1 - 0.5 * k));
    ctx.globalAlpha = fade * 0.75;
    drawGlow(ctx, "player", bx, by, 36 + 40 * e);

    // Faint full ring (the burst reads as radial) under a bright back-half shock ring.
    const ringR = 16 + 50 * e;
    ctx.globalAlpha = fade * 0.4;
    ctx.strokeStyle = GHOST_EDGE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, ringR + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = DASH_GREEN;
    ctx.lineWidth = 5 * fade + 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, ringR, back - 1.5, back + 1.5);
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2 * fade + 0.8;
    ctx.beginPath();
    ctx.arc(bx, by, ringR - 4, back - 1.1, back + 1.1);
    ctx.stroke();

    // Nine radial spokes fanned backward (long in the middle, short at the flanks).
    ctx.strokeStyle = GHOST_EDGE;
    ctx.lineWidth = 2.6 * fade + 1;
    ctx.beginPath();
    for (let i = -4; i <= 4; i++) {
      const ang = back + i * 0.34;
      const reach = 1 - Math.abs(i) * 0.14;
      const r0 = 12 + 34 * e;
      const r1 = r0 + (20 + 40 * fade) * reach;
      ctx.moveTo(bx + Math.cos(ang) * r0, by + Math.sin(ang) * r0);
      ctx.lineTo(bx + Math.cos(ang) * r1, by + Math.sin(ang) * r1);
    }
    ctx.stroke();

    if (grounded) {
      // Skid: two bright streaks along the floor line behind the launch point.
      const fy = y + 19;
      const sx = -Math.sign(dirX || 1);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + sx * (14 + 10 * e), fy);
      ctx.lineTo(x + sx * (40 + 60 * e), fy);
      ctx.moveTo(x + sx * (24 + 14 * e), fy - 5);
      ctx.lineTo(x + sx * (46 + 40 * e), fy - 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Speed lines streaming off the trailing edge while dashing (local space, body centre at 0,0). They
   * run just OUTSIDE the body's band (above/below a horizontal dash) so they frame the afterimages
   * instead of covering them or the body.
   */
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
    ctx.strokeStyle = GHOST_EDGE;
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 === 0 ? 1 : -1;
      const lane = sign * across * (i < 2 ? 1.3 : 1.75);
      const jitter = TrigLUT.sin(time * 0.05 + i * 1.7) * 6;
      const start = along + 2 + jitter;
      const len = (i < 2 ? 80 : 46) + ((i * 37) % 24);
      ctx.globalAlpha = i < 2 ? 0.8 : 0.5;
      ctx.lineWidth = i < 2 ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(c * start - s * lane, s * start + c * lane);
      ctx.lineTo(c * (start + len) - s * lane, s * (start + len) + c * lane);
      ctx.stroke();
    }
    ctx.restore();
  }
}
