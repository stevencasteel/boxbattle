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
  /**
   * Explicit lanes from (x, y) at the given angles (follow-up layers of a designed pattern). Lanes
   * only: no countdown ring and no safe wedge, so a pre-warning never clutters a wave in flight.
   */
  | {
      kind: "lanes";
      x: number;
      y: number;
      radius: number;
      angles: Float32Array;
      laneWidth?: number;
      laneReach?: Float32Array;
      /**
       * Short pre-flash of one queued layer of a pattern already in flight (e.g. the next spiral shot):
       * a thin ghost lane stub from the launch radius plus a ghost marker where the shot will appear.
       * Deliberately quieter than a full wind-up so a string of them never buries the live wave.
       */
      ghost?: boolean;
    }
  /**
   * The safe gap of a ring already in flight: faint yellow brackets on the two blade ends flanking the
   * gap, riding the wave front outward (radius = r0 + speed * elapsed). It disappears on the tick the
   * ring reaches the player (its commit), so yellow still only ever means "about to happen".
   */
  | { kind: "gapBracket"; x: number; y: number; r0: number; speed: number; from: number; to: number }
  /**
   * A rotating emitter (spiral arm) about to sweep the arc `from` -> `to` (radians, in sweep order)
   * around (x, y): a yellow arc band hugging the launch radius with chevrons running along the sweep.
   */
  | { kind: "sweep"; x: number; y: number; radius: number; from: number; to: number }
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
      case "lanes":
        drawLaneSet(ctx, shape, progress, elapsed, pulse, lastBeat);
        break;
      case "sweep":
        drawSweep(ctx, shape, progress, elapsed, pulse, lastBeat);
        break;
      case "gapBracket":
        drawGapBracket(ctx, shape, progress, elapsed);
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
// Lanes (shared by ring, lanes and fan): every projectile path is a band exactly as wide as the
// projectile, so the player reads "this strip of air will be lethal" rather than a hairline.
//
// Emphasis order (round 3): the DANGER lanes are the brightest, pulsing yellow element on screen. The
// band itself is a solid translucent yellow, a hot additive core line throbs on the accelerating pulse
// and a marching dash shows the direction of travel. The safe gap is drawn in neutral white (never
// yellow), so yellow always and only means "lethal soon".
// -------------------------------------------------------------------------------------------------
const DEFAULT_LANE_WIDTH = 16;
/** How far the charge fill runs along each lane at commit. */
const LANE_CHARGE_REACH = 520;

// The safe corridor: white chevrons (neutral "go"), its edges framed by bright bracket caps.
const SAFE_CHEVRON = "#ffffff";
const BRACKET_UNDER = "#0b0a06";
const BRACKET_CORE = "#fffbe6";
/** In-flight gap caps: serif length (px) along the wave front and radial reach either side of it. */
const BRACKET_ARC = 34;
const BRACKET_TICK = 28;

/** Lane geometry source: an evenly spaced ring (start + i * step) or an explicit angle list. */
interface LaneSet {
  start: number;
  step: number;
  count: number;
  angles: Float32Array | null;
  gapA: number;
  gapW: number;
  reach: Float32Array | null;
}
const laneScratch: LaneSet = { start: 0, step: 0, count: 0, angles: null, gapA: 0, gapW: 0, reach: null };

function setRingLanes(start: number, step: number, count: number, gapA: number, gapW: number, reach: Float32Array | null): LaneSet {
  const l = laneScratch;
  l.start = start;
  l.step = step;
  l.count = count;
  l.angles = null;
  l.gapA = gapA;
  l.gapW = gapW;
  l.reach = reach;
  return l;
}

function setAngleLanes(angles: Float32Array, reach: Float32Array | null): LaneSet {
  const l = laneScratch;
  l.start = 0;
  l.step = 0;
  l.count = angles.length;
  l.angles = angles;
  l.gapA = 0;
  l.gapW = 0;
  l.reach = reach;
  return l;
}

