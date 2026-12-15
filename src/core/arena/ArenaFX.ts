/**
 * Simulation-clocked arena spectacle state.
 *
 * Everything here advances on the fixed 60Hz simulation tick (Engine.fixedUpdate), never on
 * performance.now(): pause freezes it, and deterministic QA stepping captures the exact frame
 * (a title card 0.7s after a phase break is genuinely 0.7s into its animation).
 * The renderer only reads this state. All pools are fixed-size: zero allocation per tick.
 */
import { Rectangle } from "@/core/Interfaces";
import { useGameplayStore } from "@/store/useGameStore";
import { ArenaPhase, isFrameSolid } from "./ArenaMood";

/** Phase title card life: fully readable by 0.26s, on screen ~1s, out by 1.25s (a beat, not a pause). */
export const TITLE_CARD_DURATION = 1.25;
export const SHOCK_DURATION = 1.5;
/** Wiped bullets: they hang frozen (cracking) briefly after the front passes, then burst. */
export const POP_LIFE = 0.42;
const POP_HANG = 0.1;
const POP_STAGGER = 0.11;

/** Easing exponent of the wipe ring: a strong initial punch that keeps travelling across the room. */
const SHOCK_POW = 1.3;
/** Expanding wipe-ring radius over its life (ease-out). Shared with pop timing so bullets pop as it passes. */
export function shockRadius(age: number, delay: number, reach: number, duration: number): number {
  const u = Math.max(0, Math.min(1, (age - delay) / duration));
  return reach * (1 - Math.pow(1 - u, SHOCK_POW));
}
export const SHOCK_REACH = 1300;

/**
 * Phase-break flash: 3-4 frames of near-white, then a long exponential tail so a strong remnant
 * (~0.35) is still on screen a third of a second later.
 */
const FLASH_HOLD = 0.06;
const FLASH_TAU = 0.27;
const FLASH_END = 1.3;

/** Boss entrance (stage start): title card + light pillar, on the sim clock. */
export const ENTRANCE_DURATION = 2.95;
/** Fade used when the entrance is cut short (the boss commits to an attack, a phase break). */
export const ENTRANCE_DISMISS = 0.24;

/**
 * Arena reaction to the boss's attack commits and to boss hits: the orrery line art flares and
 * swells outward. A fast rise, then a brief exponential ebb: the background answers the beat and
 * sinks back to its quiet baseline while the pattern is still in the air.
 */
const REACT_RISE = 0.035;
const REACT_TAU = 0.34;
const REACT_END = 1.8;

/**
 * Phase-3 arena collapse (cosmetic): seconds after the P3 break at which the crucible gives way
 * (the first breach tears open with a quake, once the floor margins have finished retreating).
 */
export const COLLAPSE_QUAKE_AT = 1.75;
export function reactEnvelope(age: number): number {
  if (age < 0) return 0;
  if (age < REACT_RISE) return age / REACT_RISE;
  return Math.exp(-(age - REACT_RISE) / REACT_TAU);
}
/** Heavy-impact floor flicker: decays fast, stuttering like a struck lamp. */
const IMPACT_TAU = 0.3;
const IMPACT_END = 0.9;

const MAX_POPS = 96;
const MAX_SPARKS = 180;
const MAX_MORPH = 32;
const MAX_PREVIEW = 16;
const MAX_DEBRIS = 64;
const DEBRIS_GRAVITY = 1500;

export class ArenaFX {
  /** Simulation clock (seconds) driving every arena animation. */
  public time = 0;

  // Phase mood ---------------------------------------------------------------
  public phase: ArenaPhase = 1;
  public prevPhase: ArenaPhase = 1;
  /** 0..1 crossfade from prevPhase's mood to phase's mood. */
  public moodBlend = 1;

  // Phase-break spectacle -----------------------------------------------------
  /** 0..1 flash intensity (derived from flashAge every tick). */
  public flash = 0;
  public flashAge = -1;
  public chroma = 0;
  public phasePulse = 0;
  public bossPulse = 0;
  public shockAge = -1;
  public shockX = 500;
  public shockY = 500;
  public titleAge = -1;
  public titlePhase = 2;
  public titleName = "";

  // Projectile wipe pops (each wiped bullet pops when the ring reaches it) ---------
  public readonly popX = new Float32Array(MAX_POPS);
  public readonly popY = new Float32Array(MAX_POPS);
  public readonly popDelay = new Float32Array(MAX_POPS);
  public popCount = 0;
  public popAge = -1;

