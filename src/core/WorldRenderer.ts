import { CinematicDeathRenderer } from "@/core/effects/CinematicDeathRenderer";
import { Camera } from "./Camera";
import { World } from "./World";
import { Rectangle, Particle } from "./Interfaces";
import { Projectile } from "@/entities/Projectile";
import { ObjectPool } from "./ObjectPool";
import { UNITS } from "@/core/Units";
import { StaticMapRenderer } from "@/core/StaticMapRenderer";
import { EntityRenderer } from "@/core/EntityRenderer";
import { ParticleRenderer } from "@/core/ParticleRenderer";
import { DissolvePlatform, PogoPost, DashResetGate } from "./systems/TraversalHazards";
import { useGameplayStore } from "@/store/useGameStore";
import { renderTelegraphs } from "./TelegraphSystem";
import { ArenaFX } from "@/core/arena/ArenaFX";
import { ARENA_INNER, ARENA_MOODS } from "@/core/arena/ArenaMood";
import {
  drawAmbientMotes,
  drawChromaFringe,
  drawDebris,
  drawFlash,
  drawFloorFlicker,
  drawGrindSparks,
  drawMorphPreview,
  drawPhaseBloom,
  drawReactiveBackdrop,
  drawShockwave,
  drawVignettePulse,
  drawWipePops,
  prewarmArenaFxStep,
} from "@/core/arena/ArenaFxRenderer";
import { drawSpikeHeat } from "@/core/arena/SpikePit";
import { drawCollapseFalls, drawCollapseStone, prewarmCollapse } from "@/core/arena/ArenaCollapse";
import { drawDashGate, drawDissolvePlatform, drawPogoPost } from "@/core/arena/TraversalPropRenderer";
import { drawTitleCard } from "@/core/arena/TitleCard";
import { drawBossTitleCard, drawEntranceFlourish, prewarmEntranceStep } from "@/core/arena/BossEntrance";
import { bakedLayer, glowSprite, stonePattern } from "@/core/arena/ArenaSprites";

/** Scale degrees of the C Dorian ladder the hit-confirm SFX climbs (see MUSIC_ARCHITECTURE.txt). */
const DORIAN_DEGREES = 7;
const COMBO_TEXT: string[] = [];
const comboText = (n: number) => COMBO_TEXT[n] ?? (COMBO_TEXT[n] = "×" + n);

const SANS = '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FONT_COMBO = "900 46px " + SANS;
const FONT_COMBO_LABEL = "700 13px " + SANS;
const FONT_PAUSE = "900 44px " + SANS;
const FONT_PAUSE_HINT = "700 18px " + SANS;
const S = UNITS.WORLD_SIZE;
/** Frame stone painted past the canvas edge, in world space, so screen shake never exposes a seam. */
const SHAKE_MARGIN = 32;
/** Fixed (unshaken) inner lip of the cabinet screen: the stone recedes into the bezel. */
const LIP = 14;

/** Screen-space inner shadow along the canvas border, baked once and blitted as four thin strips. */
function lipLayer(): HTMLCanvasElement {
  return bakedLayer("screen-lip", (ctx, size) => {
    const band = (x0: number, y0: number, x1: number, y1: number, x: number, y: number, w: number, h: number) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "rgba(0, 0, 0, 0.72)");
      g.addColorStop(0.5, "rgba(0, 0, 0, 0.26)");
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    };
    band(0, 0, 0, LIP, 0, 0, size, LIP);
    band(0, size, 0, size - LIP, 0, size - LIP, size, LIP);
    band(0, 0, LIP, 0, 0, 0, LIP, size);
    band(size, 0, size - LIP, 0, size - LIP, 0, LIP, size);
  });
}

