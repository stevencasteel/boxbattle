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
            const angle = TrigLUT.atan2(velY, velX) + Math.PI + (TrigLUT.random() * 0.4 - 0.2);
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
// from a red boss or a warm arena), a white-hot core and an additive two-tone motion trail. Each
// family keeps its own silhouette (needle, orb, block, crescent, saw, spine) so they stay separable.
//
// Rendering is batched: draw() only records the shot, and the whole frame's hostile shots are drawn
// in ~7 path fills/strokes by flushHostileProjectiles() (called by Projectile.draw after the last
// active projectile). No gradients, no shadowBlur, no per-shot save/restore, nothing allocated.
// -------------------------------------------------------------------------------------------------
const LETHAL_TRAIL = "hsl(352, 100%, 60%)";
const LETHAL_EDGE = "hsl(352, 92%, 52%)";
const LETHAL_MID = "hsl(356, 100%, 70%)";
const LETHAL_CORE = "#ffffff";
const OUTLINE = "#0b0306";
const MINION_RIM = "hsl(188, 95%, 60%)";
const TAU = Math.PI * 2;

/** Silhouette ids stored in the batch (plain numbers: no enum emit). */
const ShapeId = { Needle: 0, Orb: 1, Block: 2, Crescent: 3, Saw: 4, Spine: 5 } as const;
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

const MAX_BATCH = 512;

/** One frame's hostile shots, stored as parallel typed arrays (no per-shot objects). */
const batch = {
    count: 0,
    ctx: null as CanvasRenderingContext2D | null,
    x: new Float32Array(MAX_BATCH),
    y: new Float32Array(MAX_BATCH),
    /** cos/sin of the body rotation (heading + spin). */
    rc: new Float32Array(MAX_BATCH),
    rs: new Float32Array(MAX_BATCH),
    /** Unit heading of travel (trail direction). */
    hc: new Float32Array(MAX_BATCH),
    hs: new Float32Array(MAX_BATCH),
    rot: new Float32Array(MAX_BATCH),
    scale: new Float32Array(MAX_BATCH),
    trail: new Float32Array(MAX_BATCH),
    trailW: new Float32Array(MAX_BATCH),
    shape: new Uint8Array(MAX_BATCH),
    minion: new Uint8Array(MAX_BATCH),
};

function polyPath(ctx: CanvasRenderingContext2D, pts: Float32Array, x: number, y: number, c: number, s: number, k: number) {
    ctx.moveTo(x + (pts[0] * c - pts[1] * s) * k, y + (pts[0] * s + pts[1] * c) * k);
    for (let i = 2; i < pts.length; i += 2) {
        const ux = pts[i];
        const uy = pts[i + 1];
        ctx.lineTo(x + (ux * c - uy * s) * k, y + (ux * s + uy * c) * k);
    }
    ctx.closePath();
}

/** Polygon with separate local x/y scale (used for the outline silhouette). */
function polyPathXY(ctx: CanvasRenderingContext2D, pts: Float32Array, x: number, y: number, c: number, s: number, kx: number, ky: number) {
    ctx.moveTo(x + pts[0] * kx * c - pts[1] * ky * s, y + pts[0] * kx * s + pts[1] * ky * c);
    for (let i = 2; i < pts.length; i += 2) {
        const ux = pts[i] * kx;
        const uy = pts[i + 1] * ky;
        ctx.lineTo(x + ux * c - uy * s, y + ux * s + uy * c);
    }
    ctx.closePath();
}

/**
 * Dark outline silhouette: the outer shape grown by ~2px, filled (a fill is far cheaper than a stroke
 * in the software rasteriser). Returns false for kinds that need a stroked outline instead.
 */
