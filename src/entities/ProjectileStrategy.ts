import { IWorld, IEntity, IEventPublisher, EntityStatus, Vector2D } from "@/core/Interfaces";
import { TrigLUT } from "@/core/TrigLUT";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";
import { ColorBank } from "@/core/effects/ColorBank";
import { glowSprite, haloSprite, tailSprite } from "@/core/effects/FxSprites";

/** What a strategy needs to draw a projectile (implemented by Projectile; nothing is allocated per frame). */
export interface ProjectileView {
    readonly position: Vector2D;
    readonly velocity: Vector2D;
    readonly size: { width: number; height: number };
    readonly damage: number;
    readonly customColor: string | null;
    readonly kind: string;
    /** Where the shot was spawned (bounds the motion trail). */
    readonly originX: number;
    readonly originY: number;
    /** Ring blades: angular share of the ring (rad) and launch radius; 0 for other shots. */
    readonly arcSpan: number;
    readonly arcR0: number;
}

export interface IProjectileStrategy {
    updateSparks(world: IEventPublisher, posX: number, posY: number, velX: number, velY: number, damage: number): void;
    shouldCheckClashes(): boolean;
    /** Returns a reused array; consume it before the next call. */
    getTargets(world: IWorld): readonly IEntity[];
    getProjIntensity(damage: number): number;
    getBlastColor(damage: number, customColor: string | null): string;
    getSparkCount(damage: number): number;
    getSparkTurbulence(damage: number): number;
    draw(ctx: CanvasRenderingContext2D, p: ProjectileView, drawX: number, drawY: number): void;
}

// -------------------------------------------------------------------------------------------------
// Player shots (green = player agency).
// -------------------------------------------------------------------------------------------------
const PLAYER_GREEN_ID = ColorBank.id("hsl(142, 80%, 55%)");
const PLAYER_LVL2_ID = ColorBank.id("hsl(150, 90%, 62%)");

export class PlayerProjectileStrategy implements IProjectileStrategy {
    private targets: IEntity[] = [];

    updateSparks(world: IEventPublisher, posX: number, posY: number, velX: number, velY: number, damage: number): void {
        const isLvl2 = damage >= 3;
        if (TrigLUT.random() < (isLvl2 ? 0.35 : 0.08)) {
            const angle = Math.atan2(velY, velX) + Math.PI + (TrigLUT.random() * 0.4 - 0.2);
            world.publishSpark(posX, posY, angle, isLvl2 ? "hsl(142, 100%, 70%)" : "hsl(142, 71%, 58%)", false, 1, "line");
        }
    }
    shouldCheckClashes(): boolean { return true; }
    getTargets(world: IWorld): readonly IEntity[] {
        const targets = this.targets;
        targets.length = 0;
        if (world.boss && !world.boss.isDead) targets.push(world.boss);
        for (const minion of world.minions) if (minion && minion.status === EntityStatus.ACTIVE) targets.push(minion);
        return targets;
    }
    getProjIntensity(damage: number): number { return damage >= 3 ? 1.6 : 0.6; }
    getBlastColor(damage: number): string { return damage >= 3 ? "hsl(142, 100%, 70%)" : "hsl(142, 71%, 58%)"; }
    getSparkCount(damage: number): number { return damage >= 3 ? 18 : 4; }
    getSparkTurbulence(damage: number): number { return damage >= 3 ? 20 : 5; }