  // Stone debris knocked loose by the phase break (boss burst + vault fall) ----------
  public readonly debrisX = new Float32Array(MAX_DEBRIS);
  public readonly debrisY = new Float32Array(MAX_DEBRIS);
  public readonly debrisVX = new Float32Array(MAX_DEBRIS);
  public readonly debrisVY = new Float32Array(MAX_DEBRIS);
  public readonly debrisRot = new Float32Array(MAX_DEBRIS);
  public readonly debrisSpin = new Float32Array(MAX_DEBRIS);
  public readonly debrisSize = new Float32Array(MAX_DEBRIS);
  public readonly debrisLife = new Float32Array(MAX_DEBRIS);
  public readonly debrisMax = new Float32Array(MAX_DEBRIS);
  /** Per-chunk shape seed (0..1): picks the silhouette of the shard. */
  public readonly debrisShape = new Float32Array(MAX_DEBRIS);
  public debrisAlive = 0;
  private debrisCursor = 0;
  /** Dust puffs where vault stone broke away (x, y, age). */
  public readonly dustX = new Float32Array(8);
  public readonly dustAge = new Float32Array(8);
  public dustCount = 0;

  // Boss entrance (stage start) ------------------------------------------------------
  /** Seconds since the stage loaded (-1 = no entrance running). */
  public entranceAge = -1;
  /** entranceAge at which the entrance was cut short (-1 = running its natural course). */
  public entranceCutAt = -1;
  public entranceName = "";
  public entranceEpithet = "";

  // Grinding sparks --------------------------------------------------------------
  public readonly sparkX = new Float32Array(MAX_SPARKS);
  public readonly sparkY = new Float32Array(MAX_SPARKS);
  public readonly sparkVX = new Float32Array(MAX_SPARKS);
  public readonly sparkVY = new Float32Array(MAX_SPARKS);
  public readonly sparkLife = new Float32Array(MAX_SPARKS);
  public readonly sparkMax = new Float32Array(MAX_SPARKS);
  private sparkCursor = 0;

  // Arena morph -------------------------------------------------------------------
  public morphing = false;
  /** Linear 0..1 morph progress. */
  public morphLinear = 0;
  /** Heat of moving masses: peaks mid-morph. */
  public morphHeat = 0;
  /** Per-solid-index flag: this mass is moving during the current morph. */
  public readonly moving = new Uint8Array(MAX_MORPH);
  /** The outer frame (walls/floor slabs) or the pit is moving: the cached map cannot be used. */
  public frameMoving = false;
  /** Ghost footholds (x, y, w, h) shown while the stone moves into them. */
  public readonly previewRects = new Float32Array(MAX_PREVIEW * 4);
  public previewCount = 0;
  private readonly prevRect = new Float32Array(MAX_MORPH * 4);
  private morphCount = 0;

  // Combat reaction (boss commits / boss hits / heavy impacts) -------------------------
  /** Two pulse slots: a re-trigger moves the live pulse to the second slot so the art never dips. */
  public reactAge = -1;
  public reactPeak = 0;
  public reactAgeB = -1;
  public reactPeakB = 0;
  /** Seconds since the last heavy impact (-1 = none) and its strength. */
  public impactAge = -1;
  public impactPeak = 0;

  // Phase-3 collapse (cosmetic) ------------------------------------------------------
  /** Seconds since the phase-3 break (-1 = the crucible is intact). Drives ArenaCollapse. */
  public collapseAge = -1;
  private collapseQuake = false;

  // Combo readout timing (sim clock) ------------------------------------------------
  public combo = 0;
  public comboPopAt = -10;
  public comboFadeFrom = 0;
  public comboFadeAt = -10;

  private rng = 0x2f6b1d;

  private rand(): number {
    this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0;
    return this.rng / 4294967296;
  }

