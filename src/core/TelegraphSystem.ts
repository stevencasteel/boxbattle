/**
 * World-space telegraph pipeline: yellow warning -> red commit.
 *
 * Every boss attack that can hit the player registers a telegraph shape here
 * before it commits. The telegraph is drawn in the "telegraph" colour role for
 * its full duration and disappears on the exact simulation tick its commit
 * callback fires. Because it is driven by the fixed-step simulation clock,
 * pause, hit-stop and crisis slow-motion all stretch the warning correctly —
 * unlike browser setTimeout, which this replaces for all gameplay timing.
 */

export type TelegraphShape =
  | { kind: "column"; x: number; width: number }
  | { kind: "row"; y: number; height: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; width: number }
  /**
   * Radial burst from (x, y). `radius` is the launch radius. With `spokes`, every projectile lane
   * (angle = spokeOffset + i * 2π / spokes) is drawn to the arena edge as a translucent band
   * `laneWidth` px wide (the projectile's width), except those inside the safe gap
   * (|angle - gapAngle| < gapWidth), which is cut out and outlined as a pulsing hollow wedge.
   */
  | {
      kind: "ring";
      x: number;
      y: number;
      radius: number;
      gapAngle?: number;
      gapWidth?: number;
      spokes?: number;
      spokeOffset?: number;
      laneWidth?: number;
      /** Per-spoke reach from the centre (where cover stops the shard); 0 hides the lane. */
      laneReach?: Float32Array;
    }
  /** Aimed spread: `count` lanes evenly across `spread` radians centred on `angle`. */
  | { kind: "fan"; x: number; y: number; angle: number; spread: number; count: number; laneWidth?: number }
  | { kind: "floor"; x: number; y: number; halfWidth: number }
  | { kind: "zone"; x: number; y: number; radius: number }
  | { kind: "rect"; x: number; y: number; width: number; height: number };

export interface Telegraph {
  shape: TelegraphShape | null;
  timer: number;
  duration: number;
  onCommit: (() => void) | null;
}

/** Minimum readable warning time from the design doc's QA checklist. */
export const MIN_TELEGRAPH_TIME = 0.35;

export class TelegraphSystem {
  private items: Telegraph[] = [];

  /** Show a warning shape and run `onCommit` when it expires. */
  public warn(shape: TelegraphShape, duration: number, onCommit?: () => void): void {
    this.items.push({
      shape,
      timer: Math.max(MIN_TELEGRAPH_TIME, duration),
      duration: Math.max(MIN_TELEGRAPH_TIME, duration),
      onCommit: onCommit ?? null,
    });
  }

  /** Run `action` after `delay` seconds of simulation time, with no visible warning. */
  public schedule(delay: number, action: () => void): void {
    this.items.push({ shape: null, timer: delay, duration: delay, onCommit: action });
  }

  public update(dt: number): void {
    // Commits may enqueue new telegraphs, so iterate over a snapshot length and compact afterwards.
    const len = this.items.length;
    for (let i = 0; i < len; i++) {
      const t = this.items[i];
      t.timer -= dt;
      if (t.timer <= 0 && t.onCommit) {
        const fn = t.onCommit;
        t.onCommit = null;
        fn();
      }
    }
    let write = 0;
    for (let i = 0; i < this.items.length; i++) {
      const t = this.items[i];
      if (t.timer > 0) this.items[write++] = t;
    }
    this.items.length = write;
  }

  public getActive(): readonly Telegraph[] {
    return this.items;
  }

  public clear(): void {
    this.items.length = 0;
  }
}

// =================================================================================================
// Rendering
// =================================================================================================

const ARENA_L = 40;
const ARENA_T = 40;
const ARENA_R = 960;
const ARENA_B = 920;
const LANE_LENGTH = 1500;
const TAU = Math.PI * 2;

// Telegraph role colours (yellow family only). Transparency always goes through globalAlpha.
const Y_FILL = "hsl(47, 100%, 55%)";
const Y_LINE = "hsl(50, 100%, 62%)";
const Y_HOT = "hsl(54, 100%, 86%)";

