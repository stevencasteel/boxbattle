import { Particle } from "./Interfaces";
import { TrigLUT } from "./TrigLUT";
import { ColorBank } from "./effects/ColorBank";
import { glowSprite } from "./effects/FxSprites";

/** Alpha quantisation levels used for batching (alpha applied through globalAlpha). */
const LEVELS = 8;
const STEP = 1 / 60;
// Arena interior (40px walls/ceiling, floor top at 920).
const ARENA_L = 40;
const ARENA_T = 40;
const ARENA_R = 960;
const ARENA_B = 922;
/** Near-black outline of contact marks (matches the projectile outline family). */
const CONTACT_OUTLINE = "#0b0306";

/** Reusable sparse bucket table: key -> particle list, cleared without freeing between frames. */
class BucketSet {
  public lists: Particle[][] = [];
  public active: number[] = [];

  public add(key: number, p: Particle): void {
    let list = this.lists[key];
    if (!list) {
      list = [];
      this.lists[key] = list;
    }
    if (list.length === 0) this.active.push(key);
    list.push(p);
  }

  public reset(): void {
    const active = this.active;
    for (let i = 0; i < active.length; i++) this.lists[active[i]].length = 0;
    active.length = 0;
  }
}

function levelOf(pct: number): number {
  const l = (pct * LEVELS) | 0;
  return l < 0 ? 0 : l >= LEVELS ? LEVELS - 1 : l;
}

function alphaOfLevel(level: number): number {
  return (level + 0.75) / LEVELS;
}

/**
 * Batched particle renderer.
 *
 * Particles are grouped per (colour id, alpha level) into persistent buckets, so each group is a
 * single path + fill/stroke with one fillStyle taken from the interned ColorBank. Hot effects
 * (sparks, streaks, rings, flashes, embers) use additive "lighter" compositing; flashes stamp a
 * cached radial sprite instead of building gradients.
 */
export class ParticleRenderer {
  private ctx: CanvasRenderingContext2D;
  private sparks = new BucketSet();
  private embers = new BucketSet();
  private streaks = new BucketSet();
  private shards = new BucketSet();
  private dust = new BucketSet();
  private rings: Particle[] = [];
  /** Non-additive rings (contact rings): dark-outlined so they read even on a white hit-flash. */
  private solidRings: Particle[] = [];
  private flashes: Particle[] = [];
  private stars: Particle[] = [];

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  public renderParticles(particles: readonly Particle[], alpha: number = 0): void {
    const len = particles.length;
    if (len === 0) return;
    const ctx = this.ctx;
    const k = alpha * STEP;

    for (let i = 0; i < len; i++) {
      const p = particles[i];
      const pct = p.life / p.maxLife;
      const level = levelOf(pct);
      switch (p.shape) {
        case "spark": {
          const cid = ColorBank.lerp(p.startColorId, p.endColorId, 1 - pct);
          this.sparks.add(cid * LEVELS + level, p);
          break;
        }
        case "ember": {
          const cid = ColorBank.lerp(p.startColorId, p.endColorId, 1 - pct);
          this.embers.add(cid * LEVELS + level, p);
          break;
        }
        case "line":
        case "streak": {
          const cid = ColorBank.lerp(p.startColorId, p.endColorId, 1 - pct);
          this.streaks.add(cid * LEVELS + level, p);
          break;
        }
        case "shard": {
          const cid = ColorBank.lerp(p.startColorId, p.endColorId, 1 - pct);
          this.shards.add(cid * LEVELS + level, p);
          break;
        }
        case "dust":
          this.dust.add(p.startColorId * LEVELS + level, p);
          break;
        case "ring":
          if (p.additive) this.rings.push(p);
          else this.solidRings.push(p);
          break;
        case "flash":
          this.flashes.push(p);
          break;
        case "star":
          this.stars.push(p);
          break;
      }
    }

    ctx.save();
    // Effects never spill over the arena walls, floor or bezel.
    ctx.beginPath();
    ctx.rect(ARENA_L, ARENA_T, ARENA_R - ARENA_L, ARENA_B - ARENA_T);
    ctx.clip();

    // ---- Normal compositing: dust and solid shards -------------------------------------------
    this.drawDust(ctx, k);
    this.drawShards(ctx, k);

    // ---- Additive: everything hot ------------------------------------------------------------
    ctx.globalCompositeOperation = "lighter";
    this.drawFlashes(ctx, k);
    this.drawStarHalos(ctx);
    this.drawRings(ctx, k, this.rings, false);
    this.drawStreaks(ctx, k);
    this.drawRound(ctx, this.sparks, k, true);
    this.drawRound(ctx, this.embers, k, false);

    // ---- Crisp contact marks on top: dark-outlined, so they read on a dark field AND on a target
    //      that is flashing white (additive white would vanish there) ----------------------------
    ctx.globalCompositeOperation = "source-over";
    this.drawRings(ctx, k, this.solidRings, true);
    this.drawStars(ctx);

    ctx.restore();

    this.sparks.reset();
    this.embers.reset();
    this.streaks.reset();
    this.shards.reset();
    this.dust.reset();
    this.rings.length = 0;
    this.solidRings.length = 0;
    this.flashes.length = 0;
    this.stars.length = 0;
  }

