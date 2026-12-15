import { Rectangle } from "./Interfaces";
import { UNITS } from "@/core/Units";
import { ArenaFX } from "@/core/arena/ArenaFX";
import { ArenaMood, ArenaPhase, ARENA_MOODS, isFrameSolid } from "@/core/arena/ArenaMood";
import { buildBackdrop } from "@/core/arena/ArenaBackdrop";
import { drawFrameStone, drawHotFrameEdges, drawHotOutline, drawPlatformShadow, drawPlatformStone } from "@/core/arena/StoneMasonry";
import { drawSpikePit } from "@/core/arena/SpikePit";
import { stonePattern, verticalRamp } from "@/core/arena/ArenaSprites";
import { bakeCollapseMarks, CollapseMarks } from "@/core/arena/ArenaCollapse";

/**
 * Arena map renderer.
 *
 * Settled arena: one cached 1000x1000 canvas = phase backdrop + stone frame + spike pit, blitted per
 * frame. Interior platforms and one-way ledges are always drawn live (a handful of pattern fills)
 * so background reactivity can sit behind them and they can glow while moving.
 *
 * Morphing arena: when only interior pieces move (the frame and pit hold still) the cached map is
 * still used, rebuilt once for the new mood. When the frame itself moves (floor slabs retreating to
 * widen the pit) the backdrop is blitted and the frame/pit are drawn directly from the interpolated
 * rects; the cached map is rebuilt once, after the morph settles. Both canvases are opaque so the
 * per-frame blit is a straight copy.
 *
 * Every phase backdrop and stone texture is pre-warmed in idle frames long before a phase break, so
 * the break itself never pays for a 1000x1000 bake.
 *
 * Phase 3 collapse: the cracks, breaches and chipped pit rim are marked straight onto the cached
 * map as they happen (each mark drawn once, incrementally), so the crumbling masonry costs nothing
 * per frame. While the frame is moving they are drawn live over the directly-drawn frame.
 */