const DASH_LANE: number[] = [10, 26];
const DASH_EDGE: number[] = [9, 7];
const NO_DASH: number[] = [];

let stripeTile: HTMLCanvasElement | null = null;
let stripePattern: CanvasPattern | null = null;
let stripeOwner: CanvasRenderingContext2D | null = null;
const STRIPE = 28;

/** 45° hazard striping, built once and reused as a pattern. */
function hazardPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (stripePattern && stripeOwner === ctx) return stripePattern;
  if (!stripeTile) {
    if (typeof document === "undefined") return null;
    stripeTile = document.createElement("canvas");
    stripeTile.width = STRIPE;
    stripeTile.height = STRIPE;
    const g = stripeTile.getContext("2d");
    if (!g) return null;
    g.strokeStyle = Y_FILL;
    g.lineWidth = STRIPE * 0.32;
    g.lineCap = "square";
    g.beginPath();
    for (let k = -STRIPE; k <= STRIPE; k += STRIPE) {
      g.moveTo(k, STRIPE);
      g.lineTo(k + STRIPE, 0);
    }
    g.stroke();
  }
  stripePattern = ctx.createPattern(stripeTile, "repeat");
  stripeOwner = ctx;
  return stripePattern;
}

function angleDiff(a: number, b: number): number {
  let d = Math.abs(a - b) % TAU;
  if (d > Math.PI) d = TAU - d;
  return d;
}

/** A chevron pointing along `angle`, tip at (x, y). */
function chevron(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const bx = x - ca * size;
  const by = y - sa * size;
  ctx.moveTo(bx - sa * size * 0.8, by + ca * size * 0.8);
  ctx.lineTo(x, y);
  ctx.lineTo(bx + sa * size * 0.8, by - ca * size * 0.8);
}

/** Renders active telegraphs. Kept beside the system so the visual grammar lives in one place. */
export function renderTelegraphs(ctx: CanvasRenderingContext2D, telegraphs: readonly Telegraph[], _now: number): void {
  if (telegraphs.length === 0) return;
  let any = false;
  for (let i = 0; i < telegraphs.length; i++) if (telegraphs[i].shape) any = true;
  if (!any) return;

  ctx.save();
  // Warnings never spill across the walls, spikes or bezel.
  ctx.beginPath();
  ctx.rect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
  ctx.clip();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const t of telegraphs) {
    const shape = t.shape;
    if (!shape) continue;

    const progress = 1 - Math.max(0, t.timer) / t.duration; // 0 -> 1
    const elapsed = t.duration - Math.max(0, t.timer);
    // Pulse accelerates as commit approaches so the timing is readable without numbers.
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (10 + progress * 26));
    const lastBeat = t.timer < 0.09;

    switch (shape.kind) {
      case "ring":
        drawRing(ctx, shape, progress, elapsed, pulse, lastBeat);
        break;
      case "fan":
        drawFan(ctx, shape, progress, elapsed, pulse, lastBeat);
        break;
      case "column":
        drawColumn(ctx, shape.x, shape.width, progress, elapsed, pulse, lastBeat);
        break;
      case "row":
        drawRow(ctx, shape.y, shape.height, progress, elapsed, pulse, lastBeat);
        break;
      case "line":
        drawBeam(ctx, shape.x1, shape.y1, shape.x2, shape.y2, shape.width, progress, elapsed, pulse, lastBeat);
        break;
      case "zone":
        drawZone(ctx, shape.x, shape.y, shape.radius, progress, elapsed, pulse, lastBeat);
        break;
      case "floor":
        drawFloor(ctx, shape.x, shape.y, shape.halfWidth, progress, elapsed, pulse, lastBeat);
        break;
      case "rect":
        drawRect(ctx, shape, progress, elapsed);
        break;
    }
  }

  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.setLineDash(NO_DASH);
  ctx.restore();
}

// -------------------------------------------------------------------------------------------------
// Lanes (shared by ring and fan): every projectile path is a translucent band exactly as wide as the
// projectile, so the player reads "this strip of air will be lethal" rather than a hairline. Each band
// charges outward from the launch radius as the wind-up completes; a thin marching dash shows travel.
// -------------------------------------------------------------------------------------------------
const DEFAULT_LANE_WIDTH = 16;
/** How far the charge fill runs along each lane at commit. */
const LANE_CHARGE_REACH = 520;

