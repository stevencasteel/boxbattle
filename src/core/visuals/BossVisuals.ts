import { Boss } from "@/entities/Boss";
import { Software3DRenderer as R3, FacetMaterial, Geometry, ProjectedFacePolygon } from "./Software3DRenderer";
import { drawGlow, drawGlowEllipse, drawGlowPx } from "./GlowSprites";
import { drawBossBackplate, getBossBackplate } from "./BossBackplate";
import { SpriteCache, type Sprite } from "./SpriteCache";

/**
 * Prime Aphelion — the final boss presentation.
 *
 * Value structure first (it must read in a greyscale thumbnail): a near-black backing halo and a
 * near-black outline carve the boss out of any background (red spike pit, red bullets, red phase
 * light); inside that, a bright red rim; inside that, DARK faceted armour plates; and the only
 * brightest values are the core, the eye(s) and the white-hot cracks. The boss is never the same
 * flat red as its own projectiles.
 *
 * Three forms, each a different silhouette at a glance:
 *   P1 SEALED MONOLITH — grounded and heavy; six armour plates clamped onto the shoulders and flanks
 *      (a closed mantle), a thin complete halo, a lidded slit eye.
 *   P2 SHED / HOVERING — the plates tear off into a wide tilted ORBITAL BLADE RING; the lighter inner
 *      body levitates above the floor (ripples underneath), the halo breaks into rotating arcs, the
 *      fracture seam burns white-hot and the eye opens.
 *   P3 SPLIT CROWN — ~1.3x scale; the body cleaves along the fracture and a blazing white core shows
 *      through the split crown; a SECOND eye opens (one per half); the halo becomes a saw of blades.
 *
 * Hit feedback: 3 frames of solid white silhouette (outline kept, so it still reads as the boss), a
 * fading white overlay and expanding white shell after that, and a short knockback nudge away from the
 * blade (Boss.hitKickX/Y). Damage numbers are drawn by DamageNumbers (from Boss.damagePops).
 *
 * Allocation-free: poses live in static pools, every colour is a constant or a cached R3.hsl string.
 *
 * Performance (software canvas): the expensive, slow-changing layers are baked into offscreen sprites
 * (SpriteCache) and stamped 1:1 with drawImage — the arena pool + backplate, the body's outline and its
 * rim + faceted armour + inner edge (keyed by the quantised pose), the P1 halo ring and the P3 halo + saw
 * (at the halo angle quantised to 1 degree). The pose is quantised (yaw 0.01 rad, pitch 0.004, squash
 * 0.005) and the origin snapped to whole pixels while the form is upright, so a stamp lands pixel for
 * pixel where the direct draw would. Stamps are never rotated or scaled (a filtered blit costs as much
 * as the paths it replaces). Transient looks (hit flash, wind-up strobe, phase settles, poses that change
 * every frame) draw directly, exactly as before.
 */

const TAU = Math.PI * 2;
const SHARDS = 6;
/** Solid white silhouette window after a hit (sim seconds; hit-stop freezes it, so it always shows). */
const HIT_WHITE = 0.055;
/** Additive white fade after the solid flash. */
const HIT_FADE = 0.2;

const OUTLINE = "rgba(5, 1, 7, 0.96)";
const OUTLINE_WIDTH = 13;
/** Rim stroke (half of it shows outside the body: a ~3px bright band inside the black outline). */
const RIM_WIDTH = 6.5;
const WHITE = "#ffffff";
const RIM_RED = R3.hsl(355, 100, 60);
const RIM_RED_P3 = R3.hsl(6, 100, 61);
const INNER_EDGE = "rgba(255, 244, 246, 1)";
const KICK_ECHO = R3.hsl(356, 100, 62);

interface ShardPose { x: number; y: number; angle: number; len: number; depth: number; docked: number; theta: number; }
const shardPoses: ShardPose[] = Array.from({ length: SHARDS }, () => ({ x: 0, y: 0, angle: 0, len: 0, depth: 0, docked: 1, theta: 0 }));
const shardOrder: number[] = Array.from({ length: SHARDS }, (_, i) => i);
const scratch = { x: 0, y: 0 };
const coreOut = { x: 0, y: 0 };
const eyeOut = { x: 0, y: 0 };
const orbit = { cx: 0, cy: 0, rx: 0, ry: 0 };
const pool = { cy: 0, rx: 0, ry: 0 };
const bounds = { minX: 0, minY: 0, maxX: 0, maxY: 0 };

/**
 * P1 armour plates per side (right side; the left mirrors): base on the body (x in body widths from the
 * axis, y in body heights above the feet), outward angle and length (body widths). The two flank plates
 * hang almost vertically and hug the body, so below head height the P1 silhouette stays within ~8px of
 * the 88px collision box (an adjacent player never appears to stand inside the boss); the presence comes
 * from the tall shoulder spikes above the player's head instead.
 */
const DOCK: ReadonlyArray<{ x: number; y: number; angle: number; len: number }> = [
  // Shoulder spires: long and raked out a little (the P1 crown towers; it never widens at player height).
  { x: 0.4, y: 1.02, angle: -1.2, len: 0.8 },
  { x: 0.41, y: 0.68, angle: 1.38, len: 0.58 },
  { x: 0.36, y: 0.33, angle: 1.5, len: 0.44 },
];
/** Docked plates are slimmer than orbiting blades (half-width as a fraction of length). */
const DOCK_HALF_WIDTH = 0.17;
const ORBIT_HALF_WIDTH = 0.2;

/** Recoil streak rows: height above the feet (form heights), flank edge (form widths), relative length. */
const RECOIL_STREAKS: ReadonlyArray<{ y: number; edge: number; len: number }> = [
  { y: 0.14, edge: 0.44, len: 0.6 },
  { y: 0.38, edge: 0.48, len: 1 },
  { y: 0.62, edge: 0.58, len: 0.75 },
  { y: 0.88, edge: 0.72, len: 1 },
  { y: 1.12, edge: 0.38, len: 0.55 },
];

/** Phase-3 crack branches (local body units) radiating from the fracture seam. */
const P3_CRACKS: ReadonlyArray<{ from: number; x: number; y: number }> = [
  { from: 0.12, x: -0.24, y: -0.64 },
  { from: 0.3, x: 0.52, y: -0.32 },
  { from: 0.55, x: -0.46, y: -0.1 },
  { from: 0.78, x: 0.3, y: 0.46 },
];

/** P3 eyes: one on each half of the cleaved body (local units, either side of the fracture). */
const EYE_A = { x: -0.2, y: -0.2 };
const EYE_B = { x: 0.2, y: -0.12 };
/** P3 eyes slant inward (a glare, not a face). */
const EYE_TILT = 0.38;

/** Mutable armour material (fields rewritten per draw; no allocation). */
const bodyMat: FacetMaterial = { h: 350, s: 50, lDark: 10, lLight: 36, edge: "", edgeWidth: 1.3 };