function traceLanes(ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, lanes: LaneSet) {
  ctx.beginPath();
  for (let i = 0; i < lanes.count; i++) {
    const a = lanes.angles ? lanes.angles[i] : lanes.start + i * lanes.step;
    if (lanes.gapW > 0 && angleDiff(a, lanes.gapA) < lanes.gapW) continue;
    const reach = lanes.reach;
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
  lanes: LaneSet,
  laneW: number,
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  // One stroke per layer: overlapping bands near the launch radius never stack their alpha.
  ctx.lineCap = "butt";

  // 1. The band: solid translucent yellow, brightening with the wind-up and throbbing on the pulse.
  traceLanes(ctx, x, y, r0, LANE_LENGTH, lanes);
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_FILL;
  ctx.lineWidth = laneW;
  ctx.globalAlpha = lastBeat ? 0.62 : 0.24 + 0.14 * progress + 0.12 * pulse;
  ctx.stroke();

  // 2. Charge fill: the bands burn brighter outward from the launch radius as commit approaches.
  const chargeR = r0 + LANE_CHARGE_REACH * progress;
  if (chargeR > r0 + 4) {
    traceLanes(ctx, x, y, r0, chargeR, lanes);
    ctx.strokeStyle = Y_LINE;
    ctx.globalAlpha = 0.22 + 0.16 * pulse;
    ctx.stroke();
  }

  // 3. Hot core: the brightest line on screen, pulsing harder as the commit nears. Source-over (not
  //    additive): yellow on its own translucent band reads identically and rasterises ~2x cheaper
  //    across a dozen arena-length lanes.
  traceLanes(ctx, x, y, r0 + 4, LANE_LENGTH, lanes);
  ctx.strokeStyle = Y_LINE;
  ctx.lineWidth = Math.max(4, laneW * 0.42);
  ctx.globalAlpha = 0.42 + 0.4 * pulse;
  ctx.stroke();
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2.4;
  ctx.setLineDash(DASH_LANE);
  ctx.lineDashOffset = -elapsed * 420;
  ctx.globalAlpha = 0.75 + 0.25 * pulse;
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
 * The safe corridor's guide: crisp white double chevrons (">>") marching outward along it ("go this
 * way"), dark-outlined so they read on any background. No fill and no cone: the corridor's edges are
 * marked by the bright bracket caps (bracketCaps), so nothing faint competes with the lanes.
 */
function drawCorridorChevrons(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  gapA: number,
  gapW: number,
  progress: number,
  elapsed: number
) {
  const inner = r0 + 6;
  const far = Math.max(inner + 40, reachToEdge(x, y, gapA) - 10);
  const spacing = 78;
  const scroll = (elapsed * 150) % spacing;
  const ca = Math.cos(gapA);
  const sa = Math.sin(gapA);
  ctx.beginPath();
  for (let d = inner + 40 + scroll; d < far - 16; d += spacing) {
    const size = Math.min(16, 8 + d * gapW * 0.1);
    arrowhead(ctx, x + ca * d, y + sa * d, gapA, size);
    arrowhead(ctx, x + ca * (d - size * 0.9), y + sa * (d - size * 0.9), gapA, size);
  }
  ctx.lineJoin = "miter";
  ctx.strokeStyle = BRACKET_UNDER;
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.45;
  ctx.stroke();
  ctx.strokeStyle = SAFE_CHEVRON;
  ctx.lineWidth = 3.2;
  ctx.globalAlpha = 0.8 + 0.2 * progress;
  ctx.stroke();
  ctx.lineJoin = "round";
}

/**
 * Appends one bracket cap ("[" / "]") at radius r on the gap edge `a`: a radial upright 2 * tick long
 * with serifs `arcPx` long pointing INTO the gap (`inward` = +1 / -1 in angle), so the two caps frame
 * the corridor like [ ... ].
 */
function bracketCap(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, inward: number, tick: number, arcPx: number) {
  const arc = arcPx / Math.max(8, r);
  const ri = Math.max(4, r - tick);
  const ro = r + tick;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  ctx.moveTo(x + Math.cos(a + inward * arc) * ri, y + Math.sin(a + inward * arc) * ri);
  ctx.lineTo(x + ca * ri, y + sa * ri);
  ctx.lineTo(x + ca * ro, y + sa * ro);
  ctx.lineTo(x + Math.cos(a + inward * arc) * ro, y + Math.sin(a + inward * arc) * ro);
}

/**
 * Strokes the current bracket path BRIGHT: a dark under-stroke (reads over red blades and their bloom),
 * an additive yellow glow and a white-hot core.
 */
function strokeBrackets(ctx: CanvasRenderingContext2D, intensity: number) {
  ctx.lineJoin = "miter";
  ctx.lineCap = "square";
  // Thin dark separation (reads over red blades and their bloom).
  ctx.strokeStyle = BRACKET_UNDER;
  ctx.lineWidth = 15;
  ctx.globalAlpha = 0.4 * intensity;
  ctx.stroke();
  // Wide additive yellow glow, then a solid yellow body and a white-hot core: the brightest mark on screen.
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = Y_FILL;
  ctx.lineWidth = 15;
  ctx.globalAlpha = 0.6 * intensity;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = Y_LINE;
  ctx.lineWidth = 7;
  ctx.globalAlpha = intensity;
  ctx.stroke();
  ctx.strokeStyle = BRACKET_CORE;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

/** A sharp arrowhead chevron (narrow ~60deg opening) pointing along `angle`, tip at (x, y). */
function arrowhead(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const bx = x - ca * size;
  const by = y - sa * size;
  const half = size * 0.6;
  ctx.moveTo(bx - sa * half, by + ca * half);
  ctx.lineTo(x, y);
  ctx.lineTo(bx + sa * half, by - ca * half);
}

/** Arc (a0 -> a1, increasing) with short radial ticks at both ends, so a cut reads as deliberate. */
function cutArc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a0: number, a1: number, tick: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a1);
  if (tick > 0) {
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);
    ctx.moveTo(x + c0 * (r - tick), y + s0 * (r - tick));
    ctx.lineTo(x + c0 * (r + tick), y + s0 * (r + tick));
    ctx.moveTo(x + c1 * (r - tick), y + s1 * (r - tick));
    ctx.lineTo(x + c1 * (r + tick), y + s1 * (r + tick));
  }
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
    strokeLanes(ctx, x, y, r0, setRingLanes(offset, step, spokes, gapA, hasGap ? gapW : 0, s.laneReach ?? null), laneW, progress, elapsed, pulse, lastBeat);
  }

  // 2. Time-to-commit, part one: a ring collapses from the arena onto the launch radius. It is visibly
  //    CUT at the gap, so the hole in the ring is part of the countdown shape too.
  const outerR = r0 + (430 - r0) * (1 - progress) * (1 - progress);
  const open0 = hasGap ? gapA + gapW : 0;
  const open1 = hasGap ? gapA - gapW + TAU : TAU;
  const span = open1 - open0;
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
  ctx.lineWidth = 5;
  ctx.globalAlpha = 0.32 + 0.5 * progress;
  cutArc(ctx, x, y, outerR, open0, open1, 0);
  ctx.stroke();

  // 3. Time-to-commit, part two: the CLOSING COUNTDOWN ARC just outside the launch radius (clear of the
  //    boss body and its dark backplate). A dark track over the whole ring (gap excluded) and a bright
  //    band for the time remaining, which closes from both gap edges toward the far side; the two
  //    ends meet on the commit tick.
  const rc = r0 + 58;
  const rem = 1 - progress;
  const mid = open0 + span / 2;
  ctx.globalCompositeOperation = "source-over";
  ctx.lineCap = "butt";
  // The spent track: dark, so the countdown band reads on top of the yellow lanes it crosses.
  ctx.beginPath();
  ctx.arc(x, y, rc, open0, open1);
  ctx.strokeStyle = BRACKET_UNDER;
  ctx.lineWidth = 16;
  ctx.globalAlpha = 0.62;
  ctx.stroke();
  ctx.strokeStyle = Y_FILL;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.4;
  ctx.stroke();
  if (rem > 0.004) {
    const half = (span / 2) * rem;
    ctx.beginPath();
    ctx.arc(x, y, rc, mid - half, mid + half);
    ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
    ctx.lineWidth = 11;
    ctx.globalAlpha = 0.9 + 0.1 * pulse;
    ctx.stroke();
    ctx.strokeStyle = BRACKET_CORE;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 1;
    ctx.stroke();
    // End ticks on the two closing fronts.
    ctx.beginPath();
    for (let e = 0; e < 2; e++) {
      const a = e === 0 ? mid - half : mid + half;
      ctx.moveTo(x + Math.cos(a) * (rc - 13), y + Math.sin(a) * (rc - 13));
      ctx.lineTo(x + Math.cos(a) * (rc + 13), y + Math.sin(a) * (rc + 13));
    }
    ctx.strokeStyle = BRACKET_CORE;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.lineCap = "round";

  if (!hasGap) return;
  // 4. The corridor: white chevrons along it, and BRIGHT bracket caps framing its two edges at the
  //    launch radius and on the collapsing countdown ring.
  drawCorridorChevrons(ctx, x, y, r0, gapA, gapW, progress, elapsed);
  ctx.beginPath();
  bracketCap(ctx, x, y, r0 + 6, gapA - gapW, 1, 16, 22);
  bracketCap(ctx, x, y, r0 + 6, gapA + gapW, -1, 16, 22);
  if (outerR > r0 + 60) {
    bracketCap(ctx, x, y, outerR, gapA - gapW, 1, 20, 28);
    bracketCap(ctx, x, y, outerR, gapA + gapW, -1, 20, 28);
  }
  strokeBrackets(ctx, lastBeat ? 1 : 0.85 + 0.15 * pulse);
}