function outlinePath(ctx: CanvasRenderingContext2D, i: number): boolean {
    const x = batch.x[i];
    const y = batch.y[i];
    const c = batch.rc[i];
    const s = batch.rs[i];
    const k = batch.scale[i];
    switch (batch.shape[i]) {
        case ShapeId.Needle:
            polyPathXY(ctx, NEEDLE_OUTER, x, y, c, s, k + 2.4, k + 4.6);
            return true;
        case ShapeId.Orb:
            circlePath(ctx, x, y, 0.66 * k + 2);
            return true;
        case ShapeId.Block:
            polyPathXY(ctx, BLOCK_OUTER, x, y, c, s, k + 3.6, k + 3.6);
            return true;
        case ShapeId.Saw:
            polyPathXY(ctx, SAW_OUTER, x, y, c, s, k + 3, k + 3);
            return true;
        default:
            return false;
    }
}

function circlePath(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    ctx.moveTo(x + r, y);
    ctx.arc(x, y, r, 0, TAU);
}

/** layer 0 = outer silhouette, 1 = hot mid, 2 = white core. */
function shapePath(ctx: CanvasRenderingContext2D, i: number, layer: 0 | 1 | 2) {
    const x = batch.x[i];
    const y = batch.y[i];
    const c = batch.rc[i];
    const s = batch.rs[i];
    const k = batch.scale[i];
    switch (batch.shape[i]) {
        case ShapeId.Needle:
            polyPath(ctx, layer === 0 ? NEEDLE_OUTER : layer === 1 ? NEEDLE_MID : NEEDLE_CORE, x, y, c, s, k);
            break;
        case ShapeId.Orb:
            circlePath(ctx, x, y, (layer === 0 ? 0.66 : layer === 1 ? 0.48 : 0.3) * k);
            break;
        case ShapeId.Block:
            polyPath(ctx, layer === 0 ? BLOCK_OUTER : layer === 1 ? BLOCK_MID : BLOCK_CORE, x, y, c, s, k);
            break;
        case ShapeId.Saw:
            if (layer === 2) circlePath(ctx, x, y, 0.24 * k);
            else polyPath(ctx, layer === 0 ? SAW_OUTER : SAW_MID, x, y, c, s, k);
            break;
        case ShapeId.Spine:
            if (layer === 0) {
                polyPath(ctx, SPINE_A, x, y, c, s, k);
                polyPath(ctx, SPINE_B, x, y, c, s, k);
                polyPath(ctx, SPINE_C, x, y, c, s, k);
            } else if (layer === 2) {
                polyPath(ctx, NEEDLE_CORE, x, y, c, s, k);
            }
            break;
        case ShapeId.Crescent: {
            if (layer === 1) break;
            if (layer === 2) {
                circlePath(ctx, x, y, 0.2 * k);
                break;
            }
            const r = batch.rot[i];
            const R = 0.82 * k;
            ctx.moveTo(x + Math.cos(r - 2.25) * R, y + Math.sin(r - 2.25) * R);
            ctx.arc(x, y, R, r - 2.25, r + 2.25, false);
            ctx.arc(x - c * 0.34 * k, y - s * 0.34 * k, 0.62 * k, r + 1.95, r - 1.95, true);
            ctx.closePath();
            break;
        }
    }
}

/** Tapered trail wedge: tail point behind the shot, base `w` wide at `headOffset` behind the centre. */
function trailPath(ctx: CanvasRenderingContext2D, i: number, lenScale: number, widthScale: number) {
    const len = batch.trail[i] * lenScale;
    if (len < 4) return;
    const x = batch.x[i];
    const y = batch.y[i];
    const hc = batch.hc[i];
    const hs = batch.hs[i];
    const hw = batch.trailW[i] * widthScale * 0.5;
    ctx.moveTo(x - hc * len, y - hs * len);
    ctx.lineTo(x - hs * hw, y + hc * hw);
    ctx.lineTo(x + hc * hw * 0.6, y + hs * hw * 0.6);
    ctx.lineTo(x + hs * hw, y - hc * hw);
    ctx.closePath();
}

