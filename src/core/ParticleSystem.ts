import { Particle, IEventBus } from "./Interfaces";
import { TrigLUT } from "./TrigLUT";

const MAX_PARTICLES = 600;

type ParticleShape = Particle["shape"];

interface PooledParticle extends Particle {
  active: boolean;
  turbulence: number;
  drag: number;
  startColor: string;
  endColor: string;
}

/**
 * Synchronous, zero-allocation particle simulation.
 *
 * The previous implementation transferred its ArrayBuffer to a Web Worker every
 * tick. Transfer detaches the buffer on the main thread, so every spawn issued
 * during the same fixed step (and every render that followed it) saw an empty
 * view and was silently dropped. A few hundred particles cost well under a
 * tenth of a millisecond to integrate inline, so the worker bought nothing.
 */
export class ParticleSystem {
  private pool: PooledParticle[];
  private liveList: PooledParticle[] = [];
  private cursor = 0;
  private unsubs: (() => void)[] = [];
  private events: IEventBus;

  constructor(events: IEventBus) {
    this.events = events;
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      color: "",
      size: 0,
      life: 0,
      maxLife: 1,
      shape: "spark" as ParticleShape,
      drag: 1,
      turbulence: 0,
      startColor: "",
      endColor: "",
    }));
    this.setupListeners();
  }

  private setupListeners() {
    this.unsubs.push(
      this.events.subscribe("SPAWN_SPARKS", ({ x, y, angle, color, radial, count, turbulence, shape }) => {
        const sparkCount = count || 12;
        const pColor = color || "hsl(142, 71%, 58%)";

        // Sparks burn hot then cool into their chromatic role. Violet (resolve/healing) previously
        // matched the red branch and rendered as boss-lethal red.
        let sCol = pColor;
        let eCol = pColor;
        const hueMatch = /hsl\(\s*(\d+)/.exec(pColor);
        const hue = hueMatch ? parseInt(hueMatch[1], 10) : -1;
        if (hue >= 340 || (hue >= 0 && hue <= 10) || pColor.includes("red")) {
          sCol = "hsl(45, 100%, 75%)";
          eCol = "hsl(350, 80%, 40%)";
        } else if ((hue >= 120 && hue <= 150) || pColor.includes("green")) {
          sCol = "hsl(120, 100%, 80%)";
          eCol = "hsl(142, 100%, 30%)";
        } else if (hue >= 270 && hue <= 300) {
          sCol = "hsl(292, 100%, 85%)";
          eCol = "hsl(276, 75%, 36%)";
        }

        for (let i = 0; i < sparkCount; i++) {
          const pAngle = radial
            ? (i / sparkCount) * Math.PI * 2 + (TrigLUT.random() * 0.4 - 0.2)
            : angle + (TrigLUT.random() * 0.9 - 0.45);
          const pSpeed = radial ? 100 + TrigLUT.random() * 300 : 160 + TrigLUT.random() * 280;

          const vx = TrigLUT.cos(pAngle) * pSpeed;
          const vy = TrigLUT.sin(pAngle) * pSpeed;
          const size = 2.5 + TrigLUT.random() * 3.5;
          const life = 0.18 + TrigLUT.random() * 0.12;

          this.spawn(x, y, vx, vy, size, life, shape || "spark", 0.94, sCol, eCol, turbulence || 0);
        }
      })
    );

    this.unsubs.push(
      this.events.subscribe("SPAWN_DUST", ({ x, y, direction }) => {
        const count = 14;
        const isVertical = direction === "vertical";
        for (let i = 0; i < count; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const pSpeedX = isVertical ? -dir * (4 + TrigLUT.random() * 10) : dir * (125 + TrigLUT.random() * 160);
          const pSpeedY = isVertical ? dir * (125 + TrigLUT.random() * 160) : -4 - TrigLUT.random() * 10;
          const size = 3.5 + TrigLUT.random() * 3.5;
          const life = 0.35;

          this.spawn(x, y, pSpeedX, pSpeedY, size, life, "dust", 0.88, "rgba(255, 255, 255, 0.35)", "rgba(255, 255, 255, 0.35)", 0);
        }
      })
    );

    this.unsubs.push(
      this.events.subscribe("SPAWN_BLAST", ({ x, y, color }) => {
        this.spawn(x, y, 0, 0, 8, 0.2, "ring", 1.0, color, color, 0);
      })
    );
  }

  private spawn(
    x: number, y: number, vx: number, vy: number,
    size: number, life: number, shape: ParticleShape,
    drag: number, startColor: string, endColor: string, turbulence: number
  ) {
    // Ring-buffer search: O(1) amortised, and when saturated the oldest slot is recycled
    // instead of dropping the newest (and usually most important) effect.
    let slot: PooledParticle | null = null;
    for (let n = 0; n < MAX_PARTICLES; n++) {
      const candidate = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      if (!candidate.active) {
        slot = candidate;
        break;
      }
    }
    if (!slot) {
      slot = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
    }

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.life = life;
    slot.maxLife = life;
    slot.size = size;
    slot.shape = shape;
    slot.drag = drag;
    slot.turbulence = turbulence;
    slot.color = startColor;
    slot.startColor = startColor;
    slot.endColor = endColor;
  }

  public update(dt: number) {
    // Drag constants were tuned per 60 Hz step; scale them so the result is frame-rate independent.
    const dragExponent = dt * 60;
    const pool = this.pool;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = pool[i];
      if (!p.active) continue;

      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }

      if (p.drag !== 1.0) {
        const d = dragExponent === 1 ? p.drag : Math.pow(p.drag, dragExponent);
        p.vx *= d;
        p.vy *= d;
      }

      if (p.turbulence > 0) {
        p.x += Math.sin(p.life * 22.0 + p.x * 0.02) * p.turbulence * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  /** Returns a reused array of live particles. Do not retain it across frames. */
  public getParticles(): readonly Particle[] {
    const list = this.liveList;
    list.length = 0;
    const pool = this.pool;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (pool[i].active) list.push(pool[i]);
    }
    return list;
  }

  public clear() {
    for (const p of this.pool) p.active = false;
  }

  public cleanup() {
    this.unsubs.forEach((unsub) => unsub());
    this.unsubs = [];
    this.clear();
  }
}