/** Ghost pre-flash reach beyond the launch radius (a stub, not a full lane). */
const GHOST_REACH = 170;

/**
 * Pre-flash of one queued layer: a thin yellow stub along each lane (bright at the launch radius,
 * fading outward) and a hollow ghost diamond where each shot will appear. Flashes hot on the last beat.
 */
function drawGhostLanes(
  ctx: CanvasRenderingContext2D,
  s: Extract<TelegraphShape, { kind: "lanes" }>,
  progress: number,
  lastBeat: boolean
) {
  const r0 = Math.max(24, s.radius);
  const n = s.angles.length;
  const reach = s.laneReach;
  // Two stub segments: a brighter inner half and a fainter outer half (a cheap fade without gradients).
  for (let seg = 0; seg < 2; seg++) {
    const a0 = seg === 0 ? r0 + 4 : r0 + GHOST_REACH * 0.5;
    const a1 = seg === 0 ? r0 + GHOST_REACH * 0.5 : r0 + GHOST_REACH;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const end = reach && i < reach.length ? Math.min(a1, reach[i]) : a1;
      if (end <= a0 + 2) continue;
      const ca = Math.cos(s.angles[i]);
      const sa = Math.sin(s.angles[i]);
      ctx.moveTo(s.x + ca * a0, s.y + sa * a0);
      ctx.lineTo(s.x + ca * end, s.y + sa * end);
    }
    ctx.strokeStyle = lastBeat ? Y_HOT : Y_LINE;
    ctx.lineWidth = seg === 0 ? 5 : 3.5;
    ctx.globalAlpha = (lastBeat ? 0.9 : 0.32 + 0.5 * progress) * (seg === 0 ? 1 : 0.55);
    ctx.stroke();
  }
  // Ghost marker: a hollow diamond at the spawn point, closing in as the shot nears.
  const g = 9 + 7 * (1 - progress);
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const ca = Math.cos(s.angles[i]);
    const sa = Math.sin(s.angles[i]);
    const cx = s.x + ca * (r0 + 6);
    const cy = s.y + sa * (r0 + 6);
    ctx.moveTo(cx + ca * g, cy + sa * g);
    ctx.lineTo(cx - sa * g * 0.6, cy + ca * g * 0.6);
    ctx.lineTo(cx - ca * g, cy - sa * g);
    ctx.lineTo(cx + sa * g * 0.6, cy - ca * g * 0.6);
    ctx.closePath();
  }
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2;
  ctx.globalAlpha = lastBeat ? 1 : 0.35 + 0.55 * progress;
  ctx.stroke();
}