/** Draw every hostile shot recorded this frame. Safe to call when nothing is pending. */
export function flushHostileProjectiles(): void {
    const n = batch.count;
    const ctx = batch.ctx;
    batch.count = 0;
    if (n === 0 || !ctx) return;
    const base = ctx.globalAlpha;
    ctx.save();
    ctx.lineJoin = "round";

    // 1. Motion trails (additive): a wide red wedge and a hot white spine.
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    for (let i = 0; i < n; i++) trailPath(ctx, i, 1, 1);
    ctx.fillStyle = LETHAL_TRAIL;
    ctx.globalAlpha = base * 0.62;
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < n; i++) trailPath(ctx, i, 0.72, 0.34);
    ctx.fillStyle = LETHAL_CORE;
    ctx.globalAlpha = base * 0.7;
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";

    // 2. Near-black outline (~2px), then the red body.
    ctx.globalAlpha = base;
    ctx.beginPath();
    let stroked = false;
    for (let i = 0; i < n; i++) if (!outlinePath(ctx, i)) stroked = true;
    ctx.fillStyle = OUTLINE;
    ctx.fill();
    if (stroked) {
        // Spines and crescents (rare) get a stroked outline instead.
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            const sh = batch.shape[i];
            if (sh === ShapeId.Spine || sh === ShapeId.Crescent) shapePath(ctx, i, 0);
        }
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 4;
        ctx.stroke();
    }
    ctx.beginPath();
    for (let i = 0; i < n; i++) shapePath(ctx, i, 0);
    ctx.fillStyle = LETHAL_EDGE;
    ctx.fill();

    // 3. Minion shots: cyan rim (minion logic) over the outline.
    let anyMinion = false;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        if (batch.minion[i] === 0) continue;
        shapePath(ctx, i, 0);
        anyMinion = true;
    }
    if (anyMinion) {
        ctx.strokeStyle = MINION_RIM;
        ctx.lineWidth = 2.2;
        ctx.stroke();
    }

    // 4. Hot mid and white-hot core.
    ctx.beginPath();
    for (let i = 0; i < n; i++) shapePath(ctx, i, 1);
    ctx.fillStyle = LETHAL_MID;
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < n; i++) shapePath(ctx, i, 2);
    ctx.fillStyle = LETHAL_CORE;
    ctx.fill();

    ctx.restore();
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
        const hc = speed > 0.01 ? vx / speed : 1;
        const hs = speed > 0.01 ? vy / speed : 0;
        const size = Math.max(p.size.width, p.size.height);

        let shape: ShapeId;
        let spin = 0;
        let scale = size;
        switch (p.kind) {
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

        const rot = Math.atan2(hs, hc) + spin;
        batch.x[i] = drawX;
        batch.y[i] = drawY;
        batch.hc[i] = hc;
        batch.hs[i] = hs;
        batch.rot[i] = rot;
        batch.rc[i] = spin === 0 ? hc : Math.cos(rot);
        batch.rs[i] = spin === 0 ? hs : Math.sin(rot);
        batch.scale[i] = scale;
        batch.shape[i] = shape;
        batch.minion[i] = isMinionShot(p.customColor) ? 1 : 0;

        // Trail: proportional to speed, never longer than the distance actually flown (no streak back
        // into the emitter on the launch frame).
        const dx = drawX - p.originX;
        const dy = drawY - p.originY;
        const flown = Math.sqrt(dx * dx + dy * dy);
        const want = speed > 20 ? Math.min(110, Math.max(36, speed * 0.24)) * (shape === ShapeId.Block ? 1.3 : 1) : 0;
        batch.trail[i] = Math.min(want, flown);
        batch.trailW[i] = Math.max(8, size * (shape === ShapeId.Needle ? 1.05 : 1.2));
    }
}

export const playerProjectileStrategy = new PlayerProjectileStrategy();
export const bossProjectileStrategy = new BossProjectileStrategy();