  public reset(): void {
    this.phase = 1;
    this.prevPhase = 1;
    this.moodBlend = 1;
    this.flash = 0;
    this.flashAge = -1;
    this.chroma = 0;
    this.phasePulse = 0;
    this.bossPulse = 0;
    this.shockAge = -1;
    this.titleAge = -1;
    this.popCount = 0;
    this.popAge = -1;
    this.sparkLife.fill(0);
    this.debrisLife.fill(0);
    this.debrisAlive = 0;
    this.dustCount = 0;
    this.entranceAge = -1;
    this.entranceCutAt = -1;
    this.morphing = false;
    this.frameMoving = false;
    this.morphHeat = 0;
    this.morphLinear = 0;
    this.moving.fill(0);
    this.previewCount = 0;
    this.combo = 0;
    this.comboPopAt = -10;
    this.comboFadeAt = -10;
    this.comboFadeFrom = 0;
    this.reactAge = -1;
    this.reactPeak = 0;
    this.reactAgeB = -1;
    this.reactPeakB = 0;
    this.impactAge = -1;
    this.impactPeak = 0;
    this.collapseAge = -1;
    this.collapseQuake = false;
  }

  /** True once, the tick the collapse's first breach tears open (the Engine answers with a quake). */
  public consumeCollapseQuake(): boolean {
    if (!this.collapseQuake) return false;
    this.collapseQuake = false;
    return true;
  }

  /**
   * The boss broke into a new phase: flash, shockwave, echo pulse, title card, mood shift.
   * The mood is a hard cut hidden under the white flash (no per-frame cross-fade of two full
   * backdrops): the field drops a step in value in a single beat.
   */
  public triggerPhaseBreak(phase: number, layoutName: string | null, x: number, y: number): void {
    const p = (phase >= 3 ? 3 : 2) as ArenaPhase;
    this.prevPhase = this.phase;
    this.phase = p;
    this.moodBlend = 1;
    this.flash = 1;
    this.flashAge = 0;
    this.chroma = 1;
    this.phasePulse = 1;
    this.shockAge = 0;
    this.shockX = x;
    this.shockY = y;
    this.titleAge = 0;
    this.titlePhase = p;
    this.titleName = layoutName ?? "";
    this.popCount = 0;
    this.popAge = 0;
    // The phase card owns the screen now: any boss entrance still running is cut under the flash.
    if (this.entranceAge >= 0) this.entranceAge = -1;
    this.spawnBreakDebris(x, y);
    // The finale: the crucible itself starts to give way (cracks, breaches, falling masonry).
    if (p === 3 && this.collapseAge < 0) this.collapseAge = 0;
  }

  /**
   * Stone knocked loose by the break: a burst of shards thrown out of the boss's position and a
   * fall of chunks (with dust) from the vault. Fixed pool, deterministic from the fx RNG.
   */
  private spawnBreakDebris(x: number, y: number): void {
    for (let k = 0; k < 16; k++) {
      // Burst: biased upward so shards arc over the room instead of skidding along the floor.
      const ang = -Math.PI / 2 + (this.rand() - 0.5) * Math.PI * 1.7;
      const speed = 380 + this.rand() * 520;
      const r = 26 + this.rand() * 30;
      this.spawnDebris(x + Math.cos(ang) * r, y + Math.sin(ang) * r, Math.cos(ang) * speed, Math.sin(ang) * speed - 120, 8 + this.rand() * 9, 1.3 + this.rand() * 0.6);
    }
    this.dustCount = 0;
    for (let k = 0; k < 15; k++) {
      const vx = 60 + this.rand() * 860;
      if (k % 3 === 0 && this.dustCount < this.dustX.length) {
        this.dustX[this.dustCount] = vx;
        this.dustAge[this.dustCount] = -this.rand() * 0.08;
        this.dustCount++;
      }
      this.spawnDebris(vx, 46 + this.rand() * 14, (this.rand() - 0.5) * 90, 80 + this.rand() * 300, 10 + this.rand() * 11, 1.6 + this.rand() * 0.5);
    }
  }

  private spawnDebris(x: number, y: number, vx: number, vy: number, size: number, life: number): void {
    const i = this.debrisCursor;
    this.debrisCursor = (this.debrisCursor + 1) % MAX_DEBRIS;
    this.debrisX[i] = x;
    this.debrisY[i] = y;
    this.debrisVX[i] = vx;
    this.debrisVY[i] = vy;
    this.debrisRot[i] = this.rand() * Math.PI * 2;
    this.debrisSpin[i] = (this.rand() - 0.5) * 16;
    this.debrisSize[i] = size;
    this.debrisLife[i] = life;
    this.debrisMax[i] = life;
    this.debrisShape[i] = this.rand();
  }