function traceLanes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  r1: number,
  start: number,
  step: number,
  count: number,
  gapA: number,
  gapW: number,
  reach: Float32Array | null
) {
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const a = start + i * step;
    if (gapW > 0 && angleDiff(a, gapA) < gapW) continue;
    const end = reach && i < reach.length ? Math.min(r1, reach[i]) : r1;
    if (end <= r0 + 1) continue;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.moveTo(x + ca * r0, y + sa * r0);
    ctx.lineTo(x + ca * end, y + sa * end);
  }
}

function strokeLanes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  start: number,
  step: number,
  count: number,
  gapA: number,
  gapW: number,
  laneW: number,
  reach: Float32Array | null,
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  // Lanes inside the safe gap (|angle - gapA| < gapW) are cut out; pass gapW = 0 for none.
  // One stroke per layer: overlapping bands near the launch radius never stack their alpha.
  ctx.lineCap = "butt";
  traceLanes(ctx, x, y, r0, LANE_LENGTH, start, step, count, gapA, gapW, reach);
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_FILL;
  ctx.lineWidth = laneW;
  ctx.globalAlpha = lastBeat ? 0.4 : 0.13 + 0.1 * progress + 0.04 * pulse;
  ctx.stroke();

  // Charge fill: the bands brighten outward from the launch radius as commit approaches.
  const chargeR = r0 + LANE_CHARGE_REACH * progress;
  if (chargeR > r0 + 4) {
    traceLanes(ctx, x, y, r0, chargeR, start, step, count, gapA, gapW, reach);
    ctx.strokeStyle = Y_LINE;
    ctx.globalAlpha = 0.16 + 0.1 * pulse;
    ctx.stroke();
  }

  // Direction of travel: a thin dash marching outward along each lane centre.
  traceLanes(ctx, x, y, r0 + 6, LANE_LENGTH, start, step, count, gapA, gapW, reach);
  ctx.setLineDash(DASH_LANE);
  ctx.lineDashOffset = -elapsed * 420;
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.3 + 0.35 * progress;
  ctx.stroke();
  ctx.setLineDash(NO_DASH);
  ctx.lineCap = "round";
}

/** Distance from (x, y) along `angle` to the arena boundary. */
function reachToEdge(x: number, y: number, angle: number): number {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  let d = LANE_LENGTH;
  if (ca > 1e-4) d = Math.min(d, (ARENA_R - x) / ca);
  else if (ca < -1e-4) d = Math.min(d, (ARENA_L - x) / ca);
  if (sa > 1e-4) d = Math.min(d, (ARENA_B - y) / sa);
  else if (sa < -1e-4) d = Math.min(d, (ARENA_T - y) / sa);
  return Math.max(0, d);
}

/**
 * The safe gap: a hollow yellow wedge (outline only, never filled) running from the launch radius to
 * the arena edge. It pulses (width and brightness) so it reads as "go here" without any extra glyphs.
 */
