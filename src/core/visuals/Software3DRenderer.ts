import { TrigLUT } from "../TrigLUT";

export interface Vector3D { x: number; y: number; z: number; }
export interface Face { indices: number[]; color: string; baseNormal: Vector3D; }
export interface Geometry { vertices: Vector3D[]; faces: Face[]; }

export class Software3DRenderer {
    private static readonly LIGHT_DIR = { x: 0.577, y: -0.577, z: 0.577 };
    private static geometryCache = new Map<string, Geometry>();
    
    // PRE-ALLOCATED STATIC POOLS (Eliminates GC stutter during high entity counts)
    private static vertexPool: Vector3D[] = Array.from({length: 512}, () => ({x:0, y:0, z:0}));
    private static facePool: {face: Face, avgZ: number, shadeFactor: number, nz3: number}[] = Array.from({length: 256}, () => ({face: null as unknown as Face, avgZ: 0, shadeFactor: 0, nz3: 0}));

    public static readonly BOX_GEOMETRY: Geometry = {
        vertices: [
            { x: -0.5, y: -0.5, z: -0.5 }, { x: 0.5, y: -0.5, z: -0.5 },
            { x: 0.5, y: 0.5, z: -0.5 }, { x: -0.5, y: 0.5, z: -0.5 },
            { x: -0.5, y: -0.5, z: 0.5 }, { x: 0.5, y: -0.5, z: 0.5 },
            { x: 0.5, y: 0.5, z: 0.5 }, { x: -0.5, y: 0.5, z: 0.5 },
        ],
        faces: [
            { indices: [0, 1, 2, 3], color: "FRONT", baseNormal: { x: 0, y: 0, z: -1 } },
            { indices: [1, 5, 6, 2], color: "RIGHT", baseNormal: { x: 1, y: 0, z: 0 } },
            { indices: [5, 4, 7, 6], color: "BACK", baseNormal: { x: 0, y: 0, z: 1 } },
            { indices: [4, 0, 3, 7], color: "LEFT", baseNormal: { x: -1, y: 0, z: 0 } },
            { indices: [4, 5, 1, 0], color: "TOP", baseNormal: { x: 0, y: -1, z: 0 } },
            { indices: [3, 2, 6, 7], color: "BOTTOM", baseNormal: { x: 0, y: 1, z: 0 } },
        ]
    };

    public static getPrismGeometry(id: string, points: {x: number, y: number}[], depth: number): Geometry {
        if (this.geometryCache.has(id)) return this.geometryCache.get(id)!;
        const vertices: Vector3D[] = [];
        const faces: Face[] = [];
        const halfDepth = depth / 2;
        const n = points.length;

        points.forEach(p => vertices.push({ x: p.x, y: p.y, z: -halfDepth }));
        points.forEach(p => vertices.push({ x: p.x, y: p.y, z: halfDepth }));
        
        const frontIndices = Array.from({length: n}, (_, i) => i);
        const backIndices = Array.from({length: n}, (_, i) => i + n);
        
        faces.push({ indices: frontIndices, color: "FRONT", baseNormal: { x: 0, y: 0, z: -1 } });
        faces.push({ indices: [...backIndices].reverse(), color: "BACK", baseNormal: { x: 0, y: 0, z: 1 } });
        
        for (let i = 0; i < n; i++) {
            const next = (i + 1) % n;
            const dx = points[next].x - points[i].x;
            const dy = points[next].y - points[i].y;
            const angle = Math.atan2(dy, dx) + Math.PI / 2;
            faces.push({
                indices: [i, next, next + n, i + n],
                color: "SIDE",
                baseNormal: { x: Math.cos(angle), y: Math.sin(angle), z: 0 }
            });
        }
        const geom = { vertices, faces };
        this.geometryCache.set(id, geom);
        return geom;
    }

    public static getCorruptedBoxGeometry(id: string, corruption: number, seed: number, teeth = 0): Geometry {
        const cacheId = `corrupt-box:${id}:${corruption.toFixed(2)}:${seed.toFixed(2)}:${teeth}`;
        if (this.geometryCache.has(cacheId)) return this.geometryCache.get(cacheId)!;

        const points: {x: number, y: number}[] = [];
        const perSide = 4;
        const pushPoint = (x: number, y: number, idx: number) => {
            const wobbleX = Math.sin(seed + idx * 1.71) * 0.055 * corruption;
            const wobbleY = Math.cos(seed * 1.3 + idx * 1.17) * 0.055 * corruption;
            points.push({ x: x + wobbleX + y * 0.08 * corruption, y: y + wobbleY });
        };

        let idx = 0;
        for (let i = 0; i <= perSide; i++) pushPoint(-0.5 + i / perSide, -0.5, idx++);
        for (let i = 1; i <= perSide; i++) {
            const y = -0.5 + i / perSide;
            pushPoint(0.5 + (teeth > 0 && i % 2 === 1 ? 0.10 * corruption : 0), y, idx++);
        }
        for (let i = 1; i <= perSide; i++) pushPoint(0.5 - i / perSide, 0.5, idx++);
        for (let i = 1; i < perSide; i++) {
            const y = 0.5 - i / perSide;
            pushPoint(-0.5 - (teeth > 1 && i % 2 === 1 ? 0.08 * corruption : 0), y, idx++);
        }

        const geom = this.getPrismGeometry(cacheId, points, 0.55 + corruption * 0.22);
        this.geometryCache.set(cacheId, geom);
        return geom;
    }

