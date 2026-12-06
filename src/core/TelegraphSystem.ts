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
  | { kind: "ring"; x: number; y: number; radius: number; gapAngle?: number; gapWidth?: number }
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

const WORLD_SIZE = 1000;
const FLOOR_Y = 920;

/** Renders active telegraphs. Kept beside the system so the visual grammar lives in one place. */
export function renderTelegraphs(ctx: CanvasRenderingContext2D, telegraphs: readonly Telegraph[], now: number): void {
  if (telegraphs.length === 0) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const t of telegraphs) {
    const shape = t.shape;
    if (!shape) continue;

    const progress = 1 - Math.max(0, t.timer) / t.duration; // 0 -> 1
    // Flicker accelerates as commit approaches so the timing is readable without numbers.
    const flickerHz = 6 + progress * 18;
    const flicker = 0.75 + 0.25 * Math.sin(now * 0.001 * flickerHz * Math.PI * 2);
    const alpha = (0.28 + 0.62 * progress) * flicker;
    const lastBeat = t.timer < 0.08;

    const core = lastBeat ? "hsla(52, 100%, 86%, " : "hsla(45, 100%, 60%, ";
    const fill = "hsla(45, 100%, 60%, ";

    ctx.shadowColor = "hsl(45, 100%, 60%)";
    ctx.shadowBlur = 8 + progress * 10;

    switch (shape.kind) {
      case "column": {
        const half = shape.width / 2;
        const left = shape.x - half;
        ctx.fillStyle = fill + (0.08 + progress * 0.14) + ")";
        ctx.fillRect(left, 40, shape.width, FLOOR_Y - 40);

        ctx.strokeStyle = core + alpha + ")";
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -now * 0.12;
        ctx.beginPath();
        ctx.moveTo(left, 40);
        ctx.lineTo(left, FLOOR_Y);
        ctx.moveTo(left + shape.width, 40);
        ctx.lineTo(left + shape.width, FLOOR_Y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Downward chevrons march toward the floor
        ctx.lineWidth = 3;
        const chevronSpacing = 120;
        const scroll = (now * 0.25) % chevronSpacing;
        for (let y = 60 + scroll; y < FLOOR_Y - 20; y += chevronSpacing) {
          ctx.beginPath();
          ctx.moveTo(shape.x - half * 0.55, y);
          ctx.lineTo(shape.x, y + half * 0.45);
          ctx.lineTo(shape.x + half * 0.55, y);
          ctx.stroke();
        }
        break;
      }
      case "row": {
        const half = shape.height / 2;
        ctx.fillStyle = fill + (0.06 + progress * 0.12) + ")";
        ctx.fillRect(40, shape.y - half, WORLD_SIZE - 80, shape.height);
        ctx.strokeStyle = core + alpha + ")";
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(40, shape.y - half);
        ctx.lineTo(WORLD_SIZE - 40, shape.y - half);
        ctx.moveTo(40, shape.y + half);
        ctx.lineTo(WORLD_SIZE - 40, shape.y + half);
        ctx.stroke();
        ctx.setLineDash([]);
        break;
      }
      case "line": {
        const width = shape.width * (0.4 + 0.6 * progress);
        ctx.strokeStyle = fill + (0.12 + progress * 0.18) + ")";
        ctx.lineWidth = width * 3;
        ctx.beginPath();
        ctx.moveTo(shape.x1, shape.y1);
        ctx.lineTo(shape.x2, shape.y2);
        ctx.stroke();

        ctx.strokeStyle = core + alpha + ")";
        ctx.lineWidth = Math.max(1.5, width * 0.5);
        ctx.setLineDash([14, 10]);
        ctx.lineDashOffset = -now * 0.2;
        ctx.beginPath();
        ctx.moveTo(shape.x1, shape.y1);
        ctx.lineTo(shape.x2, shape.y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Target reticle at the far end
        ctx.lineWidth = 2;
        const r = 10 + (1 - progress) * 14;
        ctx.beginPath();
        ctx.arc(shape.x2, shape.y2, r, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case "ring": {
        // Ring contracts toward its launch radius as it charges.
        const r = shape.radius * (1.6 - 0.6 * progress);
        ctx.strokeStyle = core + alpha + ")";
        ctx.lineWidth = 3;
        if (shape.gapAngle !== undefined && shape.gapWidth !== undefined) {
          const start = shape.gapAngle + shape.gapWidth;
          const end = shape.gapAngle - shape.gapWidth + Math.PI * 2;
          ctx.beginPath();
          ctx.arc(shape.x, shape.y, r, start, end);
          ctx.stroke();
          // Bright tick marks on each side of the safe gap
          ctx.lineWidth = 4;
          for (const edge of [start, shape.gapAngle - shape.gapWidth]) {
            ctx.beginPath();
            ctx.moveTo(shape.x + Math.cos(edge) * (r - 10), shape.y + Math.sin(edge) * (r - 10));
            ctx.lineTo(shape.x + Math.cos(edge) * (r + 14), shape.y + Math.sin(edge) * (r + 14));
            ctx.stroke();
          }
        } else {
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = now * 0.1;
          ctx.beginPath();
          ctx.arc(shape.x, shape.y, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        break;
      }
      case "floor": {
        const reach = shape.halfWidth * (0.25 + 0.75 * progress);
        ctx.fillStyle = fill + (0.1 + progress * 0.2) + ")";
        ctx.fillRect(shape.x - reach, shape.y - 10, reach * 2, 10);
        ctx.strokeStyle = core + alpha + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(shape.x - reach, shape.y - 2);
        ctx.lineTo(shape.x + reach, shape.y - 2);
        ctx.stroke();
        // Outward arrows at each edge
        for (const dir of [-1, 1]) {
          const ex = shape.x + dir * reach;
          ctx.beginPath();
          ctx.moveTo(ex - dir * 12, shape.y - 18);
          ctx.lineTo(ex, shape.y - 8);
          ctx.lineTo(ex - dir * 12, shape.y + 2);
          ctx.stroke();
        }
        break;
      }
      case "rect": {
        ctx.fillStyle = fill + (0.04 + progress * 0.1) + ")";
        ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
        ctx.strokeStyle = core + alpha * 0.85 + ")";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.lineDashOffset = -now * 0.08;
        ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
        ctx.setLineDash([]);
        break;
      }
      case "zone": {
        ctx.fillStyle = fill + (0.06 + progress * 0.14) + ")";
        ctx.beginPath();
        ctx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = core + alpha + ")";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(shape.x, shape.y, shape.radius, 0, Math.PI * 2 * progress);
        ctx.stroke();
        break;
      }
    }
  }

  ctx.restore();
}