function drawGapBracket(ctx: CanvasRenderingContext2D, s: Extract<TelegraphShape, { kind: "gapBracket" }>, _progress: number, elapsed: number) {
  const r = s.r0 + s.speed * elapsed;
  if (r < 8) return;
  ctx.beginPath();
  // "[" on the low edge, "]" on the high edge: serifs point into the gap, framing the corridor.
  bracketCap(ctx, s.x, s.y, r, s.from, 1, BRACKET_TICK, BRACKET_ARC);
  bracketCap(ctx, s.x, s.y, r, s.to, -1, BRACKET_TICK, BRACKET_ARC);
  // Steady and bright (a guide, not an alarm); a slow shimmer keeps it alive on a frozen frame.
  strokeBrackets(ctx, 0.9 + 0.1 * Math.sin(elapsed * 14));
}

function drawLaneSet(
  ctx: CanvasRenderingContext2D,
  s: Extract<TelegraphShape, { kind: "lanes" }>,
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  if (s.ghost) {
    drawGhostLanes(ctx, s, progress, lastBeat);
    return;
  }
  strokeLanes(ctx, s.x, s.y, Math.max(24, s.radius), setAngleLanes(s.angles, s.laneReach ?? null), s.laneWidth ?? DEFAULT_LANE_WIDTH, progress, elapsed, pulse, lastBeat);
}