function drawGapWedge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  gapA: number,
  gapW: number,
  progress: number,
  elapsed: number,
  lastBeat: boolean
) {
  const inner = r0 + 4;
  const far = Math.max(inner + 40, reachToEdge(x, y, gapA) - 10);
  const a0 = gapA - gapW;
  const a1 = gapA + gapW;
  const beat = 0.5 + 0.5 * Math.sin(elapsed * 9);

  // Outline: the two edges and the inner arc are bold; the far cap (at the arena edge) is faint.
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a0) * far, y + Math.sin(a0) * far);
  ctx.arc(x, y, inner, a0, a1);
  ctx.lineTo(x + Math.cos(a1) * far, y + Math.sin(a1) * far);
  ctx.lineJoin = "round";

  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = Y_FILL;
  ctx.lineWidth = 12 + 6 * beat;
  ctx.globalAlpha = 0.1 + 0.12 * beat;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";

  ctx.strokeStyle = lastBeat ? "#ffffff" : Y_HOT;
  ctx.lineWidth = 3 + 1.8 * beat;
  ctx.globalAlpha = Math.min(1, 0.6 + 0.25 * progress + 0.25 * beat);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, far, a0, a1);
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.3 + 0.2 * beat;
  ctx.stroke();
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  s: Extract<TelegraphShape, { kind: "ring" }>,
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  const { x, y } = s;
  const r0 = Math.max(24, s.radius);
  const hasGap = s.gapAngle !== undefined && s.gapWidth !== undefined;
  const gapA = s.gapAngle ?? 0;
  const gapW = s.gapWidth ?? 0;
  const spokes = s.spokes ?? 0;
  const offset = s.spokeOffset ?? 0;
  const laneW = s.laneWidth ?? DEFAULT_LANE_WIDTH;

  // 1. Every projectile lane to the arena edge, with the safe gap cut out.
  if (spokes > 0) {
    const step = TAU / spokes;
    strokeLanes(ctx, x, y, r0, offset, step, spokes, gapA, hasGap ? gapW : 0, laneW, s.laneReach ?? null, progress, elapsed, pulse, lastBeat);
  }

  // 2. Time-to-commit: a ring collapses from the arena onto the launch radius (open at the gap).
  const outerR = r0 + (430 - r0) * (1 - progress) * (1 - progress);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.2 + 0.5 * progress;
  ctx.beginPath();
  if (hasGap) ctx.arc(x, y, outerR, gapA + gapW, gapA - gapW + TAU);
  else ctx.arc(x, y, outerR, 0, TAU);
  ctx.stroke();

  // Charge sweep hugging the launch radius (also open at the gap).
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, r0 + 10, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";

  // 3. The safe gap: a pulsing hollow wedge.
  if (hasGap) drawGapWedge(ctx, x, y, r0, gapA, gapW, progress, elapsed, lastBeat);
}

function drawFan(
  ctx: CanvasRenderingContext2D,
  s: Extract<TelegraphShape, { kind: "fan" }>,
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  const n = Math.max(2, s.count);
  const start = s.angle - s.spread / 2;
  const step = s.spread / (n - 1);
  strokeLanes(ctx, s.x, s.y, 44, start, step, n, 0, 0, s.laneWidth ?? DEFAULT_LANE_WIDTH, null, progress, elapsed, pulse, lastBeat);
  // Sweep arc showing time-to-commit.
  const arcR = 60 + 360 * (1 - progress);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.3 + 0.5 * progress;
  ctx.beginPath();
  ctx.arc(s.x, s.y, arcR, start, start + s.spread);
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}

// -------------------------------------------------------------------------------------------------
// Columns / rows / beams: bold translucent bands with scrolling hazard striping.
// -------------------------------------------------------------------------------------------------
function drawColumn(ctx: CanvasRenderingContext2D, cx: number, width: number, progress: number, elapsed: number, pulse: number, lastBeat: boolean) {
  const w = Math.max(28, width);
  const left = cx - w / 2;
  const top = ARENA_T;
  const h = ARENA_B - ARENA_T;

  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = lastBeat ? 0.4 : 0.1 + 0.12 * progress;
  ctx.fillRect(left, top, w, h);

  // Fill sweep from the emitter down toward the floor shows time-to-commit.
  ctx.globalAlpha = 0.16 + 0.1 * pulse;
  ctx.fillRect(left, top, w, h * progress);

  const pat = hazardPattern(ctx);
  if (pat) {
    const scroll = (elapsed * 90) % STRIPE;
    ctx.save();
    ctx.translate(0, scroll);
    ctx.fillStyle = pat;
    ctx.globalAlpha = 0.22 + 0.28 * progress;
    ctx.fillRect(left, top - scroll, w, h);
    ctx.restore();
  }

  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = Y_FILL;
  ctx.lineWidth = 12;
  ctx.globalAlpha = 0.1 + 0.1 * pulse;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, ARENA_B);
  ctx.moveTo(left + w, top);
  ctx.lineTo(left + w, ARENA_B);
  ctx.stroke();
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 3.5;
  ctx.globalAlpha = 0.6 + 0.4 * progress;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";

  // Downward chevrons march toward the floor.
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.75;
  const spacing = 110;
  const scroll = (elapsed * 260) % spacing;
  ctx.beginPath();
  for (let y = top + 50 + scroll; y < ARENA_B - 20; y += spacing) {
    chevron(ctx, cx, y, Math.PI / 2, Math.min(16, w * 0.32));
  }
  ctx.stroke();

  // Strike marker on the floor.
  ctx.fillStyle = Y_HOT;
  ctx.globalAlpha = 0.5 + 0.5 * pulse;
  ctx.fillRect(left - 6, ARENA_B - 6, w + 12, 6);
}

