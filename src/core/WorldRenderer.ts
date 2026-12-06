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

/** Note names for the C Dorian ladder the hit-confirm SFX climbs (see MUSIC_ARCHITECTURE.txt). */
const DORIAN_NOTE_NAMES = ["C", "D", "E\u266D", "F", "G", "A", "B\u266D", "C", "D", "E\u266D", "F", "G"];

export class WorldRenderer {
  private ctx: CanvasRenderingContext2D;
  private lastCombo = 0;
  private comboPopAt = 0;
  private comboFadeFrom = 0;
  private comboFadeAt = 0;
  private arenaBanner: string | null = null;
  private arenaBannerAt = 0;
  private staticMap: StaticMapRenderer;
  private entityRenderer: EntityRenderer;
  private particleRenderer: ParticleRenderer;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
    this.staticMap = new StaticMapRenderer(ctx);
    this.entityRenderer = new EntityRenderer(ctx);
    this.particleRenderer = new ParticleRenderer(ctx);
  }

  public getCanvas(): HTMLCanvasElement {
    return this.ctx.canvas;
  }

  /** Shows the arena's new name across the crucible for a few seconds (null clears it). */
  public showArenaBanner(name: string | null): void {
    this.arenaBanner = name;
    this.arenaBannerAt = performance.now();
  }

  private renderArenaBanner(now: number) {
    if (!this.arenaBanner) return;
    const t = (now - this.arenaBannerAt) / 1000;
    const total = 2.8;
    if (t >= total) {
      this.arenaBanner = null;
      return;
    }
    const fadeIn = Math.min(1, t / 0.25);
    const fadeOut = Math.min(1, (total - t) / 0.6);
    const opacity = Math.min(fadeIn, fadeOut);
    const ctx = this.ctx;
    const y = 330;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = "rgba(6, 7, 10, 0.72)";
    ctx.fillRect(40, y - 34, UNITS.WORLD_SIZE - 80, 68);
    ctx.strokeStyle = "hsla(350, 82%, 58%, 0.7)";
    ctx.lineWidth = 2;
    const reveal = (UNITS.WORLD_SIZE - 80) * Math.min(1, t / 0.5);
    ctx.beginPath();
    ctx.moveTo(UNITS.WORLD_HALF_SIZE - reveal / 2, y - 34);
    ctx.lineTo(UNITS.WORLD_HALF_SIZE + reveal / 2, y - 34);
    ctx.moveTo(UNITS.WORLD_HALF_SIZE - reveal / 2, y + 34);
    ctx.lineTo(UNITS.WORLD_HALF_SIZE + reveal / 2, y + 34);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 12px monospace";
    ctx.fillStyle = "hsla(350, 82%, 70%, 0.85)";
    ctx.fillText("THE CRUCIBLE SHIFTS", UNITS.WORLD_HALF_SIZE, y - 14);
    ctx.font = "900 26px monospace";
    ctx.fillStyle = "hsl(0, 0%, 96%)";
    ctx.fillText(this.arenaBanner, UNITS.WORLD_HALF_SIZE, y + 10);
    ctx.restore();
  }

  public resetCache(): void {
    this.staticMap.resetCache();
  }

  /**
   * Airborne combo readout. Mirrors the Dorian scale-degree the hit SFX is pitched to,
   * so the number on screen and the rising pitch you hear tell the same story.
   */
  private renderComboReadout(now: number) {
    const combo = useGameplayStore.getState().comboCounter;
    if (combo > this.lastCombo) {
      this.comboPopAt = now;
    } else if (combo < this.lastCombo && this.lastCombo >= 2) {
      this.comboFadeFrom = this.lastCombo;
      this.comboFadeAt = now;
    }
    this.lastCombo = combo;

    let shown = combo;
    let opacity = 1;
    // The chain only counts while it is live: fade the readout if no hit has landed for a while.
    const idleMs = now - this.comboPopAt;
    if (combo >= 2 && idleMs > 2200) {
      opacity = Math.max(0, 1 - (idleMs - 2200) / 400);
      if (opacity <= 0) return;
    }
    if (combo < 2) {
      const fadeT = (now - this.comboFadeAt) / 450;
      if (this.comboFadeFrom < 2 || fadeT >= 1) return;
      shown = this.comboFadeFrom;
      opacity = 1 - fadeT;
    }

    const pop = Math.max(0, 1 - (now - this.comboPopAt) / 160);
    const scale = 1 + pop * 0.35;
    const note = DORIAN_NOTE_NAMES[shown % DORIAN_NOTE_NAMES.length];
    const ctx = this.ctx;

    ctx.save();
    ctx.globalAlpha = 0.9 * opacity;
    ctx.translate(UNITS.WORLD_HALF_SIZE, 96);
    ctx.scale(scale, scale);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "hsl(142, 72%, 56%)";
    ctx.shadowBlur = 10 + pop * 14;
    ctx.fillStyle = "hsl(142, 100%, 78%)";
    ctx.font = "900 38px monospace";
    ctx.fillText("\u00D7" + shown, 0, 0);
    ctx.shadowBlur = 0;
    ctx.font = "bold 12px monospace";
    ctx.fillStyle = "hsla(142, 60%, 70%, 0.75)";
    ctx.fillText("CHAIN \u00B7 " + note, 0, 28);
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
    this.staticMap.buildStaticCache(solids, hazards);

    const nowTime = performance.now();

    this.ctx.save();
    this.ctx.translate(Math.round(Camera.offsetX), Math.round(Camera.offsetY));

    this.staticMap.renderBackground();
    this.staticMap.renderOnewayPlatforms(onewayPlatforms, springPlatforms);

    if (dissolvePlatforms) {
      for (const dp of dissolvePlatforms) {
        if (dp.state === "gone") continue;
        this.ctx.save();
        if (dp.state === "idle") {
          this.ctx.fillStyle = "hsl(215, 10%, 12%)";
          
          // Stone-grey with a faint neutral rim: green is reserved for player agency.
          const glow = Math.sin(nowTime * 0.004) * 2 + 4;
          this.ctx.shadowColor = "hsla(215, 20%, 80%, 0.25)";
          this.ctx.shadowBlur = glow;
          this.ctx.strokeStyle = "hsla(215, 15%, 62%, 0.7)";
          
          this.ctx.lineWidth = 2.0;
          this.ctx.fillRect(dp.rect.x, dp.rect.y, dp.rect.width, dp.rect.height);
          this.ctx.strokeRect(dp.rect.x, dp.rect.y, dp.rect.width, dp.rect.height);
        } else if (dp.state === "cracking") {
          this.ctx.fillStyle = "hsl(215, 10%, 8%)";
          this.ctx.fillRect(dp.rect.x, dp.rect.y, dp.rect.width, dp.rect.height);
          
          // Highly active warning pulse [4]
          const warpGlow = 10 + Math.sin(nowTime * 0.025) * 4;
          this.ctx.shadowColor = "hsl(45, 100%, 60%)";
          this.ctx.shadowBlur = warpGlow;
          this.ctx.strokeStyle = "hsl(45, 100%, 60%)";
          
          this.ctx.lineWidth = 2.5;
          this.ctx.strokeRect(dp.rect.x, dp.rect.y, dp.rect.width, dp.rect.height);

          this.ctx.beginPath();
          this.ctx.moveTo(dp.rect.x + 10, dp.rect.y);
          this.ctx.lineTo(dp.rect.x + dp.rect.width / 3, dp.rect.y + dp.rect.height);
          this.ctx.moveTo(dp.rect.x + dp.rect.width - 20, dp.rect.y);
          this.ctx.lineTo(dp.rect.x + dp.rect.width / 2, dp.rect.y + dp.rect.height / 2);
          this.ctx.stroke();
        } else if (dp.state === "respawning") {
          this.ctx.strokeStyle = "hsla(215, 15%, 62%, 0.45)";
          this.ctx.lineWidth = 1.5;
          this.ctx.setLineDash([4, 4]);
          this.ctx.strokeRect(dp.rect.x, dp.rect.y, dp.rect.width, dp.rect.height);
        }
        this.ctx.restore();
      }
    }

    if (pogoPosts) {
      for (const post of pogoPosts) {
        this.ctx.save();
        const cx = post.rect.x + post.rect.width / 2;
        const cy = post.rect.y + post.rect.height / 2;
        const w = post.rect.width;
        const h = post.rect.height;

        this.ctx.translate(cx, cy);
        this.ctx.rotate(nowTime * 0.001);
        
        // Active pulsing violet-neon shadow [4]
        const postGlow = 8 + Math.sin(nowTime * 0.012) * 4;
        this.ctx.shadowColor = "hsl(286, 85%, 62%)";
        this.ctx.shadowBlur = postGlow;

        this.ctx.fillStyle = "hsl(286, 85%, 62%)";
        this.ctx.strokeStyle = "hsl(194, 62%, 52%)";
        this.ctx.lineWidth = 2.0;

        this.ctx.beginPath();
        this.ctx.moveTo(0, -h / 2);
        this.ctx.lineTo(w / 2, 0);
        this.ctx.lineTo(0, h / 2);
        this.ctx.lineTo(-w / 2, 0);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();

        this.ctx.fillStyle = "hsl(350, 82%, 58%)";
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 6, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.restore();
      }
    }

    if (dashResetGates) {
      for (const gate of dashResetGates) {
        this.ctx.save();
        const cx = gate.rect.x + gate.rect.width / 2;
        const cy = gate.rect.y + gate.rect.height / 2;
        const w = gate.rect.width;
        const h = gate.rect.height;

        this.ctx.translate(cx, cy);
        this.ctx.rotate(-nowTime * 0.002);

        if (gate.active) {
          // Vibrant pulsing glow to indicate double jump and dash reset charges [4]
          const gateGlow = 10 + Math.sin(nowTime * 0.018) * 5;
          this.ctx.strokeStyle = "hsl(142, 72%, 56%)";
          this.ctx.lineWidth = 2.5;
          this.ctx.shadowColor = "rgba(34, 197, 94, 0.65)";
          this.ctx.shadowBlur = gateGlow;
        } else {
          this.ctx.strokeStyle = "rgba(113, 128, 150, 0.4)";
          this.ctx.lineWidth = 1.5;
          this.ctx.shadowBlur = 0;
        }

        this.ctx.beginPath();
        this.ctx.moveTo(0, -h / 2);
        this.ctx.lineTo(w / 2, 0);
        this.ctx.lineTo(0, h / 2);
        this.ctx.lineTo(-w / 2, 0);
        this.ctx.closePath();
        this.ctx.stroke();

        if (gate.active) {
          this.ctx.fillStyle = "#ffffff";
          this.ctx.fillRect(-3, -3, 6, 6);

          // 3 tiny rotating green resolve sparks orbiting active gates [4]
          const orbitTime = nowTime * 0.0035;
          this.ctx.shadowBlur = 0; // disable heavy blur for tiny orbiting elements
          this.ctx.fillStyle = "hsl(142, 100%, 80%)";
          for (let i = 0; i < 3; i++) {
            const angle = orbitTime + (i * Math.PI * 2) / 3;
            const rx = Math.cos(angle) * (w / 2 + 5);
            const ry = Math.sin(angle) * (h / 2 + 5);
            this.ctx.fillRect(rx - 1.5, ry - 1.5, 3, 3);
          }
        }
        this.ctx.restore();
      }
    }

    // Yellow warnings sit beneath entities so the boss and player silhouettes stay readable on top.
    renderTelegraphs(this.ctx, world.telegraphs.getActive(), nowTime);

    // Render dynamic entities and particles with a procedural zero-latency chromatic ghosting offset when glitching
    const isGlitching = useGameplayStore.getState().isGlitching;
    if (isGlitching) {
      // Left offset ghost
      this.ctx.save();
      this.ctx.globalAlpha = 0.35;
      this.ctx.translate(-6, 0);
      this.entityRenderer.renderEntities(world, projectilePool, alpha);
      this.particleRenderer.renderParticles(particles, alpha);
      this.ctx.restore();

      // Right offset ghost
      this.ctx.save();
      this.ctx.globalAlpha = 0.35;
      this.ctx.translate(6, 0);
      this.entityRenderer.renderEntities(world, projectilePool, alpha);
      this.particleRenderer.renderParticles(particles, alpha);
      this.ctx.restore();
    }

    // Main sharp foreground layer rendered normally (zero-latency)
    this.entityRenderer.renderEntities(world, projectilePool, alpha);
    this.particleRenderer.renderParticles(particles, alpha);

    this.renderComboReadout(nowTime);
    this.renderArenaBanner(nowTime);

    if (bossDeathTimer >= 0 && bossDeathPos) {
      CinematicDeathRenderer.render(this.ctx, world, bossDeathTimer, bossDeathPos, alpha);
    }

    if (isPaused) {
      this.ctx.fillStyle = "rgba(12, 13, 17, 0.65)";
      this.ctx.fillRect(0, 0, UNITS.WORLD_SIZE, UNITS.WORLD_SIZE);

      this.ctx.fillStyle = "#ffffff";
      this.ctx.font = "bold 44px monospace";
      this.ctx.textAlign = "center";
      this.ctx.fillText("SIMULATION PAUSED", UNITS.WORLD_HALF_SIZE, 600);

      this.ctx.font = "bold 18px monospace";
      this.ctx.fillStyle = "var(--signal-green)";
      this.ctx.fillText("PRESS 'P' TO RESUME RUNTIME STEPPERS", UNITS.WORLD_HALF_SIZE, 650);
    }

    this.ctx.restore();
  }
}
