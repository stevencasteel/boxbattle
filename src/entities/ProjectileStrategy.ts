import { IWorld, IEntity, IEventPublisher, EntityStatus, Vector2D } from "@/core/Interfaces";
import { TrigLUT } from "@/core/TrigLUT";
import { Software3DRenderer } from "@/core/visuals/Software3DRenderer";
import { ColorBank } from "@/core/effects/ColorBank";
import { glowSprite, tailSprite } from "@/core/effects/FxSprites";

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
// Hostile shots: always the red/lethal family. Every shot has a near-black outline (so it separates
// from a red boss or a warm arena), a white-hot core and an additive motion trail. Each family keeps
// its own silhouette (needle, orb, block, crescent, saw, spine) so they stay separable.
//
// Rendering is batched and sprite-based: draw() only records the shot; flushHostileProjectiles()
// (called by Projectile.draw after the last active projectile) stamps every trail (additive, one
// cached tail sprite) and then every body (cached, 2x-supersampled outline/body/mid/core sprite per
// silhouette). Same-source drawImage calls batch into a handful of GPU draws, unlike big multi-path
// fills whose cost scales with the bounding box. No gradients per frame, no shadowBlur, no allocation.
// -------------------------------------------------------------------------------------------------
const LETHAL_TRAIL_ID = ColorBank.id("hsl(352, 100%, 60%)");
const LETHAL_EDGE = "hsl(352, 92%, 52%)";
const LETHAL_MID = "hsl(356, 100%, 70%)";
const LETHAL_CORE = "#ffffff";
const OUTLINE = "#0b0306";
const MINION_RIM = "hsl(188, 95%, 60%)";
const TAU = Math.PI * 2;

/** Silhouette ids stored in the batch (plain numbers: no enum emit). */
const ShapeId = { Needle: 0, Orb: 1, Block: 2, Crescent: 3, Saw: 4, Spine: 5, Blade: 6 } as const;
type ShapeId = (typeof ShapeId)[keyof typeof ShapeId];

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

// ---- Sprite construction (once per silhouette / minion variant) ---------------------------------
/** Supersampling of body sprites (crisp edges after rotation and bilinear filtering). */
const SS = 2;
/** Reference unit scale each sprite is built at; drawn scaled by k / SPRITE_K. */
const SPRITE_K = 18;
/** Sprite margin (1x px) for the outline. */
const SPRITE_PAD = 4;
/** Local-space bounds [xmin, xmax, ymin, ymax] of each silhouette (unit scale). */
const SHAPE_BOUNDS: ReadonlyArray<readonly [number, number, number, number]> = [
    [-1.0, 1.3, -0.44, 0.44], // needle
    [-0.66, 0.66, -0.66, 0.66], // orb
    [-0.55, 0.55, -0.55, 0.55], // block
    [-0.82, 0.82, -0.82, 0.82], // crescent
    [-0.8, 0.8, -0.8, 0.8], // saw
    [-3.3, 1.25, -0.42, 0.42], // spine
    [-0.2, 0.3, -1.0, 1.0], // blade
];

function polyPath(ctx: CanvasRenderingContext2D, pts: Float32Array, kx: number, ky: number) {
    ctx.moveTo(pts[0] * kx, pts[1] * ky);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] * kx, pts[i + 1] * ky);
    ctx.closePath();
}