export class WorldRenderer {
  private ctx: CanvasRenderingContext2D;
  private staticMap: StaticMapRenderer;
  private entityRenderer: EntityRenderer;
  private particleRenderer: ParticleRenderer;
  /** Simulation-clocked arena spectacle, ticked by the Engine and read here. */
  public readonly fx = new ArenaFX();
  /** Rendered frame count (paces the render-time pre-warm fallback). */
  private frame = 0;
  private warming = true;
  private collapseWarm = false;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.staticMap = new StaticMapRenderer(ctx);
    this.entityRenderer = new EntityRenderer(ctx);
    this.particleRenderer = new ParticleRenderer(ctx);
    this.scheduleIdleWarm();
  }

  /** Bake one deferred phase asset; returns true while work remains. */
  private warmStep(): boolean {
    if (!this.warming) return false;
    const fx = this.fx;
    this.warming = this.staticMap.prewarmStep() || prewarmArenaFxStep() || this.warmCollapse() || prewarmEntranceStep(fx.entranceName, fx.entranceEpithet);
    return this.warming;
  }

  /** One idle slice: the phase-3 collapse's dust sprite and grit veil. */
  private warmCollapse(): boolean {
    if (this.collapseWarm) return false;
    this.collapseWarm = true;
    prewarmCollapse();
    return true;
  }

  /**
   * Phase 2/3 backdrops, textures and FX glows are baked in browser idle time (the renderer is built
   * while the title screen is up), one asset per idle slice, so neither the first frames of play nor
   * a phase break ever stall on a full-canvas bake.
   */
  private scheduleIdleWarm() {
    if (typeof window === "undefined" || typeof window.requestIdleCallback !== "function") return;
    const tick = () => {
      if (this.warmStep()) window.requestIdleCallback(tick, { timeout: 4000 });
    };
    window.requestIdleCallback(tick, { timeout: 4000 });
  }

  public getCanvas(): HTMLCanvasElement {
    return this.ctx.canvas;
  }

  public resetCache(): void {
    this.staticMap.resetCache();
  }

  /**
   * Clip to the arena interior (above the floor line). With `includePit`, the open spike pit is
   * added so a body dropping onto the spikes stays visible; warnings never get it.
   */
  private clipToArena(hazards: readonly Rectangle[], includePit: boolean) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.rect(ARENA_INNER.left, ARENA_INNER.top, ARENA_INNER.right - ARENA_INNER.left, ARENA_INNER.bottom - ARENA_INNER.top);
    if (includePit) {
      for (const h of hazards) {
        if (h.width < 1) continue;
        ctx.rect(h.x, ARENA_INNER.bottom - 1, h.width, Math.min(h.height, 40) + 1);
      }
    }
    ctx.clip();
  }

  /**
   * Screen shake translates the world. Called inside the shake translate: continue the frame stone
   * past the canvas edge in WORLD space, so the uncovered strip is the same masonry, aligned to the
   * same joints (no flat bezel colour, no seam, no stale pixels). Sized to the actual offset.
   */
  private fillShakeStrips(dx: number, dy: number, pattern: CanvasPattern) {
    if (dx === 0 && dy === 0) return;
    const m = Math.min(SHAKE_MARGIN, Math.max(Math.abs(dx), Math.abs(dy)) + 2);
    const ctx = this.ctx;
    ctx.fillStyle = pattern;
    if (dx > 0) ctx.fillRect(-m, -m, m, S + m * 2);
    else if (dx < 0) ctx.fillRect(S, -m, m, S + m * 2);
    if (dy > 0) ctx.fillRect(0, -m, S, m);
    else if (dy < 0) ctx.fillRect(0, S, S, m);
  }

  /** Fixed inner lip at the canvas border (screen space): frames the arena like a cabinet screen. */
  private drawScreenLip() {
    const ctx = this.ctx;
    const layer = lipLayer();
    ctx.drawImage(layer, 0, 0, S, LIP, 0, 0, S, LIP);
    ctx.drawImage(layer, 0, S - LIP, S, LIP, 0, S - LIP, S, LIP);
    ctx.drawImage(layer, 0, LIP, LIP, S - LIP * 2, 0, LIP, LIP, S - LIP * 2);
    ctx.drawImage(layer, S - LIP, LIP, LIP, S - LIP * 2, S - LIP, LIP, LIP, S - LIP * 2);
  }

  /** Small procedural eighth note (head, stem, flag): a pitch cue that can never read as a grade. */
  private drawNoteGlyph(x: number, y: number) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.ellipse(x, y, 4.6, 3.4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 3.2, y - 15, 1.8, 15);
    ctx.beginPath();
    ctx.moveTo(x + 5, y - 15);
    ctx.quadraticCurveTo(x + 6, y - 9, x + 11, y - 6);
    ctx.quadraticCurveTo(x + 7, y - 9.5, x + 5, y - 10.5);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Airborne combo readout (screen space, on a plate): "×N" over "CHAIN ♪". The eighth note climbs
   * a step with each Dorian scale degree the hit SFX is pitched to, so the readout and the rising
   * pitch tell the same story without printing a note letter (which read like a letter grade).
   */
  private renderComboReadout(t: number) {
    const fx = this.fx;
    const combo = fx.combo;
    let shown = combo;
    let opacity = 1;
    // The chain only counts while it is live: fade the readout if no hit has landed for a while.
    const idle = t - fx.comboPopAt;
    if (combo >= 2 && idle > 3.2) {
      opacity = Math.max(0, 1 - (idle - 3.2) / 0.22);
      if (opacity <= 0) return;
    }
    if (combo < 2) {
      const fadeT = (t - fx.comboFadeAt) / 0.3;
      if (fx.comboFadeFrom < 2 || fadeT >= 1 || fadeT < 0) return;
      shown = fx.comboFadeFrom;
      opacity = 1 - fadeT;
    }

    const pop = Math.max(0, 1 - (t - fx.comboPopAt) / 0.18);
    const scale = 1 + pop * 0.3;
    const ctx = this.ctx;
    const cx = UNITS.WORLD_HALF_SIZE;
    const cy = 104;

    ctx.save();
    ctx.globalAlpha = opacity;
    // backing plate with agency-green brackets
    ctx.fillStyle = "rgba(3, 9, 6, 0.84)";
    ctx.fillRect(cx - 86, cy - 44, 172, 88);
    ctx.strokeStyle = "hsl(142, 72%, 56%)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 70, cy - 44);
    ctx.lineTo(cx - 86, cy - 44);
    ctx.lineTo(cx - 86, cy + 44);
    ctx.lineTo(cx - 70, cy + 44);
    ctx.moveTo(cx + 70, cy - 44);
    ctx.lineTo(cx + 86, cy - 44);
    ctx.lineTo(cx + 86, cy + 44);
    ctx.lineTo(cx + 70, cy + 44);
    ctx.stroke();

    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = opacity * (0.28 + pop * 0.5);
    ctx.drawImage(glowSprite(40, 220, 110), cx - 90, cy - 60, 180, 100);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = opacity;

    ctx.translate(cx, cy - 10);
    ctx.scale(scale, scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = FONT_COMBO;
    ctx.fillStyle = "hsl(142, 100%, 84%)";
    ctx.fillText(comboText(shown), 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = FONT_COMBO_LABEL;
    ctx.letterSpacing = "4px";
    ctx.fillStyle = "hsl(142, 55%, 76%)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CHAIN", cx - 10, cy + 29);
    ctx.letterSpacing = "0px";
    const degree = (shown - 2) % DORIAN_DEGREES;
    this.drawNoteGlyph(cx + 38, cy + 34 - degree * 1.4);
    ctx.restore();
  }

  private renderPauseOverlay() {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "rgba(8, 9, 12, 0.72)";
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = "rgba(4, 5, 8, 0.9)";
    ctx.fillRect(ARENA_INNER.left, 540, ARENA_INNER.right - ARENA_INNER.left, 140);
    ctx.fillStyle = "hsl(215, 15%, 75%)";
    ctx.fillRect(ARENA_INNER.left, 540, ARENA_INNER.right - ARENA_INNER.left, 2);
    ctx.fillRect(ARENA_INNER.left, 678, ARENA_INNER.right - ARENA_INNER.left, 2);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = FONT_PAUSE;
    ctx.letterSpacing = "4px";
    ctx.fillText("SIMULATION PAUSED", UNITS.WORLD_HALF_SIZE, 592);
    ctx.font = FONT_PAUSE_HINT;
    ctx.letterSpacing = "3px";
    ctx.fillStyle = "hsl(142, 72%, 62%)";
    ctx.fillText("PRESS 'P' TO RESUME RUNTIME STEPPERS", UNITS.WORLD_HALF_SIZE, 640);
    ctx.letterSpacing = "0px";
    ctx.restore();
  }

  public render(
    world: World,
    particles: readonly Particle[],
    solids: Rectangle[],
    onewayPlatforms: Rectangle[],
    hazards: Rectangle[],
    projectilePool: ObjectPool<Projectile>,
    isPaused: boolean,
    bossDeathTimer: number,
    bossDeathPos: { x: number; y: number } | null,
    springPlatforms: { rect: Rectangle; offsetY: number }[],
    alpha: number,
    dissolvePlatforms?: DissolvePlatform[],
    pogoPosts?: PogoPost[],
    dashResetGates?: DashResetGate[]
  ) {
    const ctx = this.ctx;
    const fx = this.fx;
    // Sim-clock time, interpolated inside the current tick.
    const t = fx.time + alpha / 60;
    const nowTime = performance.now();
    const mood = this.staticMap.activeMood(fx);

    // Fallback pre-warm (if idle time never came): one asset every few calm frames.
    this.frame++;
    if (this.warming && this.frame > 30 && this.frame % 6 === 0 && fx.titleAge < 0) this.warmStep();

    // Frame: the opaque arena map covers the whole canvas every frame; under screen shake the
    // uncovered edge is filled with the same frame stone in world space (no full-canvas clear).
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    const shakeX = Math.round(Camera.offsetX);
    const shakeY = Math.round(Camera.offsetY);

    ctx.save();
    ctx.translate(shakeX, shakeY);
    this.fillShakeStrips(shakeX, shakeY, stonePattern(ctx, mood));

    // ---- Arena layers ------------------------------------------------------------
    const DM0 = (globalThis as unknown as { __dm?: number }).__dm ?? 0; // TEMP-PROFILE
    if (!(DM0 & 128)) this.staticMap.renderArena(solids, hazards, fx);
    // Phase 3: the crucible gives way (cracks and breaches are marked onto the cached map; a slab
    // about to break shudders here).
    const collapsing = fx.collapseAge >= 0 && fx.phase === 3;
    if (collapsing) drawCollapseStone(ctx, fx, t, alpha);

    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA_INNER.left, ARENA_INNER.top, ARENA_INNER.right - ARENA_INNER.left, ARENA_INNER.bottom - ARENA_INNER.top);
    ctx.clip();
    // Combat-reactive light behind the stone: orrery flare, P3 slow edge pulse + heartbeat, break inhale.
    const DM = (globalThis as unknown as { __dm?: number }).__dm ?? 0; // TEMP-PROFILE
    if (!(DM & 1)) drawReactiveBackdrop(ctx, fx, ARENA_MOODS[fx.phase], t);
    if (!(DM & 2)) drawVignettePulse(ctx, fx, ARENA_MOODS[fx.phase], t);
    if (!(DM & 4)) drawAmbientMotes(ctx, mood, t);
    this.staticMap.renderPlatformShadows(solids, onewayPlatforms);
    drawMorphPreview(ctx, fx);
    ctx.restore();

    if (!(DM0 & 256)) this.staticMap.renderInteriorPlatforms(solids, fx);
    if (!(DM0 & 256)) drawSpikeHeat(ctx, hazards, t);
    if (!(DM0 & 256)) this.staticMap.renderOnewayPlatforms(onewayPlatforms, springPlatforms, fx);
    // Heavy impacts: the floor light stutters (value only, the phase's own key light).
    drawFloorFlicker(ctx, fx, mood);

    if (dissolvePlatforms && !(DM0 & 512)) {
      for (const dp of dissolvePlatforms) drawDissolvePlatform(ctx, dp, mood, t);
    }
    if (pogoPosts && !(DM0 & 512)) {
      for (const post of pogoPosts) drawPogoPost(ctx, post, t);
    }
    if (dashResetGates && !(DM0 & 512)) {
      for (const gate of dashResetGates) drawDashGate(ctx, gate, t);
    }

    drawChromaFringe(ctx, fx, solids, onewayPlatforms);

    // Light behind the fight: the boss's entrance pillar/seal and the phase-break corona. Both sit
    // under the entities so the boss reads as a dark silhouette against the light; the corona
    // follows the boss so its new form always stands in the dark core.
    const boss = world.boss;
    if (boss && fx.entranceAge >= 0) drawEntranceFlourish(ctx, fx, boss.position.x, ARENA_INNER.bottom, mood);
    if (fx.shockAge >= 0 || fx.debrisAlive > 0) {
      ctx.save();
      this.clipToArena(hazards, true);
      if (boss) {
        const bx = boss.previousPosition.x + (boss.position.x - boss.previousPosition.x) * alpha;
        const by = boss.previousPosition.y + (boss.position.y - boss.previousPosition.y) * alpha;
        drawPhaseBloom(ctx, fx, mood, bx, by);
      }
      drawDebris(ctx, fx);
      ctx.restore();
    }
    // Falling masonry, pouring grit and the crumbling pit rim: behind the entities, in front of the stone.
    if (collapsing) drawCollapseFalls(ctx, fx, hazards, t, alpha);

    // ---- Dynamic world: clipped so nothing bleeds into the walls, bezel or below the floor ----
    // Yellow warnings sit beneath entities so the boss and player silhouettes stay readable on top.
    ctx.save();
    this.clipToArena(hazards, false);
    if (!(DM & 64)) renderTelegraphs(ctx, world.telegraphs.getActive(), nowTime);
    ctx.restore();

    ctx.save();
    this.clipToArena(hazards, true);

    const isGlitching = useGameplayStore.getState().isGlitching;
    if (isGlitching) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.translate(-6, 0);
      this.entityRenderer.renderEntities(world, projectilePool, alpha);
      this.particleRenderer.renderParticles(particles, alpha);
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.translate(6, 0);
      this.entityRenderer.renderEntities(world, projectilePool, alpha);
      this.particleRenderer.renderParticles(particles, alpha);
      ctx.restore();
    }

    if (!(DM & 16)) this.entityRenderer.renderEntities(world, projectilePool, alpha);
    if (!(DM & 32)) this.particleRenderer.renderParticles(particles, alpha);
    // Player square + damage numbers ride above hit sparks so the player never vanishes in its own FX.
    if (!(DM0 & 1024)) this.entityRenderer.renderForeground(world, alpha);

    if (!(DM0 & 2048)) drawWipePops(ctx, fx);
    if (!(DM0 & 2048)) drawGrindSparks(ctx, fx);
    if (!(DM0 & 2048)) drawShockwave(ctx, fx, mood);

    if (bossDeathTimer >= 0 && bossDeathPos) {
      CinematicDeathRenderer.render(ctx, world, bossDeathTimer, bossDeathPos, alpha);
    }
    ctx.restore(); // clip

    ctx.restore(); // shake

    // ---- Screen space (no shake) -------------------------------------------------------
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (!(DM0 & 4096)) this.drawScreenLip();
    if (!(DM0 & 4096)) drawFlash(ctx, fx);
    // The death cinematic owns the screen: no combo popup over the boss's final moments. The combo
    // plate shares the upper third with the title cards, so it also yields while a card is up.
    if (bossDeathTimer < 0 && fx.titleAge < 0 && fx.entranceAge < 0) this.renderComboReadout(t);
    drawTitleCard(ctx, fx);
    drawBossTitleCard(ctx, fx);

    if (isPaused) this.renderPauseOverlay();
  }
}
