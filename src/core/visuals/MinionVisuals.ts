import { Software3DRenderer as R3, Geometry } from "./Software3DRenderer";
import { BaseMinion, MinionType } from "@/entities/BaseMinion";
import { ShapeFamily, VisualProfile } from "./ShapeRenderer";
import { drawGlow, drawGlowEllipse, drawGlowPx } from "./GlowSprites";
import { SpriteCache, type Sprite } from "./SpriteCache";
import type { CompassWaspMinion } from "@/entities/NewGauntletMinions";

/**
 * Minion presentation.
 *
 * Every archetype is separable by silhouette AND value, carries a crisp light rim so it pops off the
 * dark arena, and stays inside the minion-logic palette (cyan/blue; red only for contact-lethal types,
 * violet only for the pogo-safe Hymn Nail). Spawns materialise inside a cyan wireframe cage with a
 * rising scanline — never yellow (yellow is reserved for live warnings, e.g. a minion's attack wind-up).
 *
 * Hot path is allocation-free: shape outlines are module constants, profiles are static per type,
 * geometry is cached per profile, colours are constant strings.
 *
 * Performance: each body (outline + rim + lit prism, or the Shard Choir's ring) is baked into a small
 * offscreen sprite per quantised pose — roll in 2 degree steps (the Choir's ring in 1 degree steps; the
 * stamp is never rotated, so it copies 1:1), yaw / pitch 0.04 rad, squash 0.02 — and stamped with one
 * drawImage at a whole-pixel origin. Hologram (spawn-cage) passes still draw directly.
 */

type Pt = { x: number; y: number };
const TAU = Math.PI * 2;
const SPAWN_TIME = 1.2;

const hexFlat = (r: number): Pt[] => Array.from({ length: 6 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 3) * r, y: Math.sin((i * Math.PI) / 3) * r }));

const SHAPES: Record<ShapeFamily, ReadonlyArray<Pt>> = {
  "triangle": [{ x: 0, y: -0.58 }, { x: 0.5, y: 0.3 }, { x: -0.5, y: 0.3 }],
  "diamond": [{ x: 0, y: -0.5 }, { x: 0.5, y: 0 }, { x: 0, y: 0.5 }, { x: -0.5, y: 0 }],
  "kite": [{ x: 0, y: -0.5 }, { x: 0.44, y: -0.12 }, { x: 0, y: 0.5 }, { x: -0.44, y: -0.12 }],
  "spiked-kite": [
    { x: 0, y: -0.5 }, { x: 0.18, y: -0.22 }, { x: 0.56, y: -0.16 }, { x: 0.22, y: 0.02 },
    { x: 0, y: 0.5 }, { x: -0.22, y: 0.02 }, { x: -0.56, y: -0.16 }, { x: -0.18, y: -0.22 },
  ],
  "needle": [{ x: 0, y: -0.5 }, { x: 0.17, y: 0 }, { x: 0, y: 0.5 }, { x: -0.17, y: 0 }],
  "twin-needle": [{ x: 0, y: -0.5 }, { x: 0.2, y: 0.04 }, { x: 0, y: 0.5 }, { x: -0.2, y: 0.04 }],
  "hex": hexFlat(0.5),
  "shield": [
    { x: 0, y: -0.52 }, { x: 0.44, y: -0.3 }, { x: 0.44, y: 0.3 }, { x: 0, y: 0.52 }, { x: -0.44, y: 0.3 }, { x: -0.44, y: -0.3 },
  ],
  "dart": [{ x: 0.62, y: 0 }, { x: -0.36, y: -0.46 }, { x: -0.12, y: -0.04 }, { x: -0.44, y: 0.3 }],
  // Hornet (points along +x): needle nose, two swept-back wings, narrow abdomen, stinger.
  "wasp": [
    { x: 0.66, y: 0 }, { x: 0.2, y: -0.09 }, { x: -0.04, y: -0.52 }, { x: -0.2, y: -0.47 }, { x: -0.12, y: -0.1 },
    { x: -0.5, y: -0.07 }, { x: -0.74, y: 0 }, { x: -0.5, y: 0.07 }, { x: -0.12, y: 0.1 }, { x: -0.2, y: 0.47 },
    { x: -0.04, y: 0.52 }, { x: 0.2, y: 0.09 },
  ],
  // Caltrop: three long concave points (a spinning three-blade star around a hollow ring).
  "tri-star": Array.from({ length: 6 }, (_, i) => {
    const r = i % 2 === 0 ? 0.58 : 0.16;
    const ang = -Math.PI / 2 + (i * Math.PI) / 3;
    return { x: Math.cos(ang) * r, y: Math.sin(ang) * r };
  }),
  "saw": Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 === 0 ? 0.52 : 0.33;
    return { x: Math.cos((i * Math.PI) / 8) * r, y: Math.sin((i * Math.PI) / 8) * r };
  }),
  "orb": Array.from({ length: 10 }, (_, i) => ({ x: Math.cos((i * Math.PI) / 5) * 0.45, y: Math.sin((i * Math.PI) / 5) * 0.45 })),
  "blister": Array.from({ length: 12 }, (_, i) => {
    const wobble = 1 + Math.sin(i * 2.1) * 0.1 + Math.cos(i * 3.3) * 0.05;
    return { x: Math.cos((i * Math.PI) / 6) * 0.5 * wobble, y: Math.sin((i * Math.PI) / 6) * 0.46 * wobble };
  }),
  // Corrupted box / cage / platform fall back to a sheared, chamfered block (never a perfect square).
  "corrupted-box": [
    { x: -0.42, y: -0.5 }, { x: 0.5, y: -0.46 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.46 }, { x: -0.5, y: -0.4 },
  ],
  "cage": [{ x: -0.42, y: -0.5 }, { x: 0.5, y: -0.46 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.46 }],
  "organic-platform": hexFlat(0.5),
  "perfect-square": [{ x: -0.42, y: -0.5 }, { x: 0.5, y: -0.46 }, { x: 0.5, y: 0.5 }, { x: -0.5, y: 0.46 }],
};

