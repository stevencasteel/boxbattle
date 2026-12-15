import { Boss } from "@/entities/Boss";
import { Software3DRenderer as R3 } from "./Software3DRenderer";
import { drawGlow, drawGlowEllipse } from "./GlowSprites";

/**
 * Prime Aphelion — the final boss presentation.
 *
 * Layered, all procedural canvas-2D:
 *   ground presence -> red aura -> halo/crown (behind) -> back blade shards -> light rim -> faceted
 *   monolith body -> molten fracture seams -> cyclopean core eye -> front blade shards -> wind-up
 *   charge (converging streaks + yellow glint) -> crisp white hit ring.
 *
 * Phase forms: P1 sealed (wings of docked blades, composed halo, lidded eye); P2 the blades detach into
 * an orbit and the fracture seam glows; P3 the halo becomes a ring of blades, cracks blaze, orbit
 * frenzied. Wind-ups INTENSIFY (hotter red, charging core, yellow rim strobe and glint) — never grey.
 * The body is stable solid geometry: it leans and squashes on its spring, but never warps.
 */

const TAU = Math.PI * 2;
const SHARDS = 6;

interface ShardPose { x: number; y: number; angle: number; len: number; depth: number; }
const shardPoses: ShardPose[] = Array.from({ length: SHARDS }, () => ({ x: 0, y: 0, angle: 0, len: 0, depth: 0 }));
const shardOrder: number[] = Array.from({ length: SHARDS }, (_, i) => i);
const scratch = { x: 0, y: 0 };
const coreOut = { x: 0, y: 0 };