    public static getRadialGeometry(id: string, sides: number, innerRatio: number, phase = 0, depth = 0.5): Geometry {
        const cacheId = `radial:${id}:${sides}:${innerRatio}:${phase}:${depth}`;
        if (this.geometryCache.has(cacheId)) return this.geometryCache.get(cacheId)!;
        const points = Array.from({ length: sides * 2 }, (_, i) => {
            const r = i % 2 === 0 ? 0.5 : 0.5 * innerRatio;
            const theta = phase + (i * Math.PI) / sides;
            return { x: Math.cos(theta) * r, y: Math.sin(theta) * r };
        });
        const geom = this.getPrismGeometry(cacheId, points, depth);
        this.geometryCache.set(cacheId, geom);
        return geom;
    }

    /**
     * Prime Aphelion's silhouette: a crowned, chamfered monolith (never a square — the player
     * is the only perfect cube). From phase 2 it splits along a diagonal fracture that widens
     * in phase 3. Geometry is built once per phase and cached.
     */
    public static readonly BOSS_OUTLINE: ReadonlyArray<{ x: number; y: number }> = [
        { x: -0.30, y: -0.50 }, { x: 0.0, y: -0.62 }, { x: 0.30, y: -0.50 },
        { x: 0.50, y: -0.16 }, { x: 0.42, y: 0.50 }, { x: -0.42, y: 0.50 }, { x: -0.50, y: -0.16 },
    ];
    /** Fracture line through the body (local units), from upper-right shoulder to lower-left foot. */
    public static readonly BOSS_FRACTURE = { x1: 0.34, y1: -0.56, x2: -0.30, y2: 0.56 };

    private static clipHalfPlane(poly: { x: number; y: number }[], nx: number, ny: number, c: number) {
        // Keeps points with nx*x + ny*y >= c (Sutherland-Hodgman against one edge).
        const out: { x: number; y: number }[] = [];
        for (let i = 0; i < poly.length; i++) {
            const p = poly[i];
            const q = poly[(i + 1) % poly.length];
            const dp = nx * p.x + ny * p.y - c;
            const dq = nx * q.x + ny * q.y - c;
            if (dp >= 0) out.push(p);
            if ((dp >= 0) !== (dq >= 0)) {
                const t = dp / (dp - dq);
                out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
            }
        }
        return out;
    }

    private static mergeGeometries(parts: Geometry[]): Geometry {
        const vertices: Vector3D[] = [];
        const faces: Face[] = [];
        for (const g of parts) {
            const offset = vertices.length;
            for (const v of g.vertices) vertices.push({ x: v.x, y: v.y, z: v.z });
            for (const f of g.faces) faces.push({ indices: f.indices.map((i) => i + offset), color: f.color, baseNormal: f.baseNormal });
        }
        return { vertices, faces };
    }

    public static getTransformedBossGeometry(phase: number, _time: number): Geometry {
        const cacheId = `boss-monolith:${phase}`;
        const cached = this.geometryCache.get(cacheId);
        if (cached) return cached;

        const outline = this.BOSS_OUTLINE.map((p) => ({ x: p.x, y: p.y }));
        const depth = phase === 1 ? 0.72 : phase === 2 ? 0.78 : 0.84;
        let geom: Geometry;

        if (phase <= 1) {
            geom = this.getPrismGeometry(`${cacheId}:whole`, outline, depth);
        } else {
            const f = this.BOSS_FRACTURE;
            const dx = f.x2 - f.x1;
            const dy = f.y2 - f.y1;
            const len = Math.hypot(dx, dy);
            const nx = -dy / len;
            const ny = dx / len;
            const c = nx * f.x1 + ny * f.y1;
            const gap = phase === 2 ? 0.035 : 0.075;
            const shear = phase === 2 ? 0.0 : 0.04;

            const sideA = this.clipHalfPlane(outline, nx, ny, c).map((p) => ({ x: p.x + nx * gap, y: p.y + ny * gap - shear }));
            const sideB = this.clipHalfPlane(outline, -nx, -ny, -c).map((p) => ({ x: p.x - nx * gap, y: p.y - ny * gap + shear }));
            geom = this.mergeGeometries([
                this.getPrismGeometry(`${cacheId}:a`, sideA, depth),
                this.getPrismGeometry(`${cacheId}:b`, sideB, depth * 0.92),
            ]);
        }

        this.geometryCache.set(cacheId, geom);
        return geom;
    }

    private static hslCache = new Map<string, { h: number; s: number; l: number }>();

