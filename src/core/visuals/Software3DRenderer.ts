import { TrigLUT } from "../TrigLUT";

export interface Vector3D { x: number; y: number; z: number; }
export interface Face { indices: number[]; color: string; baseNormal: Vector3D; }
export interface Geometry {
    vertices: Vector3D[];
    faces: Face[];
    /**
     * Optional outline rings (vertex index loops of the front and back caps). When present, silhouette
     * strokes trace only these instead of every face edge (same outline, a fraction of the cost).
     */
    rims?: number[][];
}

type Pt = { x: number; y: number };

/**
 * Two-tone armour material for drawMaterial: faces are lit between `lDark` and `lLight` by their
 * facing to the key light (strong value structure), and every facet edge gets a bevel highlight.
 */
export interface FacetMaterial {
    h: number;
    s: number;
    lDark: number;
    lLight: number;
    /** Bevel edge colour (cached string). */
    edge: string;
    edgeWidth: number;
}

/** One camera-facing face projected to screen space (see collectFacePolygons). */
export interface ProjectedFacePolygon {
    /** x, y pairs (px, in the caller's coordinate space). */
    points: number[];
    cx: number;
    cy: number;
    /** Mean view depth (larger = farther). */
    depth: number;
    /** 0..1 facing to the key light (same curve the armour material uses). */
    shade: number;
    /** "FACET" (cut-gem front), "SIDE" (extrusion bevel), "FRONT"/"BACK" caps. */
    kind: string;
    /** Merged sub-mesh index (the split boss forms: 0 / 1 = the halves either side of the fracture). */
    part: number;
}

interface ParamGeometry { a: number; b: number; c: number; d: number; geom: Geometry; }

/**
 * Tiny flat-shaded software 3D rasteriser on top of canvas-2D.
 *
 * Hot path rules: no allocations per draw. Projected vertices and face records live in static pools,
 * and every fill/stroke colour string is quantised and cached (one string per hue/sat/light/alpha
 * bucket) instead of being rebuilt with template literals per face per frame.
 */