    draw(ctx: CanvasRenderingContext2D, p: ProjectileView, drawX: number, drawY: number): void {
        const isLvl2 = p.damage >= 3;
        const vx = p.velocity.x;
        const vy = p.velocity.y;
        const speed = Math.sqrt(vx * vx + vy * vy);
        const angle = Math.atan2(vy, vx);
        const w = p.size.width;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const colorId = isLvl2 ? PLAYER_LVL2_ID : PLAYER_GREEN_ID;
        const glow = glowSprite(colorId, false);
        if (glow) {
            const r = w * (isLvl2 ? 3.2 : 2.2);
            ctx.globalAlpha = 0.7;
            ctx.drawImage(glow, drawX - r, drawY - r, r * 2, r * 2);
        }
        ctx.translate(drawX, drawY);
        ctx.rotate(angle);
        const tail = tailSprite(colorId);
        if (tail) {
            const len = Math.min(110, Math.max(26, speed * 0.09)) * (isLvl2 ? 1.4 : 1);
            const tw = w * (isLvl2 ? 2.4 : 1.6);
            ctx.globalAlpha = 0.85;
            ctx.drawImage(tail, -len, -tw / 2, len, tw);
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        if (isLvl2) {
            const geom = Software3DRenderer.getPrismGeometry("proj-diamond", [{x:0,y:-0.5},{x:0.3,y:0},{x:0,y:0.5},{x:-0.3,y:0}], 0.8);
            Software3DRenderer.drawGeometry(ctx, geom, 0, 0, w * 1.5, p.size.height * 1.5, 1, 1, 0, 0, Math.PI / 2, "hsl(142, 100%, 65%)", 1.0, "center");
        } else {
            // A diamond-turned cube: still reads as the player's square, not a second square entity.
            Software3DRenderer.drawGeometry(ctx, Software3DRenderer.BOX_GEOMETRY, 0, 0, w, p.size.height, 1, 1, 0, 0, Math.PI / 4, "hsl(142, 72%, 56%)", 1.0, "center");
        }
        ctx.restore();
    }
}

// -------------------------------------------------------------------------------------------------
// Hostile shots: always the red/lethal family. Every shot reads as a glowing threat in four layers:
//   halo   — an additive red bloom ~2.5x the bullet, so even a lone diamond glows against the stone;
//   trail  — an ~8-frame motion trail: an additive tapered comet with a white-hot spine, plus two
//            after-images of the silhouette 3 and 6 frames back (the "smear" of a fast shot);
//   body   — near-black outline (separates it from a red boss / warm arena), lethal-red body, hot mid
//            and a white-hot core. Each family keeps its own silhouette (needle, orb, block, crescent,
//            saw, spine, ring blade) so they stay separable.
//
// Rendering is batched and vector-first: draw() only records the shot; flushHostileProjectiles()
// (called by Projectile.draw after the last active projectile) emits ONE path per layer for every shot
// (a few fills/strokes per frame in total, whatever the bullet count) and stamps the halos from a
// pre-sized cached sprite at integer coordinates (unscaled, unrotated: the cheapest image blit).
// Rotated/scaled per-shot sprites cost ~4x more per pixel on a software canvas, so none are used.
// No gradients per frame, no shadowBlur, no allocation.
// -------------------------------------------------------------------------------------------------
const LETHAL_GLOW_ID = ColorBank.id("hsl(352, 100%, 58%)");
const LETHAL_TRAIL = "hsl(352, 100%, 58%)";
const LETHAL_SPINE = "hsl(356, 100%, 86%)";
const LETHAL_EDGE = "hsl(352, 92%, 52%)";
const LETHAL_HOT = "hsl(356, 100%, 90%)";
const LETHAL_CORE = "#ffffff";
const OUTLINE = "#0b0306";
const MINION_RIM = "hsl(188, 95%, 60%)";
const TAU = Math.PI * 2;

/** Halo alpha (additive) and the pre-built halo diameters (px) the shots snap to. */
const HALO_ALPHA = 0.45;
const HALO_SIZES: ReadonlyArray<number> = [40, 48, 56, 64];
/** Motion trail: this many frames of travel (at 60Hz), stretched a little so slow shots still show one. */
const TRAIL_FRAMES = 8;
const TRAIL_STRETCH = 1.4;
const TRAIL_MAX = 112;
/** After-images of the silhouette: frames back and alpha. */
const ECHO_FRAMES: ReadonlyArray<number> = [4];
const ECHO_ALPHA: ReadonlyArray<number> = [0.3];
const ECHO_SCALE: ReadonlyArray<number> = [0.82];

/** Silhouette ids stored in the batch (plain numbers: no enum emit). */
const ShapeId = { Needle: 0, Orb: 1, Block: 2, Crescent: 3, Saw: 4, Spine: 5, Blade: 6 } as const;
type ShapeId = (typeof ShapeId)[keyof typeof ShapeId];
const SHAPE_COUNT = 7;
/** Shapes with a hot-mid layer (needle, orb, block, saw, blade); the others use their core. */
const HAS_MID: ReadonlyArray<boolean> = [true, true, true, false, true, false, true];
/**
 * Outline growth per silhouette (added to the along-travel / across scale) that puts the outline
 * ~2px outside every edge; 0 = stroke the outline instead. Order: needle, orb, block, crescent, saw,
 * spine, blade. (Orbs grow their radius: 0.66 * (k + 3) = r + 2.)
 */
const OUTLINE_GROW_X: ReadonlyArray<number> = [2.6, 3.0, 3.8, 0, 2.8, 0, 8.5];
const OUTLINE_GROW_Y: ReadonlyArray<number> = [4.6, 3.0, 3.8, 0, 2.8, 0, 2.4];

/** Unit-size polygons (x = direction of travel), flattened [x0, y0, x1, y1, ...]. */
const NEEDLE_OUTER = new Float32Array([1.3, 0, 0, 0.44, -1.0, 0, 0, -0.44]);
const NEEDLE_MID = new Float32Array([1.05, 0, 0, 0.3, -0.75, 0, 0, -0.3]);
const NEEDLE_CORE = new Float32Array([0.82, 0, 0, 0.16, -0.5, 0, 0, -0.16]);
const BLOCK_OUTER = new Float32Array([0.55, -0.23, 0.55, 0.23, 0.23, 0.55, -0.23, 0.55, -0.55, 0.23, -0.55, -0.23, -0.23, -0.55, 0.23, -0.55]);
const BLOCK_MID = new Float32Array([0.4, -0.16, 0.4, 0.16, 0.16, 0.4, -0.16, 0.4, -0.4, 0.16, -0.4, -0.16, -0.16, -0.4, 0.16, -0.4]);
const BLOCK_CORE = new Float32Array([0.24, 0, 0, 0.24, -0.24, 0, 0, -0.24]);
const SPINE_A = new Float32Array([1.25, 0, 0, 0.42, -0.9, 0, 0, -0.42]);
const SPINE_B = new Float32Array([-1.05, 0, -1.6, 0.3, -2.2, 0, -1.6, -0.3]);
const SPINE_C = new Float32Array([-2.35, 0, -2.8, 0.22, -3.3, 0, -2.8, -0.22]);
/**
 * Ring blade: thin along the direction of travel (x), long across it (y), bowed outward like a slice
 * of the wave front. Drawn with a separate tangential scale so neighbours join into one ring.
 */
const BLADE_OUTER = new Float32Array([0.3, 0, 0.22, 0.5, 0.04, 1.0, -0.12, 0.52, -0.2, 0, -0.12, -0.52, 0.04, -1.0, 0.22, -0.5]);
const BLADE_MID = new Float32Array([0.18, 0, 0.13, 0.5, 0.02, 0.84, -0.06, 0.48, -0.1, 0, -0.06, -0.48, 0.02, -0.84, 0.13, -0.5]);
const BLADE_CORE = new Float32Array([0.1, 0, 0.07, 0.5, 0.0, 0.7, -0.02, 0.45, -0.04, 0, -0.02, -0.45, 0.0, -0.7, 0.07, -0.5]);

function starPoly(points: number, rOut: number, rIn: number): Float32Array {
    const out = new Float32Array(points * 4);
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? rOut : rIn;
        const a = (i / (points * 2)) * TAU;
        out[i * 2] = Math.cos(a) * r;
        out[i * 2 + 1] = Math.sin(a) * r;
    }
    return out;
}
const SAW_OUTER = starPoly(6, 0.8, 0.42);
const SAW_MID = starPoly(6, 0.58, 0.32);