    private static parseHslCached(color: string): { h: number; s: number; l: number } {
        let hit = this.hslCache.get(color);
        if (hit) return hit;
        const m = color.match(/hsla?\(\s*([\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/);
        hit = m ? { h: parseFloat(m[1]), s: parseFloat(m[2]), l: parseFloat(m[3]) } : { h: 142, s: 71, l: 58 };
        if (this.hslCache.size > 512) this.hslCache.clear();
        this.hslCache.set(color, hit);
        return hit;
    }

    public static drawGeometry(
        ctx: CanvasRenderingContext2D, geometry: Geometry, posX: number, posY: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number, baseHslColor: string,
        alpha: number = 1.0, pivotY: "center" | "feet" = "center",
        _bossStageIdx: number = -1
    ) {
        const projected = this.vertexPool;
        const hsl = Software3DRenderer.parseHslCached(baseHslColor);
        const h = hsl.h;
        const s = hsl.s;
        const l = hsl.l;
        
        const cosY = TrigLUT.cos(yaw), sinY = TrigLUT.sin(yaw);
        const cosP = TrigLUT.cos(pitch), sinP = TrigLUT.sin(pitch);
        const cosR = TrigLUT.cos(roll), sinR = TrigLUT.sin(roll);

        for (let i = 0; i < geometry.vertices.length; i++) {
            const v = geometry.vertices[i];
            const lx = v.x * sizeW * scaleX;
            const ly = pivotY === "feet" ? (v.y - 0.5) * sizeH * scaleY : v.y * sizeH * scaleY;
            const lz = v.z * ((sizeW + sizeH) / 2);
            
            const x1 = lx * cosY + lz * sinY;
            const y1 = ly;
            const z1 = -lx * sinY + lz * cosY;
            
            const x2 = x1;
            const y2 = y1 * cosP - z1 * sinP;
            const z2 = y1 * sinP + z1 * cosP;
            
            const x3 = x2 * cosR - y2 * sinR;
            const y3 = x2 * sinR + y2 * cosR;
            
            projected[i].x = posX + x3;
            projected[i].y = posY + y3;
            projected[i].z = z2;
        }

        const facesWithDepth = this.facePool;
        let faceCount = 0;

        for (let i = 0; i < geometry.faces.length; i++) {
            const face = geometry.faces[i];
            let sumZ = 0;
            for (let j = 0; j < face.indices.length; j++) {
                sumZ += projected[face.indices[j]].z;
            }
            const avgZ = sumZ / face.indices.length;
            const n = face.baseNormal;
            
            const nx1 = n.x * cosY + n.z * sinY;
            const ny1 = n.y;
            const nz1 = -n.x * sinY + n.z * cosY;
            const nx2 = nx1;
            const ny2 = ny1 * cosP - nz1 * sinP;
            const nz2 = ny1 * sinP + nz1 * cosP;
            const nx3 = nx2 * cosR - ny2 * sinR;
            const ny3 = nx2 * sinR + ny2 * cosR;
            
            const dot = nx3 * this.LIGHT_DIR.x + ny3 * this.LIGHT_DIR.y + nz2 * this.LIGHT_DIR.z;
            const shadeFactor = 0.85 + dot * 0.3;
            
            facesWithDepth[i].face = face;
            facesWithDepth[i].avgZ = avgZ;
            facesWithDepth[i].shadeFactor = shadeFactor;
            facesWithDepth[i].nz3 = nz2;
            faceCount++;
        }

        // In-place insertion sort (painter's order, far to near): face counts are tiny and this avoids
        // allocating a sliced array and comparator closure on every draw call.
        for (let i = 1; i < faceCount; i++) {
            const item = facesWithDepth[i];
            let j = i - 1;
            while (j >= 0 && facesWithDepth[j].avgZ < item.avgZ) {
                facesWithDepth[j + 1] = facesWithDepth[j];
                j--;
            }
            facesWithDepth[j + 1] = item;
        }
        const activeFaces = facesWithDepth;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = "round";

        for (let i = 0; i < faceCount; i++) {
            const item = activeFaces[i];
            const face = item.face;
            const shadedLightness = Math.max(10, Math.min(100, l * item.shadeFactor));
            ctx.fillStyle = `hsl(${h}, ${s}%, ${shadedLightness}%)`;
            const rimGlow = Math.pow(1.0 - Math.abs(item.nz3), 4.0);
            ctx.lineWidth = 1.5 + rimGlow * 1.8;
            ctx.strokeStyle = `hsla(${h}, ${s}%, ${Math.min(100, shadedLightness + rimGlow * 20)}%, ${0.35 + rimGlow * 0.35})`;
            
            ctx.beginPath();
            const firstIdx = face.indices[0];
            ctx.moveTo(projected[firstIdx].x, projected[firstIdx].y);
            for (let j = 1; j < face.indices.length; j++) {
                const idx = face.indices[j];
                ctx.lineTo(projected[idx].x, projected[idx].y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }
}