// Cached constant colours.
const PLATE_LIGHT = R3.hsl(350, 52, 33);
const PLATE_DARK = R3.hsl(348, 46, 12);
const PLATE_LIGHT_BACK = R3.hsl(350, 46, 22);
const PLATE_DARK_BACK = R3.hsl(348, 40, 8);
const PLATE_EDGE = R3.hsla(354, 100, 64, 0.95);
const PLATE_EDGE_BACK = R3.hsla(354, 90, 56, 0.6);
const BLADE_HOT = R3.hsla(14, 100, 78, 0.95);
const BLADE_GLINT = R3.hsla(52, 100, 82, 0.95);
const TRACK_COLOR = R3.hsla(354, 100, 70, 0.55);
const TRAIL_COLOR = R3.hsla(6, 100, 60, 0.32);
const BLADE_WARM = R3.hsla(0, 100, 86, 0.7);
const EYE_SOCKET = "rgba(10, 1, 6, 0.96)";
const EYE_RIM = R3.hsla(8, 100, 66, 0.95);
const EYE_HOT = R3.hsl(48, 100, 90);
const HALO_UNDER = "rgba(5, 1, 7, 0.85)";
const HALO_HAIR = R3.hsla(0, 100, 86, 0.5);
const RIPPLE = R3.hsla(354, 100, 76, 1);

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

/** Everything that places the form on screen for one frame (shared by draw and the shatter snapshot). */
interface BossPose {
  phase: number;
  t: number;
  detach: number;
  frenzy: number;
  fs: number;
  Wv: number;
  Hv: number;
  lift: number;
  /** Feet point (world px) before the hover lift; includes the hit kick and the P3 tremor. */
  originX: number;
  originY: number;
  rot: number;
  yaw: number;
  pitch: number;
  sx: number;
  sy: number;
  drawX: number;
  feetY: number;
  kx: number;
  ky: number;
  kick: number;
  /** Quantisation indices of yaw / pitch / sx / sy / fs (sprite keys). */
  yawI: number;
  pitchI: number;
  sxI: number;
  syI: number;
  fsI: number;
}
const pose: BossPose = {
  phase: 1, t: 0, detach: 0, frenzy: 0, fs: 1, Wv: 0, Hv: 0, lift: 0, originX: 0, originY: 0,
  rot: 0, yaw: 0, pitch: 0, sx: 1, sy: 1, drawX: 0, feetY: 0, kx: 0, ky: 0, kick: 0,
  yawI: 0, pitchI: 0, sxI: 0, syI: 0, fsI: 0,
};
/** Scratch pose for the idle-time prewarm (only the fields the backdrop bake reads). */
const prewarmPose: BossPose = { ...pose };

/** Hit-react shove (px) at the instant of the hit; springs back over KICK_TIME. */
const KICK_PX = 18;
const KICK_TIME = 0.2;

/** Pose quantisation (sprite keys): sub-pixel at the form's size, invisible in motion. */
const YAW_STEP = 0.01;
const PITCH_STEP = 0.004;
const SCALE_STEP = 0.005;
const BACKDROP_SCALE_STEP = 0.02;
/** Below this roll the form is drawn upright with its origin on whole pixels (stamps copy 1:1). */
const ROT_SNAP = 0.002;
/** P3 saw blade reach beyond the halo ring (settled, no charge). */
const SAW_LEN = 26;
/** Baked P3 halo angles: 1 degree steps over the saw's 1/12-turn symmetry period. */
const SAW_STEPS = 30;
const SAW_STEP = TAU / 12 / SAW_STEPS;

/**
 * Form scale: 1.16x sealed (the lower body then spans ~90px: it matches the 88px collision box), 1.2x
 * shed, 1.42x split crown (towers over the arena).
 */
const formScale = (detach: number, frenzy: number) => 1.16 + 0.04 * detach + 0.22 * frenzy;
/** How far a ring in flight dims the orbiting blades (docked plates dim a quarter as much) and halo. */
const RING_DIM_BLADES = 0.4;
const RING_DIM_HALO = 0.25;
/** Halo radius before the phase-break reform (P1 tight crown, wider once shed). */
const haloRadius = (detach: number, Wv: number) => (0.62 + 0.14 * detach) * Wv;

function computePose(boss: Boss, alpha: number, out: BossPose): BossPose {
  const a = alpha !== undefined ? alpha : 1.0;
  out.drawX = boss.previousPosition.x + (boss.position.x - boss.previousPosition.x) * a;
  const drawY = boss.previousPosition.y + (boss.position.y - boss.previousPosition.y) * a;
  const W = boss.size.width;
  const H = boss.size.height;
  const t = boss.visualTime + a / 60;
  out.t = t;
  const phase = boss.currentPhase >= 3 ? 3 : boss.currentPhase === 2 ? 2 : 1;
  out.phase = phase;

  const settle = smooth(boss.phaseAge / 0.9);
  const detach = phase >= 2 ? (boss.previousPhase >= 2 ? 1 : settle) : 0;
  const frenzy = phase >= 3 ? (boss.previousPhase >= 3 ? 1 : settle) : 0;
  out.detach = detach;
  out.frenzy = frenzy;

  // Form scale: the split-crown form towers over the arena (~1.3x).
  const fs = formScale(detach, frenzy);
  out.fs = fs;
  out.fsI = Math.round(fs * 2000);
  out.Wv = W * fs;
  out.Hv = H * fs;
  // Hover posture once the armour is shed (lighter body floats above its own shadow).
  out.lift = detach * (1 - frenzy) * (16 + Math.sin(t * 2.2) * 4) + frenzy * (12 + Math.sin(t * 3.1) * 3);

  // Phase 3 agitation: a translation-only tremor (the geometry itself stays solid).
  const jx = phase === 3 ? Math.sin(t * 61) * 1.2 : 0;
  const jy = phase === 3 ? Math.cos(t * 47) * 0.8 : 0;
  // Knockback nudge: shoved away from the blade, springing back.
  const hitAge = boss.hitAge;
  const k = hitAge < KICK_TIME ? 1 - hitAge / KICK_TIME : 0;
  out.kick = k * k;
  out.kx = boss.hitKickX * out.kick * KICK_PX;
  out.ky = boss.hitKickY * out.kick * KICK_PX * 0.5;

  out.feetY = drawY + H / 2;
  out.originX = out.drawX + jx + out.kx;
  out.originY = out.feetY + jy + out.ky;
  out.rot = boss.previousRotation + (boss.rotation - boss.previousRotation) * a;
  if (Math.abs(out.rot) < ROT_SNAP) {
    // Upright: feet and lifted origin on whole pixels, so baked layers stamp 1:1 (no resampling blur).
    out.rot = 0;
    const liftedY = Math.round(out.originY - out.lift);
    out.originX = Math.round(out.originX);
    out.originY = Math.round(out.originY);
    out.lift = out.originY - liftedY;
  }
  out.yawI = Math.round((0.15 * boss.facingDirection + (boss.velocity.x / boss.lungeSpeed) * 0.45 + Math.sin(t * 0.9) * 0.1) / YAW_STEP);
  out.pitchI = Math.round((0.08 + (boss.velocity.y / 1200) * 0.25) / PITCH_STEP);
  out.sxI = Math.round(boss.visualScale.x / SCALE_STEP);
  out.syI = Math.round(boss.visualScale.y / SCALE_STEP);
  out.yaw = out.yawI * YAW_STEP;
  out.pitch = out.pitchI * PITCH_STEP;
  out.sx = out.sxI * SCALE_STEP;
  out.sy = out.syI * SCALE_STEP;
  return out;
}

/**
 * The boss's current form broken into its visible faces, for effects that shatter it (the death
 * cinematic). Polygons are in the form's LOCAL space (feet at 0,0 after the hover lift, unrotated);
 * place them with `ctx.translate(x, y); ctx.rotate(rotation)` (or the same maths) to land exactly on the
 * last drawn frame. Allocates: call once at the moment of death, not per frame.
 */