const minionCache = new Map<string, boolean>();
/** Minion-fired shots carry a cyan rim (minion logic) around the same lethal red body. */
function isMinionShot(color: string | null): boolean {
    if (!color) return false;
    let hit = minionCache.get(color);
    if (hit === undefined) {
        const hue = ColorBank.hueOf(color);
        hit = hue >= 160 && hue <= 260;
        minionCache.set(color, hit);
    }
    return hit;
}

// ---- Path emitters (append one transformed subpath to the current path) --------------------------
/** Polygon `pts` scaled by (kx along travel, ky across), rotated by (c, s), centred at (x, y). */
function polyAt(ctx: CanvasRenderingContext2D, pts: Float32Array, x: number, y: number, c: number, s: number, kx: number, ky: number) {
    let px = pts[0] * kx;
    let py = pts[1] * ky;
    ctx.moveTo(x + px * c - py * s, y + px * s + py * c);
    for (let i = 2; i < pts.length; i += 2) {
        px = pts[i] * kx;
        py = pts[i + 1] * ky;
        ctx.lineTo(x + px * c - py * s, y + px * s + py * c);
    }
    ctx.closePath();
}

function circleAt(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
}

/**
 * Appends layer `layer` (0 = silhouette, 1 = hot mid, 2 = white core) of a shape. Returns false when
 * the shape has no such layer. `rot` is the body rotation (heading + spin).
 */