function drawRow(ctx: CanvasRenderingContext2D, cy: number, height: number, progress: number, elapsed: number, pulse: number, lastBeat: boolean) {
  const hgt = Math.max(20, height);
  const top = cy - hgt / 2;
  const w = ARENA_R - ARENA_L;
  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = lastBeat ? 0.4 : 0.1 + 0.12 * progress;
  ctx.fillRect(ARENA_L, top, w, hgt);
  // Sweep from both walls toward the centre.
  const sweep = (w / 2) * progress;
  ctx.globalAlpha = 0.16 + 0.1 * pulse;
  ctx.fillRect(ARENA_L, top, sweep, hgt);
  ctx.fillRect(ARENA_R - sweep, top, sweep, hgt);

  const pat = hazardPattern(ctx);
  if (pat) {
    const scroll = (elapsed * 90) % STRIPE;
    ctx.save();
    ctx.translate(scroll, 0);
    ctx.fillStyle = pat;
    ctx.globalAlpha = 0.22 + 0.28 * progress;
    ctx.fillRect(ARENA_L - scroll, top, w, hgt);
    ctx.restore();
  }
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.6 + 0.4 * progress;
  ctx.beginPath();
  ctx.moveTo(ARENA_L, top);
  ctx.lineTo(ARENA_R, top);
  ctx.moveTo(ARENA_L, top + hgt);
  ctx.lineTo(ARENA_R, top + hgt);
  ctx.stroke();
  // Inward chevrons from both walls.
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 3.5;
  ctx.globalAlpha = 0.8;
  const spacing = 90;
  const scroll = (elapsed * 200) % spacing;
  ctx.beginPath();
  for (let d = 30 + scroll; d < w / 2 - 20; d += spacing) {
    chevron(ctx, ARENA_L + d, cy, 0, Math.min(11, hgt * 0.45));
    chevron(ctx, ARENA_R - d, cy, Math.PI, Math.min(11, hgt * 0.45));
  }
  ctx.stroke();
}

function drawBeam(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number, width: number,
  progress: number, elapsed: number, pulse: number, lastBeat: boolean
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1) return;
  const angle = Math.atan2(dy, dx);
  const w = Math.max(14, width) * (0.7 + 0.3 * progress);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(angle);

  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = lastBeat ? 0.42 : 0.1 + 0.14 * progress;
  ctx.fillRect(0, -w / 2, len, w);
  ctx.globalAlpha = 0.16 + 0.1 * pulse;
  ctx.fillRect(0, -w / 2, len * progress, w);

  const pat = hazardPattern(ctx);
  if (pat) {
    const scroll = (elapsed * 90) % STRIPE;
    ctx.save();
    ctx.translate(scroll, 0);
    ctx.fillStyle = pat;
    ctx.globalAlpha = 0.2 + 0.25 * progress;
    ctx.fillRect(-scroll, -w / 2, len, w);
    ctx.restore();
  }

  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.55 + 0.45 * progress;
  ctx.beginPath();
  ctx.moveTo(0, -w / 2);
  ctx.lineTo(len, -w / 2);
  ctx.moveTo(0, w / 2);
  ctx.lineTo(len, w / 2);
  ctx.stroke();

  // Arrowhead at the far end.
  ctx.fillStyle = Y_HOT;
  ctx.globalAlpha = 0.85;
  const ah = Math.max(16, w * 0.9);
  ctx.beginPath();
  ctx.moveTo(len + ah * 0.9, 0);
  ctx.lineTo(len - ah * 0.2, -ah * 0.75);
  ctx.lineTo(len - ah * 0.2, ah * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Target reticle locks on as the wind-up completes.
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.9;
  const r = 12 + (1 - progress) * 26;
  ctx.beginPath();
  ctx.arc(x2, y2, r, 0, TAU);
  ctx.moveTo(x2 - r - 8, y2);
  ctx.lineTo(x2 - r + 6, y2);
  ctx.moveTo(x2 + r - 6, y2);
  ctx.lineTo(x2 + r + 8, y2);
  ctx.moveTo(x2, y2 - r - 8);
  ctx.lineTo(x2, y2 - r + 6);
  ctx.moveTo(x2, y2 + r - 6);
  ctx.lineTo(x2, y2 + r + 8);
  ctx.stroke();
}