interface MinionStyle {
  /** Light rim drawn as a silhouette outline behind the lit body. */
  rim: string;
  /** Accent for glyphs (eyes, lenses, cores). */
  accent: string;
  /** Rim stroke width (px) — doubles as the visual weight of the outline. */
  rimWidth: number;
}

const STYLES: Record<MinionType, MinionStyle> = {
  TURRET: { rim: "hsl(188, 100%, 88%)", accent: "hsl(186, 100%, 76%)", rimWidth: 4.5 },
  LANCER: { rim: "hsl(210, 100%, 82%)", accent: "hsl(0, 0%, 100%)", rimWidth: 4 },
  FLYER: { rim: "hsl(186, 100%, 88%)", accent: "hsl(186, 100%, 80%)", rimWidth: 3.5 },
  SHIELDER: { rim: "hsl(190, 90%, 74%)", accent: "hsl(188, 100%, 88%)", rimWidth: 4.5 },
  PIT_LANCER: { rim: "hsl(356, 100%, 66%)", accent: "hsl(0, 0%, 100%)", rimWidth: 4.5 },
  COMPASS_WASP: { rim: "hsl(184, 100%, 70%)", accent: "hsl(0, 0%, 100%)", rimWidth: 3.5 },
  CLAMPJAW: { rim: "hsl(228, 80%, 82%)", accent: "hsl(228, 100%, 90%)", rimWidth: 4.5 },
  HYMN_NAIL: { rim: "hsl(288, 100%, 84%)", accent: "hsl(288, 100%, 92%)", rimWidth: 4 },
  BLISTER_OX: { rim: "hsl(226, 70%, 80%)", accent: "hsl(226, 100%, 88%)", rimWidth: 5 },
  BELL_HAMMER: { rim: "hsl(10, 100%, 74%)", accent: "hsl(0, 0%, 100%)", rimWidth: 4.5 },
  SHARD_CHOIR: { rim: "hsl(186, 100%, 70%)", accent: "hsl(186, 100%, 88%)", rimWidth: 3 },
};
const DEFAULT_STYLE: MinionStyle = { rim: "hsl(192, 100%, 80%)", accent: "hsl(186, 100%, 80%)", rimWidth: 4 };

/** Near-black band outside every minion's rim: figure-ground against stone, red light and bullets. */
const MINION_OUTLINE = "rgba(2, 6, 12, 0.92)";
const WING_BLUR = "rgba(210, 250, 255, 0.5)";
/**
 * Mid-value teal crystal: clearly a minion, never as bright as the white-hot cores of the boss's
 * orbs (it used to be near-white and read as one more bullet in the climax).
 */
const CHOIR_BODY = "hsl(188, 64%, 44%)";
const WARN_RIM = "hsl(50, 100%, 62%)";
const WARN_LINE = "hsla(50, 100%, 62%, 0.85)";
const WARN_SOLID = "hsl(50, 100%, 64%)";
/** Extra width of the near-black band outside every minion's rim (figure-ground against bullets). */
const OUTLINE_EXTRA = 6;
const FLASH = "#ffffff";
const CAGE = "hsl(188, 100%, 66%)";
const CAGE_HOLO = "hsl(188, 100%, 70%)";
const SOCKET = "rgba(4, 8, 14, 0.85)";
const SHIELD_BACK = "hsl(200, 70%, 16%)";
const LANCE_BODY = "hsl(356, 92%, 60%)";
const LINE_DASH: number[] = [6, 5];
const AIM_DASH: number[] = [10, 6];
const NO_DASH: number[] = [];

const geometryCache = new WeakMap<VisualProfile, Geometry>();
/** Per-frame scratch: the minion's (clamped) render centre. */
const drawPos = { x: 0, y: 0 };
/** Arena interior faces (world px): left / right walls and the ceiling. */
const ARENA_INNER_L = 40;
const ARENA_INNER_R = 960;
const ARENA_INNER_T = 40;

/** Clamps a render centre inside the arena interior by `radius` (walls and ceiling). */
function clampToArenaInterior(out: { x: number; y: number }, radius: number): void {
  const minX = ARENA_INNER_L + radius;
  const maxX = ARENA_INNER_R - radius;
  if (out.x < minX) out.x = minX;
  else if (out.x > maxX) out.x = maxX;
  const minY = ARENA_INNER_T + radius;
  if (out.y < minY) out.y = minY;
}

/** Pose quantisation for the baked bodies (sub-pixel at minion size). */
const ROLL_STEPS = 180;
const ROLL_STEP = TAU / ROLL_STEPS;
/** The Shard Choir ring is 3-fold symmetric: 120 one-degree sprites cover every spin angle. */
const CHOIR_STEP = TAU / 360;
const CHOIR_STEPS = 120;
const YAW_STEP = 0.04;
const PITCH_STEP = 0.04;
const SCALE_STEP = 0.02;
/** Below this tilt the minion is drawn upright on whole pixels (stamps copy 1:1). */
const ROT_SNAP = 0.002;