export interface BossFormSnapshot {
  phase: number;
  /** World px of the local origin (the feet, lifted) and the form's roll. */
  x: number;
  y: number;
  rotation: number;
  /** Drawn form size (px). */
  width: number;
  height: number;
  /** Core / eye position (local px): where the white-hot heart sits. */
  coreX: number;
  coreY: number;
  /** The fracture fissure (local px), crown notch -> foot: crack along this first. */
  fissure: { x1: number; y1: number; x2: number; y2: number };
  /** Camera-facing faces, far to near. `part` 0/1 = the halves either side of the fracture (P2/P3). */
  facets: ProjectedFacePolygon[];
}

export function snapshotBossForm(boss: Boss, alpha = 1): BossFormSnapshot {
  const p = computePose(boss, alpha, pose);
  const geometry = R3.getTransformedBossGeometry(p.phase, p.t);
  const facets = R3.collectFacePolygons(geometry, 0, 0, p.Wv, p.Hv, p.sx, p.sy, p.yaw, p.pitch, 0, "feet");
  const core = R3.BOSS_CORE;
  const c = R3.projectPoint(core.x, core.y, R3.bossCoreZ(p.phase), p.Wv, p.Hv, p.sx, p.sy, p.yaw, p.pitch, 0, "feet", { x: 0, y: 0 });
  const f = R3.BOSS_FRACTURE;
  const a0 = R3.projectPoint(f.x1, f.y1, 0, p.Wv, p.Hv, p.sx, p.sy, p.yaw, p.pitch, 0, "feet", { x: 0, y: 0 });
  const a1 = R3.projectPoint(f.x2, f.y2, 0, p.Wv, p.Hv, p.sx, p.sy, p.yaw, p.pitch, 0, "feet", { x: 0, y: 0 });
  return {
    phase: p.phase,
    x: p.originX,
    y: p.originY - p.lift,
    rotation: p.rot,
    width: p.Wv,
    height: p.Hv,
    coreX: c.x,
    coreY: c.y,
    fissure: { x1: a0.x, y1: a0.y, x2: a1.x, y2: a1.y },
    facets,
  };
}

export class BossVisuals {
  static draw(ctx: CanvasRenderingContext2D, boss: Boss, alpha: number): void {
    if (boss.isDead) return;

    const P = computePose(boss, alpha, pose);
    const t = P.t;
    const phase = P.phase;
    const detach = P.detach;
    const frenzy = P.frenzy;
    const fs = P.fs;
    const Wv = P.Wv;
    const Hv = P.Hv;
    const lift = P.lift;
    const rot = P.rot;
    const yaw = P.yaw;
    const pitch = P.pitch;
    const sx = P.sx;
    const sy = P.sy;
    const drawX = P.drawX;
    const feetY = P.feetY;

    const hitAge = boss.hitAge;
    const whiteOut = hitAge < HIT_WHITE;
    const hitFade = !whiteOut && hitAge < HIT_FADE ? 1 - (hitAge - HIT_WHITE) / (HIT_FADE - HIT_WHITE) : 0;

    const winding = boss.isWindingUpVisual;
    const charge = winding ? clamp01(boss.windupTime / 0.5) : 0;
    // Strobe accelerates as the commit nears.
    const strobeOn = winding && Math.sin(t * TAU * (6 + charge * 8)) > -0.15;

    ctx.save();
    ctx.translate(P.originX, P.originY);

    if (boss.physics.isGrounded) this.drawGroundPresence(ctx, sx * fs, charge, lift, t);

    ctx.translate(0, -lift);
    if (rot !== 0) ctx.rotate(rot);

    const geometry = R3.getTransformedBossGeometry(phase, t);
    const core = R3.BOSS_CORE;
    const coreZ = R3.bossCoreZ(phase);
    R3.projectPoint(core.x, core.y, coreZ, Wv, Hv, sx, sy, yaw, pitch, 0, "feet", coreOut);
    const cx = coreOut.x;
    const cy = coreOut.y;

    // --- Figure-ground, step 1: pool the arena down ~1/3 around the WHOLE form (crown, halo, orbit) --
    // --- Step 2: a near-black plate in the exact shape of the form, ~40px soft falloff --------------
    // (Both baked into one stamp per settled form.)
    if (!this.stampBackdrop(ctx, P, boss.size.width, winding)) this.drawBackdrop(ctx, P, boss.size.width, winding);

    // --- Restrained red rim light (no red wash over the arena or the plate) -------------------------
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, 0.12 + phase * 0.05 + charge * 0.4);
    if (winding) drawGlow(ctx, "boss", cx, cy, 64 * fs + charge * 30);
    else drawGlowPx(ctx, "boss", cx, cy, 64 * fs);
    if (winding) {
      ctx.globalAlpha = (0.18 + 0.4 * charge) * (strobeOn ? 1 : 0.45);
      drawGlow(ctx, "telegraph", cx, cy, 46 + charge * 46);
    }
    ctx.restore();

    // A bullet ring in flight pushes the ornaments back: orbiting blades / plates and the halo dim, so
    // the form sits BEHIND its own bullets (drawn after it) instead of merging into one red mass.
    const ringDim = whiteOut ? 0 : boss.ringDim;
    const bladeFade = 1 - RING_DIM_BLADES * ringDim * (0.25 + 0.75 * detach);
    const haloFade = 1 - RING_DIM_HALO * ringDim;
    const baseAlpha = ctx.globalAlpha;

    // --- Halo / crown (behind the body) ------------------------------------------------------------
    // P1 wears a tighter, higher crown halo (it must not ring the flanks at the player's height).
    ctx.globalAlpha = baseAlpha * haloFade;
    this.drawHalo(ctx, cx, cy - (0.32 - 0.12 * detach) * Hv, haloRadius(detach, Wv), boss.haloAngle, detach, frenzy, charge, whiteOut, boss.phaseAge, phase);
    ctx.globalAlpha = baseAlpha;

    // --- Shards: P1 clamped armour plates -> P2/P3 orbital blade ring ------------------------------
    this.computeShards(cx, cy, Wv, Hv, boss.orbitAngle, t, detach, frenzy, charge);
    ctx.globalAlpha = baseAlpha * bladeFade;
    if (detach > 0.05) this.drawOrbitTrack(ctx, true, detach);
    this.drawShards(ctx, true, phase, frenzy, whiteOut, winding && strobeOn);
    ctx.globalAlpha = baseAlpha;

    // --- Hit shell: an expanding white copy of the silhouette (reads as the body's own flash) -------
    if (hitAge < HIT_FADE) {
      const k = hitAge / HIT_FADE;
      R3.drawSilhouette(ctx, geometry, 0, 0, Wv * (1 + 0.24 * k), Hv * (1 + 0.14 * k), sx, sy, yaw, pitch, 0, WHITE, 0.7 * (1 - k), "feet", 3);
    }

    // --- Hit-react shove: red echoes of the form left behind at its rest position (the nudge reads
    //     even in a frozen hit-stop frame, on the blade's side of the white silhouette) --------------
    if (P.kick > 0.04) {
      const ex = -P.kx * Math.cos(rot) - P.ky * Math.sin(rot);
      const ey = P.kx * Math.sin(rot) - P.ky * Math.cos(rot);
      R3.drawSilhouette(ctx, geometry, ex, ey, Wv, Hv, sx, sy, yaw, pitch, 0, KICK_ECHO, 0.5 * P.kick, "feet", 2);
      R3.drawSilhouette(ctx, geometry, ex * 0.5, ey * 0.5, Wv, Hv, sx, sy, yaw, pitch, 0, KICK_ECHO, 0.78 * P.kick, "feet", 2);
      this.drawRecoilStreaks(ctx, P.kx >= 0 ? -1 : 1, Wv, Hv, P.kick);
    }