/** Shape layer at the origin, travelling along +x. layer 0 = silhouette, 1 = hot mid, 2 = white core. */
function shapePath(ctx: CanvasRenderingContext2D, shape: ShapeId, layer: 0 | 1 | 2, k: number): boolean {
    ctx.beginPath();
    switch (shape) {
        case ShapeId.Needle:
            polyPath(ctx, layer === 0 ? NEEDLE_OUTER : layer === 1 ? NEEDLE_MID : NEEDLE_CORE, k, k);
            return true;
        case ShapeId.Orb:
            ctx.arc(0, 0, (layer === 0 ? 0.66 : layer === 1 ? 0.48 : 0.3) * k, 0, TAU);
            return true;
        case ShapeId.Block:
            polyPath(ctx, layer === 0 ? BLOCK_OUTER : layer === 1 ? BLOCK_MID : BLOCK_CORE, k, k);
            return true;
        case ShapeId.Saw:
            if (layer === 2) ctx.arc(0, 0, 0.24 * k, 0, TAU);
            else polyPath(ctx, layer === 0 ? SAW_OUTER : SAW_MID, k, k);
            return true;
        case ShapeId.Spine:
            if (layer === 1) return false;
            if (layer === 2) {
                polyPath(ctx, NEEDLE_CORE, k, k);
                return true;
            }
            polyPath(ctx, SPINE_A, k, k);
            polyPath(ctx, SPINE_B, k, k);
            polyPath(ctx, SPINE_C, k, k);
            return true;
        case ShapeId.Blade:
            polyPath(ctx, layer === 0 ? BLADE_OUTER : layer === 1 ? BLADE_MID : BLADE_CORE, k, k);
            return true;
        case ShapeId.Crescent:
            if (layer === 1) return false;
            if (layer === 2) {
                ctx.arc(0, 0, 0.2 * k, 0, TAU);
                return true;
            }
            ctx.arc(0, 0, 0.82 * k, -2.25, 2.25, false);
            ctx.arc(-0.34 * k, 0, 0.62 * k, 1.95, -1.95, true);
            ctx.closePath();
            return true;
    }
    return false;
}

interface BodySprite {
    canvas: HTMLCanvasElement;
    /** Origin (projectile centre) inside the sprite, 1x px at SPRITE_K. */
    ox: number;
    oy: number;
    /** Sprite size, 1x px at SPRITE_K. */
    w: number;
    h: number;
}

const bodySprites: (BodySprite | null)[] = [];

function bodySprite(shape: ShapeId, minion: boolean): BodySprite | null {
    const key = shape * 2 + (minion ? 1 : 0);
    const hit = bodySprites[key];
    if (hit) return hit;
    if (typeof document === "undefined") return null;
    const b = SHAPE_BOUNDS[shape];
    const k = SPRITE_K;
    const w = Math.ceil((b[1] - b[0]) * k + SPRITE_PAD * 2);
    const h = Math.ceil((b[3] - b[2]) * k + SPRITE_PAD * 2);
    const ox = -b[0] * k + SPRITE_PAD;
    const oy = -b[2] * k + SPRITE_PAD;
    const canvas = document.createElement("canvas");
    canvas.width = w * SS;
    canvas.height = h * SS;
    const g = canvas.getContext("2d");
    if (!g) return null;
    g.scale(SS, SS);
    g.translate(ox, oy);
    g.lineJoin = "round";
    // Near-black outline (~2px outside the silhouette), then body, hot mid and white-hot core.
    shapePath(g, shape, 0, k);
    g.strokeStyle = OUTLINE;
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = LETHAL_EDGE;
    g.fill();
    if (minion) {
        g.strokeStyle = MINION_RIM;
        g.lineWidth = 2.2;
        g.stroke();
    }
    if (shapePath(g, shape, 1, k)) {
        g.fillStyle = LETHAL_MID;
        g.fill();
    }
    if (shapePath(g, shape, 2, k)) {
        g.fillStyle = LETHAL_CORE;
        g.fill();
    }
    const sprite: BodySprite = { canvas, ox, oy, w, h };
    bodySprites[key] = sprite;
    return sprite;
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
    trail: new Float32Array(MAX_BATCH),
    trailW: new Float32Array(MAX_BATCH),
    shape: new Uint8Array(MAX_BATCH),
    minion: new Uint8Array(MAX_BATCH),
};