  /** Four-point star path (long arm along `rotation`, side arms, a short stub backward). */
  private starPath(ctx: CanvasRenderingContext2D, p: Particle, k: number): boolean {
    const pct = p.life / p.maxLife;
    const age = 1 - pct;
    // Full size from the first frame (a hit-stop freeze shows the peak), then it pinches shut.
    const grow = age < 0.3 ? 1 : 1 - (age - 0.3) * 1.1;
    const L = p.radius * grow * k;
    if (L < 1) return false;
    const c = TrigLUT.cos(p.rotation);
    const s = TrigLUT.sin(p.rotation);
    const w = 0.13 * L;
    const fwd = L;
    const back = L * 0.42;
    const side = L * 0.7;
    const x = p.x;
    const y = p.y;
    ctx.beginPath();
    ctx.moveTo(x + c * fwd, y + s * fwd);
    ctx.lineTo(x + (c - s) * w, y + (s + c) * w);
    ctx.lineTo(x - s * side, y + c * side);
    ctx.lineTo(x + (-c - s) * w, y + (-s + c) * w);
    ctx.lineTo(x - c * back, y - s * back);
    ctx.lineTo(x + (-c + s) * w, y + (-s - c) * w);
    ctx.lineTo(x + s * side, y - c * side);
    ctx.lineTo(x + (c + s) * w, y + (s - c) * w);
    ctx.closePath();
    return true;
  }

