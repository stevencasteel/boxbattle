/**
 * Small LRU of offscreen canvases for baked entity layers (the boss's body / halo / backplate, minion
 * bodies). Each sprite is identified by a short vector of quantised parameters the caller writes into
 * `params` before `find()` / `claim()` — a linear scan over a handful of slots, so nothing is allocated
 * or stringified per frame.
 *
 * Baking is gated by `wantBake()`: a parameter vector is only baked once it has been missed twice in a
 * short window. Poses that change every frame (springs, phase settles, charge-ups) keep drawing directly
 * instead of paying for a bake that would never be reused.
 *
 * Sprites are drawn at 1:1 with the local origin on an integer pixel (`ox`, `oy`), so stamping one at an
 * integer device position reproduces the direct drawing pixel for pixel.
 */
export interface Sprite {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  /** Used region (px) of the canvas and the local origin inside it. */
  w: number;
  h: number;
  ox: number;
  oy: number;
  /** Parameter vector this sprite was baked for. */
  params: Float64Array;
  lastUse: number;
}

export class SpriteCache {
  /** Scratch parameter vector: fill it, then call find() / wantBake() / claim(). */
  public readonly params: Float64Array;
  private readonly slots: Sprite[] = [];
  private readonly capacity: number;
  private readonly n: number;
  private clock = 0;
  /** Recently missed parameter vectors (the bake gate). */
  private readonly missed: Float64Array;
  private readonly missedCount: number;
  private missedNext = 0;

  constructor(capacity: number, paramCount: number, missWindow = 8) {
    this.capacity = capacity;
    this.n = paramCount;
    this.params = new Float64Array(paramCount);
    this.missedCount = missWindow;
    this.missed = new Float64Array(missWindow * paramCount).fill(NaN);
  }

  private matches(buf: Float64Array, offset: number): boolean {
    const p = this.params;
    for (let i = 0; i < this.n; i++) if (buf[offset + i] !== p[i]) return false;
    return true;
  }

  /** The sprite baked for the current `params`, or null. */
  public find(): Sprite | null {
    for (let s = 0; s < this.slots.length; s++) {
      const slot = this.slots[s];
      if (this.matches(slot.params, 0)) {
        slot.lastUse = ++this.clock;
        return slot;
      }
    }
    return null;
  }

  /** True when the current `params` were already missed recently (stable enough to be worth a bake). */
  public wantBake(): boolean {
    for (let m = 0; m < this.missedCount; m++) {
      if (this.matches(this.missed, m * this.n)) return true;
    }
    this.missed.set(this.params, this.missedNext * this.n);
    this.missedNext = (this.missedNext + 1) % this.missedCount;
    return false;
  }

  /**
   * Claims a slot for the current `params` (evicting the least recently used), at least `w` x `h` px,
   * cleared, identity transform and default compositing. The caller bakes into `sprite.ctx`.
   */
  public claim(w: number, h: number, ox: number, oy: number): Sprite {
    let slot: Sprite;
    if (this.slots.length < this.capacity) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, w);
      canvas.height = Math.max(1, h);
      slot = { canvas, ctx: canvas.getContext("2d")!, w, h, ox, oy, params: new Float64Array(this.n), lastUse: 0 };
      this.slots.push(slot);
    } else {
      slot = this.slots[0];
      for (let s = 1; s < this.slots.length; s++) if (this.slots[s].lastUse < slot.lastUse) slot = this.slots[s];
      const c = slot.canvas;
      if (c.width < w || c.height < h) {
        // Growing resets the bitmap (and the context state).
        c.width = Math.max(c.width, w);
        c.height = Math.max(c.height, h);
      } else {
        slot.ctx.setTransform(1, 0, 0, 1, 0, 0);
        slot.ctx.clearRect(0, 0, c.width, c.height);
      }
    }
    const g = slot.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.lineJoin = "miter";
    g.lineCap = "butt";
    slot.w = w;
    slot.h = h;
    slot.ox = ox;
    slot.oy = oy;
    slot.params.set(this.params);
    slot.lastUse = ++this.clock;
    return slot;
  }
}