/** Draw every hostile shot recorded this frame. Safe to call when nothing is pending. */
export function flushHostileProjectiles(): void {
    const n = batch.count;
    const ctx = batch.ctx;
    batch.count = 0;
    if (n === 0 || !ctx) return;
    const base = ctx.globalAlpha;
    const prevOp = ctx.globalCompositeOperation;

    // 1. Motion trails (additive comet tails with a white-hot spine), all from one cached sprite.
    const tail = tailSprite(LETHAL_TRAIL_ID);
    if (tail) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = base * 0.95;
        for (let i = 0; i < n; i++) {
            const len = batch.trail[i];
            if (len < 6) continue;
            const x = batch.x[i];
            const y = batch.y[i];
            const r = batch.heading[i];
            const tw = batch.trailW[i];
            ctx.translate(x, y);
            ctx.rotate(r);
            ctx.drawImage(tail, -len, -tw / 2, len, tw);
            ctx.rotate(-r);
            ctx.translate(-x, -y);
        }
    }

    // 2. Bodies: outline + red body + hot mid + white-hot core, one sprite per silhouette. Grouped by
    //    sprite so consecutive draws share a texture and batch together.
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = base;
    for (let key = 0; key < SHAPE_BOUNDS.length * 2; key++) {
        const shape = (key >> 1) as ShapeId;
        const minion = key & 1;
        let spr: BodySprite | null = null;
        for (let i = 0; i < n; i++) {
            if (batch.shape[i] !== shape || batch.minion[i] !== minion) continue;
            if (!spr) spr = bodySprite(shape, minion === 1);
            if (!spr) break;
            const x = batch.x[i];
            const y = batch.y[i];
            const r = batch.rot[i];
            const f = batch.scale[i] / SPRITE_K;
            const fy = batch.scaleY[i] / SPRITE_K;
            ctx.translate(x, y);
            ctx.rotate(r);
            ctx.drawImage(spr.canvas, -spr.ox * f, -spr.oy * fy, spr.w * f, spr.h * fy);
            ctx.rotate(-r);
            ctx.translate(-x, -y);
        }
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
        batch.minion[i] = isMinionShot(p.customColor) ? 1 : 0;

        // Trail: proportional to speed, never longer than the distance actually flown (no streak back
        // into the emitter on the launch frame).
        const dx = drawX - p.originX;
        const dy = drawY - p.originY;
        const flown = Math.sqrt(dx * dx + dy * dy);
        if (shape === ShapeId.Blade) {
            // A short, wide wake: the ring leaves a soft red front behind it, never radial streaks.
            batch.trail[i] = Math.min(30, flown);
            batch.trailW[i] = batch.scaleY[i] * 1.5;
            return;
        }
        const want = speed > 20 ? Math.min(120, Math.max(40, speed * 0.26)) * (shape === ShapeId.Block ? 1.3 : 1) : 0;
        batch.trail[i] = Math.min(want, flown);
        batch.trailW[i] = Math.max(12, size * (shape === ShapeId.Needle ? 1.5 : 1.7));
    }
}

let prewarmed = false;
/**
 * Builds every lazily-made projectile sprite (hostile bodies for each silhouette, minion rims
 * included, and the comet tails / glows) up front, so the first climax volley or player shot never
 * pays for canvas construction mid-frame. Safe to call repeatedly.
 */
export function prewarmProjectileSprites(): void {
    if (prewarmed || typeof document === "undefined") return;
    prewarmed = true;
    for (let shape = 0; shape < SHAPE_BOUNDS.length; shape++) {
        bodySprite(shape as ShapeId, false);
        bodySprite(shape as ShapeId, true);
    }
    tailSprite(LETHAL_TRAIL_ID);
    tailSprite(PLAYER_GREEN_ID);
    tailSprite(PLAYER_LVL2_ID);
    glowSprite(PLAYER_GREEN_ID, false);
    glowSprite(PLAYER_LVL2_ID, false);
}

export const playerProjectileStrategy = new PlayerProjectileStrategy();
export const bossProjectileStrategy = new BossProjectileStrategy();