/** Phase-3 crack branches (local body units) radiating from the fracture seam. */
const P3_CRACKS: ReadonlyArray<{ from: number; x: number; y: number }> = [
  { from: 0.12, x: -0.24, y: -0.64 },
  { from: 0.3, x: 0.52, y: -0.32 },
  { from: 0.55, x: -0.46, y: -0.1 },
  { from: 0.78, x: 0.3, y: 0.46 },
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => {
  const c = clamp01(v);
  return c * c * (3 - 2 * c);
};
const wrapAngle = (a: number) => {
  let r = a % TAU;
  if (r > Math.PI) r -= TAU;
  if (r < -Math.PI) r += TAU;
  return r;
};

export class BossVisuals {
  static draw(ctx: CanvasRenderingContext2D, boss: Boss, alpha: number): void {
    if (boss.isDead) return;

    const a = alpha !== undefined ? alpha : 1.0;
    const drawX = boss.previousPosition.x + (boss.position.x - boss.previousPosition.x) * a;
    const drawY = boss.previousPosition.y + (boss.position.y - boss.previousPosition.y) * a;
    const W = boss.size.width;
    const H = boss.size.height;
    const t = boss.visualTime + a / 60;
    const phase = boss.currentPhase >= 3 ? 3 : boss.currentPhase === 2 ? 2 : 1;

    const flashing = boss.health.isFlashing();
    const winding = boss.isWindingUpVisual;
    const charge = winding ? clamp01(boss.windupTime / 0.5) : 0;
    // Strobe accelerates as the commit nears.
    const strobeOn = winding && Math.sin(t * TAU * (6 + charge * 8)) > -0.15;

    const settle = smooth(boss.phaseAge / 0.9);
    const detach = phase >= 2 ? (boss.previousPhase >= 2 ? 1 : settle) : 0;
    const frenzy = phase >= 3 ? (boss.previousPhase >= 3 ? 1 : settle) : 0;

    // Phase 3 agitation: a translation-only tremor (the geometry itself stays solid).
    const jx = phase === 3 ? Math.sin(t * 61) * 1.2 : 0;
    const jy = phase === 3 ? Math.cos(t * 47) * 0.8 : 0;

    const feetY = drawY + H / 2;
    const rot = boss.previousRotation + (boss.rotation - boss.previousRotation) * a;
    const yaw = 0.15 * boss.facingDirection + (boss.velocity.x / boss.lungeSpeed) * 0.45 + Math.sin(t * 0.9) * 0.1;
    const pitch = 0.08 + (boss.velocity.y / 1200) * 0.25;
    const sx = boss.visualScale.x;
    const sy = boss.visualScale.y;

    ctx.save();
    ctx.translate(drawX + jx, feetY + jy);

    if (boss.physics.isGrounded) this.drawGroundPresence(ctx, sx, charge, phase);

    ctx.rotate(rot);

    const geometry = R3.getTransformedBossGeometry(phase, t);
    const core = R3.BOSS_CORE;
    R3.projectPoint(core.x, core.y, R3.bossCoreZ(phase), W, H, sx, sy, yaw, pitch, 0, "feet", coreOut);
    const cx = coreOut.x;
    const cy = coreOut.y;

    // --- Aura -----------------------------------------------------------------------------------
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, 0.6 + phase * 0.1 + charge * 0.3);
    drawGlow(ctx, "boss", cx, cy, 96 + phase * 12 + charge * 36);
    if (winding) {
      ctx.globalAlpha = (0.18 + 0.4 * charge) * (strobeOn ? 1 : 0.45);
      drawGlow(ctx, "telegraph", cx, cy, 46 + charge * 46);
    }
    ctx.restore();

    // --- Halo (behind the body) ---------------------------------------------------------------
    this.drawHalo(ctx, cx, cy - 10, boss.haloAngle, phase, detach, frenzy, charge, flashing, boss.phaseAge);

    // --- Blade shards: pose, then back half before the body ---------------------------------------
    this.computeShards(cx, cy, boss.orbitAngle, t, detach, frenzy, charge);
    this.drawShards(ctx, true, phase, frenzy, flashing, winding && strobeOn);

    // --- Body -----------------------------------------------------------------------------------
    let rimColor: string;
    let rimWidth = 5;
    if (flashing) {
      rimColor = "#ffffff";
      rimWidth = 7;
    } else if (winding) {
      rimColor = strobeOn ? R3.hsl(50, 100, 66 + charge * 14) : R3.hsl(356, 100, 78);
      rimWidth = 5 + charge * 3;
    } else {
      rimColor = phase === 3 ? R3.hsl(14, 100, 74) : R3.hsl(354, 100, 76);
    }
    R3.drawSilhouette(ctx, geometry, 0, 0, W, H, sx, sy, yaw, pitch, 0, rimColor, 1, "feet", rimWidth);

    if (flashing) {
      R3.drawSilhouette(ctx, geometry, 0, 0, W, H, sx, sy, yaw, pitch, 0, "#ffffff", 1, "feet", 1.5);
    } else {
      let bodyColor: string;
      if (winding) {
        const hot = strobeOn ? 4 : 0;
        bodyColor = R3.hsl(352 + charge * 4, 90 + charge * 10, 56 + charge * 9 + hot);
      } else {
        bodyColor = phase === 3 ? R3.hsl(354, 90, 56) : phase === 2 ? R3.hsl(351, 86, 55) : R3.hsl(350, 82, 54);
      }
      R3.drawGeometry(ctx, geometry, 0, 0, W, H, sx, sy, yaw, pitch, 0, bodyColor, 1, "feet");
    }

    if (phase >= 2 && !flashing) this.drawSeams(ctx, phase, t, W, H, sx, sy, yaw, pitch, charge);

    // --- Core eye ---------------------------------------------------------------------------------
    let lookX = 0;
    let lookY = 0;
    const player = boss.world.player;
    if (player && !player.isDead) {
      const dx = player.position.x - drawX;
      const dy = player.position.y - (feetY + cy);
      const d = Math.hypot(dx, dy) || 1;
      lookX = (dx / d) * 5;
      lookY = (dy / d) * 2.5;
    }
    this.drawCore(ctx, cx, cy, phase, t, charge, flashing, winding, lookX, lookY);

    // --- Front shards ----------------------------------------------------------------------------
    this.drawShards(ctx, false, phase, frenzy, flashing, winding && strobeOn);

    if (winding) this.drawCharge(ctx, cx, cy, t, charge, strobeOn, boss.haloAngle);

    // --- Hit: crisp white ring + bloom -------------------------------------------------------------
    if (boss.hitAge < 0.22) {
      const k = boss.hitAge / 0.22;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 - k;
      drawGlow(ctx, "white", cx, cy, 70 * (1 - k * 0.5));
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + 78 * k, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // --- Phase break: shell sheds as a red-white shockwave ----------------------------------------
    if (boss.phaseAge < 0.55 && phase >= 2) {
      const k = boss.phaseAge / 0.55;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 10 * (1 - k) + 2;
      ctx.strokeStyle = R3.hsl(356, 100, 70);
      ctx.beginPath();
      ctx.arc(cx, cy, 40 + 230 * smooth(k), 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + 200 * smooth(k), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private static drawGroundPresence(ctx: CanvasRenderingContext2D, sx: number, charge: number, phase: number) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.beginPath();
    ctx.ellipse(0, 1, 58 * sx, 7, 0, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.45 + phase * 0.1 + charge * 0.35;
    drawGlowEllipse(ctx, "boss", 0, 0, 96 + charge * 30, 16);
    ctx.restore();
  }

  private static drawHalo(
    ctx: CanvasRenderingContext2D, hx: number, hy: number, angle: number, phase: number,
    detach: number, frenzy: number, charge: number, flashing: boolean, phaseAge: number
  ) {
    const reform = phase >= 2 && phaseAge < 0.6 ? smooth(phaseAge / 0.6) : 1;
    const R = (64 + detach * 4 + frenzy * 2) * (0.75 + 0.25 * reform);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.lineCap = "round";

    // Dark backing disc: carves the boss out of the arena (figure-ground) before any glow.
    ctx.fillStyle = "rgba(8, 2, 6, 0.55)";
    ctx.beginPath();
    ctx.arc(0, 0, R - 2, 0, TAU);
    ctx.fill();

    // Soft bloom ring.
    ctx.globalCompositeOperation = "lighter";
    ctx.lineWidth = 12;
    ctx.strokeStyle = R3.hsla(352, 100, 55, 0.14 + charge * 0.16 + frenzy * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, TAU);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";

    const ringColor = flashing ? "#ffffff" : R3.hsl(354, 100, 62 + charge * 14 + frenzy * 6);

    // Main ring: whole in P1, breaks into six arcs as the boss fractures; in P3 the arcs close again under the blades.
    const gap = detach * (1 - frenzy) * 0.28;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (gap < 0.02) {
      ctx.arc(0, 0, R, 0, TAU);
    } else {
      for (let i = 0; i < 6; i++) {
        const a0 = angle + (i * TAU) / 6 + gap / 2;
        ctx.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
        ctx.arc(0, 0, R, a0, a0 + TAU / 6 - gap);
      }
    }
    ctx.stroke();

    // Inner hairline ring.
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = R3.hsla(0, 100, 86, 0.55);
    ctx.beginPath();
    ctx.arc(0, 0, R - 7, 0, TAU);
    ctx.stroke();

    if (frenzy < 0.98) {
      // P1/P2: crown studs — four diamonds in P1, six inward-pointing blades in P2.
      const studs = detach > 0.5 ? 6 : 4;
      const studAlpha = 1 - frenzy;
      ctx.globalAlpha = studAlpha;
      ctx.fillStyle = flashing ? "#ffffff" : R3.hsl(356, 100, 70 + charge * 12);
      for (let i = 0; i < studs; i++) {
        const sa = -angle * 0.6 + (i * TAU) / studs - Math.PI / 2;
        const ux = Math.cos(sa);
        const uy = Math.sin(sa);
        const outer = R + 7;
        const inner = R - 8 - detach * 6;
        const w = 4.5;
        ctx.beginPath();
        ctx.moveTo(ux * outer, uy * outer);
        ctx.lineTo(ux * R - uy * w, uy * R + ux * w);
        ctx.lineTo(ux * inner, uy * inner);
        ctx.lineTo(ux * R + uy * w, uy * R - ux * w);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    if (frenzy > 0.02) {
      // P3: the halo becomes a ring of blades.
      const blades = 12;
      const len = 22 * frenzy + charge * 6;
      const half = 0.13;
      const lightFill = flashing ? "#ffffff" : R3.hsl(354, 80, 46);
      const darkFill = flashing ? "#ffffff" : R3.hsl(346, 70, 22);
      const edge = R3.hsla(14, 100, 76, 0.95);
      for (let i = 0; i < blades; i++) {
        const ba = angle + (i * TAU) / blades;
        const c0x = Math.cos(ba - half) * R, c0y = Math.sin(ba - half) * R;
        const c1x = Math.cos(ba + half) * R, c1y = Math.sin(ba + half) * R;
        const midx = Math.cos(ba) * R, midy = Math.sin(ba) * R;
        // Raked blade tip (leans with the spin, reads as a saw, not a sun).
        const tx = Math.cos(ba + 0.16) * (R + len), ty = Math.sin(ba + 0.16) * (R + len);
        ctx.fillStyle = lightFill;
        ctx.beginPath();
        ctx.moveTo(c0x, c0y);
        ctx.lineTo(tx, ty);
        ctx.lineTo(midx, midy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = darkFill;
        ctx.beginPath();
        ctx.moveTo(midx, midy);
        ctx.lineTo(tx, ty);
        ctx.lineTo(c1x, c1y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(c0x, c0y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private static computeShards(cx: number, cy: number, orbit: number, t: number, detach: number, frenzy: number, charge: number) {
    for (let i = 0; i < SHARDS; i++) {
      const side = i < SHARDS / 2 ? -1 : 1;
      const j = i % (SHARDS / 2);

      // Docked: folded blade wings rising behind the shoulders (P1 "sealed"). Wind-up spreads them.
      const spread = 0.5 + j * 0.42 + charge * 0.28 * (1 - detach);
      const dockAngle = -Math.PI / 2 + side * spread;
      const dockLen = 50 - j * 7;
      const baseX = cx + side * (40 + j * 3);
      const baseY = cy - 26 + j * 17;
      const dockX = baseX + Math.cos(dockAngle) * dockLen * 0.5;
      const dockY = baseY + Math.sin(dockAngle) * dockLen * 0.5 + Math.sin(t * 1.6 + j) * 1.2;

      // Orbit: a tilted planetary ring around the waist (front half lower on screen and nearer),
      // so the front blades never cross the eye.
      const th = orbit + (i * TAU) / SHARDS;
      const rx = (74 + frenzy * 8) * (1 - 0.2 * charge);
      const ry = 19 + frenzy * 5;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const ox = cx + c * rx + (frenzy > 0 ? Math.sin(t * 19 + i * 2.1) * 1.6 * frenzy : 0);
      const oy = cy + 20 + s * ry;
      const orbitAngle = Math.atan2(c * ry, -s * rx);
      const orbitDepth = -s;

      const p = shardPoses[i];
      p.x = dockX + (ox - dockX) * detach;
      p.y = dockY + (oy - dockY) * detach;
      p.angle = dockAngle + wrapAngle(orbitAngle - dockAngle) * detach;
      p.depth = 0.6 + (orbitDepth - 0.6) * detach;
      const orbitLen = (38 + frenzy * 6) * (1 - 0.14 * p.depth);
      p.len = dockLen + (orbitLen - dockLen) * detach;
    }
    // Painter's order for the shards themselves (far first).
    for (let i = 1; i < SHARDS; i++) {
      const item = shardOrder[i];
      let k = i - 1;
      while (k >= 0 && shardPoses[shardOrder[k]].depth < shardPoses[item].depth) {
        shardOrder[k + 1] = shardOrder[k];
        k--;
      }
      shardOrder[k + 1] = item;
    }
  }

  private static drawShards(ctx: CanvasRenderingContext2D, back: boolean, phase: number, frenzy: number, flashing: boolean, glint: boolean) {
    ctx.save();
    ctx.lineJoin = "round";
    for (let n = 0; n < SHARDS; n++) {
      const p = shardPoses[shardOrder[n]];
      const isBack = p.depth > 0;
      if (isBack !== back) continue;

      const shade = isBack ? 0.72 - p.depth * 0.12 : 1;
      const c = Math.cos(p.angle);
      const s = Math.sin(p.angle);
      const hl = p.len / 2;
      const hw = Math.max(4.5, p.len * 0.2);
      const tipX = p.x + c * hl, tipY = p.y + s * hl;
      const tailX = p.x - c * hl, tailY = p.y - s * hl;
      const shoulder = -0.12 * hl;
      const lx = p.x + c * shoulder - s * hw, ly = p.y + s * shoulder + c * hw;
      const rx = p.x + c * shoulder + s * hw, ry = p.y + s * shoulder - c * hw;

      // Trail (frenzied orbit only): a short additive smear behind the blade.
      if (frenzy > 0.3 && !isBack) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = R3.hsla(6, 100, 62, 0.35 * frenzy);
        ctx.lineWidth = hw * 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(tailX - c * p.len * 0.9, tailY - s * p.len * 0.9);
        ctx.stroke();
        ctx.restore();
      }

      // Armour-plate material (dark crimson facets + bright rim) so ornaments never read as glowing bullets.
      ctx.fillStyle = flashing ? "#ffffff" : R3.hsl(352, 78, 46 * shade);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(rx, ry);
      ctx.lineTo(tailX, tailY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = flashing ? "#ffffff" : R3.hsl(346, 70, 22 * shade);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(lx, ly);
      ctx.lineTo(tailX, tailY);
      ctx.closePath();
      ctx.fill();

      // Light rim on the whole blade, hot leading edge.
      ctx.strokeStyle = isBack ? R3.hsla(354, 100, 66, 0.7) : R3.hsla(356, 100, 76, 1);
      ctx.lineWidth = isBack ? 1.4 : 2;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(rx, ry);
      ctx.lineTo(tailX, tailY);
      ctx.lineTo(lx, ly);
      ctx.closePath();
      ctx.stroke();

      if (!isBack) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = glint ? R3.hsla(52, 100, 82, 0.95) : phase === 3 ? R3.hsla(24, 100, 80, 0.85) : R3.hsla(0, 100, 88, 0.6);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private static drawSeams(
    ctx: CanvasRenderingContext2D, phase: number, t: number, W: number, H: number,
    sx: number, sy: number, yaw: number, pitch: number, charge: number
  ) {
    const f = R3.BOSS_FRACTURE;
    const z = R3.bossCoreZ(phase) * 0.62;
    const u0 = (-0.5 - f.y1) / (f.y2 - f.y1);
    const u1 = (0.47 - f.y1) / (f.y2 - f.y1);
    const pulse = 0.6 + 0.4 * Math.sin(t * (phase === 3 ? 12 : 6));

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const steps = 6;
    ctx.beginPath();
    for (let k = 0; k <= steps; k++) {
      const u = u0 + ((u1 - u0) * k) / steps;
      const zig = k === 0 || k === steps ? 0 : k % 2 === 0 ? 0.022 : -0.022;
      R3.projectPoint(f.x1 + (f.x2 - f.x1) * u + zig, f.y1 + (f.y2 - f.y1) * u, z, W, H, sx, sy, yaw, pitch, 0, "feet", scratch);
      if (k === 0) ctx.moveTo(scratch.x, scratch.y);
      else ctx.lineTo(scratch.x, scratch.y);
    }
    if (phase === 3) {
      for (const crack of P3_CRACKS) {
        const u = u0 + (u1 - u0) * crack.from;
        const bx = f.x1 + (f.x2 - f.x1) * u;
        const by = f.y1 + (f.y2 - f.y1) * u;
        R3.projectPoint(bx, by, z, W, H, sx, sy, yaw, pitch, 0, "feet", scratch);
        ctx.moveTo(scratch.x, scratch.y);
        const mx = bx + (crack.x - bx) * 0.5 + (crack.y - by) * 0.08;
        const my = by + (crack.y - by) * 0.5 - (crack.x - bx) * 0.08;
        R3.projectPoint(mx, my, z * 0.8, W, H, sx, sy, yaw, pitch, 0, "feet", scratch);
        ctx.lineTo(scratch.x, scratch.y);
        R3.projectPoint(crack.x, crack.y, z * 0.55, W, H, sx, sy, yaw, pitch, 0, "feet", scratch);
        ctx.lineTo(scratch.x, scratch.y);
      }
    }

    const heat = Math.min(1, pulse + charge * 0.5);
    ctx.strokeStyle = R3.hsla(8, 100, 55, 0.22 + 0.18 * heat + (phase === 3 ? 0.1 : 0));
    ctx.lineWidth = phase === 3 ? 11 : 8;
    ctx.stroke();
    ctx.strokeStyle = R3.hsla(20, 100, 64, 0.45 + 0.45 * heat);
    ctx.lineWidth = phase === 3 ? 4 : 3;
    ctx.stroke();
    ctx.strokeStyle = R3.hsla(36, 100, 92, 0.9);
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  private static drawCore(
    ctx: CanvasRenderingContext2D, cx: number, cy: number, phase: number, t: number, charge: number,
    flashing: boolean, winding: boolean, lookX: number, lookY: number
  ) {
    const flicker = 0.92 + 0.08 * Math.sin(t * 23);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = winding ? 1 : 0.85;
    drawGlow(ctx, "bossCore", cx, cy, (26 + phase * 7 + charge * 34) * flicker);
    ctx.restore();

    // Cyclopean diamond eye: lidded slit in P1, open in P2, blazing in P3; widens while charging.
    const ew = 13 + phase * 2 + charge * 3;
    const eh = (phase === 1 ? 2.6 : 4.5 + phase * 1.6) + charge * 3.5;
    ctx.save();
    ctx.fillStyle = "rgba(16, 2, 8, 0.94)";
    ctx.beginPath();
    ctx.moveTo(cx - ew, cy);
    ctx.lineTo(cx, cy - eh - 2);
    ctx.lineTo(cx + ew, cy);
    ctx.lineTo(cx, cy + eh + 2);
    ctx.closePath();
    ctx.fill();

    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = flashing ? "#ffffff" : R3.hsla(12, 100, 66, 0.95);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const px = cx + lookX;
    const py = cy + lookY * (phase === 1 ? 0.2 : 1);
    const pw = ew * 0.42;
    const ph = Math.max(1.4, eh * 0.75);
    ctx.fillStyle = winding ? R3.hsl(48, 100, 90) : "#ffffff";
    ctx.beginPath();
    ctx.moveTo(px - pw, py);
    ctx.lineTo(px, py - ph);
    ctx.lineTo(px + pw, py);
    ctx.lineTo(px, py + ph);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.7;
    drawGlow(ctx, "white", px, py, 10 + charge * 8);
    ctx.restore();
  }

  private static drawCharge(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, charge: number, strobeOn: boolean, spin: number) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";

    // Energy converging on the core.
    const streaks = 10;
    ctx.lineWidth = 2;
    for (let i = 0; i < streaks; i++) {
      const ang = (i * TAU) / streaks + spin * 0.5;
      const prog = (t * 2.6 + i * 0.37) % 1;
      const r0 = 22 + (1 - prog) * 92;
      const r1 = r0 + 14 + charge * 10;
      ctx.strokeStyle = R3.hsla(4, 100, 74, (0.3 + 0.6 * charge) * (0.4 + 0.6 * prog));
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.stroke();
    }

    // Telegraph glint: a strobing yellow four-point star (yellow = warning; gone on commit).
    if (strobeOn) {
      const size = 18 + charge * 34;
      const thin = 2.4 + charge * 2;
      ctx.globalAlpha = 0.65 + 0.35 * charge;
      drawGlow(ctx, "telegraph", cx, cy, size * 0.9);
      ctx.fillStyle = R3.hsl(52, 100, 80);
      ctx.beginPath();
      ctx.moveTo(cx - size, cy);
      ctx.lineTo(cx, cy - thin);
      ctx.lineTo(cx + size, cy);
      ctx.lineTo(cx, cy + thin);
      ctx.closePath();
      ctx.moveTo(cx, cy - size * 0.8);
      ctx.lineTo(cx + thin, cy);
      ctx.lineTo(cx, cy + size * 0.8);
      ctx.lineTo(cx - thin, cy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}