function drawZone(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, progress: number, elapsed: number, pulse: number, lastBeat: boolean) {
  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = lastBeat ? 0.38 : 0.08 + 0.14 * progress;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();

  const pat = hazardPattern(ctx);
  if (pat) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.arc(x, y, radius * 0.72, 0, TAU, true);
    ctx.clip();
    const scroll = (elapsed * 70) % STRIPE;
    ctx.translate(scroll, 0);
    ctx.fillStyle = pat;
    ctx.globalAlpha = 0.3 + 0.3 * progress;
    ctx.fillRect(x - radius - scroll, y - radius, radius * 2 + STRIPE, radius * 2);
    ctx.restore();
  }

  // Outer ring collapses onto the zone edge: time-to-commit.
  const outer = radius * (1 + 1.2 * (1 - progress));
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.3 + 0.5 * progress;
  ctx.beginPath();
  ctx.arc(x, y, outer, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.globalAlpha = 0.7 + 0.3 * pulse;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.stroke();
  // Sweep.
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.arc(x, y, radius + 7, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
}

function drawFloor(ctx: CanvasRenderingContext2D, x: number, y: number, halfWidth: number, progress: number, elapsed: number, pulse: number, lastBeat: boolean) {
  const reach = halfWidth * (0.3 + 0.7 * progress);
  const bandH = 26;
  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = lastBeat ? 0.45 : 0.12 + 0.18 * progress;
  ctx.fillRect(x - halfWidth, y - bandH, halfWidth * 2, bandH);
  ctx.globalAlpha = 0.2 + 0.12 * pulse;
  ctx.fillRect(x - reach, y - bandH, reach * 2, bandH);
  const pat = hazardPattern(ctx);
  if (pat) {
    const scroll = (elapsed * 90) % STRIPE;
    ctx.save();
    ctx.translate(scroll, 0);
    ctx.fillStyle = pat;
    ctx.globalAlpha = 0.3 + 0.3 * progress;
    ctx.fillRect(x - halfWidth - scroll, y - bandH, halfWidth * 2, bandH);
    ctx.restore();
  }
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.7 + 0.3 * progress;
  ctx.beginPath();
  ctx.moveTo(x - halfWidth, y - bandH);
  ctx.lineTo(x + halfWidth, y - bandH);
  ctx.stroke();
  // Outward arrows ride the leading edges.
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 4;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  chevron(ctx, x + reach, y - bandH / 2, 0, 12);
  chevron(ctx, x - reach, y - bandH / 2, Math.PI, 12);
  chevron(ctx, x + reach - 22, y - bandH / 2, 0, 9);
  chevron(ctx, x - reach + 22, y - bandH / 2, Math.PI, 9);
  ctx.stroke();
}

function drawRect(ctx: CanvasRenderingContext2D, s: Extract<TelegraphShape, { kind: "rect" }>, progress: number, elapsed: number) {
  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = 0.05 + progress * 0.1;
  ctx.fillRect(s.x, s.y, s.width, s.height);
  ctx.strokeStyle = Y_LINE;
  ctx.globalAlpha = 0.45 + 0.4 * progress;
  ctx.lineWidth = 2;
  ctx.setLineDash(DASH_EDGE);
  ctx.lineDashOffset = -elapsed * 60;
  ctx.strokeRect(s.x, s.y, s.width, s.height);
  ctx.setLineDash(NO_DASH);
}
