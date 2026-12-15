import { UNITS } from "@/core/Units";
import { TrigLUT } from "@/core/TrigLUT";
import { GHOST_ALPHA0, GHOST_LIFE, GHOST_SCALE_END, type GhostFrame } from "@/entities/components/DashComponent";
import { drawGlow } from "@/core/visuals/GlowSprites";

const DASH_BURST_LIFE = 0.24;
const GHOST_EDGE = "hsl(140, 100%, 82%)";
/** Hollow dash echoes: a soft mint halo stroke under a crisp mint-white contour (additive). */
const GHOST_HALO = "hsl(158, 100%, 62%)";
const GHOST_LINE = "hsl(150, 100%, 88%)";
const GHOST_TINT = "hsl(160, 100%, 56%)";
const GHOST_KEY = "rgb(2, 12, 8)";
const GHOST_RIBBON = "hsl(156, 100%, 66%)";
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
   * Dash afterimages: HOLLOW mint echoes along the dash path (never a filled square: the player is the
   * only solid square on screen). Each one shrinks 100% -> 60% and fades 0.5 -> 0 over GHOST_LIFE
   * (120ms), additive, with a corner-notched contour so even a fresh echo never reads as a second body.
   * A faint tapered speed ribbon ties the echoes to the trailing edge of the body. The trail only exists
   * while dashing (DashComponent kills it on the tick the dash ends). World space, beneath the body.
   * `subAge`: render interpolation (s) added to every echo's sim age so the fade is smooth per frame.
   */
  public static renderDashGhosts(
    ctx: CanvasRenderingContext2D, ghosts: ReadonlyArray<GhostFrame>, width: number, height: number,
    bodyX: number, bodyCY: number, bodyHalfW: number, bodyHalfH: number,
    dirX: number, dirY: number, subAge: number
  ): void {
    const n = ghosts.length;
    if (n === 0) return;
    const half = height / 2;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineJoin = "miter";
    ctx.lineCap = "butt";

    // Speed ribbon: body trailing edge -> the oldest live echo, tapering to a point.
    const tail = ghosts[0];
    const tailAge = tail.age + subAge;
    if (tailAge < GHOST_LIFE) {
      const tcy = tail.feet ? tail.y + half - (width * (1 - (1 - GHOST_SCALE_END) * (tailAge / GHOST_LIFE))) / 2 : tail.y;
      const len = Math.hypot(dirX, dirY) || 1;
      const ux = dirX / len;
      const uy = dirY / len;
      // Body trailing edge along the dash axis; ribbon half-width ~ the body's thickness across it.
      const along = Math.abs(ux) * bodyHalfW + Math.abs(uy) * bodyHalfH;
      const across = (Math.abs(uy) * bodyHalfW + Math.abs(ux) * bodyHalfH) * 0.8;
      const sx = bodyX - ux * along;
      const sy = bodyCY - uy * along;
      const reach = (tail.x - sx) * -ux + (tcy - sy) * -uy;
      if (reach > 12) {
        const ex = sx - ux * reach;
        const ey = sy - uy * reach;
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = GHOST_RIBBON;
        ctx.beginPath();
        ctx.moveTo(sx - uy * across, sy + ux * across);
        ctx.lineTo(ex, ey);
        ctx.lineTo(sx + uy * across, sy - ux * across);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = GHOST_LINE;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }

    for (let i = 0; i < n; i++) {
      const g = ghosts[i];
      const k = (g.age + subAge) / GHOST_LIFE;
      if (k >= 1) continue;
      const a = GHOST_ALPHA0 * (1 - k);
      const size = width * (1 - (1 - GHOST_SCALE_END) * k);
      const hs = size / 2;
      const cy = g.feet ? g.y + half - hs : g.y;
      // An echo centred inside the live body is hidden by it anyway.
      if (Math.abs(g.x - bodyX) < bodyHalfW && Math.abs(cy - bodyCY) < bodyHalfH) continue;
      const x0 = g.x - hs;
      const y0 = cy - hs;
      this.notchedSquare(ctx, x0, y0, size, size * 0.2);
      // Dark keyline: the echo reads over the launch burst and bright stone alike.
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = GHOST_KEY;
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.globalCompositeOperation = "lighter";
      // Faint mint tint inside (hollow: the edge carries the read), a soft halo, then the crisp contour.
      ctx.globalAlpha = a * 0.22;
      ctx.fillStyle = GHOST_TINT;
      ctx.fill();
      ctx.globalAlpha = a * 0.6;
      ctx.strokeStyle = GHOST_HALO;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.globalAlpha = a;
      ctx.strokeStyle = GHOST_LINE;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Square contour with chamfered corners (an echo, never a second perfect square). */
  private static notchedSquare(ctx: CanvasRenderingContext2D, x0: number, y0: number, size: number, notch: number): void {
    const x1 = x0 + size;
    const y1 = y0 + size;
    ctx.beginPath();
    ctx.moveTo(x0 + notch, y0);
    ctx.lineTo(x1 - notch, y0);
    ctx.lineTo(x1, y0 + notch);
    ctx.lineTo(x1, y1 - notch);
    ctx.lineTo(x1 - notch, y1);
    ctx.lineTo(x0 + notch, y1);
    ctx.lineTo(x0, y1 - notch);
    ctx.lineTo(x0, y0 + notch);
    ctx.closePath();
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