function emitShape(ctx: CanvasRenderingContext2D, shape: ShapeId, layer: 0 | 1 | 2, x: number, y: number, rot: number, k: number, ky: number): boolean {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    switch (shape) {
        case ShapeId.Needle:
            polyAt(ctx, layer === 0 ? NEEDLE_OUTER : layer === 1 ? NEEDLE_MID : NEEDLE_CORE, x, y, c, s, k, k);
            return true;
        case ShapeId.Orb:
            circleAt(ctx, x, y, (layer === 0 ? 0.66 : layer === 1 ? 0.48 : 0.3) * k);
            return true;
        case ShapeId.Block:
            polyAt(ctx, layer === 0 ? BLOCK_OUTER : layer === 1 ? BLOCK_MID : BLOCK_CORE, x, y, c, s, k, k);
            return true;
        case ShapeId.Saw:
            if (layer === 2) circleAt(ctx, x, y, 0.24 * k);
            else polyAt(ctx, layer === 0 ? SAW_OUTER : SAW_MID, x, y, c, s, k, k);
            return true;
        case ShapeId.Spine:
            if (layer === 1) return false;
            if (layer === 2) {
                polyAt(ctx, NEEDLE_CORE, x, y, c, s, k, k);
                return true;
            }
            polyAt(ctx, SPINE_A, x, y, c, s, k, k);
            polyAt(ctx, SPINE_B, x, y, c, s, k, k);
            polyAt(ctx, SPINE_C, x, y, c, s, k, k);
            return true;
        case ShapeId.Blade:
            polyAt(ctx, layer === 0 ? BLADE_OUTER : layer === 1 ? BLADE_MID : BLADE_CORE, x, y, c, s, k, ky);
            return true;
        case ShapeId.Crescent: {
            if (layer === 1) return false;
            if (layer === 2) {
                circleAt(ctx, x, y, 0.2 * k);
                return true;
            }
            // Outer arc around the centre, inner (cut) arc around a point behind it.
            const ix = x - 0.34 * k * c;
            const iy = y - 0.34 * k * s;
            ctx.moveTo(x + Math.cos(rot - 2.25) * 0.82 * k, y + Math.sin(rot - 2.25) * 0.82 * k);
            ctx.arc(x, y, 0.82 * k, rot - 2.25, rot + 2.25, false);
            ctx.arc(ix, iy, 0.62 * k, rot + 1.95, rot - 1.95, true);
            ctx.closePath();
            return true;
        }
    }
    return false;
}

// ---- Per-frame batch ----------------------------------------------------------------------------
const MAX_BATCH = 512;

/** One frame's hostile shots, stored as parallel typed arrays (no per-shot objects). */
const batch = {
    count: 0,
    ctx: null as CanvasRenderingContext2D | null,
    x: new Float32Array(MAX_BATCH),
    y: new Float32Array(MAX_BATCH),
    /** Body rotation (heading + spin) and heading of travel (trail direction). */
    rot: new Float32Array(MAX_BATCH),
    heading: new Float32Array(MAX_BATCH),
    scale: new Float32Array(MAX_BATCH),
    /** Scale across the direction of travel (equal to `scale` except for ring blades). */
    scaleY: new Float32Array(MAX_BATCH),
    /** Trail length (px, never longer than the distance actually flown) and half-width at the head. */
    trail: new Float32Array(MAX_BATCH),
    trailW: new Float32Array(MAX_BATCH),
    /** Distance travelled per 60Hz frame (px): spacing of the after-images. */
    step: new Float32Array(MAX_BATCH),
    halo: new Uint8Array(MAX_BATCH),
    shape: new Uint8Array(MAX_BATCH),
    minion: new Uint8Array(MAX_BATCH),
};

/** Which shapes are present this frame (bit per shape) and whether any minion shot is. */
let shapeMask = 0;
let anyMinion = false;

function haloIndexFor(diameter: number): number {
    let best = 0;
    for (let i = 1; i < HALO_SIZES.length; i++) if (Math.abs(HALO_SIZES[i] - diameter) < Math.abs(HALO_SIZES[best] - diameter)) best = i;
    return best;
}

