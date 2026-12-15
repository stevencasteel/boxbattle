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
// Hostile shots: always the red/lethal family, white-hot additive cores, glow and a short comet tail.
// Each family has its own silhouette (needle, orb, block, crescent, saw, spine) so they stay separable.
// -------------------------------------------------------------------------------------------------
const LETHAL_GLOW_ID = ColorBank.id("hsl(352, 100%, 58%)");
const LETHAL_TAIL = "hsl(350, 100%, 58%)";
const LETHAL_EDGE = "hsl(350, 92%, 50%)";
const LETHAL_MID = "hsl(354, 100%, 66%)";
const LETHAL_CORE = "#fff4f6";
const MINION_RIM = "hsl(188, 95%, 60%)";

type Shape = { outer: Path2D; mid: Path2D | null; core: Path2D };
let shapes: Record<"needle" | "orb" | "block" | "crescent" | "saw" | "spine", Shape> | null = null;

function poly(points: ReadonlyArray<number>): Path2D {
    const p = new Path2D();
    p.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
    p.closePath();
    return p;
}

function star(points: number, rOut: number, rIn: number): Path2D {
    const p = new Path2D();
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? rOut : rIn;
        const a = (i / (points * 2)) * Math.PI * 2;
        if (i === 0) p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else p.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    p.closePath();
    return p;
}

function circle(r: number): Path2D {
    const p = new Path2D();
    p.arc(0, 0, r, 0, Math.PI * 2);
    return p;
}

/** Unit-size silhouettes (x = direction of travel), built once. */
function getShapes() {
    if (shapes) return shapes;
    const crescent = new Path2D();
    crescent.arc(0, 0, 0.82, -2.25, 2.25, false);
    crescent.arc(-0.34, 0, 0.62, 1.95, -1.95, true);
    crescent.closePath();
    const spine = new Path2D();
    spine.addPath(poly([1.25, 0, 0, 0.42, -0.9, 0, 0, -0.42]));
    spine.addPath(poly([-1.05, 0, -1.6, 0.3, -2.2, 0, -1.6, -0.3]));
    spine.addPath(poly([-2.35, 0, -2.8, 0.22, -3.3, 0, -2.8, -0.22]));
    shapes = {
        needle: { outer: poly([1.3, 0, 0, 0.44, -1.0, 0, 0, -0.44]), mid: poly([1.05, 0, 0, 0.3, -0.75, 0, 0, -0.3]), core: poly([0.8, 0, 0, 0.15, -0.45, 0, 0, -0.15]) },
        orb: { outer: circle(0.66), mid: circle(0.48), core: circle(0.3) },
        block: {
            outer: poly([0.55, -0.23, 0.55, 0.23, 0.23, 0.55, -0.23, 0.55, -0.55, 0.23, -0.55, -0.23, -0.23, -0.55, 0.23, -0.55]),
            mid: poly([0.4, -0.16, 0.4, 0.16, 0.16, 0.4, -0.16, 0.4, -0.4, 0.16, -0.4, -0.16, -0.16, -0.4, 0.16, -0.4]),
            core: poly([0.22, 0, 0, 0.22, -0.22, 0, 0, -0.22]),
        },
        crescent: { outer: crescent, mid: null, core: circle(0.2) },
        saw: { outer: star(6, 0.8, 0.42), mid: star(6, 0.58, 0.32), core: circle(0.24) },
        spine: { outer: spine, mid: null, core: poly([0.8, 0, 0, 0.15, -0.45, 0, 0, -0.15]) },
    };
    return shapes;
}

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

    draw(ctx: CanvasRenderingContext2D, p: ProjectileView, drawX: number, drawY: number): void {
        const s = getShapes();
        const vx = p.velocity.x;
        const vy = p.velocity.y;
        const speed = Math.sqrt(vx * vx + vy * vy);
        const heading = speed > 0.01 ? Math.atan2(vy, vx) : 0;
        const size = Math.max(p.size.width, p.size.height);
        const kind = p.kind;

        let shape: Shape;
        let spin = 0;
        let scale = size;
        switch (kind) {
            case "needle":
                shape = s.needle;
                scale = size * 1.5;
                break;
            case "heavy-block":
                shape = s.block;
                spin = (p.position.x + p.position.y) * 0.03;
                break;
            case "swirl":
                shape = s.crescent;
                spin = (p.position.x + p.position.y) * 0.05;
                scale = size * 1.5;
                break;
            case "homing":
                shape = s.saw;
                spin = (p.position.x - p.position.y) * 0.06;
                scale = size * 1.6;
                break;
            case "segmented-spine":
                shape = s.spine;
                scale = size * 1.1;
                break;
            default:
                shape = p.damage >= 2 ? s.needle : s.orb;
                scale = p.damage >= 2 ? size * 1.25 : size * 1.2;
                break;
        }

        ctx.save();
        // Additive bloom (radially symmetric: stamped before rotating, which is much cheaper).
        ctx.globalCompositeOperation = "lighter";
        const glow = glowSprite(LETHAL_GLOW_ID, false);
        if (glow) {
            const r = Math.max(20, size * 2.6);
            ctx.globalAlpha = 0.8;
            ctx.drawImage(glow, drawX - r, drawY - r, r * 2, r * 2);
        }
        ctx.translate(drawX, drawY);
        ctx.rotate(heading);

        // Short additive comet tail: a wide dim wedge and a hot narrow spine.
        if (speed > 20) {
            const len = Math.min(96, Math.max(24, speed * 0.1)) * (kind === "heavy-block" ? 1.3 : 1);
            const tw = Math.max(8, size * 1.25);
            ctx.fillStyle = LETHAL_TAIL;
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.quadraticCurveTo(-len * 0.35, -tw * 0.55, 0, -tw * 0.5);
            ctx.lineTo(0, tw * 0.5);
            ctx.quadraticCurveTo(-len * 0.35, tw * 0.55, -len, 0);
            ctx.fill();
            ctx.fillStyle = LETHAL_CORE;
            ctx.globalAlpha = 0.55;
            ctx.beginPath();
            ctx.moveTo(-len * 0.7, 0);
            ctx.lineTo(0, -tw * 0.16);
            ctx.lineTo(0, tw * 0.16);
            ctx.closePath();
            ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;

        // Body: red edge, hot mid, white-hot core.
        if (spin !== 0) ctx.rotate(spin);
        ctx.scale(scale, scale);
        ctx.fillStyle = LETHAL_EDGE;
        ctx.fill(shape.outer);
        if (isMinionShot(p.customColor)) {
            ctx.strokeStyle = MINION_RIM;
            ctx.lineWidth = 2.2 / scale;
            ctx.stroke(shape.outer);
        }
        if (shape.mid) {
            ctx.fillStyle = LETHAL_MID;
            ctx.fill(shape.mid);
        }
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = LETHAL_CORE;
        ctx.fill(shape.core);
        ctx.restore();
    }
}

export const playerProjectileStrategy = new PlayerProjectileStrategy();
export const bossProjectileStrategy = new BossProjectileStrategy();