/** A rotating emitter's sweep: a yellow arc band at the launch radius with chevrons along the sweep. */
function drawSweep(
  ctx: CanvasRenderingContext2D,
  s: Extract<TelegraphShape, { kind: "sweep" }>,
  progress: number,
  elapsed: number,
  pulse: number,
  lastBeat: boolean
) {
  const r = Math.max(24, s.radius) + 22;
  const dir = s.to >= s.from ? 1 : -1;
  const a0 = dir > 0 ? s.from : s.to;
  const a1 = dir > 0 ? s.to : s.from;

  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, a0, a1);
  ctx.strokeStyle = lastBeat ? Y_HOT : Y_FILL;
  ctx.lineWidth = 20;
  ctx.globalAlpha = lastBeat ? 0.6 : 0.22 + 0.14 * progress + 0.12 * pulse;
  ctx.stroke();

  ctx.globalCompositeOperation = "lighter";
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, a0, a1);
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.5 + 0.4 * pulse;
  ctx.stroke();

  // Chevrons riding the arc in the direction of rotation.
  const len = (a1 - a0) * r;
  const spacing = 34;
  const scroll = (elapsed * 160) % spacing;
  ctx.beginPath();
  for (let d = 8 + scroll; d < len - 6; d += spacing) {
    const a = dir > 0 ? a0 + d / r : a1 - d / r;
    chevron(ctx, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, a + (dir * Math.PI) / 2, 7);
  }
  ctx.strokeStyle = Y_HOT;
  ctx.lineWidth = 2.6;
  ctx.globalAlpha = 0.75;
  ctx.stroke();
  ctx.globalCompositeOperation = "source-over";
  ctx.lineCap = "round";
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
  strokeLanes(ctx, s.x, s.y, 44, setRingLanes(start, step, n, 0, 0, null), s.laneWidth ?? DEFAULT_LANE_WIDTH, progress, elapsed, pulse, lastBeat);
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