    // --- Body: near-black outline -> (P3 blazing core) -> bright red rim -> mid-red faceted body ----
    //     -> white inner edge. Value steps: plate (black) < body (mid red) < rim/edge/core (bright).
    // Settled look: outline and rim + armour + inner edge are two stamps of one baked sprite pair.
    const body = !whiteOut && !winding ? this.bodySprite(geometry, P, boss.size.width) : null;
    if (body) {
      const hh = body.h / 2;
      ctx.drawImage(body.canvas, 0, 0, body.w, hh, -body.ox, -body.oy, body.w, hh);
      if (frenzy > 0.02) this.drawBlaze(ctx, t, Wv, Hv, sx, sy, yaw, pitch, coreZ, frenzy, charge, cx, cy);
      ctx.drawImage(body.canvas, 0, hh, body.w, hh, -body.ox, -body.oy, body.w, hh);
      if (phase >= 2) this.drawSeams(ctx, phase, t, Wv, Hv, sx, sy, yaw, pitch, charge);
      if (hitFade > 0) this.drawHitFade(ctx, geometry, P, hitFade);
    } else {
      this.drawBodyDirect(ctx, geometry, P, coreZ, charge, whiteOut, winding, strobeOn, hitFade, cx, cy);
    }

    // --- Eye(s) ------------------------------------------------------------------------------------
    let lookX = 0;
    let lookY = 0;
    const player = boss.world.player;
    if (player && !player.isDead) {
      const dx = player.position.x - drawX;
      const dy = player.position.y - (feetY - lift + cy);
      const d = Math.hypot(dx, dy) || 1;
      lookX = (dx / d) * 4;
      lookY = (dy / d) * 2;
    }
    if (frenzy > 0.5) {
      // Split crown: one eye per half, the blazing core between them.
      const ez = coreZ * 0.82;
      R3.projectPoint(EYE_A.x, EYE_A.y, ez, Wv, Hv, sx, sy, yaw, pitch, 0, "feet", eyeOut);
      this.drawEye(ctx, eyeOut.x, eyeOut.y, 11 * fs, 3.6 + charge * 2.5, lookX * 0.4, 0, winding, whiteOut, charge, 1, EYE_TILT);
      R3.projectPoint(EYE_B.x, EYE_B.y, ez, Wv, Hv, sx, sy, yaw, pitch, 0, "feet", eyeOut);
      // The second eye opens as the form settles.
      const open = clamp01((frenzy - 0.5) / 0.5);
      this.drawEye(ctx, eyeOut.x, eyeOut.y, 11 * fs, (1 + 2.6 * open) + charge * 2.5, lookX * 0.4, 0, winding, whiteOut, charge, open, -EYE_TILT);
    } else {
      const ew = 14 + detach * 3 + charge * 3;
      const eh = (phase === 1 ? 2.4 : 2.4 + 4.5 * detach) + charge * 3.5;
      this.drawEye(ctx, cx, cy, ew, eh, lookX, lookY * (phase === 1 ? 0.2 : 1), winding, whiteOut, charge, 1, 0);
    }

    // --- Front shards ------------------------------------------------------------------------------
    ctx.globalAlpha = baseAlpha * bladeFade;
    this.drawShards(ctx, false, phase, frenzy, whiteOut, winding && strobeOn);
    if (detach > 0.05) this.drawOrbitTrack(ctx, false, detach);
    ctx.globalAlpha = baseAlpha;

    if (winding) this.drawCharge(ctx, cx, cy, t, charge, strobeOn, boss.haloAngle);