export class Software3DRenderer {
    private static readonly LIGHT_DIR = { x: 0.577, y: -0.577, z: 0.577 };
    /** Geometry by caller-provided stable id (projectiles, minion shape profiles). */
    private static geometryCache = new Map<string, Geometry>();
    /** Parametric geometry keyed by shape id; params are verified on hit so no key string is built per call. */
    private static paramCache = new Map<string, ParamGeometry>();
    private static corruptCache = new Map<string, ParamGeometry>();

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
        ],
        rims: [[0, 1, 2, 3], [4, 5, 6, 7]],
    };

    // ---------------------------------------------------------------------------------------------
    // Geometry builders
    // ---------------------------------------------------------------------------------------------

    /** Signed area in screen space (y down): positive = clockwise on screen. */
    private static signedArea(points: ReadonlyArray<Pt>): number {
        let a = 0;
        for (let i = 0; i < points.length; i++) {
            const p = points[i];
            const q = points[(i + 1) % points.length];
            a += p.x * q.y - q.x * p.y;
        }
        return a * 0.5;
    }

    /** Side quads with outward normals whatever the outline winding (previously CW outlines got inward normals). */
    private static pushSideFaces(points: ReadonlyArray<Pt>, faces: Face[], ringOffsetFront: number, ringOffsetBack: number) {
        const n = points.length;
        const turn = this.signedArea(points) > 0 ? -Math.PI / 2 : Math.PI / 2;
        for (let i = 0; i < n; i++) {
            const next = (i + 1) % n;
            const dx = points[next].x - points[i].x;
            const dy = points[next].y - points[i].y;
            if (dx * dx + dy * dy < 1e-10) continue;
            const angle = Math.atan2(dy, dx) + turn;
            faces.push({
                indices: [ringOffsetFront + i, ringOffsetFront + next, ringOffsetBack + next, ringOffsetBack + i],
                color: "SIDE",
                baseNormal: { x: Math.cos(angle), y: Math.sin(angle), z: 0 }
            });
        }
    }

    public static buildPrism(points: ReadonlyArray<Pt>, depth: number): Geometry {
        const vertices: Vector3D[] = [];
        const faces: Face[] = [];
        const halfDepth = depth / 2;
        const n = points.length;

        for (const p of points) vertices.push({ x: p.x, y: p.y, z: -halfDepth });
        for (const p of points) vertices.push({ x: p.x, y: p.y, z: halfDepth });

        const frontIndices = Array.from({length: n}, (_, i) => i);
        const backIndices = Array.from({length: n}, (_, i) => i + n);

        faces.push({ indices: frontIndices, color: "FRONT", baseNormal: { x: 0, y: 0, z: -1 } });
        faces.push({ indices: [...backIndices].reverse(), color: "BACK", baseNormal: { x: 0, y: 0, z: 1 } });
        this.pushSideFaces(points, faces, 0, n);
        return { vertices, faces, rims: [frontIndices, backIndices] };
    }

    /**
     * Prism whose front cap is a faceted pyramid rising to `apex` (a cut-gem front). Every facet gets its
     * own true normal, so the flat shader produces crisp light/dark facets that shift with yaw.
     */
    public static buildFacetedPrism(points: ReadonlyArray<Pt>, depth: number, apexX: number, apexY: number, bulge: number): Geometry {
        const vertices: Vector3D[] = [];
        const faces: Face[] = [];
        const halfDepth = depth / 2;
        const n = points.length;

        for (const p of points) vertices.push({ x: p.x, y: p.y, z: -halfDepth });
        for (const p of points) vertices.push({ x: p.x, y: p.y, z: halfDepth });
        const apexIdx = vertices.length;
        vertices.push({ x: apexX, y: apexY, z: -halfDepth - bulge });
        const apex = vertices[apexIdx];

        for (let i = 0; i < n; i++) {
            const next = (i + 1) % n;
            const a = vertices[i];
            const b = vertices[next];
            const ux = a.x - apex.x, uy = a.y - apex.y, uz = a.z - apex.z;
            const vx = b.x - apex.x, vy = b.y - apex.y, vz = b.z - apex.z;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const len = Math.hypot(nx, ny, nz);
            if (len < 1e-9) continue;
            nx /= len; ny /= len; nz /= len;
            if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }
            faces.push({ indices: [apexIdx, i, next], color: "FACET", baseNormal: { x: nx, y: ny, z: nz } });
        }

        const backIndices = Array.from({length: n}, (_, i) => i + n).reverse();
        faces.push({ indices: backIndices, color: "BACK", baseNormal: { x: 0, y: 0, z: 1 } });
        this.pushSideFaces(points, faces, 0, n);
        return { vertices, faces, rims: [Array.from({length: n}, (_, i) => i), backIndices] };
    }

    public static getPrismGeometry(id: string, points: {x: number, y: number}[], depth: number): Geometry {
        const hit = this.geometryCache.get(id);
        if (hit) return hit;
        const geom = this.buildPrism(points, depth);
        this.geometryCache.set(id, geom);
        return geom;
    }

    private static getParam(id: string, a: number, b: number, c: number, d: number): Geometry | null {
        const hit = this.paramCache.get(id);
        if (hit && hit.a === a && hit.b === b && hit.c === c && hit.d === d) return hit.geom;
        return null;
    }

    private static setParam(id: string, a: number, b: number, c: number, d: number, geom: Geometry): Geometry {
        this.paramCache.set(id, { a, b, c, d, geom });
        return geom;
    }

    /**
     * `id` names the SHAPE (e.g. "clampjaw"), not an entity: one cached geometry per shape+params,
     * instead of one per minion that grew without bound.
     */
    public static getCorruptedBoxGeometry(id: string, corruption: number, seed: number, teeth = 0): Geometry {
        const hit = this.corruptCache.get(id);
        if (hit && hit.a === corruption && hit.b === seed && hit.c === teeth) return hit.geom;

        const points: Pt[] = [];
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

        const geom = this.buildPrism(points, 0.55 + corruption * 0.22);
        this.corruptCache.set(id, { a: corruption, b: seed, c: teeth, d: 0, geom });
        return geom;
    }

    public static getRadialGeometry(id: string, sides: number, innerRatio: number, phase = 0, depth = 0.5): Geometry {
        const cached = this.getParam(id, sides, innerRatio, phase, depth);
        if (cached) return cached;
        const points = Array.from({ length: sides * 2 }, (_, i) => {
            const r = i % 2 === 0 ? 0.5 : 0.5 * innerRatio;
            const theta = phase + (i * Math.PI) / sides;
            return { x: Math.cos(theta) * r, y: Math.sin(theta) * r };
        });
        return this.setParam(id, sides, innerRatio, phase, depth, this.buildPrism(points, depth));
    }

    // ---------------------------------------------------------------------------------------------
    // Prime Aphelion
    // ---------------------------------------------------------------------------------------------

    /**
     * Prime Aphelion's body: a heavy faceted monolith with a three-point crown and blade shoulders
     * (never a square — the player is the only perfect cube). Normalised so x spans the collision width
     * and y = 0.5 is the feet; the crown rises above the collision box. From phase 2 it splits along a
     * diagonal fracture that widens in phase 3. Shared with the HUD portrait.
     */
    public static readonly BOSS_OUTLINE: ReadonlyArray<Pt> = [
        { x: 0.0, y: -0.84 }, { x: 0.12, y: -0.52 }, { x: 0.27, y: -0.68 }, { x: 0.34, y: -0.44 },
        { x: 0.62, y: -0.34 }, { x: 0.44, y: -0.04 }, { x: 0.36, y: 0.50 },
        { x: -0.36, y: 0.50 }, { x: -0.44, y: -0.04 }, { x: -0.62, y: -0.34 },
        { x: -0.34, y: -0.44 }, { x: -0.27, y: -0.68 }, { x: -0.12, y: -0.52 },
    ];
    /** Fracture line through the body (local units): from the right crown notch, through the core, to the left foot. */
    public static readonly BOSS_FRACTURE = { x1: 0.153, y1: -0.62, x2: -0.24, y2: 0.56 };
    /** Where the faceted front converges: the core / eye (local units). */
    public static readonly BOSS_CORE = { x: 0.0, y: -0.16 };
    /** Front-surface depth of the core apex (local z units, negative = toward the viewer). */
    public static bossCoreZ(phase: number): number {
        const depth = phase === 1 ? 0.62 : phase === 2 ? 0.66 : 0.70;
        return -depth / 2 - 0.26;
    }

    private static clipHalfPlane(poly: ReadonlyArray<Pt>, nx: number, ny: number, c: number): Pt[] {
        // Keeps points with nx*x + ny*y >= c (Sutherland-Hodgman against one edge).
        const out: Pt[] = [];
        for (let i = 0; i < poly.length; i++) {
            const p = poly[i];
            const q = poly[(i + 1) % poly.length];
            const dp = nx * p.x + ny * p.y - c;
            const dq = nx * q.x + ny * q.y - c;
            if (dp >= 0) out.push({ x: p.x, y: p.y });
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
        const rims: number[][] = [];
        for (const g of parts) {
            const offset = vertices.length;
            for (const v of g.vertices) vertices.push({ x: v.x, y: v.y, z: v.z });
            for (const f of g.faces) faces.push({ indices: f.indices.map((i) => i + offset), color: f.color, baseNormal: f.baseNormal });
            if (g.rims) for (const r of g.rims) rims.push(r.map((i) => i + offset));
        }
        return { vertices, faces, rims };
    }

    private static bossGeometryByPhase: (Geometry | undefined)[] = [];

    public static getTransformedBossGeometry(phase: number, _time: number): Geometry {
        const p = phase <= 1 ? 1 : phase === 2 ? 2 : 3;
        const cached = this.bossGeometryByPhase[p];
        if (cached) return cached;

        const outline = this.BOSS_OUTLINE;
        const depth = p === 1 ? 0.62 : p === 2 ? 0.66 : 0.70;
        const core = this.BOSS_CORE;
        let geom: Geometry;

        if (p === 1) {
            geom = this.buildFacetedPrism(outline, depth, core.x, core.y, 0.26);
        } else {
            const f = this.BOSS_FRACTURE;
            const dx = f.x2 - f.x1;
            const dy = f.y2 - f.y1;
            const len = Math.hypot(dx, dy);
            const nx = -dy / len;
            const ny = dx / len;
            const c = nx * f.x1 + ny * f.y1;
            // P2: hairline fracture. P3: the crown splits wide open (the blazing core shows through the gap).
            const gap = p === 2 ? 0.03 : 0.12;
            const shear = p === 2 ? 0.0 : 0.05;

            const sideA = this.clipHalfPlane(outline, nx, ny, c).map((q) => ({ x: q.x + nx * gap, y: q.y + ny * gap - shear }));
            const sideB = this.clipHalfPlane(outline, -nx, -ny, -c).map((q) => ({ x: q.x - nx * gap, y: q.y - ny * gap + shear }));
            // Each half keeps a facet apex on its own side of the cleaved core so the cut reads as two crystal shards.
            const d0 = nx * core.x + ny * core.y - c;
            const tA = gap + 0.09 - d0;
            const tB = -(gap + 0.09) - d0;
            geom = this.mergeGeometries([
                this.buildFacetedPrism(sideA, depth, core.x + nx * tA, core.y + ny * tA - shear, 0.24),
                this.buildFacetedPrism(sideB, depth * 0.94, core.x + nx * tB, core.y + ny * tB + shear, 0.22),
            ]);
        }

        this.bossGeometryByPhase[p] = geom;
        return geom;
    }

    // ---------------------------------------------------------------------------------------------
    // Colour string cache
    // ---------------------------------------------------------------------------------------------

    private static hslCache = new Map<string, { h: number; s: number; l: number }>();
    private static fillCache = new Map<number, string>();
    private static strokeCache = new Map<number, string>();

    private static parseHslCached(color: string): { h: number; s: number; l: number } {
        let hit = this.hslCache.get(color);
        if (hit) return hit;
        const m = color.match(/hsla?\(\s*(-?[\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%/);
        hit = m ? { h: parseFloat(m[1]), s: parseFloat(m[2]), l: parseFloat(m[3]) } : { h: 142, s: 71, l: 58 };
        if (this.hslCache.size > 512) this.hslCache.clear();
        this.hslCache.set(color, hit);
        return hit;
    }

    /** Cached `hsl(h, s%, l%)` with integer components. */
    public static hsl(h: number, s: number, l: number): string {
        const hi = ((Math.round(h) % 360) + 360) % 360;
        const si = Math.max(0, Math.min(100, Math.round(s)));
        const li = Math.max(0, Math.min(100, Math.round(l)));
        const key = (hi * 101 + si) * 101 + li;
        let str = this.fillCache.get(key);
        if (str === undefined) {
            if (this.fillCache.size > 4096) this.fillCache.clear();
            str = `hsl(${hi}, ${si}%, ${li}%)`;
            this.fillCache.set(key, str);
        }
        return str;
    }

    /** Cached `hsla(...)`; alpha quantised to 1/20 steps. */
    public static hsla(h: number, s: number, l: number, a: number): string {
        const hi = ((Math.round(h) % 360) + 360) % 360;
        const si = Math.max(0, Math.min(100, Math.round(s)));
        const li = Math.max(0, Math.min(100, Math.round(l)));
        const ai = Math.max(0, Math.min(20, Math.round(a * 20)));
        const key = ((hi * 101 + si) * 101 + li) * 21 + ai;
        let str = this.strokeCache.get(key);
        if (str === undefined) {
            if (this.strokeCache.size > 8192) this.strokeCache.clear();
            str = `hsla(${hi}, ${si}%, ${li}%, ${ai / 20})`;
            this.strokeCache.set(key, str);
        }
        return str;
    }

    // ---------------------------------------------------------------------------------------------
    // Projection
    // ---------------------------------------------------------------------------------------------

    /** Projects one local point with exactly the transform drawGeometry uses. */
    public static projectPoint(
        x: number, y: number, z: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number,
        pivotY: "center" | "feet", out: { x: number; y: number }
    ): { x: number; y: number } {
        const cosY = TrigLUT.cos(yaw), sinY = TrigLUT.sin(yaw);
        const cosP = TrigLUT.cos(pitch), sinP = TrigLUT.sin(pitch);
        const cosR = TrigLUT.cos(roll), sinR = TrigLUT.sin(roll);
        const lx = x * sizeW * scaleX;
        const ly = pivotY === "feet" ? (y - 0.5) * sizeH * scaleY : y * sizeH * scaleY;
        const lz = z * ((sizeW + sizeH) / 2);
        const x1 = lx * cosY + lz * sinY;
        const z1 = -lx * sinY + lz * cosY;
        const y2 = ly * cosP - z1 * sinP;
        out.x = x1 * cosR - y2 * sinR;
        out.y = x1 * sinR + y2 * cosR;
        return out;
    }

    /**
     * Screen-space bounds of a geometry's projected vertices (same transform as drawGeometry, origin at
     * 0,0) — for sizing an offscreen bake. Writes minX/minY/maxX/maxY into `out`.
     */
    public static projectedBounds(
        geometry: Geometry, sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number, pivotY: "center" | "feet",
        out: { minX: number; minY: number; maxX: number; maxY: number }
    ): void {
        this.projectVertices(
            geometry, 0, 0, sizeW, sizeH, scaleX, scaleY,
            TrigLUT.cos(yaw), TrigLUT.sin(yaw), TrigLUT.cos(pitch), TrigLUT.sin(pitch), TrigLUT.cos(roll), TrigLUT.sin(roll),
            pivotY
        );
        const projected = this.vertexPool;
        const count = Math.min(geometry.vertices.length, projected.length);
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < count; i++) {
            const p = projected[i];
            if (p.x < minX) minX = p.x;
            if (p.x > maxX) maxX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.y > maxY) maxY = p.y;
        }
        out.minX = minX;
        out.minY = minY;
        out.maxX = maxX;
        out.maxY = maxY;
    }

    private static projectVertices(
        geometry: Geometry, posX: number, posY: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        cosY: number, sinY: number, cosP: number, sinP: number, cosR: number, sinR: number,
        pivotY: "center" | "feet"
    ) {
        const projected = this.vertexPool;
        const depthScale = (sizeW + sizeH) / 2;
        const count = Math.min(geometry.vertices.length, projected.length);
        for (let i = 0; i < count; i++) {
            const v = geometry.vertices[i];
            const lx = v.x * sizeW * scaleX;
            const ly = pivotY === "feet" ? (v.y - 0.5) * sizeH * scaleY : v.y * sizeH * scaleY;
            const lz = v.z * depthScale;

            const x1 = lx * cosY + lz * sinY;
            const y1 = ly;
            const z1 = -lx * sinY + lz * cosY;

            const y2 = y1 * cosP - z1 * sinP;
            const z2 = y1 * sinP + z1 * cosP;

            projected[i].x = posX + x1 * cosR - y2 * sinR;
            projected[i].y = posY + x1 * sinR + y2 * cosR;
            projected[i].z = z2;
        }
    }

    private static traceFace(ctx: CanvasRenderingContext2D, face: Face) {
        const projected = this.vertexPool;
        const first = face.indices[0];
        ctx.moveTo(projected[first].x, projected[first].y);
        for (let j = 1; j < face.indices.length; j++) {
            const idx = face.indices[j];
            ctx.lineTo(projected[idx].x, projected[idx].y);
        }
        ctx.closePath();
    }

    /**
     * Flat silhouette pass: every face filled (and edge-sealed) with one colour, no shading. Used for
     * crisp white hit flashes and light rims drawn slightly enlarged behind a lit body.
     */
    public static drawSilhouette(
        ctx: CanvasRenderingContext2D, geometry: Geometry, posX: number, posY: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number, fillStyle: string,
        alpha: number = 1.0, pivotY: "center" | "feet" = "center", edgeWidth = 1.2
    ) {
        this.projectVertices(
            geometry, posX, posY, sizeW, sizeH, scaleX, scaleY,
            TrigLUT.cos(yaw), TrigLUT.sin(yaw), TrigLUT.cos(pitch), TrigLUT.sin(pitch), TrigLUT.cos(roll), TrigLUT.sin(roll),
            pivotY
        );
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fillStyle;
        ctx.strokeStyle = fillStyle;
        ctx.lineWidth = edgeWidth;
        ctx.lineJoin = "round";
        // One path for the whole silhouette: every face traced with the same screen-space winding, so
        // the nonzero fill is the exact union of the faces. One fill + one stroke instead of one per
        // face (much cheaper on software canvas, and translucent silhouettes no longer double up).
        ctx.beginPath();
        for (let i = 0; i < geometry.faces.length; i++) {
            this.traceFaceOriented(ctx, geometry.faces[i]);
        }
        ctx.fill();
        if (edgeWidth > 0) {
            const rims = geometry.rims;
            if (rims) {
                // The outline lives on the cap rings; interior face edges would be stroked for nothing.
                const projected = this.vertexPool;
                ctx.beginPath();
                for (let r = 0; r < rims.length; r++) {
                    const ring = rims[r];
                    ctx.moveTo(projected[ring[0]].x, projected[ring[0]].y);
                    for (let j = 1; j < ring.length; j++) ctx.lineTo(projected[ring[j]].x, projected[ring[j]].y);
                    ctx.closePath();
                }
            }
            ctx.stroke();
        }
        ctx.restore();
    }

    /**
     * Inner edge highlight: strokes the FRONT cap rings (model z < 0) clipped to the silhouette itself,
     * so only the inner half of the line shows — a crisp light edge just inside the outline (and on both
     * lips of a split form), never spilling over the rim drawn outside it.
     */
    public static strokeFrontRimsInside(
        ctx: CanvasRenderingContext2D, geometry: Geometry, posX: number, posY: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number, color: string, width: number,
        alpha: number = 1.0, pivotY: "center" | "feet" = "center"
    ) {
        const rims = geometry.rims;
        if (!rims) return;
        this.projectVertices(
            geometry, posX, posY, sizeW, sizeH, scaleX, scaleY,
            TrigLUT.cos(yaw), TrigLUT.sin(yaw), TrigLUT.cos(pitch), TrigLUT.sin(pitch), TrigLUT.cos(roll), TrigLUT.sin(roll),
            pivotY
        );
        const projected = this.vertexPool;
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < geometry.faces.length; i++) this.traceFaceOriented(ctx, geometry.faces[i]);
        ctx.clip();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = width * 2;
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let r = 0; r < rims.length; r++) {
            const ring = rims[r];
            if (geometry.vertices[ring[0]].z >= 0) continue;
            ctx.moveTo(projected[ring[0]].x, projected[ring[0]].y);
            for (let j = 1; j < ring.length; j++) ctx.lineTo(projected[ring[j]].x, projected[ring[j]].y);
            ctx.closePath();
        }
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Snapshot of a geometry's camera-facing faces as screen polygons (far to near), for effects that
     * break a form apart (e.g. the boss death shatter). Allocates: call it once per event, not per frame.
     * `part` is the index of the merged sub-mesh a face belongs to (0 for single meshes; for the split
     * boss forms 0/1 = the two halves either side of the fracture).
     */
    public static collectFacePolygons(
        geometry: Geometry, posX: number, posY: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number, pivotY: "center" | "feet" = "center"
    ): ProjectedFacePolygon[] {
        const cosY = TrigLUT.cos(yaw), sinY = TrigLUT.sin(yaw);
        const cosP = TrigLUT.cos(pitch), sinP = TrigLUT.sin(pitch);
        const cosR = TrigLUT.cos(roll), sinR = TrigLUT.sin(roll);
        this.projectVertices(geometry, posX, posY, sizeW, sizeH, scaleX, scaleY, cosY, sinY, cosP, sinP, cosR, sinR, pivotY);
        const projected = this.vertexPool;
        // Sub-mesh boundaries: each merged part starts at the first vertex of its front rim.
        const partStarts: number[] = [];
        if (geometry.rims) for (let r = 0; r < geometry.rims.length; r += 2) partStarts.push(geometry.rims[r][0]);
        const out: ProjectedFacePolygon[] = [];
        for (const face of geometry.faces) {
            const n = face.baseNormal;
            const nx1 = n.x * cosY + n.z * sinY;
            const nz1 = -n.x * sinY + n.z * cosY;
            const ny2 = n.y * cosP - nz1 * sinP;
            const nz2 = n.y * sinP + nz1 * cosP;
            if (nz2 > 0.02) continue;
            const nx3 = nx1 * cosR - ny2 * sinR;
            const ny3 = nx1 * sinR + ny2 * cosR;
            const dot = -nx3 * 0.55 - ny3 * 0.62 - nz2 * 0.56;
            const pts: number[] = [];
            let cx = 0, cy = 0, z = 0;
            for (const idx of face.indices) {
                const p = projected[idx];
                pts.push(p.x, p.y);
                cx += p.x; cy += p.y; z += p.z;
            }
            const k = face.indices.length;
            let part = 0;
            for (let s = 0; s < partStarts.length; s++) if (face.indices[0] >= partStarts[s]) part = s;
            out.push({ points: pts, cx: cx / k, cy: cy / k, depth: z / k, shade: dot < -1 ? 0 : dot > 1 ? 1 : (dot + 1) * 0.5, kind: face.color, part });
        }
        out.sort((a, b) => b.depth - a.depth);
        return out;
    }

    /** Traces a projected face clockwise on screen whatever its model winding. */
    private static traceFaceOriented(ctx: CanvasRenderingContext2D, face: Face) {
        const projected = this.vertexPool;
        const idx = face.indices;
        const n = idx.length;
        let area = 0;
        for (let j = 0; j < n; j++) {
            const p = projected[idx[j]];
            const q = projected[idx[(j + 1) % n]];
            area += p.x * q.y - q.x * p.y;
        }
        if (area >= 0) {
            ctx.moveTo(projected[idx[0]].x, projected[idx[0]].y);
            for (let j = 1; j < n; j++) ctx.lineTo(projected[idx[j]].x, projected[idx[j]].y);
        } else {
            ctx.moveTo(projected[idx[n - 1]].x, projected[idx[n - 1]].y);
            for (let j = n - 2; j >= 0; j--) ctx.lineTo(projected[idx[j]].x, projected[idx[j]].y);
        }
        ctx.closePath();
    }

    /**
     * Value-structured armour pass: dark-to-light facets (no flat fill) with crisp bevel edges, so a
     * body reads by value in greyscale instead of being one flat signal colour.
     */
    public static drawMaterial(
        ctx: CanvasRenderingContext2D, geometry: Geometry, posX: number, posY: number,
        sizeW: number, sizeH: number, scaleX: number, scaleY: number,
        yaw: number, pitch: number, roll: number, mat: FacetMaterial,
        alpha: number = 1.0, pivotY: "center" | "feet" = "center"
    ) {
        const projected = this.vertexPool;
        const cosY = TrigLUT.cos(yaw), sinY = TrigLUT.sin(yaw);
        const cosP = TrigLUT.cos(pitch), sinP = TrigLUT.sin(pitch);
        const cosR = TrigLUT.cos(roll), sinR = TrigLUT.sin(roll);
        this.projectVertices(geometry, posX, posY, sizeW, sizeH, scaleX, scaleY, cosY, sinY, cosP, sinP, cosR, sinR, pivotY);

        const recs = this.facePool;
        const faceCount = Math.min(geometry.faces.length, recs.length);
        for (let i = 0; i < faceCount; i++) {
            const face = geometry.faces[i];
            let sumZ = 0;
            for (let j = 0; j < face.indices.length; j++) sumZ += projected[face.indices[j]].z;
            const n = face.baseNormal;
            const nx1 = n.x * cosY + n.z * sinY;
            const nz1 = -n.x * sinY + n.z * cosY;
            const ny2 = n.y * cosP - nz1 * sinP;
            const nz2 = n.y * sinP + nz1 * cosP;
            const nx3 = nx1 * cosR - ny2 * sinR;
            const ny3 = nx1 * sinR + ny2 * cosR;
            // Key light from the upper-left, toward the viewer (z negative = toward the camera).
            const dot = -nx3 * 0.55 - ny3 * 0.62 - nz2 * 0.56;
            const rec = recs[i];
            rec.face = face;
            rec.avgZ = sumZ / face.indices.length;
            rec.shadeFactor = dot < -1 ? 0 : dot > 1 ? 1 : (dot + 1) * 0.5;
            rec.nz3 = nz2;
        }
        for (let i = 1; i < faceCount; i++) {
            const item = recs[i];
            let j = i - 1;
            while (j >= 0 && recs[j].avgZ < item.avgZ) {
                recs[j + 1] = recs[j];
                j--;
            }
            recs[j + 1] = item;
        }

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = "round";
        const span = mat.lLight - mat.lDark;
        for (let i = 0; i < faceCount; i++) {
            const item = recs[i];
            // Back-face culling (closed meshes: a face turned away is always hidden).
            if (item.nz3 > 0.02) continue;
            const k = item.shadeFactor;
            ctx.fillStyle = this.hsl(mat.h, mat.s, mat.lDark + span * k * k);
            ctx.beginPath();
            this.traceFace(ctx, item.face);
            ctx.fill();
        }
        // Bevel highlights on the camera-facing facets, batched into a single stroke.
        ctx.strokeStyle = mat.edge;
        ctx.lineWidth = mat.edgeWidth;
        ctx.beginPath();
        for (let i = 0; i < faceCount; i++) {
            const item = recs[i];
            if (item.nz3 < -0.05) this.traceFace(ctx, item.face);
        }
        ctx.stroke();
        ctx.restore();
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

        this.projectVertices(geometry, posX, posY, sizeW, sizeH, scaleX, scaleY, cosY, sinY, cosP, sinP, cosR, sinR, pivotY);

        const facesWithDepth = this.facePool;
        const faceCount = Math.min(geometry.faces.length, facesWithDepth.length);

        for (let i = 0; i < faceCount; i++) {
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

            const rec = facesWithDepth[i];
            rec.face = face;
            rec.avgZ = avgZ;
            rec.shadeFactor = 0.85 + dot * 0.3;
            rec.nz3 = nz2;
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

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = "round";

        for (let i = 0; i < faceCount; i++) {
            const item = facesWithDepth[i];
            const shadedLightness = Math.max(10, Math.min(100, l * item.shadeFactor));
            ctx.fillStyle = this.hsl(h, s, shadedLightness);
            const rimGlow = Math.pow(1.0 - Math.abs(item.nz3), 4.0);
            ctx.lineWidth = 1.5 + rimGlow * 1.8;
            ctx.strokeStyle = this.hsla(h, s, Math.min(100, shadedLightness + rimGlow * 20), 0.35 + rimGlow * 0.35);

            ctx.beginPath();
            this.traceFace(ctx, item.face);
            ctx.fill();
            ctx.stroke();
        }
        ctx.restore();
    }
}