/** Comet: from the back of the body (x = 0 at the head) to a point `len` behind, half-width `hw`. */
function cometAt(ctx: CanvasRenderingContext2D, x: number, y: number, c: number, s: number, len: number, hw: number) {
    // Local frame: travel along +x; the comet lies along -x.
    const nx = -s;
    const ny = c;
    const tx = x - c * len;
    const ty = y - s * len;
    const mx = x - c * len * 0.35;
    const my = y - s * len * 0.35;
    ctx.moveTo(x + nx * hw * 0.8, y + ny * hw * 0.8);
    ctx.lineTo(mx + nx * hw, my + ny * hw);
    ctx.lineTo(tx, ty);
    ctx.lineTo(mx - nx * hw, my - ny * hw);
    ctx.lineTo(x - nx * hw * 0.8, y - ny * hw * 0.8);
    ctx.closePath();
}

/** Draw every hostile shot recorded this frame. Safe to call when nothing is pending. */
export function flushHostileProjectiles(): void {
    const n = batch.count;
    const ctx = batch.ctx;
    batch.count = 0;
    if (n === 0 || !ctx) return;
    const base = ctx.globalAlpha;
    const prevOp = ctx.globalCompositeOperation;
    const mask = shapeMask;
    const minions = anyMinion;
    shapeMask = 0;
    anyMinion = false;

    // 1. Halos: additive red bloom, pre-sized sprites stamped 1:1 at integer coordinates.
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = base * HALO_ALPHA;
    for (let h = 0; h < HALO_SIZES.length; h++) {
        const d = HALO_SIZES[h];
        let spr: HTMLCanvasElement | null = null;
        for (let i = 0; i < n; i++) {
            if (batch.halo[i] !== h) continue;
            if (!spr) spr = haloSprite(LETHAL_GLOW_ID, d);
            if (!spr) break;
            ctx.drawImage(spr, Math.round(batch.x[i] - d / 2), Math.round(batch.y[i] - d / 2));
        }
    }

    // 2. Motion trails: the comet, then its white-hot spine, then the silhouette echoes.
    // Source-over at low alpha: on the dark field it reads like additive light, at half the raster cost.
    ctx.globalCompositeOperation = "source-over";
    ctx.beginPath();
    let anyTrail = false;
    for (let i = 0; i < n; i++) {
        const len = batch.trail[i];
        if (len < 6) continue;
        const r = batch.heading[i];
        const c = Math.cos(r);
        const s = Math.sin(r);
        if (batch.shape[i] === ShapeId.Blade) {
            // Ring blades leave a wide, short wake: a soft band behind the whole blade (never streaks).
            const bx = batch.x[i] - c * batch.scale[i] * 0.15;
            const by = batch.y[i] - s * batch.scale[i] * 0.15;
            const hw = batch.trailW[i];
            const nx = -s;
            const ny = c;
            ctx.moveTo(bx + nx * hw, by + ny * hw);
            ctx.lineTo(bx - c * len + nx * hw * 0.72, by - s * len + ny * hw * 0.72);
            ctx.lineTo(bx - c * len - nx * hw * 0.72, by - s * len - ny * hw * 0.72);
            ctx.lineTo(bx - nx * hw, by - ny * hw);
            ctx.closePath();
        } else {
            cometAt(ctx, batch.x[i], batch.y[i], c, s, len, batch.trailW[i]);
        }
        anyTrail = true;
    }
    if (anyTrail) {
        ctx.globalAlpha = base * 0.42;
        ctx.fillStyle = LETHAL_TRAIL;
        ctx.fill();

        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            const len = batch.trail[i];
            if (len < 6 || batch.shape[i] === ShapeId.Blade) continue;
            const r = batch.heading[i];
            cometAt(ctx, batch.x[i], batch.y[i], Math.cos(r), Math.sin(r), len * 0.62, batch.trailW[i] * 0.36);
        }
        ctx.globalAlpha = base * 0.7;
        ctx.fillStyle = LETHAL_SPINE;
        ctx.fill();

        // After-images 3 and 6 frames back (bounded by the distance flown).
        ctx.fillStyle = LETHAL_EDGE;
        for (let e = 0; e < ECHO_FRAMES.length; e++) {
            const frames = ECHO_FRAMES[e];
            const sc = ECHO_SCALE[e];
            ctx.beginPath();
            let anyEcho = false;
            for (let i = 0; i < n; i++) {
                const back = batch.step[i] * frames;
                if (back < 4 || back > batch.trail[i] + 2) continue;
                const r = batch.heading[i];
                const x = batch.x[i] - Math.cos(r) * back;
                const y = batch.y[i] - Math.sin(r) * back;
                emitShape(ctx, batch.shape[i] as ShapeId, 0, x, y, batch.rot[i], batch.scale[i] * sc, batch.scaleY[i] * sc);
                anyEcho = true;
            }
            if (!anyEcho) continue;
            ctx.globalAlpha = base * ECHO_ALPHA[e];
            ctx.fill();
        }
    }

    // 3. Bodies: outline + red body + hot mid + white-hot core, one path per layer per silhouette.
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = base;
    ctx.lineJoin = "round";
    for (let shape = 0; shape < SHAPE_COUNT; shape++) {
        if (!(mask & (1 << shape))) continue;
        const sh = shape as ShapeId;
        // Near-black outline ~2px outside the silhouette: the same shape grown by a fixed margin and
        // filled (a fill is ~3x cheaper than stroking the outline on a software canvas). Shapes whose
        // growth is not uniform enough (spine, crescent) are stroked instead.
        const ox = OUTLINE_GROW_X[sh];
        const oy = OUTLINE_GROW_Y[sh];
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            if (batch.shape[i] !== sh) continue;
            const k = batch.scale[i];
            emitShape(ctx, sh, 0, batch.x[i], batch.y[i], batch.rot[i], k + ox, batch.scaleY[i] + oy);
        }
        ctx.fillStyle = OUTLINE;
        if (ox > 0) ctx.fill();
        else {
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 3.6;
            ctx.stroke();
        }
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            if (batch.shape[i] !== sh) continue;
            emitShape(ctx, sh, 0, batch.x[i], batch.y[i], batch.rot[i], batch.scale[i], batch.scaleY[i]);
        }
        ctx.fillStyle = LETHAL_EDGE;
        ctx.fill();

        // One white-hot inner layer (the hot-mid silhouette where the shape has one, else its core):
        // a single bright step inside the red body reads hotter than two dim ones, at one fill less.
        const inner: 1 | 2 = HAS_MID[sh] ? 1 : 2;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            if (batch.shape[i] !== sh) continue;
            emitShape(ctx, sh, inner, batch.x[i], batch.y[i], batch.rot[i], batch.scale[i], batch.scaleY[i]);
        }
        ctx.fillStyle = inner === 1 ? LETHAL_HOT : LETHAL_CORE;
        ctx.fill();
    }

    // Minion-fired shots: a cyan rim (minion logic) around the same lethal body.
    if (minions) {
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            if (!batch.minion[i]) continue;
            emitShape(ctx, batch.shape[i] as ShapeId, 0, batch.x[i], batch.y[i], batch.rot[i], batch.scale[i], batch.scaleY[i]);
        }
        ctx.strokeStyle = MINION_RIM;
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    ctx.globalCompositeOperation = prevOp;
    ctx.globalAlpha = base;
}