  /** Additive coloured halo under each contact star (in the struck/attacker colour). */
  private drawStarHalos(ctx: CanvasRenderingContext2D) {
    const list = this.stars;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!this.starPath(ctx, p, 1.5)) continue;
      ctx.fillStyle = ColorBank.css(p.endColorId);
      ctx.globalAlpha = Math.min(1, (p.life / p.maxLife) * 1.3) * 0.75;
      ctx.fill();
    }
  }

  /**
   * Contact glints: a crisp four-point white star with a near-black outline (long arm along the strike,
   * two side arms, a short stub back toward the attacker). It pops to full size in the first frames and
   * pinches shut as it dies, so a frozen hit-stop frame shows it at its peak.
   */
  private drawStars(ctx: CanvasRenderingContext2D) {
    const list = this.stars;
    ctx.lineJoin = "miter";
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!this.starPath(ctx, p, 1)) continue;
      const a = Math.min(1, (p.life / p.maxLife) * 1.6);
      ctx.globalAlpha = a;
      ctx.strokeStyle = CONTACT_OUTLINE;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = ColorBank.css(p.startColorId);
      ctx.fill();
    }
    ctx.lineJoin = "round";
  }

  private drawDust(ctx: CanvasRenderingContext2D, k: number) {
    const set = this.dust;
    for (let b = 0; b < set.active.length; b++) {
      const key = set.active[b];
      const list = set.lists[key];
      ctx.fillStyle = ColorBank.css((key / LEVELS) | 0);
      ctx.globalAlpha = 0.35 * alphaOfLevel(key % LEVELS);
      ctx.beginPath();
      for (let j = 0; j < list.length; j++) {
        const p = list[j];
        const x = p.x + p.vx * k;
        const y = p.y + p.vy * k;
        ctx.rect(x - p.size / 2, y - p.size / 2, p.size, p.size * 0.7);
      }
      ctx.fill();
    }
  }

  private drawShards(ctx: CanvasRenderingContext2D, k: number) {
    const set = this.shards;
    for (let b = 0; b < set.active.length; b++) {
      const key = set.active[b];
      const list = set.lists[key];
      ctx.fillStyle = ColorBank.css((key / LEVELS) | 0);
      ctx.globalAlpha = Math.min(1, alphaOfLevel(key % LEVELS) * 1.4);
      ctx.beginPath();
      for (let j = 0; j < list.length; j++) {
        const p = list[j];
        const x = p.x + p.vx * k;
        const y = p.y + p.vy * k;
        const r = p.rotation;
        const s = p.size;
        ctx.moveTo(x + TrigLUT.cos(r) * s, y + TrigLUT.sin(r) * s);
        ctx.lineTo(x + TrigLUT.cos(r + 2.35) * s * 0.62, y + TrigLUT.sin(r + 2.35) * s * 0.62);
        ctx.lineTo(x + TrigLUT.cos(r + 3.9) * s * 0.8, y + TrigLUT.sin(r + 3.9) * s * 0.8);
        ctx.closePath();
      }
      ctx.fill();
    }
  }

  private drawFlashes(ctx: CanvasRenderingContext2D, k: number) {
    const list = this.flashes;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const pct = p.life / p.maxLife;
      const sprite = glowSprite(p.startColorId, true);
      if (!sprite) continue;
      const r = p.radius * (0.6 + 0.4 * (1 - pct));
      const x = p.x + p.vx * k;
      const y = p.y + p.vy * k;
      ctx.globalAlpha = Math.min(1, pct * 1.15);
      ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    }
  }

  private drawRings(ctx: CanvasRenderingContext2D, k: number, list: readonly Particle[], outlined: boolean) {
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const pct = p.life / p.maxLife;
      const t = 1 - pct;
      const ease = 1 - (1 - t) * (1 - t) * (1 - t);
      // Ring particles keep their start radius in `rotation` and final radius in `radius`.
      const start = p.rotation > 0 ? p.rotation : 8;
      const end = p.radius > 0 ? p.radius : 52;
      const radius = start + (end - start) * ease;
      const x = p.x + p.vx * k;
      const y = p.y + p.vy * k;
      const cid = ColorBank.lerp(p.startColorId, p.endColorId, t);
      const width = Math.max(1, (p.size > 0 ? p.size : 3) * (0.35 + 0.65 * pct));

      ctx.globalAlpha = Math.min(1, pct * 1.1);
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      if (outlined) {
        // Near-black under-stroke, then the hot ring: readable on any background.
        ctx.strokeStyle = CONTACT_OUTLINE;
        ctx.lineWidth = width * 1.4 + 2.6;
        ctx.stroke();
        ctx.strokeStyle = ColorBank.css(cid);
        ctx.lineWidth = width * 1.4;
        ctx.stroke();
        continue;
      }
      // Only big shockwaves get the wide coloured halo; small blasts are a single crisp stroke.
      if (end > 100) {
        ctx.strokeStyle = ColorBank.css(p.endColorId);
        ctx.lineWidth = width * 2.4;
        ctx.stroke();
      }
      ctx.strokeStyle = ColorBank.css(cid);
      ctx.lineWidth = end > 100 ? width : width * 1.4;
      ctx.stroke();
    }
  }

  private drawStreaks(ctx: CanvasRenderingContext2D, k: number) {
    const set = this.streaks;
    ctx.lineCap = "round";
    for (let pass = 0; pass < 2; pass++) {
      for (let b = 0; b < set.active.length; b++) {
        const key = set.active[b];
        const list = set.lists[key];
        const level = key % LEVELS;
        const cid = (key / LEVELS) | 0;
        // Pass 0: wide coloured glow. Pass 1: thin hot core.
        ctx.strokeStyle = ColorBank.css(cid);
        ctx.globalAlpha = pass === 0 ? alphaOfLevel(level) * 0.55 : alphaOfLevel(level);
        ctx.lineWidth = pass === 0 ? 5.5 : 2.2;
        ctx.beginPath();
        for (let j = 0; j < list.length; j++) {
          const p = list[j];
          const pct = p.life / p.maxLife;
          const x = p.x + p.vx * k;
          const y = p.y + p.vy * k;
          const speed = TrigLUT.fastSqrt(p.vx * p.vx + p.vy * p.vy);
          const baseLen = p.radius > 0 ? p.radius : p.size * 9;
          const len = baseLen * (0.35 + 0.65 * pct);
          let ux: number;
          let uy: number;
          let lead: number;
          if (speed > 1) {
            ux = p.vx / speed;
            uy = p.vy / speed;
            lead = 0.22;
          } else {
            ux = TrigLUT.cos(p.rotation);
            uy = TrigLUT.sin(p.rotation);
            lead = 0.5;
          }
          ctx.moveTo(x - ux * len * (1 - lead), y - uy * len * (1 - lead));
          ctx.lineTo(x + ux * len * lead, y + uy * len * lead);
        }
        ctx.stroke();
      }
    }
  }

  private drawRound(ctx: CanvasRenderingContext2D, set: BucketSet, k: number, circles: boolean) {
    for (let b = 0; b < set.active.length; b++) {
      const key = set.active[b];
      const list = set.lists[key];
      ctx.fillStyle = ColorBank.css((key / LEVELS) | 0);
      ctx.globalAlpha = alphaOfLevel(key % LEVELS);
      ctx.beginPath();
      for (let j = 0; j < list.length; j++) {
        const p = list[j];
        const pct = p.life / p.maxLife;
        const x = p.x + p.vx * k;
        const y = p.y + p.vy * k;
        const s = p.size * (0.45 + 0.55 * pct);
        if (circles) {
          ctx.moveTo(x + s, y);
          ctx.arc(x, y, s, 0, Math.PI * 2);
        } else {
          // Embers are slim diamonds: only the player is a perfect square.
          ctx.moveTo(x, y - s);
          ctx.lineTo(x + s * 0.55, y);
          ctx.lineTo(x, y + s);
          ctx.lineTo(x - s * 0.55, y);
          ctx.closePath();
        }
      }
      ctx.fill();
    }
  }
}