  /** Register a projectile erased by the phase-break wipe; it pops as the ring sweeps over it. */
  public addWipePop(x: number, y: number): void {
    if (this.popCount >= MAX_POPS) return;
    const d = Math.hypot(x - this.shockX, y - this.shockY);
    // Invert shockRadius: when does the leading ring reach distance d?
    const u = 1 - Math.pow(Math.max(0, 1 - Math.min(0.999, d / SHOCK_REACH)), 1 / SHOCK_POW);
    const i = this.popCount++;
    this.popX[i] = x;
    this.popY[i] = y;
    // The front freezes each bullet; it cracks for a beat, then bursts (staggered around the ring).
    const stagger = ((i * 7) % 11) / 10;
    this.popDelay[i] = u * SHOCK_DURATION + POP_HANG + stagger * POP_STAGGER;
  }

  // ---------------------------------------------------------------------------
  // Boss entrance
  // ---------------------------------------------------------------------------

  /** Stage start: the boss's title card and light pillar play on the sim clock. */
  public startEntrance(name: string, epithet: string): void {
    this.entranceAge = 0;
    this.entranceCutAt = -1;
    this.entranceName = name;
    this.entranceEpithet = epithet;
  }

  public get entranceRunning(): boolean {
    return this.entranceAge >= 0 && this.entranceCutAt < 0;
  }

  /** Cut the entrance short (quick fade): the fight has started. */
  public dismissEntrance(): void {
    if (this.entranceAge < 0 || this.entranceCutAt >= 0) return;
    this.entranceCutAt = this.entranceAge;
  }

  /** 0..1 global fade of the entrance (handles the natural end and an early cut). */
  public entranceFade(): number {
    if (this.entranceAge < 0) return 0;
    if (this.entranceCutAt < 0) return 1;
    return Math.max(0, 1 - (this.entranceAge - this.entranceCutAt) / ENTRANCE_DISMISS);
  }

  public bossHit(intensity: number): void {
    this.bossPulse = Math.min(1, this.bossPulse + 0.45 + Math.min(0.55, intensity * 0.25));
    this.arenaReact(0.62 + Math.min(0.3, intensity * 0.12));
  }

  /**
   * The arena answers the fight: a boss attack commit (strength ~1) or a boss hit (~0.7) makes the
   * orrery line art flare and swell. The live pulse moves to the second slot, so a rapid re-trigger
   * stacks instead of restarting from dark.
   */
  public arenaReact(strength: number): void {
    const live = this.reactLevel(0);
    this.reactAgeB = this.reactAge;
    this.reactPeakB = this.reactPeak;
    this.reactAge = 0;
    this.reactPeak = Math.min(1, Math.max(strength, live * 0.5 + strength * 0.75));
  }

  /** Pulse level for an orbit that reacts `lag` seconds after the commit (0..1). */
  public reactLevel(lag: number): number {
    const a = this.reactAge >= 0 ? this.reactPeak * reactEnvelope(this.reactAge - lag) : 0;
    const b = this.reactAgeB >= 0 ? this.reactPeakB * reactEnvelope(this.reactAgeB - lag) : 0;
    return a > b ? a : b;
  }

  /** A heavy impact (screen shake of 8px or more): the floor light stutters. */
  public impact(amplitude: number): void {
    if (amplitude < 8) return;
    const s = Math.min(1, 0.6 + (amplitude - 8) * 0.05);
    if (this.impactAge >= 0 && this.impactLevel() > s) return;
    this.impactAge = 0;
    this.impactPeak = s;
  }

  /** Current floor flicker level: an exponential ebb gated by a deterministic 30Hz stutter. */
  public impactLevel(): number {
    if (this.impactAge < 0) return 0;
    const a = this.impactAge;
    const ebb = Math.exp(-a / IMPACT_TAU);
    // lamp stutter: holds full for 2 frames, then drops in and out on a hashed 30Hz cadence
    const k = (a * 30) | 0;
    const h = ((Math.imul(k + 17, 0x9e3779b1) >>> 0) % 1000) / 1000;
    const stutter = a < 0.06 ? 1 : 0.5 + 0.5 * h;
    return this.impactPeak * ebb * stutter;
  }

  // ---------------------------------------------------------------------------
  // Morph tracking
  // ---------------------------------------------------------------------------