export class BossProjectileStrategy implements IProjectileStrategy {
    private targets: IEntity[] = [];

    updateSparks(): void {}
    shouldCheckClashes(): boolean { return false; }
    getTargets(world: IWorld): readonly IEntity[] {
        const targets = this.targets;
        targets.length = 0;
        if (world.player && !world.player.isDead) targets.push(world.player);
        return targets;
    }
    getProjIntensity(): number { return 1.0; }
    getBlastColor(_damage: number, customColor: string | null): string {
        return isMinionShot(customColor) ? (customColor as string) : "hsl(352, 92%, 58%)";
    }
    getSparkCount(): number { return 8; }
    getSparkTurbulence(): number { return 5; }

    /** Records the shot for this frame's batch (see flushHostileProjectiles). */
    draw(ctx: CanvasRenderingContext2D, p: ProjectileView, drawX: number, drawY: number): void {
        if (batch.count >= MAX_BATCH) flushHostileProjectiles();
        if (batch.ctx !== ctx) {
            flushHostileProjectiles();
            batch.ctx = ctx;
        }
        const i = batch.count++;
        const vx = p.velocity.x;
        const vy = p.velocity.y;
        const speed = Math.sqrt(vx * vx + vy * vy);
        const size = Math.max(p.size.width, p.size.height);

        let shape: ShapeId;
        let spin = 0;
        let scale = size;
        let scaleY = -1;
        switch (p.kind) {
            case "arc": {
                // Tangential length = this blade's share of the ring at its current radius.
                shape = ShapeId.Blade;
                scale = size * 2.0;
                const fdx = drawX - p.originX;
                const fdy = drawY - p.originY;
                const radius = p.arcR0 + Math.sqrt(fdx * fdx + fdy * fdy);
                const half = p.arcSpan > 0 ? (radius * p.arcSpan) / 2 : size;
                scaleY = Math.max(size * 0.8, Math.min(36, half));
                break;
            }
            case "needle":
                shape = ShapeId.Needle;
                scale = size * 1.5;
                break;
            case "orb":
                shape = ShapeId.Orb;
                scale = size * 1.35;
                break;
            case "heavy-block":
                shape = ShapeId.Block;
                spin = (p.position.x + p.position.y) * 0.03;
                break;
            case "swirl":
                shape = ShapeId.Crescent;
                spin = (p.position.x + p.position.y) * 0.05;
                scale = size * 1.5;
                break;
            case "homing":
                shape = ShapeId.Saw;
                spin = (p.position.x - p.position.y) * 0.06;
                scale = size * 1.6;
                break;
            case "segmented-spine":
                shape = ShapeId.Spine;
                scale = size * 1.1;
                break;
            default:
                shape = p.damage >= 2 ? ShapeId.Needle : ShapeId.Orb;
                scale = p.damage >= 2 ? size * 1.25 : size * 1.3;
                break;
        }

        const heading = speed > 0.01 ? Math.atan2(vy, vx) : 0;
        batch.x[i] = drawX;
        batch.y[i] = drawY;
        batch.heading[i] = heading;
        batch.rot[i] = heading + spin;
        batch.scale[i] = scale;
        batch.scaleY[i] = scaleY > 0 ? scaleY : scale;
        batch.shape[i] = shape;
        const minion = isMinionShot(p.customColor);
        batch.minion[i] = minion ? 1 : 0;
        shapeMask |= 1 << shape;
        if (minion) anyMinion = true;
        batch.step[i] = speed / 60;

        // Trail: ~8 frames of travel, never longer than the distance actually flown (no streak back
        // into the emitter on the launch frame).
        const dx = drawX - p.originX;
        const dy = drawY - p.originY;
        const flown = Math.sqrt(dx * dx + dy * dy);
        if (shape === ShapeId.Blade) {
            // Bloom ~2.5x the blade's thickness; neighbouring blades' blooms merge into a glowing band.
            batch.halo[i] = haloIndexFor(Math.min(64, Math.max(40, batch.scaleY[i] * 1.35)));
            batch.trail[i] = Math.min(34, flown);
            batch.trailW[i] = batch.scaleY[i] * 0.95;
            return;
        }
        // Bloom ~2.5x the body's breadth (needles: their length).
        const breadth = shape === ShapeId.Needle || shape === ShapeId.Spine ? scale * 1.15 : scale * 1.3;
        batch.halo[i] = haloIndexFor(breadth * 2.5);
        const want = speed > 20 ? Math.min(TRAIL_MAX, Math.max(30, (speed * TRAIL_FRAMES * TRAIL_STRETCH) / 60)) * (shape === ShapeId.Block ? 1.2 : 1) : 0;
        batch.trail[i] = Math.min(want, flown);
        batch.trailW[i] = Math.max(6, scale * (shape === ShapeId.Needle ? 0.42 : 0.5));
    }
}

let prewarmed = false;
/**
 * Builds every lazily-made projectile sprite (hostile halos at each pre-sized diameter, the player's
 * comet tails and glows) up front, so the first climax volley or player shot never pays for canvas
 * construction mid-frame. Safe to call repeatedly.
 */
export function prewarmProjectileSprites(): void {
    if (prewarmed || typeof document === "undefined") return;
    prewarmed = true;
    for (const d of HALO_SIZES) haloSprite(LETHAL_GLOW_ID, d);
    tailSprite(PLAYER_GREEN_ID);
    tailSprite(PLAYER_LVL2_ID);
    glowSprite(PLAYER_GREEN_ID, false);
    glowSprite(PLAYER_LVL2_ID, false);
}

export const playerProjectileStrategy = new PlayerProjectileStrategy();
export const bossProjectileStrategy = new BossProjectileStrategy();