export class StaticMapRenderer {
  private ctx: CanvasRenderingContext2D;
  private stageCanvas: HTMLCanvasElement;
  private stageCtx: CanvasRenderingContext2D;
  private stageBuilt = false;
  private stagePhase: ArenaPhase = 1;
  private backdrops: Partial<Record<ArenaPhase, HTMLCanvasElement>> = {};
  private frameScratch: Rectangle[] = [];
  /** Collapse marks already drawn onto the cached map (and a scratch set for the live path). */
  private stageMarks = new CollapseMarks();
  private liveMarks = new CollapseMarks();

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.stageCanvas = document.createElement("canvas");
    this.stageCanvas.width = UNITS.WORLD_SIZE;
    this.stageCanvas.height = UNITS.WORLD_SIZE;
    this.stageCtx = this.stageCanvas.getContext("2d", { alpha: false })!;
  }

  private warmStep = 0;

  /**
   * Bake the next deferred asset (phase 2/3 backdrops, stone textures) so no phase break ever
   * stalls on a full-canvas bake. Called from idle time (and as a render-time fallback).
   * Returns true while work remains.
   */
  public prewarmStep(): boolean {
    if (this.warmStep >= 4) return false;
    const step = this.warmStep++;
    if (step === 0) this.backdrop(2);
    else if (step === 1) this.backdrop(3);
    else stonePattern(this.ctx, ARENA_MOODS[step === 2 ? 2 : 3]);
    return this.warmStep < 4;
  }

  private backdrop(phase: ArenaPhase): HTMLCanvasElement {
    let c = this.backdrops[phase];
    if (!c) {
      c = buildBackdrop(ARENA_MOODS[phase]);
      this.backdrops[phase] = c;
    }
    return c;
  }

  /** The mood the stone should be drawn in right now (switches at the cross-fade midpoint). */
  public activeMood(fx: ArenaFX): ArenaMood {
    return ARENA_MOODS[fx.moodBlend >= 0.5 ? fx.phase : fx.prevPhase];
  }

  private buildStaticCache(solids: readonly Rectangle[], hazards: readonly Rectangle[], phase: ArenaPhase): void {
    if (this.stageBuilt && this.stagePhase === phase) return;
    const sctx = this.stageCtx;
    const mood = ARENA_MOODS[phase];
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalAlpha = 1;
    sctx.globalCompositeOperation = "source-over";
    sctx.drawImage(this.backdrop(phase), 0, 0);
    drawSpikePit(sctx, hazards);
    drawFrameStone(sctx, solids, mood, this.frameScratch);
    this.stageMarks.reset();
    this.stageBuilt = true;
    this.stagePhase = phase;
  }

  /** Backdrop + frame + pit: cached unless the frame itself is moving (then drawn live). */
  public renderArena(solids: readonly Rectangle[], hazards: readonly Rectangle[], fx: ArenaFX): void {
    const ctx = this.ctx;
    const collapsing = fx.phase === 3 && fx.collapseAge >= 0;
    if ((!fx.morphing || !fx.frameMoving) && fx.moodBlend >= 1) {
      this.buildStaticCache(solids, hazards, fx.phase);
      if (collapsing) bakeCollapseMarks(this.stageCtx, fx.collapseAge, hazards, ARENA_MOODS[3].edgeEmber, this.stageMarks);
      ctx.drawImage(this.stageCanvas, 0, 0);
      return;
    }

    // Live path: no cache rebuilds while the frame is moving.
    ctx.drawImage(this.backdrop(fx.moodBlend >= 1 ? fx.phase : fx.prevPhase), 0, 0);
    if (fx.moodBlend < 1 && fx.phase !== fx.prevPhase) {
      ctx.globalAlpha = fx.moodBlend;
      ctx.drawImage(this.backdrop(fx.phase), 0, 0);
      ctx.globalAlpha = 1;
    }
    drawSpikePit(ctx, hazards);
    const mood = this.activeMood(fx);
    drawFrameStone(ctx, solids, mood, this.frameScratch);
    if (collapsing) {
      this.liveMarks.reset();
      bakeCollapseMarks(ctx, fx.collapseAge, hazards, ARENA_MOODS[3].edgeEmber, this.liveMarks);
    }
    if (fx.morphing && fx.morphHeat > 0.01) {
      for (let i = 0; i < solids.length; i++) {
        const r = solids[i];
        if (!fx.moving[i] || r.width < 1 || r.height < 1 || !isFrameSolid(r.x, r.y, r.width, r.height)) continue;
        drawHotFrameEdges(ctx, r, solids, fx.morphHeat);
      }
    }
  }

  /** Ambient-occlusion pools under floating platforms (drawn on the backdrop, before the slabs). */
  public renderPlatformShadows(solids: readonly Rectangle[], oneways: readonly Rectangle[]): void {
    for (const r of solids) {
      if (!isFrameSolid(r.x, r.y, r.width, r.height)) drawPlatformShadow(this.ctx, r);
    }
    for (const r of oneways) {
      if (r.width < 1) continue;
      this.ctx.globalAlpha = 0.6;
      drawPlatformShadow(this.ctx, r);
      this.ctx.globalAlpha = 1;
    }
  }

  /** Interior stone platforms (live, so they can glow while they move). */
  public renderInteriorPlatforms(solids: readonly Rectangle[], fx: ArenaFX): void {
    const mood = this.activeMood(fx);
    for (let i = 0; i < solids.length; i++) {
      const r = solids[i];
      if (isFrameSolid(r.x, r.y, r.width, r.height)) continue;
      const heat = fx.morphing && fx.moving[i] ? fx.morphHeat : 0;
      drawPlatformStone(this.ctx, r, mood, i * 31 + 7, heat);
    }
  }

  /** One-way ledges: thin stone catwalks with a lit walkable rim and wall corbels. */
  public renderOnewayPlatforms(
    onewayPlatforms: readonly Rectangle[],
    springPlatforms: readonly { rect: Rectangle; offsetY: number }[],
    fx: ArenaFX
  ): void {
    const ctx = this.ctx;
    const mood = this.activeMood(fx);
    const shade = verticalRamp("rgba(255,255,255,0.12)", "rgba(0,0,0,0.55)");
    for (let i = 0; i < onewayPlatforms.length; i++) {
      const p = onewayPlatforms[i];
      if (p.width < 2 || p.height < 1) continue;
      let offsetY = 0;
      for (let k = 0; k < springPlatforms.length; k++) {
        if (springPlatforms[k].rect === p) {
          offsetY = springPlatforms[k].offsetY;
          break;
        }
      }
      const x = p.x;
      const y = p.y + offsetY;
      const w = p.width;
      const h = p.height;

      // Corbels where the ledge meets a wall.
      ctx.fillStyle = stonePattern(ctx, mood);
      if (x <= 41) {
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x + 30, y + h);
        ctx.lineTo(x, y + h + 34);
        ctx.closePath();
        ctx.fill();
      }
      if (x + w >= 959) {
        ctx.beginPath();
        ctx.moveTo(x + w, y + h);
        ctx.lineTo(x + w - 30, y + h);
        ctx.lineTo(x + w, y + h + 34);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillRect(x, y, w, h);
      ctx.drawImage(shade, x, y, w, h);
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(x, y + h - 3, w, 3);
      // drop-through hint: dashed underside
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      for (let dx = x + 6; dx < x + w - 6; dx += 14) ctx.fillRect(dx, y + h + 3, 7, 1);
      // walkable rim
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = mood.rimLight;
      ctx.fillRect(x, y, w, 2);
      ctx.globalAlpha = 1;

      if (fx.morphing && fx.morphHeat > 0.01) drawHotOutline(ctx, x, y, w, h, fx.morphHeat * 0.8);
    }
  }

  public resetCache(): void {
    this.stageBuilt = false;
  }
}