const TYPE_IDS: Record<MinionType, number> = {
  TURRET: 1, LANCER: 2, FLYER: 3, SHIELDER: 4, PIT_LANCER: 5, COMPASS_WASP: 6,
  CLAMPJAW: 7, HYMN_NAIL: 8, BLISTER_OX: 9, BELL_HAMMER: 10, SHARD_CHOIR: 11,
};
/** Interned body colours (sprite keys are numeric). */
const colorIds = new Map<string, number>();
function colorId(color: string): number {
  let id = colorIds.get(color);
  if (id === undefined) {
    id = colorIds.size + 1;
    colorIds.set(color, id);
  }
  return id;
}

/** Baked body sprites, one LRU per geometry. */
const bodyCaches = new WeakMap<Geometry, SpriteCache>();
const choirCache = new SpriteCache(CHOIR_STEPS * 2 + 8, 5);
const bounds = { minX: 0, minY: 0, maxX: 0, maxY: 0 };

/** Wraps a quantised angle index into [0, steps). */
const wrapIndex = (i: number, steps: number) => ((i % steps) + steps) % steps;

function geometryFor(profile: VisualProfile): Geometry {
  let geom = geometryCache.get(profile);
  if (geom) return geom;
  const depth = 0.4 + profile.weight * 0.28;
  if (profile.shapeFamily === "corrupted-box") {
    geom = R3.getCorruptedBoxGeometry("minion-" + profile.shapeFamily, profile.corruption, profile.phaseOffset + 7, profile.danger > 0.5 ? 1 : 2);
  } else if (profile.shapeFamily === "saw") {
    geom = R3.getRadialGeometry("minion-saw", profile.spikeCount || 8, 0.62, profile.phaseOffset, 0.44);
  } else {
    geom = R3.buildPrism(SHAPES[profile.shapeFamily], depth);
  }
  geometryCache.set(profile, geom);
  return geom;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

export class MinionVisuals {
  static draw(ctx: CanvasRenderingContext2D, minion: BaseMinion, alpha: number): void {
    if (minion.isDead) return;
    const a = alpha !== undefined ? alpha : 1.0;
    const W = minion.size.width;
    const H = minion.size.height;
    drawPos.x = minion.previousPosition.x + (minion.position.x - minion.previousPosition.x) * a;
    drawPos.y = minion.previousPosition.y + (minion.position.y - minion.previousPosition.y) * a;
    // Never drawn half inside a wall (a minion shoved against the stone by the boss's keep-out, a hurt
    // knockback or the arena morph, whose frame lines sit ~8px inside the walls): the body's own
    // radius, a hurt squash, its rim and outline all stay in the interior.
    clampToArenaInterior(drawPos, Math.max(W, H) * 0.75 + 8);
    const drawX = drawPos.x;
    const drawY = drawPos.y;
    const time = performance.now() * 0.001;

    const profile = minion.getVisualProfile();
    const style = STYLES[minion.minionType] ?? DEFAULT_STYLE;
    const spawning = minion.isSpawning;
    const spawnPct = spawning ? clamp01((SPAWN_TIME - minion.spawnTimer) / SPAWN_TIME) : 1;

    // Feet origin on whole pixels: the baked body stamps land 1:1 (no resampling blur).
    const feetX = Math.round(drawX);
    const feetY = Math.round(drawY + H / 2);
    ctx.save();
    ctx.translate(feetX, feetY);

    if (spawning) {
      this.drawCage(ctx, profile.shapeFamily, W, H, spawnPct, time, true);
    } else {
      // Near-black backing: carves the minion out of the bullet field it now draws above.
      ctx.globalAlpha = minion.isDying ? 0.35 : 0.62;
      drawGlowPx(ctx, "shadow", 0, -H / 2, Math.max(W, H) * 0.95 + 8);
      ctx.globalAlpha = 1;
    }

    ctx.save();
    const tilt = minion.previousRotation + (minion.rotation - minion.previousRotation) * a;
    if (Math.abs(tilt) >= ROT_SNAP) ctx.rotate(tilt);

    if (minion.isDying) {
      const pct = clamp01(minion.dissolveTimer / 0.5);
      ctx.globalAlpha = pct;
      ctx.translate(0, -H / 2);
      ctx.scale(pct, pct);
      ctx.translate(0, H / 2);
    }

    if (spawning) {
      // Holographic preview of the silhouette above the scanline; solid matter below it.
      const scanY = -H * easeOut(spawnPct * 1.05);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-W * 2, -H * 2, W * 4, H * 2 + scanY);
      ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.18 + 0.12 * Math.sin(time * 30);
      this.drawBody(ctx, minion, profile, style, time, W, H, CAGE_HOLO, true);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.rect(-W * 2, scanY, W * 4, H * 3);
      ctx.clip();
      ctx.globalAlpha *= 0.5 + 0.5 * spawnPct;
      this.drawBody(ctx, minion, profile, style, time, W, H, null, false);
      ctx.restore();
    } else {
      this.drawBody(ctx, minion, profile, style, time, W, H, null, false);
    }
    ctx.restore();

    if (spawning) this.drawCage(ctx, profile.shapeFamily, W, H, spawnPct, time, false);
    else if (minion.minionType === "COMPASS_WASP" && !minion.isDying) {
      this.drawWaspAim(ctx, minion as unknown as CompassWaspMinion, feetX, feetY, H, time);
    }
    ctx.restore();
  }

  /**
   * Compass Wasp pre-dive warning: the ONLY yellow it ever shows. A dashed line from the nose through the
   * locked target (it tracks, then locks and turns solid), a contracting reticle on the target, both
   * strobing faster as the dive nears. Gone the instant the dive commits. Local space = the feet.
   */
  private static drawWaspAim(ctx: CanvasRenderingContext2D, wasp: CompassWaspMinion, feetX: number, feetY: number, H: number, time: number) {
    const k = wasp.aimProgress;
    if (k < 0) return;
    const ox = 0;
    const oy = -H / 2;
    const tx = wasp.aimTarget.x - feetX;
    const ty = wasp.aimTarget.y - feetY;
    const dx = tx - ox;
    const dy = ty - oy;
    const d = Math.hypot(dx, dy) || 1;
    const ux = dx / d;
    const uy = dy / d;
    const locked = k > 0.55;
    // Strobe on the wind-up clock (deterministic): faster pulses as the dive nears.
    const strobe = Math.sin(k * k * TAU * 7) > -0.4;
    const reach = d + 34;
    ctx.save();
    ctx.lineCap = "round";
    // Dark under-stroke so the line reads over stone, the boss and red bullets.
    ctx.strokeStyle = SOCKET;
    ctx.lineWidth = locked ? 6 : 4.5;
    ctx.globalAlpha = 0.7;
    ctx.setLineDash(locked ? NO_DASH : AIM_DASH);
    ctx.lineDashOffset = -time * 90;
    ctx.beginPath();
    ctx.moveTo(ox + ux * 22, oy + uy * 22);
    ctx.lineTo(ox + ux * reach, oy + uy * reach);
    ctx.stroke();
    ctx.strokeStyle = WARN_SOLID;
    ctx.lineWidth = locked ? 3 : 2.4;
    ctx.globalAlpha = strobe ? 1 : 0.7;
    ctx.stroke();
    ctx.setLineDash(NO_DASH);
    ctx.lineDashOffset = 0;
    // Reticle framing the target (it closes in as the dive nears; drawn clear of the 40px square).
    const r = 44 - 14 * k;
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = SOCKET;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(tx, ty, r, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = strobe ? 1 : 0.7;
    ctx.beginPath();
    ctx.arc(tx, ty, r, 0, TAU);
    ctx.moveTo(tx - r - 6, ty);
    ctx.lineTo(tx - r + 3, ty);
    ctx.moveTo(tx + r + 6, ty);
    ctx.lineTo(tx + r - 3, ty);
    ctx.moveTo(tx, ty - r - 6);
    ctx.lineTo(tx, ty - r + 3);
    ctx.moveTo(tx, ty + r + 6);
    ctx.lineTo(tx, ty + r - 3);
    ctx.strokeStyle = WARN_SOLID;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  /** Rim + lit body + glyphs. `flatColor` draws a flat hologram silhouette instead. */
  private static drawBody(
    ctx: CanvasRenderingContext2D, minion: BaseMinion, profile: VisualProfile, style: MinionStyle,
    time: number, W: number, H: number, flatColor: string | null, holoOnly: boolean
  ) {
    const geom = geometryFor(profile);
    const family = profile.shapeFamily;
    // Spinning shapes turn about their own centre (rolling about the feet would swing the body around).
    const pointsAlongHeading = family === "dart" || family === "wasp";
    const feet = minion.squashPivot === "feet" && profile.spinRate === 0 && !pointsAlongHeading;
    const pivotY: "center" | "feet" = feet ? "feet" : "center";
    const posY = feet ? 0 : -H / 2;
    const sx = minion.visualScale.x;
    const sy = minion.visualScale.y;

    let yaw = 0.15 * minion.facingDirection + (minion.velocity.x / 450) * 0.35;
    let pitch = 0.08 + (minion.velocity.y / 1000) * 0.22;
    let roll = profile.spinRate !== 0 ? time * profile.spinRate + profile.phaseOffset : 0;
    if (pointsAlongHeading) {
      // The wasp always points along its flight path (agitated wobble on top).
      const vx = minion.velocity.x;
      const vy = minion.velocity.y;
      const heading = vx * vx + vy * vy > 400 ? Math.atan2(vy, vx) : minion.facingDirection >= 0 ? 0 : Math.PI;
      roll = heading + Math.sin(time * 22) * 0.12;
      yaw = 0;
      pitch = 0.1;
    }
    // Quantised pose (sprite keys); the direct paths use the same values so nothing pops between them.
    const choirI = Math.round(roll / CHOIR_STEP);
    const rollI = Math.round(roll / ROLL_STEP);
    const yawI = Math.round(yaw / YAW_STEP);
    const pitchI = Math.round(pitch / PITCH_STEP);
    const sxI = Math.round(sx / SCALE_STEP);
    const syI = Math.round(sy / SCALE_STEP);
    roll = rollI * ROLL_STEP;
    yaw = yawI * YAW_STEP;
    pitch = pitchI * PITCH_STEP;
    const qsx = sxI * SCALE_STEP;
    const qsy = syI * SCALE_STEP;

    const flashing = minion.health.isFlashing();
    const warning = minion.attackState === "TELEGRAPH" && !minion.isDying;
    const strobe = warning && Math.sin(time * TAU * 10) > -0.2;

    if (family === "tri-star") {
      // Shard Choir: a spinning halo ring with three thorns (drawn in 2D so the hollow ring survives
      // the outline; a filled star collapsed into a triangle at this size and read as the wasp's arrow).
      const cy = posY + (feet ? -H / 2 : 0);
      if (flatColor || ctx.globalAlpha < 1) {
        // Hologram / fading passes: layer by layer (each stroke takes the pass's own alpha).
        this.drawChoirRing(ctx, style, choirI * CHOIR_STEP, W, cy, qsx, flatColor, flashing, warning, strobe);
      } else {
        const ring = this.choirSprite(minion, style, choirI, W, qsx, sxI, flashing, warning, strobe);
        ctx.drawImage(ring.canvas, 0, 0, ring.w, ring.h, -ring.ox, Math.round(cy) - ring.oy, ring.w, ring.h);
      }
      if (!holoOnly && !flashing) this.drawGlyph(ctx, minion, style, time, W, H, warning, strobe);
      return;
    }

    const twin = family === "twin-needle";
    const partW = twin ? W * 0.5 : W;
    const offsets = twin ? 2 : 1;

    for (let k = 0; k < offsets; k++) {
      const ox = twin ? (k === 0 ? -W * 0.22 : W * 0.22) : 0;
      const oy = twin ? (k === 0 ? 3 : -3) : 0;
      if (flatColor) {
        R3.drawSilhouette(ctx, geom, ox, posY + oy, partW, H, qsx, qsy, yaw, pitch, roll, flatColor, 1, pivotY, 2);
        continue;
      }
      // Outline + rim + lit body, baked for this pose and stamped 1:1. Drawn at full opacity like the
      // layered passes it replaces (they set an absolute globalAlpha of 1).
      const body = this.bodySprite(geom, minion, style, partW, H, qsx, qsy, yaw, pitch, roll, pivotY, rollI, yawI, pitchI, sxI, syI, flashing, warning, strobe);
      const passAlpha = ctx.globalAlpha;
      ctx.globalAlpha = 1;
      ctx.drawImage(body.canvas, 0, 0, body.w, body.h, Math.round(ox) - body.ox, Math.round(posY + oy) - body.oy, body.w, body.h);
      ctx.globalAlpha = passAlpha;
    }

    if (!holoOnly && !flashing) this.drawGlyph(ctx, minion, style, time, W, H, warning, strobe);
  }

  /** Baked outline + rim + lit prism for one quantised pose (local origin = the part's pivot). */
  private static bodySprite(
    geom: Geometry, minion: BaseMinion, style: MinionStyle, partW: number, H: number, sx: number, sy: number,
    yaw: number, pitch: number, roll: number, pivotY: "center" | "feet",
    rollI: number, yawI: number, pitchI: number, sxI: number, syI: number,
    flashing: boolean, warning: boolean, strobe: boolean
  ): Sprite {
    let cache = bodyCaches.get(geom);
    if (!cache) {
      cache = new SpriteCache(64, 11);
      bodyCaches.set(geom, cache);
    }
    const k = cache.params;
    k[0] = wrapIndex(rollI, ROLL_STEPS);
    k[1] = yawI;
    k[2] = pitchI;
    k[3] = sxI;
    k[4] = syI;
    k[5] = (flashing ? 4 : 0) + (warning ? (strobe ? 2 : 1) : 0);
    k[6] = colorId(minion.minionColor);
    k[7] = partW;
    k[8] = H;
    k[9] = pivotY === "feet" ? 1 : 0;
    k[10] = TYPE_IDS[minion.minionType] ?? 0;
    const hit = cache.find();
    if (hit) return hit;

    const rim = flashing ? FLASH : strobe ? WARN_RIM : style.rim;
    const rimWidth = warning ? style.rimWidth + 2 : style.rimWidth;
    R3.projectedBounds(geom, partW, H, sx, sy, yaw, pitch, roll, pivotY, bounds);
    const pad = Math.ceil((rimWidth + OUTLINE_EXTRA) / 2) + 2;
    const ox = Math.ceil(-bounds.minX) + pad;
    const oy = Math.ceil(-bounds.minY) + pad;
    const s = cache.claim(ox + Math.ceil(bounds.maxX) + pad, oy + Math.ceil(bounds.maxY) + pad, ox, oy);
    const g = s.ctx;
    g.setTransform(1, 0, 0, 1, ox, oy);
    R3.drawSilhouette(g, geom, 0, 0, partW, H, sx, sy, yaw, pitch, roll, MINION_OUTLINE, 1, pivotY, rimWidth + OUTLINE_EXTRA);
    R3.drawSilhouette(g, geom, 0, 0, partW, H, sx, sy, yaw, pitch, roll, rim, 1, pivotY, rimWidth);
    if (flashing) {
      R3.drawSilhouette(g, geom, 0, 0, partW, H, sx, sy, yaw, pitch, roll, FLASH, 1, pivotY, 1);
    } else {
      R3.drawGeometry(g, geom, 0, 0, partW, H, sx, sy, yaw, pitch, roll, minion.minionColor, 1.0, pivotY);
    }
    return s;
  }

  /** Baked Shard Choir ring at a quantised spin (centre of the sprite = ring centre). */
  private static choirSprite(
    minion: BaseMinion, style: MinionStyle, choirI: number, W: number, scale: number, scaleI: number,
    flashing: boolean, warning: boolean, strobe: boolean
  ): Sprite {
    const idx = wrapIndex(choirI, CHOIR_STEPS);
    const c = choirCache;
    const k = c.params;
    k[0] = idx;
    k[1] = W;
    k[2] = scaleI;
    k[3] = (flashing ? 4 : 0) + (warning ? (strobe ? 2 : 1) : 0);
    k[4] = TYPE_IDS[minion.minionType] ?? 0;
    const hit = c.find();
    if (hit) return hit;
    const o = Math.ceil(W * 0.66 * scale + 8);
    const s = c.claim(o * 2, o * 2, o, o);
    s.ctx.setTransform(1, 0, 0, 1, o, o);
    this.drawChoirRing(s.ctx, style, idx * CHOIR_STEP, W, 0, scale, null, flashing, warning, strobe);
    return s;
  }

  /** Shard Choir body: dark band, pale ring, three raked thorns and a hollow hub (centre at 0, cy). */
  private static drawChoirRing(
    ctx: CanvasRenderingContext2D, style: MinionStyle, spin: number, W: number, cy: number, scale: number,
    flatColor: string | null, flashing: boolean, warning: boolean, strobe: boolean
  ) {
    const r = W * 0.34 * scale;
    const thorn = W * 0.66 * scale;
    ctx.save();
    ctx.translate(0, cy);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const body = flatColor ?? (flashing ? FLASH : CHOIR_BODY);
    const rim = flatColor ?? (flashing ? FLASH : strobe ? WARN_RIM : style.rim);

    // Thorn path (three raked blades rooted on the ring).
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = spin + (i * TAU) / 3;
      const c = Math.cos(a), s = Math.sin(a);
      const c0 = Math.cos(a - 0.42), s0 = Math.sin(a - 0.42);
      const c1 = Math.cos(a + 0.3), s1 = Math.sin(a + 0.3);
      ctx.moveTo(c0 * r * 0.9, s0 * r * 0.9);
      ctx.lineTo(c * thorn - s * 2, s * thorn + c * 2);
      ctx.lineTo(c1 * r * 0.9, s1 * r * 0.9);
      ctx.closePath();
    }
    if (!flatColor) {
      ctx.strokeStyle = MINION_OUTLINE;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.lineWidth = 11;
      ctx.stroke();
      // Re-trace the thorns for the fill.
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = spin + (i * TAU) / 3;
        const c = Math.cos(a), s = Math.sin(a);
        const c0 = Math.cos(a - 0.42), s0 = Math.sin(a - 0.42);
        const c1 = Math.cos(a + 0.3), s1 = Math.sin(a + 0.3);
        ctx.moveTo(c0 * r * 0.9, s0 * r * 0.9);
        ctx.lineTo(c * thorn - s * 2, s * thorn + c * 2);
        ctx.lineTo(c1 * r * 0.9, s1 * r * 0.9);
        ctx.closePath();
      }
    }
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // The halo ring itself.
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.strokeStyle = body;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.lineWidth = warning ? 2.6 : 1.8;
    ctx.stroke();
    ctx.restore();
  }

  private static drawGlyph(
    ctx: CanvasRenderingContext2D, minion: BaseMinion, style: MinionStyle, time: number,
    W: number, H: number, warning: boolean, strobe: boolean
  ) {
    const facing = minion.facingDirection >= 0 ? 1 : -1;
    // The draw origin is always the feet; glyphs anchor on the body centre.
    const midY = -H / 2;
    const type = minion.minionType;
    ctx.save();
    switch (type) {
      case "TURRET": {
        // Tracking lens: aims at the player; yellow + aim line only while winding up a burst.
        const player = minion.world.player;
        let ax = facing;
        let ay = 0;
        if (player) {
          const dx = player.position.x - minion.position.x;
          const dy = player.position.y - minion.position.y;
          const d = Math.hypot(dx, dy) || 1;
          ax = dx / d;
          ay = dy / d;
        }
        const lx = ax * 5;
        const ly = midY + ay * 5;
        ctx.fillStyle = SOCKET;
        ctx.beginPath();
        ctx.arc(lx, ly, 7.5, 0, TAU);
        ctx.fill();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = warning ? WARN_RIM : style.accent;
        ctx.beginPath();
        ctx.arc(lx + ax * 1.5, ly + ay * 1.5, 4, 0, TAU);
        ctx.fill();
        drawGlowPx(ctx, warning ? "telegraph" : "minion", lx, ly, 16);
        if (warning && strobe) {
          ctx.strokeStyle = WARN_LINE;
          ctx.lineWidth = 1.5;
          ctx.setLineDash(LINE_DASH);
          ctx.beginPath();
          ctx.moveTo(lx + ax * 10, ly + ay * 10);
          ctx.lineTo(lx + ax * 120, ly + ay * 120);
          ctx.stroke();
          ctx.setLineDash(NO_DASH);
        }
        break;
      }
      case "LANCER":
      case "PIT_LANCER": {
        // Visor slit facing forward.
        ctx.fillStyle = SOCKET;
        ctx.fillRect(facing > 0 ? 1 : -11, midY - 9, 10, 5);
        ctx.fillStyle = style.accent;
        ctx.fillRect(facing > 0 ? 4 : -9, midY - 8, 5, 3);
        const lance = minion.getExtendedHitbox ? minion.getExtendedHitbox() : null;
        const lanceY = midY - 9.6;
        if (lance) {
          // The lance hitbox is real: draw exactly what can hit (body edge -> 80px).
          ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = LANCE_BODY;
          ctx.beginPath();
          ctx.moveTo(facing * (W / 2 - 2), lanceY - 5);
          ctx.lineTo(facing * 80, lanceY);
          ctx.lineTo(facing * (W / 2 - 2), lanceY + 5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = FLASH;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(facing * (W / 2), lanceY);
          ctx.lineTo(facing * 80, lanceY);
          ctx.stroke();
        } else if (warning && type === "LANCER") {
          ctx.strokeStyle = WARN_LINE;
          ctx.lineWidth = 2;
          ctx.setLineDash(LINE_DASH);
          ctx.beginPath();
          ctx.moveTo(facing * (W / 2 + 2), lanceY);
          ctx.lineTo(facing * 80, lanceY);
          ctx.stroke();
          ctx.setLineDash(NO_DASH);
        }
        break;
      }
      case "SHIELDER": {
        // Thick luminous front plate (a tower shield): the face that blocks.
        const px = facing * (W / 2 + 3);
        const ph = H * 0.96;
        ctx.fillStyle = SHIELD_BACK;
        ctx.strokeStyle = style.rim;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px - 6, midY - ph / 2 + 4);
        ctx.lineTo(px, midY - ph / 2);
        ctx.lineTo(px + 6, midY - ph / 2 + 4);
        ctx.lineTo(px + 6, midY + ph / 2 - 4);
        ctx.lineTo(px, midY + ph / 2);
        ctx.lineTo(px - 6, midY + ph / 2 - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = style.accent;
        ctx.fillRect(px - 2, midY - ph * 0.4, 4, ph * 0.8);
        drawGlowPx(ctx, "minion", px, midY, 26);
        break;
      }
      case "COMPASS_WASP": {
        // Bright stinger eye at the nose + engine trail along the heading.
        const vx = minion.velocity.x;
        const vy = minion.velocity.y;
        const sp = Math.hypot(vx, vy);
        const hx = sp > 20 ? vx / sp : facing;
        const hy = sp > 20 ? vy / sp : 0;
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = style.rim;
        ctx.lineCap = "round";
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.55;
        const trail = Math.min(46, 12 + sp * 0.06);
        ctx.beginPath();
        ctx.moveTo(-hx * W * 0.4, midY - hy * W * 0.4);
        ctx.lineTo(-hx * (W * 0.4 + trail), midY - hy * (W * 0.4 + trail));
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = FLASH;
        ctx.beginPath();
        ctx.arc(hx * W * 0.3, midY + hy * W * 0.3, 2.8, 0, TAU);
        ctx.fill();
        // Buzzing wing blur over each wing (perpendicular to the heading).
        const buzz = 0.45 + 0.55 * Math.abs(Math.sin(time * 70));
        ctx.globalAlpha = buzz;
        ctx.fillStyle = WING_BLUR;
        const heading = Math.atan2(hy, hx);
        for (let k = -1; k <= 1; k += 2) {
          const wx = -hx * W * 0.12 - hy * k * W * 0.36;
          const wy = midY - hy * W * 0.12 + hx * k * W * 0.36;
          ctx.beginPath();
          ctx.ellipse(wx, wy, W * 0.14, W * 0.28, heading + k * 0.35, 0, TAU);
          ctx.fill();
        }
        break;
      }
      case "FLYER": {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = warning ? WARN_RIM : style.accent;
        ctx.beginPath();
        ctx.arc(0, midY, 3.5, 0, TAU);
        ctx.fill();
        drawGlowPx(ctx, warning ? "telegraph" : "minion", 0, midY, 18);
        break;
      }
      case "SHARD_CHOIR": {
        // Singing core floating in the hollow of the ring (small and cyan: never a white-hot orb core).
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = style.accent;
        ctx.beginPath();
        ctx.arc(0, midY, 2.4, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 0.6;
        drawGlowPx(ctx, "minion", 0, midY, 11);
        break;
      }
      case "CLAMPJAW":
      case "BLISTER_OX": {
        ctx.fillStyle = SOCKET;
        ctx.beginPath();
        ctx.arc(facing * W * 0.18, midY - H * 0.12, 4, 0, TAU);
        ctx.arc(-facing * W * 0.08, midY + H * 0.1, 5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = style.accent;
        ctx.beginPath();
        ctx.arc(facing * W * 0.18 + facing, midY - H * 0.12, 1.8, 0, TAU);
        ctx.fill();
        break;
      }
      case "HYMN_NAIL": {
        // Pogo cue: a violet chevron hovering above (safe to strike from above).
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = style.rim;
        ctx.lineWidth = 2;
        const bob = Math.sin(time * 5) * 2;
        ctx.beginPath();
        ctx.moveTo(-6, midY - H / 2 - 12 + bob);
        ctx.lineTo(0, midY - H / 2 - 7 + bob);
        ctx.lineTo(6, midY - H / 2 - 12 + bob);
        ctx.stroke();
        break;
      }
      case "BELL_HAMMER": {
        ctx.fillStyle = SOCKET;
        ctx.fillRect(-W * 0.36, midY - 3, W * 0.72, 6);
        ctx.fillStyle = style.accent;
        ctx.fillRect(facing * W * 0.12 - 3, midY - 1.5, 6, 3);
        break;
      }
    }
    ctx.restore();
  }

  /**
   * Cyan wireframe cage: three outline rings (feet / mid / crown) that spin down and contract onto
   * the silhouette, joined by struts, with a rising scanline and corner brackets snapping in.
   * Drawn in two passes (behind / in front of the body) without any per-frame allocation.
   */
  private static drawCage(ctx: CanvasRenderingContext2D, family: ShapeFamily, W: number, H: number, p: number, time: number, back: boolean) {
    const pts = SHAPES[family];
    const n = pts.length;
    // 0 -> 0.7: rings spin down and contract onto the body; then locked, brackets snap in, and the cage flashes out.
    const c0 = clamp01(p / 0.7);
    const close = c0 * c0 * (3 - 2 * c0);
    const R = Math.max(W, H * 0.85) * (2.0 - 0.92 * close);
    const flatten = 0.32;
    const spin = (1 - close) * 6 + time * 0.5;
    const reveal = clamp01(p * 4);
    const outro = p > 0.93 ? (1 - p) / 0.07 : 1;
    const ringSpan = H * (0.3 + 0.7 * close);

    ctx.save();
    if (back) {
      // Dark backing so the cage reads against any wall / pillar behind it.
      ctx.globalAlpha = 0.75 * reveal * outro;
      drawGlow(ctx, "shadow", 0, -H / 2, R * 1.15);
    }
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = CAGE;
    ctx.fillStyle = CAGE;
    ctx.lineCap = "round";
    if (!back) {
      // Materialisation pillar: a column of minion-logic light through the cage.
      ctx.globalAlpha = 0.5 * reveal * outro * (1 - 0.5 * p);
      drawGlowEllipse(ctx, "minion", 0, -H / 2, R * 0.55, H * 1.9);
    }
    ctx.globalAlpha = (back ? 0.6 : 1) * reveal * outro;
    ctx.lineWidth = back ? 2 : 3.4;

    ctx.beginPath();
    for (let ring = 0; ring < 3; ring++) {
      const ringY = -ringSpan * (ring / 2) - (H - ringSpan) * 0.5;
      const dir = ring % 2 === 0 ? 1 : -1;
      const rot = spin * dir + ring * 0.4;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const nextY = -ringSpan * ((ring + 1) / 2) - (H - ringSpan) * 0.5;
      const rot2 = spin * -dir + (ring + 1) * 0.4;
      const c2 = Math.cos(rot2);
      const s2 = Math.sin(rot2);
      for (let i = 0; i < n; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % n];
        // Rotate the outline in the ground plane; z decides front/back.
        const x1 = (p1.x * cr - p1.y * sr) * R;
        const z1 = p1.x * sr + p1.y * cr;
        const x2 = (p2.x * cr - p2.y * sr) * R;
        const z2 = p2.x * sr + p2.y * cr;
        const isBack = z1 + z2 < 0;
        if (isBack !== back) continue;
        ctx.moveTo(x1, ringY + z1 * R * flatten);
        ctx.lineTo(x2, ringY + z2 * R * flatten);
        if (ring < 2) {
          ctx.moveTo(x1, ringY + z1 * R * flatten);
          ctx.lineTo((p1.x * c2 - p1.y * s2) * R, nextY + (p1.x * s2 + p1.y * c2) * R * flatten);
        }
      }
    }
    ctx.stroke();

    if (!back) {
      // Vertex nodes on the crown ring.
      const rot = spin + 0.8;
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const crownY = -ringSpan - (H - ringSpan) * 0.5;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const q = pts[i];
        const x = (q.x * cr - q.y * sr) * R;
        const z = q.x * sr + q.y * cr;
        ctx.moveTo(x + 2.6, crownY + z * R * flatten);
        ctx.arc(x, crownY + z * R * flatten, 2.6, 0, TAU);
      }
      ctx.fill();

      // Base sigil: a flattened ring the cage stands in.
      ctx.globalAlpha = 0.8 * reveal * outro;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, R * 0.95, R * 0.95 * flatten, 0, 0, TAU);
      ctx.stroke();

      // Rising scanline.
      const scanY = -H * easeOut(p * 1.05);
      ctx.globalAlpha = (1 - p * 0.5) * outro;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-R * 0.75, scanY);
      ctx.lineTo(R * 0.75, scanY);
      ctx.stroke();
      ctx.globalAlpha = 0.7 * outro;
      drawGlow(ctx, "minion", 0, scanY, R * 0.7);

      // Corner brackets lock in.
      if (p > 0.45) {
        const k = easeOut((p - 0.45) / 0.35);
        const bx = W * 0.5 + 10 + 16 * (1 - k);
        const top = -H - 8 - 14 * (1 - k);
        const bot = 6 + 14 * (1 - k);
        const arm = 9;
        ctx.globalAlpha = k * outro;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-bx, top + arm); ctx.lineTo(-bx, top); ctx.lineTo(-bx + arm, top);
        ctx.moveTo(bx - arm, top); ctx.lineTo(bx, top); ctx.lineTo(bx, top + arm);
        ctx.moveTo(bx, bot - arm); ctx.lineTo(bx, bot); ctx.lineTo(bx - arm, bot);
        ctx.moveTo(-bx + arm, bot); ctx.lineTo(-bx, bot); ctx.lineTo(-bx, bot - arm);
        ctx.stroke();
      }

      // Materialise flash as the cage releases.
      if (p > 0.9) {
        ctx.globalAlpha = (1 - Math.abs(p - 0.96) / 0.06) * 0.9;
        drawGlow(ctx, "white", 0, -H / 2, Math.max(W, H) * 0.9);
      }
    }
    ctx.restore();
  }
}
