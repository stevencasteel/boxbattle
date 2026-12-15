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
   * (angle = spokeOffset + i * 2π / spokes) is drawn to the arena edge, except those inside the safe
   * gap (|angle - gapAngle| < gapWidth), which is cut out and marked with chevrons.
   */
  | { kind: "ring"; x: number; y: number; radius: number; gapAngle?: number; gapWidth?: number; spokes?: number; spokeOffset?: number }
  /** Aimed spread: `count` lanes evenly across `spread` radians centred on `angle`. */
  | { kind: "fan"; x: number; y: number; angle: number; spread: number; count: number }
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
const SHADE = "rgba(4, 5, 8, 1)";

const DASH_LANE: number[] = [12, 22];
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
// Lanes (shared by ring and fan): translucent glow + bold core + marching direction dashes.
// -------------------------------------------------------------------------------------------------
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
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  // Lanes inside the safe gap (|angle - gapA| < gapW) are cut out; pass gapW = 0 for none.
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const a = start + i * step;
    if (gapW > 0 && angleDiff(a, gapA) < gapW) continue;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.moveTo(x + ca * r0, y + sa * r0);
    ctx.lineTo(x + ca * LANE_LENGTH, y + sa * LANE_LENGTH);
  }

  ctx.globalCompositeOperation = "lighter";
  // Soft glow.
  ctx.strokeStyle = Y_FILL;
  ctx.lineWidth = 16;
  ctx.globalAlpha = (0.07 + 0.07 * pulse) * (0.6 + 0.4 * progress);
  ctx.stroke();
  // Bold lane body (4-6px).
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = lastBeat ? 6.5 : 4 + 2 * progress;
  ctx.globalAlpha = lastBeat ? 0.95 : (0.3 + 0.4 * progress) * (0.75 + 0.25 * pulse);
  ctx.stroke();
  // Marching dashes show the direction of travel.
  ctx.setLineDash(DASH_LANE);
  ctx.lineDashOffset = -elapsed * 420;
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2.2;
  ctx.globalAlpha = 0.45 + 0.45 * progress;
  ctx.stroke();
  ctx.setLineDash(NO_DASH);
  ctx.globalCompositeOperation = "source-over";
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

  // 1. Every projectile lane to the arena edge, with the safe gap cut out.
  if (spokes > 0) {
    const step = TAU / spokes;
    strokeLanes(ctx, x, y, r0, offset, step, spokes, gapA, hasGap ? gapW : 0, progress, elapsed, pulse, lastBeat);
  }

  // 2. Time-to-commit: a thick ring collapses from the arena onto the launch radius.
  const outerR = r0 + (430 - r0) * (1 - progress) * (1 - progress);
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 7;
  ctx.globalAlpha = 0.25 + 0.55 * progress;
  ctx.beginPath();
  if (hasGap) ctx.arc(x, y, outerR, gapA + gapW, gapA - gapW + TAU);
  else ctx.arc(x, y, outerR, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 18;
  ctx.globalAlpha = 0.08 + 0.1 * pulse;
  ctx.stroke();

  // Charge sweep hugging the boss.
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, r0 + 10, -Math.PI / 2, -Math.PI / 2 + TAU * progress);
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";

  // 3. The safe gap: dashed edges, a dark wedge and chevrons pointing into it.
  if (hasGap) {
    const reach = LANE_LENGTH;
    ctx.fillStyle = SHADE;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, reach, gapA - gapW, gapA + gapW);
    ctx.closePath();
    ctx.fill();

    ctx.setLineDash(DASH_EDGE);
    ctx.lineDashOffset = -elapsed * 120;
    ctx.strokeStyle = Y_HOT;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (let side = -1; side <= 1; side += 2) {
      const e = gapA + side * gapW;
      ctx.moveTo(x + Math.cos(e) * (r0 + 6), y + Math.sin(e) * (r0 + 6));
      ctx.lineTo(x + Math.cos(e) * reach, y + Math.sin(e) * reach);
    }
    ctx.stroke();
    ctx.setLineDash(NO_DASH);

    // Chevrons march outward along the gap: "go here".
    ctx.strokeStyle = Y_HOT;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    const spacing = 46;
    const scroll = (elapsed * 140) % spacing;
    const ca = Math.cos(gapA);
    const sa = Math.sin(gapA);
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const d = r0 + 40 + k * spacing + scroll;
      chevron(ctx, x + ca * d, y + sa * d, gapA, 13);
    }
    ctx.globalAlpha = 0.95;
    ctx.stroke();
  }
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
  strokeLanes(ctx, s.x, s.y, 44, start, step, n, 0, 0, progress, elapsed, pulse, lastBeat);
  // Wedge tint and sweep arc showing time-to-commit.
  ctx.fillStyle = Y_FILL;
  ctx.globalAlpha = 0.05 + 0.08 * progress;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.arc(s.x, s.y, LANE_LENGTH, start, start + s.spread);
  ctx.closePath();
  ctx.fill();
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
