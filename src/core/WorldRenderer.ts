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
  drawFlash,
  drawGrindSparks,
  drawReactiveBackdrop,
  drawShockwave,
  drawVignettePulse,
  drawWipePops,
} from "@/core/arena/ArenaFxRenderer";
import { drawSpikeHeat } from "@/core/arena/SpikePit";
import { drawDashGate, drawDissolvePlatform, drawPogoPost } from "@/core/arena/TraversalPropRenderer";
import { drawTitleCard } from "@/core/arena/TitleCard";
import { glowSprite, stonePattern } from "@/core/arena/ArenaSprites";

/** Note names for the C Dorian ladder the hit-confirm SFX climbs (see MUSIC_ARCHITECTURE.txt). */
const DORIAN_NOTE_NAMES = ["C", "D", "E♭", "F", "G", "A", "B♭", "C", "D", "E♭", "F", "G"];
const COMBO_LABELS = DORIAN_NOTE_NAMES.map((n) => "CHAIN · " + n);
const COMBO_TEXT: string[] = [];
const comboText = (n: number) => COMBO_TEXT[n] ?? (COMBO_TEXT[n] = "×" + n);

const SANS = '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const FONT_COMBO = "900 46px " + SANS;
const FONT_COMBO_LABEL = "700 13px " + SANS;
const FONT_PAUSE = "900 44px " + SANS;
const FONT_PAUSE_HINT = "700 18px " + SANS;
const S = UNITS.WORLD_SIZE;
/** Colour of the frame stone outside the cached map (exposed by screen shake at the canvas edge). */
const BEZEL_FILL = "hsl(216, 9%, 12%)";

export class WorldRenderer {
  private ctx: CanvasRenderingContext2D;
  private staticMap: StaticMapRenderer;
  private entityRenderer: EntityRenderer;
  private particleRenderer: ParticleRenderer;
  /** Simulation-clocked arena spectacle, ticked by the Engine and read here. */
  public readonly fx = new ArenaFX();

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.staticMap = new StaticMapRenderer(ctx);
    this.entityRenderer = new EntityRenderer(ctx);
    this.particleRenderer = new ParticleRenderer(ctx);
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
   * Screen shake translates the world; paint the strips it uncovers at the canvas edge with the same
   * stone so the frame reads as one continuous mass (no smeared stale pixels, no flat seam).
   */
  private fillShakeStrips(dx: number, dy: number, pattern: CanvasPattern) {
    if (dx === 0 && dy === 0) return;
    const ctx = this.ctx;
    ctx.fillStyle = pattern;
    if (dx > 0) ctx.fillRect(0, 0, dx, S);
    else if (dx < 0) ctx.fillRect(S + dx, 0, -dx, S);
    if (dy > 0) ctx.fillRect(0, 0, S, dy);
    else if (dy < 0) ctx.fillRect(0, S + dy, S, -dy);
  }

  /**
   * Airborne combo readout (screen space, on a plate). Mirrors the Dorian scale-degree the hit SFX
   * is pitched to, so the number on screen and the rising pitch you hear tell the same story.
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
    ctx.letterSpacing = "3px";
    ctx.fillStyle = "hsl(142, 55%, 76%)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(COMBO_LABELS[shown % COMBO_LABELS.length], cx, cy + 28);
    ctx.letterSpacing = "0px";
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

    // Frame: clear the whole canvas at identity so screen shake never smears stale edge strips.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    const shakeX = Math.round(Camera.offsetX);
    const shakeY = Math.round(Camera.offsetY);
    ctx.fillStyle = BEZEL_FILL;
    ctx.fillRect(0, 0, S, S);
    this.fillShakeStrips(shakeX, shakeY, stonePattern(ctx, mood));

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // ---- Arena layers ------------------------------------------------------------
    this.staticMap.renderArena(solids, hazards, fx);

    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA_INNER.left, ARENA_INNER.top, ARENA_INNER.right - ARENA_INNER.left, ARENA_INNER.bottom - ARENA_INNER.top);
    ctx.clip();
    // Combat-reactive light behind the stone: orrery flare, P3 heartbeat, phase-break blood rush.
    drawReactiveBackdrop(ctx, fx, ARENA_MOODS[fx.phase], t);
    drawVignettePulse(ctx, fx, ARENA_MOODS[fx.phase], t);
    drawAmbientMotes(ctx, mood, t);
    this.staticMap.renderPlatformShadows(solids, onewayPlatforms);
    ctx.restore();

    this.staticMap.renderInteriorPlatforms(solids, fx);
    drawSpikeHeat(ctx, hazards, t);
    this.staticMap.renderOnewayPlatforms(onewayPlatforms, springPlatforms, fx);

    if (dissolvePlatforms) {
      for (const dp of dissolvePlatforms) drawDissolvePlatform(ctx, dp, mood, t);
    }
    if (pogoPosts) {
      for (const post of pogoPosts) drawPogoPost(ctx, post, t);
    }
    if (dashResetGates) {
      for (const gate of dashResetGates) drawDashGate(ctx, gate, t);
    }

    drawChromaFringe(ctx, fx, solids, onewayPlatforms);

    // ---- Dynamic world: clipped so nothing bleeds into the walls, bezel or below the floor ----
    // Yellow warnings sit beneath entities so the boss and player silhouettes stay readable on top.
    ctx.save();
    this.clipToArena(hazards, false);
    renderTelegraphs(ctx, world.telegraphs.getActive(), nowTime);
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

    this.entityRenderer.renderEntities(world, projectilePool, alpha);
    this.particleRenderer.renderParticles(particles, alpha);

    drawWipePops(ctx, fx);
    drawGrindSparks(ctx, fx);
    drawShockwave(ctx, fx);

    if (bossDeathTimer >= 0 && bossDeathPos) {
      CinematicDeathRenderer.render(ctx, world, bossDeathTimer, bossDeathPos, alpha);
    }
    ctx.restore(); // clip

    ctx.restore(); // shake

    // ---- Screen space (no shake) -------------------------------------------------------
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    drawFlash(ctx, fx);
    this.renderComboReadout(t);
    drawTitleCard(ctx, fx);

    if (isPaused) this.renderPauseOverlay();
  }
}