  public beginMorph(from: readonly Rectangle[], to: readonly Rectangle[], hazardsChanged = true): void {
    this.morphing = true;
    this.morphLinear = 0;
    this.frameMoving = hazardsChanged || from.length > MAX_MORPH;
    this.morphCount = Math.min(MAX_MORPH, from.length);
    for (let i = 0; i < this.morphCount; i++) {
      const a = from[i];
      const b = to[i];
      const moved = !b || Math.abs(a.x - b.x) > 0.5 || Math.abs(a.y - b.y) > 0.5 || Math.abs(a.width - b.width) > 0.5 || Math.abs(a.height - b.height) > 0.5;
      this.moving[i] = moved ? 1 : 0;
      if (moved && (isFrameSolid(a.x, a.y, a.width, a.height) || (b && isFrameSolid(b.x, b.y, b.width, b.height)))) this.frameMoving = true;
      this.prevRect[i * 4] = a.x;
      this.prevRect[i * 4 + 1] = a.y;
      this.prevRect[i * 4 + 2] = a.width;
      this.prevRect[i * 4 + 3] = a.height;
    }
    for (let i = this.morphCount; i < MAX_MORPH; i++) this.moving[i] = 0;
  }

  /** Called every morph tick with the live interpolated solids: emits sparks where stone grinds. */
  public updateMorph(linear: number, solids: readonly Rectangle[]): void {
    this.morphLinear = linear;
    this.morphHeat = Math.sin(Math.PI * Math.min(1, linear));
    const n = Math.min(this.morphCount, solids.length);
    for (let i = 0; i < n; i++) {
      if (!this.moving[i]) continue;
      const r = solids[i];
      const o = i * 4;
      const dx = r.x - this.prevRect[o];
      const dy = r.y - this.prevRect[o + 1];
      const dw = r.width - this.prevRect[o + 2];
      const dh = r.height - this.prevRect[o + 3];
      this.prevRect[o] = r.x;
      this.prevRect[o + 1] = r.y;
      this.prevRect[o + 2] = r.width;
      this.prevRect[o + 3] = r.height;
      const speed = Math.abs(dx) + Math.abs(dy) + Math.abs(dw) * 0.5 + Math.abs(dh) * 0.5;
      if (r.width < 2 || r.height < 2 || speed < 0.15) continue;
      const emit = Math.min(4, 1 + Math.floor(speed * 0.8));
      for (let k = 0; k < emit; k++) {
        // Sparks shed from the trailing corners and the leading face of the moving mass.
        const corner = this.rand();
        let sx: number;
        let sy: number;
        if (corner < 0.5) {
          sx = dx >= 0 ? r.x : r.x + r.width;
          sy = r.y + (corner < 0.25 ? 0 : r.height);
        } else {
          sx = r.x + this.rand() * r.width;
          sy = dy >= 0 ? r.y + r.height : r.y;
        }
        const dirX = -Math.sign(dx || (this.rand() - 0.5));
        this.spawnSpark(sx, sy, dirX * (80 + this.rand() * 260), -(160 + this.rand() * 320), 0.25 + this.rand() * 0.4);
      }
    }
  }

  /** Ghost footholds for the layout the arena is morphing into (interior pieces only). */
  public setMorphPreview(rects: readonly Rectangle[]): void {
    let n = 0;
    for (const r of rects) {
      if (n >= MAX_PREVIEW) break;
      if (r.width < 2 || r.height < 2) continue;
      this.previewRects[n * 4] = r.x;
      this.previewRects[n * 4 + 1] = r.y;
      this.previewRects[n * 4 + 2] = r.width;
      this.previewRects[n * 4 + 3] = r.height;
      n++;
    }
    this.previewCount = n;
  }

  public endMorph(): void {
    this.previewCount = 0;
    this.frameMoving = false;
    this.morphing = false;
    this.morphHeat = 0;
    this.morphLinear = 1;
    this.moving.fill(0);
  }

  private spawnSpark(x: number, y: number, vx: number, vy: number, life: number): void {
    const i = this.sparkCursor;
    this.sparkCursor = (this.sparkCursor + 1) % MAX_SPARKS;
    this.sparkX[i] = x;
    this.sparkY[i] = y;
    this.sparkVX[i] = vx;
    this.sparkVY[i] = vy;
    this.sparkLife[i] = life;
    this.sparkMax[i] = life;
  }