    // --- Phase break: the shell sheds as a white shockwave ------------------------------------------
    if (boss.phaseAge < 0.55 && phase >= 2) {
      const k = boss.phaseAge / 0.55;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 10 * (1 - k) + 2;
      ctx.strokeStyle = R3.hsl(356, 100, 74);
      ctx.beginPath();
      ctx.arc(cx, cy, 40 + 230 * smooth(k), 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = WHITE;
      ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + 200 * smooth(k), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // ---------------------------------------------------------------------------------------------
  // Baked layers
  // ---------------------------------------------------------------------------------------------

  /** Arena pool + backplate (one stamp per settled form / squash / wind-up alpha). */
  private static backdropCache = new SpriteCache(4, 7);
  /** Body sprite pairs: outline (top half) and rim + armour + inner edge (bottom half). */
  private static bodyCache = new SpriteCache(24, 7);
  /** Halo ring (+ hairline) and the P3 saw of blades. */
  private static ringCache = new SpriteCache(2, 2);
  private static sawCache = new SpriteCache(SAW_STEPS + 2, 2);

  private static backdropPool(P: BossPose, out: { cy: number; rx: number; ry: number }) {
    out.cy = -(0.84 + 0.07 * P.frenzy) * P.Hv;
    out.rx = (0.74 + 0.78 * P.detach + 0.13 * P.frenzy) * P.Wv + 48;
    out.ry = (0.86 + 0.05 * P.frenzy) * P.Hv + 48;
  }

  private static drawBackdrop(ctx: CanvasRenderingContext2D, P: BossPose, bodySize: number, winding: boolean) {
    this.backdropPool(P, pool);
    drawGlowEllipse(ctx, "vignette", 0, pool.cy, pool.rx, pool.ry);
    // The plate's squash is quantised coarser than the body's: its near-opaque core sits under the
    // 13px outline, so a pixel of scale error never shows (and squash springs don't force re-bakes).
    const bsx = Math.round(P.sx / BACKDROP_SCALE_STEP) * BACKDROP_SCALE_STEP;
    const bsy = Math.round(P.sy / BACKDROP_SCALE_STEP) * BACKDROP_SCALE_STEP;
    drawBossBackplate(ctx, P.phase, bodySize, P.Wv, P.Hv, bsx, bsy, winding ? 0.8 : 0.94);
  }

  private static stampBackdrop(ctx: CanvasRenderingContext2D, P: BossPose, bodySize: number, winding: boolean): boolean {
    const s = this.backdropSprite(P, bodySize, winding, true);
    if (!s) return false;
    ctx.drawImage(s.canvas, 0, 0, s.w, s.h, -s.ox, -s.oy, s.w, s.h);
    return true;
  }

  /** Baked pool + backplate for the pose's settled form (null until stable enough to bake when `gated`). */
  private static backdropSprite(P: BossPose, bodySize: number, winding: boolean, gated: boolean): Sprite | null {
    const c = this.backdropCache;
    const k = c.params;
    k[0] = P.phase;
    k[1] = P.fsI;
    k[2] = Math.round(P.sx / BACKDROP_SCALE_STEP);
    k[3] = Math.round(P.sy / BACKDROP_SCALE_STEP);
    k[4] = winding ? 1 : 0;
    k[5] = Math.round(P.detach * 1000);
    k[6] = Math.round(P.frenzy * 1000);
    const hit = c.find();
    if (hit) return hit;
    const plate = getBossBackplate(P.phase, bodySize);
    if (!plate || (gated && !c.wantBake())) return null;
    this.backdropPool(P, pool);
    const kx = (P.Wv / plate.refW) * k[2] * BACKDROP_SCALE_STEP;
    const ky = (P.Hv / plate.refH) * k[3] * BACKDROP_SCALE_STEP;
    const minX = Math.min(-pool.rx, -plate.ox * kx);
    const maxX = Math.max(pool.rx, (plate.canvas.width - plate.ox) * kx);
    const minY = Math.min(pool.cy - pool.ry, -plate.oy * ky);
    const maxY = Math.max(pool.cy + pool.ry, (plate.canvas.height - plate.oy) * ky);
    const ox = Math.ceil(-minX) + 1;
    const oy = Math.ceil(-minY) + 1;
    const s = c.claim(ox + Math.ceil(maxX) + 1, oy + Math.ceil(maxY) + 1, ox, oy);
    s.ctx.setTransform(1, 0, 0, 1, ox, oy);
    this.drawBackdrop(s.ctx, P, bodySize, winding);
    return s;
  }

  private static prewarmIndex = 0;

  /**
   * Bakes one settled-form sprite per call — the three backdrops, the P1 ring and the 30 P3 halo
   * angles — so neither a phase break nor the first P3 seconds pay for bakes. Returns false when done.
   */
  static prewarmStep(bodySize: number): boolean {
    const i = this.prewarmIndex++;
    if (i < 3) {
      const phase = i + 1;
      const P = prewarmPose;
      P.phase = phase;
      P.detach = phase >= 2 ? 1 : 0;
      P.frenzy = phase >= 3 ? 1 : 0;
      P.fs = formScale(P.detach, P.frenzy);
      P.fsI = Math.round(P.fs * 2000);
      P.Wv = bodySize * P.fs;
      P.Hv = bodySize * P.fs;
      P.sx = 1;
      P.sy = 1;
      this.backdropSprite(P, bodySize, false, false);
      return true;
    }
    if (i === 3) {
      this.ringSprite(haloRadius(0, bodySize * formScale(0, 0)), 1);
      return true;
    }
    if (i < 4 + SAW_STEPS) {
      this.sawSprite(haloRadius(1, bodySize * formScale(1, 1)), (i - 4) * SAW_STEP);
      return true;
    }
    return false;
  }

  /** The settled body as a baked sprite pair (null while the pose is still changing every frame). */
  private static bodySprite(geometry: Geometry, P: BossPose, bodySize: number): Sprite | null {
    const c = this.bodyCache;
    const k = c.params;
    k[0] = P.phase;
    k[1] = P.yawI;
    k[2] = P.pitchI;
    k[3] = P.sxI;
    k[4] = P.syI;
    k[5] = P.fsI;
    k[6] = bodySize;
    const hit = c.find();
    if (hit || !c.wantBake()) return hit;

    const { Wv, Hv, sx, sy, yaw, pitch, phase } = P;
    R3.projectedBounds(geometry, Wv, Hv, sx, sy, yaw, pitch, 0, "feet", bounds);
    const pad = OUTLINE_WIDTH / 2 + 3;
    const ox = Math.ceil(-bounds.minX + pad);
    const oy = Math.ceil(-bounds.minY + pad);
    const w = ox + Math.ceil(bounds.maxX + pad);
    const h = oy + Math.ceil(bounds.maxY + pad);
    const s = c.claim(w, h * 2, ox, oy);
    const g = s.ctx;
    g.setTransform(1, 0, 0, 1, ox, oy);
    R3.drawSilhouette(g, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, OUTLINE, 1, "feet", OUTLINE_WIDTH);
    g.setTransform(1, 0, 0, 1, ox, oy + h);
    // Bright saturated red rim (high luma even in greyscale) between the black plate and the body.
    R3.drawSilhouette(g, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, phase === 3 ? RIM_RED_P3 : RIM_RED, 1, "feet", RIM_WIDTH);
    this.setBodyMaterial(phase, 0, false);
    R3.drawMaterial(g, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, bodyMat, 1, "feet");
    // White inner edge just inside the rim (and on both lips of the split): the form's crisp contour.
    R3.strokeFrontRimsInside(g, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, INNER_EDGE, 1.6, 0.92, "feet");
    return s;
  }

  /** Fading white overlay after the solid hit flash (additive). */
  private static drawHitFade(ctx: CanvasRenderingContext2D, geometry: Geometry, P: BossPose, hitFade: number) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    R3.drawSilhouette(ctx, geometry, 0, 0, P.Wv, P.Hv, P.sx, P.sy, P.yaw, P.pitch, 0, WHITE, hitFade * 0.75, "feet", 1);
    ctx.restore();
  }

  /** The body drawn layer by layer (hit flash, wind-up strobe, or a pose not yet baked). */
  private static drawBodyDirect(
    ctx: CanvasRenderingContext2D, geometry: Geometry, P: BossPose, coreZ: number, charge: number,
    whiteOut: boolean, winding: boolean, strobeOn: boolean, hitFade: number, cx: number, cy: number
  ) {
    const { Wv, Hv, sx, sy, yaw, pitch, phase, t, frenzy } = P;
    R3.drawSilhouette(ctx, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, OUTLINE, 1, "feet", OUTLINE_WIDTH);
    if (frenzy > 0.02 && !whiteOut) this.drawBlaze(ctx, t, Wv, Hv, sx, sy, yaw, pitch, coreZ, frenzy, charge, cx, cy);

    let rimColor: string;
    let rimWidth = RIM_WIDTH;
    if (whiteOut) {
      rimColor = WHITE;
      rimWidth = RIM_WIDTH + 1;
    } else if (winding) {
      rimColor = strobeOn ? R3.hsl(50, 100, 66 + charge * 14) : RIM_RED;
      rimWidth = RIM_WIDTH + charge * 2.5;
    } else {
      // Bright saturated red rim (high luma even in greyscale) between the black plate and the body.
      rimColor = phase === 3 ? RIM_RED_P3 : RIM_RED;
    }
    R3.drawSilhouette(ctx, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, rimColor, 1, "feet", rimWidth);

    if (whiteOut) {
      R3.drawSilhouette(ctx, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, WHITE, 1, "feet", 1.5);
    } else {
      this.setBodyMaterial(phase, charge, strobeOn);
      R3.drawMaterial(ctx, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, bodyMat, 1, "feet");
      if (phase >= 2) this.drawSeams(ctx, phase, t, Wv, Hv, sx, sy, yaw, pitch, charge);
      // White inner edge just inside the rim (and on both lips of the split): the form's crisp contour.
      R3.strokeFrontRimsInside(ctx, geometry, 0, 0, Wv, Hv, sx, sy, yaw, pitch, 0, INNER_EDGE, 1.6, 0.92, "feet");
      if (hitFade > 0) this.drawHitFade(ctx, geometry, P, hitFade);
    }
  }

  /**
   * Mid-value red body (it used to sit at slate luminance and read as a dark smudge): facets span a
   * clear dark-to-bright red range, P3 burns hotter scarlet (never muddy maroon), bevels glow bright red.
   */
  private static setBodyMaterial(phase: number, charge: number, strobeOn: boolean) {
    const hot = strobeOn ? 5 : 0;
    if (phase === 3) {
      bodyMat.h = 357;
      bodyMat.s = 88;
      bodyMat.lDark = 15;
      bodyMat.lLight = 54;
    } else if (phase === 2) {
      bodyMat.h = 353;
      bodyMat.s = 82;
      bodyMat.lDark = 13;
      bodyMat.lLight = 53;
    } else {
      bodyMat.h = 352;
      bodyMat.s = 76;
      bodyMat.lDark = 11;
      bodyMat.lLight = 52;
    }
    bodyMat.s = Math.min(100, bodyMat.s + charge * 12);
    bodyMat.lDark += charge * 6;
    bodyMat.lLight += charge * 12 + hot;
    bodyMat.edge = phase === 3 ? R3.hsla(12, 100, 74, 0.7 + charge * 0.3) : R3.hsla(356, 100, 72, 0.62 + charge * 0.3);
    bodyMat.edgeWidth = 1.5;
  }

  /**
   * Recoil streaks: short white motion lines trailing off the struck flank (the side the blow came
   * from), staggered over the body's height so some always clear the blade arc drawn on top.
   */
  private static drawRecoilStreaks(ctx: CanvasRenderingContext2D, side: number, Wv: number, Hv: number, kick: number) {
    if (kick < 0.1) return;
    ctx.save();
    ctx.lineCap = "round";
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i < RECOIL_STREAKS.length; i++) {
        const st = RECOIL_STREAKS[i];
        const y = -st.y * Hv;
        const x0 = side * (st.edge * Wv + 8);
        const len = (18 + 26 * st.len) * kick;
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + side * len, y);
      }
      if (pass === 0) {
        ctx.strokeStyle = OUTLINE;
        ctx.globalAlpha = 0.7 * kick;
        ctx.lineWidth = 6;
      } else {
        ctx.strokeStyle = WHITE;
        ctx.globalAlpha = Math.min(1, 1.2 * kick);
        ctx.lineWidth = 2.4;
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private static drawGroundPresence(ctx: CanvasRenderingContext2D, sw: number, charge: number, lift: number, t: number) {
    const hover = clamp01(lift / 16);
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.beginPath();
    ctx.ellipse(0, 1, 60 * sw * (1 - 0.35 * hover), 7 * (1 - 0.3 * hover), 0, 0, TAU);
    ctx.fill();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.26 + charge * 0.4;
    drawGlowEllipse(ctx, "boss", 0, 0, 84 * sw + charge * 30, 13);
    if (hover > 0.05) {
      // Levitation ripples: rings pushed out along the floor beneath the floating body.
      ctx.strokeStyle = RIPPLE;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 2; i++) {
        const k = (t * 1.4 + i * 0.5) % 1;
        ctx.globalAlpha = hover * (1 - k) * 0.55;
        ctx.beginPath();
        ctx.ellipse(0, 0, (24 + 70 * k) * sw, (4 + 7 * k), 0, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private static drawHalo(
    ctx: CanvasRenderingContext2D, hx: number, hy: number, R0: number, angle: number,
    detach: number, frenzy: number, charge: number, white: boolean, phaseAge: number, phase: number
  ) {
    const reform = phase >= 2 && phaseAge < 0.6 ? smooth(phaseAge / 0.6) : 1;
    const R = R0 * (0.75 + 0.25 * reform);
    // Main ring: whole in P1 (sealed), six rotating arcs in P2, closed again under the P3 saw.
    const gap = detach * (1 - frenzy) * 0.34;

    // Settled whole ring (P1 / P3): one baked 1:1 stamp centred on a whole pixel — the P3 saw is baked
    // with it at the halo angle quantised to 1 degree (12-fold symmetric: 30 sprites cover every angle).
    // The P1 studs counter-rotate, so they stay live. P2's six arcs are cheap enough to draw directly.
    const settled = !white && charge === 0 && reform === 1 && (detach === 0 || detach === 1) && (frenzy === 0 || frenzy === 1);
    if (settled && gap < 0.02) {
      const s = frenzy === 1 ? this.sawSprite(R, angle) : this.ringSprite(R, phase);
      const rx = Math.round(hx);
      const ry = Math.round(hy);
      ctx.drawImage(s.canvas, 0, 0, s.w, s.h, rx - s.ox, ry - s.oy, s.w, s.h);
      if (frenzy < 0.98) {
        ctx.save();
        ctx.translate(rx, ry);
        this.drawStuds(ctx, R, angle, detach, frenzy, charge, white);
        ctx.restore();
      }
      return;
    }

    ctx.save();
    ctx.translate(hx, hy);
    this.drawRing(ctx, R, angle, gap, white ? WHITE : R3.hsl(354, 100, 60 + charge * 14 + frenzy * 6));
    if (frenzy < 0.98) this.drawStuds(ctx, R, angle, detach, frenzy, charge, white);
    // P3: the halo becomes a saw of raked blades.
    if (frenzy > 0.02) this.drawSaw(ctx, R, angle, SAW_LEN * frenzy + charge * 6, white);
    ctx.restore();
  }

  /** Ring (dark under-stroke + colour) and the inner hairline, centred on 0,0. */
  private static drawRing(ctx: CanvasRenderingContext2D, R: number, angle: number, gap: number, ringColor: string) {
    ctx.lineCap = "round";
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
    ctx.strokeStyle = HALO_UNDER;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner hairline ring.
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = HALO_HAIR;
    ctx.beginPath();
    ctx.arc(0, 0, R - 7, 0, TAU);
    ctx.stroke();
  }

  /** P1/P2 crown studs (counter-rotating): four diamonds in P1, six inward-pointing teeth in P2. */
  private static drawStuds(ctx: CanvasRenderingContext2D, R: number, angle: number, detach: number, frenzy: number, charge: number, white: boolean) {
    const studs = detach > 0.5 ? 6 : 4;
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = a0 * (1 - frenzy);
    ctx.fillStyle = white ? WHITE : R3.hsl(356, 100, 68 + charge * 12);
    ctx.strokeStyle = HALO_UNDER;
    ctx.lineWidth = 2.5;
    // Batched (the studs never overlap): one outline stroke, then one fill.
    ctx.beginPath();
    for (let i = 0; i < studs; i++) {
      const sa = -angle * 0.6 + (i * TAU) / studs - Math.PI / 2;
      const ux = Math.cos(sa);
      const uy = Math.sin(sa);
      const outer = R + 8;
      const inner = R - 9 - detach * 6;
      const w = 5;
      ctx.moveTo(ux * outer, uy * outer);
      ctx.lineTo(ux * R - uy * w, uy * R + ux * w);
      ctx.lineTo(ux * inner, uy * inner);
      ctx.lineTo(ux * R + uy * w, uy * R - ux * w);
      ctx.closePath();
    }
    ctx.stroke();
    ctx.fill();
    ctx.globalAlpha = a0;
  }

  /** P3 saw of twelve raked blades around the ring (centred on 0,0). */
  private static drawSaw(ctx: CanvasRenderingContext2D, R: number, angle: number, len: number, white: boolean) {
    const blades = 12;
    const half = 0.13;
    const lightFill = white ? WHITE : PLATE_LIGHT;
    const darkFill = white ? WHITE : PLATE_DARK;
    ctx.lineCap = "round";
    // Batched: one path per layer (outline / light facet / dark facet / hot edge) for all 12 blades.
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath();
      for (let i = 0; i < blades; i++) {
        const ba = angle + (i * TAU) / blades;
        const c0x = Math.cos(ba - half) * R, c0y = Math.sin(ba - half) * R;
        const c1x = Math.cos(ba + half) * R, c1y = Math.sin(ba + half) * R;
        const midx = Math.cos(ba) * R, midy = Math.sin(ba) * R;
        const tx = Math.cos(ba + 0.16) * (R + len), ty = Math.sin(ba + 0.16) * (R + len);
        if (layer === 0) {
          ctx.moveTo(c0x, c0y);
          ctx.lineTo(tx, ty);
          ctx.lineTo(c1x, c1y);
          ctx.closePath();
        } else if (layer === 1) {
          ctx.moveTo(c0x, c0y);
          ctx.lineTo(tx, ty);
          ctx.lineTo(midx, midy);
          ctx.closePath();
        } else if (layer === 2) {
          ctx.moveTo(midx, midy);
          ctx.lineTo(tx, ty);
          ctx.lineTo(c1x, c1y);
          ctx.closePath();
        } else {
          ctx.moveTo(c0x, c0y);
          ctx.lineTo(tx, ty);
        }
      }
      if (layer === 0) {
        ctx.strokeStyle = HALO_UNDER;
        ctx.lineWidth = 4;
        ctx.stroke();
      } else if (layer === 1) {
        ctx.fillStyle = lightFill;
        ctx.fill();
      } else if (layer === 2) {
        ctx.fillStyle = darkFill;
        ctx.fill();
      } else {
        ctx.strokeStyle = BLADE_HOT;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  }

  /** Baked settled ring + hairline (P1), centred in its sprite. */
  private static ringSprite(R: number, phase: number): Sprite {
    const c = this.ringCache;
    const k = c.params;
    k[0] = phase;
    k[1] = Math.round(R * 64);
    const hit = c.find();
    if (hit) return hit;
    const o = Math.ceil(R + 7);
    const s = c.claim(o * 2, o * 2, o, o);
    s.ctx.setTransform(1, 0, 0, 1, o, o);
    this.drawRing(s.ctx, R, 0, 0, R3.hsl(354, 100, 60));
    return s;
  }

  /** Baked settled P3 halo: ring + hairline + the saw at the halo angle quantised to SAW_STEP. */
  private static sawSprite(R: number, angle: number): Sprite {
    const idx = ((Math.round(angle / SAW_STEP) % SAW_STEPS) + SAW_STEPS) % SAW_STEPS;
    const c = this.sawCache;
    const k = c.params;
    k[0] = Math.round(R * 64);
    k[1] = idx;
    const hit = c.find();
    if (hit) return hit;
    const o = Math.ceil(R + SAW_LEN + 5);
    const s = c.claim(o * 2, o * 2, o, o);
    s.ctx.setTransform(1, 0, 0, 1, o, o);
    this.drawRing(s.ctx, R, 0, 0, R3.hsl(354, 100, 66));
    this.drawSaw(s.ctx, R, idx * SAW_STEP, SAW_LEN, false);
    return s;
  }

  private static computeShards(
    cx: number, cy: number, Wv: number, Hv: number, orbitAngle: number, t: number,
    detach: number, frenzy: number, charge: number
  ) {
    // Orbital blade ring: a wide tilted disc around the waist (front half lower on screen, nearer).
    orbit.cx = cx;
    orbit.cy = cy + 0.1 * Hv;
    orbit.rx = (1.24 + 0.1 * frenzy) * Wv * (1 - 0.14 * charge);
    orbit.ry = (0.48 + 0.02 * frenzy) * Wv * (1 - 0.14 * charge);

    for (let i = 0; i < SHARDS; i++) {
      const side = i < SHARDS / 2 ? -1 : 1;
      const j = i % (SHARDS / 2);
      const d = DOCK[j];

      // Docked (P1): plates clamped onto the shoulders / flanks; wind-up flares them slightly.
      const baseAngle = d.angle - charge * 0.25 * (1 - detach);
      const dockAngle = side > 0 ? baseAngle : Math.PI - baseAngle;
      const dockLen = d.len * Wv;
      const dirX = Math.cos(dockAngle);
      const dirY = Math.sin(dockAngle);
      const dockX = side * d.x * Wv + dirX * dockLen * 0.3;
      const dockY = -d.y * Hv + dirY * dockLen * 0.3 + Math.sin(t * 1.6 + j) * 0.8;

      // Orbit (P2/P3): blades ride the ring nose-first.
      const th = orbitAngle + (i * TAU) / SHARDS;
      const c = Math.cos(th);
      const s = Math.sin(th);
      const ox = orbit.cx + c * orbit.rx + (frenzy > 0 ? Math.sin(t * 19 + i * 2.1) * 1.6 * frenzy : 0);
      const oy = orbit.cy + s * orbit.ry;
      const tangent = Math.atan2(c * orbit.ry, -s * orbit.rx);
      const orbitDepth = -s;

      const p = shardPoses[i];
      p.x = dockX + (ox - dockX) * detach;
      p.y = dockY + (oy - dockY) * detach;
      p.angle = dockAngle + wrapAngle(tangent - dockAngle) * detach;
      p.depth = -0.4 + (orbitDepth + 0.4) * detach;
      const orbitLen = (0.56 + 0.06 * frenzy) * Wv * (1 - 0.12 * orbitDepth);
      p.len = dockLen + (orbitLen - dockLen) * detach;
      p.docked = 1 - detach;
      p.theta = th;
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

  /** The orbit track: back half before the body, front half after it, so the ring reads as a disc. */
  private static drawOrbitTrack(ctx: CanvasRenderingContext2D, back: boolean, detach: number) {
    ctx.save();
    ctx.globalAlpha *= detach;
    ctx.strokeStyle = TRACK_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (back) ctx.ellipse(orbit.cx, orbit.cy, orbit.rx, orbit.ry, 0, Math.PI, TAU);
    else ctx.ellipse(orbit.cx, orbit.cy, orbit.rx, orbit.ry, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Blade shards of one depth layer (back = behind the body, front = in front of it). Batched: one
   * path per pass (trail / outline / light facet / dark facet / rim / hot edge) for all shards of the
   * layer — 6 draw calls instead of ~6 per shard.
   */
  private static drawShards(ctx: CanvasRenderingContext2D, back: boolean, phase: number, frenzy: number, white: boolean, glint: boolean) {
    let count = 0;
    let docked = 1;
    for (let n = 0; n < SHARDS; n++) {
      const p = shardPoses[n];
      if ((p.depth > 0) === back) {
        count++;
        docked = p.docked;
      }
    }
    if (count === 0) return;

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Motion trails riding the ring behind each orbiting blade (the ring reads as spinning).
    if (docked < 0.3) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = TRAIL_COLOR;
      ctx.globalAlpha *= (back ? 0.45 : 0.85) * (1 - docked / 0.3) * (0.75 + 0.25 * frenzy);
      ctx.beginPath();
      let hwMax = 5;
      for (let n = 0; n < SHARDS; n++) {
        const p = shardPoses[n];
        if ((p.depth > 0) !== back) continue;
        const a0 = p.theta - 0.62 - frenzy * 0.3;
        ctx.moveTo(orbit.cx + Math.cos(a0) * orbit.rx, orbit.cy + Math.sin(a0) * orbit.ry);
        ctx.ellipse(orbit.cx, orbit.cy, orbit.rx, orbit.ry, 0, a0, p.theta - 0.12);
        hwMax = Math.max(hwMax, p.len * 0.2);
      }
      ctx.lineWidth = hwMax * 1.1;
      ctx.stroke();
      ctx.restore();
    }

    for (let pass = 0; pass < 5; pass++) {
      if (pass === 4 && back) break;
      ctx.beginPath();
      for (let n = 0; n < SHARDS; n++) {
        const p = shardPoses[shardOrder[n]];
        if ((p.depth > 0) !== back) continue;
        const c = Math.cos(p.angle);
        const s = Math.sin(p.angle);
        const hl = p.len / 2;
        const hw = Math.max(5, p.len * (ORBIT_HALF_WIDTH + (DOCK_HALF_WIDTH - ORBIT_HALF_WIDTH) * p.docked));
        const tipX = p.x + c * hl, tipY = p.y + s * hl;
        const tailX = p.x - c * hl, tailY = p.y - s * hl;
        const shoulder = -0.12 * hl;
        const lx = p.x + c * shoulder - s * hw, ly = p.y + s * shoulder + c * hw;
        const rx = p.x + c * shoulder + s * hw, ry = p.y + s * shoulder - c * hw;
        if (pass === 0 || pass === 3) {
          // Whole kite: outline (pass 0) and rim (pass 3).
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(rx, ry);
          ctx.lineTo(tailX, tailY);
          ctx.lineTo(lx, ly);
          ctx.closePath();
        } else if (pass === 1) {
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(rx, ry);
          ctx.lineTo(tailX, tailY);
          ctx.closePath();
        } else if (pass === 2) {
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(lx, ly);
          ctx.lineTo(tailX, tailY);
          ctx.closePath();
        } else {
          ctx.moveTo(rx, ry);
          ctx.lineTo(tipX, tipY);
        }
      }
      if (pass === 0) {
        // Near-black outline so a blade never merges with red bullets or the spike pit.
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = back ? 4 : 5.5;
        ctx.stroke();
      } else if (pass === 1) {
        ctx.fillStyle = white ? WHITE : back ? PLATE_LIGHT_BACK : PLATE_LIGHT;
        ctx.fill();
      } else if (pass === 2) {
        ctx.fillStyle = white ? WHITE : back ? PLATE_DARK_BACK : PLATE_DARK;
        ctx.fill();
      } else if (pass === 3) {
        ctx.strokeStyle = back ? PLATE_EDGE_BACK : PLATE_EDGE;
        ctx.lineWidth = back ? 1.4 : 2;
        ctx.stroke();
      } else {
        // Hot cutting edge (white-hot in P3, yellow glint while winding up).
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = glint ? BLADE_GLINT : phase === 3 ? BLADE_HOT : BLADE_WARM;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /**
   * P3: the blazing core burning through the split crown (drawn between the outline and the halves,
   * so it only shows through the cleft): a lens of fire widest at the core, white-hot along its spine.
   */
  private static drawBlaze(
    ctx: CanvasRenderingContext2D, t: number, Wv: number, Hv: number, sx: number, sy: number,
    yaw: number, pitch: number, coreZ: number, frenzy: number, charge: number, cx: number, cy: number
  ) {
    const f = R3.BOSS_FRACTURE;
    const z = coreZ * 0.35;
    const flicker = 0.85 + 0.15 * Math.sin(t * 31) * Math.sin(t * 13);
    R3.projectPoint(f.x1 + (f.x1 - f.x2) * 0.1, f.y1 + (f.y1 - f.y2) * 0.1, z, Wv, Hv, sx, sy, yaw, pitch, 0, "feet", scratch);
    const ax = scratch.x, ay = scratch.y;
    R3.projectPoint(f.x2, f.y2 - 0.06, z, Wv, Hv, sx, sy, yaw, pitch, 0, "feet", scratch);
    const bx = scratch.x, by = scratch.y;
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len;
    const scale = Wv / 88;

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = frenzy * flicker;
    if (charge > 0) drawGlow(ctx, "bossCore", cx, cy, (44 + charge * 30) * scale);
    else drawGlowPx(ctx, "bossCore", cx, cy, 44 * scale);
    for (let layer = 0; layer < 3; layer++) {
      const w = (layer === 0 ? 17 : layer === 1 ? 9 : 3.5) * scale * (1 + charge * 0.4);
      ctx.fillStyle = layer === 0 ? R3.hsla(6, 100, 55, 0.75) : layer === 1 ? R3.hsla(28, 100, 70, 0.95) : WHITE;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(cx + px * w * 2, cy + py * w * 2, bx, by);
      ctx.quadraticCurveTo(cx - px * w * 2, cy - py * w * 2, ax, ay);
      ctx.closePath();
      ctx.fill();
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

    ctx.beginPath();
    if (phase === 2) {
      const steps = 6;
      for (let k = 0; k <= steps; k++) {
        const u = u0 + ((u1 - u0) * k) / steps;
        const zig = k === 0 || k === steps ? 0 : k % 2 === 0 ? 0.022 : -0.022;
        R3.projectPoint(f.x1 + (f.x2 - f.x1) * u + zig, f.y1 + (f.y2 - f.y1) * u, z, W, H, sx, sy, yaw, pitch, 0, "feet", scratch);
        if (k === 0) ctx.moveTo(scratch.x, scratch.y);
        else ctx.lineTo(scratch.x, scratch.y);
      }
    } else {
      // P3: the split itself is the blaze; white-hot cracks spider out across both halves.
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
    ctx.strokeStyle = R3.hsla(8, 100, 55, 0.25 + 0.2 * heat);
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = R3.hsla(22, 100, 66, 0.55 + 0.4 * heat);
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = R3.hsla(40, 100, 96, 0.95);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Diamond eye: dark socket, red-hot rim, white pupil tracking the player, bloom. `open` fades a
   * newly opening eye in (P3's second eye).
   */
  private static drawEye(
    ctx: CanvasRenderingContext2D, x: number, y: number, ew: number, eh: number,
    lookX: number, lookY: number, winding: boolean, white: boolean, charge: number, open: number, tilt: number
  ) {
    if (open <= 0.01) return;
    // Radial glows are drawn upright (pre-scaled 1:1 stamps while the eye is not charging); only the
    // socket and pupil take the eye's tilt.
    const fixed = charge === 0;
    ctx.save();
    ctx.globalAlpha = open;
    ctx.globalCompositeOperation = "lighter";
    // A tight hot point (no red wash over the dark armour).
    const coreR = 12 + ew * 0.7 + charge * 26;
    if (fixed) drawGlowPx(ctx, "bossCore", x, y, coreR);
    else drawGlow(ctx, "bossCore", x, y, coreR);
    ctx.globalCompositeOperation = "source-over";

    const tilted = tilt !== 0;
    let ex = x;
    let ey = y;
    if (tilted) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tilt);
      ex = 0;
      ey = 0;
    }
    ctx.fillStyle = EYE_SOCKET;
    ctx.beginPath();
    ctx.moveTo(ex - ew - 2, ey);
    ctx.lineTo(ex, ey - eh - 3);
    ctx.lineTo(ex + ew + 2, ey);
    ctx.lineTo(ex, ey + eh + 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = white ? WHITE : EYE_RIM;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const px = ex + lookX;
    const py = ey + lookY;
    const pw = ew * (tilted ? 0.86 : 0.46);
    const ph = Math.max(1.4, eh * (tilted ? 0.9 : 0.78));
    ctx.fillStyle = winding ? EYE_HOT : WHITE;
    ctx.beginPath();
    ctx.moveTo(px - pw, py);
    ctx.lineTo(px, py - ph);
    ctx.lineTo(px + pw, py);
    ctx.lineTo(px, py + ph);
    ctx.closePath();
    ctx.fill();
    if (tilted) ctx.restore();

    // Pupil bloom at the pupil's (tilted) position.
    const c = tilted ? Math.cos(tilt) : 1;
    const sn = tilted ? Math.sin(tilt) : 0;
    const gx = x + lookX * c - lookY * sn;
    const gy = y + lookX * sn + lookY * c;
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.6 * open;
    if (fixed) drawGlowPx(ctx, "white", gx, gy, 8);
    else drawGlow(ctx, "white", gx, gy, 8 + charge * 8);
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