  // ---------------------------------------------------------------------------
  // Tick
  // ---------------------------------------------------------------------------

  public update(dt: number): void {
    this.time += dt;
    if (this.flashAge >= 0) {
      this.flashAge += dt;
      const fa = this.flashAge;
      this.flash = fa < FLASH_HOLD ? 1 : Math.exp(-(fa - FLASH_HOLD) / FLASH_TAU);
      if (fa > FLASH_END) {
        this.flash = 0;
        this.flashAge = -1;
      }
    } else if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt / 0.42);
    }
    if (this.entranceAge >= 0) {
      this.entranceAge += dt;
      const cut = this.entranceCutAt >= 0 && this.entranceAge - this.entranceCutAt > ENTRANCE_DISMISS;
      if (cut || this.entranceAge > ENTRANCE_DURATION) {
        this.entranceAge = -1;
        this.entranceCutAt = -1;
      }
    }
    if (this.chroma > 0) this.chroma = Math.max(0, this.chroma - dt / 0.95);
    if (this.phasePulse > 0) this.phasePulse = Math.max(0, this.phasePulse - dt / 1.6);
    if (this.bossPulse > 0) this.bossPulse = Math.max(0, this.bossPulse - dt / 0.5);
    if (this.moodBlend < 1) this.moodBlend = Math.min(1, this.moodBlend + dt / 1.3);
    if (this.reactAge >= 0) {
      this.reactAge += dt;
      if (this.reactAge > REACT_END) this.reactAge = -1;
    }
    if (this.reactAgeB >= 0) {
      this.reactAgeB += dt;
      if (this.reactAgeB > REACT_END) this.reactAgeB = -1;
    }
    if (this.impactAge >= 0) {
      this.impactAge += dt;
      if (this.impactAge > IMPACT_END) this.impactAge = -1;
    }
    if (this.collapseAge >= 0) {
      const before = this.collapseAge;
      this.collapseAge += dt;
      if (before < COLLAPSE_QUAKE_AT && this.collapseAge >= COLLAPSE_QUAKE_AT) this.collapseQuake = true;
    }
    if (this.shockAge >= 0) {
      this.shockAge += dt;
      if (this.shockAge > SHOCK_DURATION + 0.4) this.shockAge = -1;
    }
    if (this.titleAge >= 0) {
      this.titleAge += dt;
      if (this.titleAge > TITLE_CARD_DURATION) this.titleAge = -1;
    }
    if (this.popAge >= 0) {
      this.popAge += dt;
      if (this.popAge > SHOCK_DURATION + POP_LIFE) {
        this.popAge = -1;
        this.popCount = 0;
      }
    }
    let alive = 0;
    for (let i = 0; i < MAX_DEBRIS; i++) {
      if (this.debrisLife[i] <= 0) continue;
      this.debrisLife[i] -= dt;
      this.debrisVY[i] += DEBRIS_GRAVITY * dt;
      this.debrisX[i] += this.debrisVX[i] * dt;
      this.debrisY[i] += this.debrisVY[i] * dt;
      this.debrisRot[i] += this.debrisSpin[i] * dt;
      // below the floor line the shard is gone (the renderer clips it at the stone lip anyway)
      if (this.debrisY[i] > 1010) this.debrisLife[i] = 0;
      if (this.debrisLife[i] > 0) alive++;
    }
    this.debrisAlive = alive;
    for (let i = 0; i < this.dustCount; i++) this.dustAge[i] += dt;
    for (let i = 0; i < MAX_SPARKS; i++) {
      if (this.sparkLife[i] <= 0) continue;
      this.sparkLife[i] -= dt;
      this.sparkVY[i] += 1100 * dt;
      this.sparkX[i] += this.sparkVX[i] * dt;
      this.sparkY[i] += this.sparkVY[i] * dt;
    }

    // Combo readout timing follows the simulation, not wall-clock.
    const combo = useGameplayStore.getState().comboCounter;
    if (combo > this.combo) {
      this.comboPopAt = this.time;
    } else if (combo < this.combo && this.combo >= 2) {
      this.comboFadeFrom = this.combo;
      this.comboFadeAt = this.time;
    }
    this.combo = combo;
  }

  public get sparkCapacity(): number {
    return MAX_SPARKS;
  }

  public get debrisCapacity(): number {
    return MAX_DEBRIS;
  }
}
