import { Particle, ParticleShape, IEventBus, FxKind } from "./Interfaces";
import { TrigLUT } from "./TrigLUT";
import { ColorBank } from "./effects/ColorBank";
import { glowSprite } from "./effects/FxSprites";

/** Hard cap on live particles; when saturated the oldest slot is recycled. */
const MAX_PARTICLES = 720;

interface PooledParticle extends Particle {
  active: boolean;
  turbulence: number;
}

const WHITE = "hsl(0, 0%, 100%)";
const HOT_RED_START = "hsl(350, 100%, 92%)";
const HOT_RED_END = "hsl(350, 85%, 44%)";
const HOT_GREEN_START = "hsl(120, 100%, 88%)";
const HOT_GREEN_END = "hsl(142, 90%, 34%)";
const HOT_VIOLET_START = "hsl(292, 100%, 88%)";
const HOT_VIOLET_END = "hsl(276, 75%, 36%)";

/** Hot start / cool end colour for a spark of the given role colour (cached per input string). */
const rampCache = new Map<string, [string, string]>();
function rampFor(color: string): [string, string] {
  const hit = rampCache.get(color);
  if (hit) return hit;
  const hue = ColorBank.hueOf(color);
  let ramp: [string, string];
  if (hue >= 335 || (hue >= 0 && hue <= 12) || color.includes("red")) ramp = [HOT_RED_START, HOT_RED_END];
  else if ((hue >= 100 && hue <= 160) || color.includes("green")) ramp = [HOT_GREEN_START, HOT_GREEN_END];
  else if (hue >= 262 && hue <= 305) ramp = [HOT_VIOLET_START, HOT_VIOLET_END];
  else ramp = [color, color];
  rampCache.set(color, ramp);
  return ramp;
}

/**
 * Synchronous, zero-allocation particle simulation.
 *
 * All particles live in a fixed pool. Spawning interns colours into the ColorBank once so the
 * renderer can bucket by integer id without building strings per frame. Composite presets
 * (SPAWN_FX) build impact starbursts, explosion bursts, embers and debris.
 */
export class ParticleSystem {
  private pool: PooledParticle[];
  private liveList: PooledParticle[] = [];
  private cursor = 0;
  private unsubs: (() => void)[] = [];
  private events: IEventBus;

  constructor(events: IEventBus) {
    this.events = events;
    const white = ColorBank.id(WHITE);
    this.pool = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      color: WHITE,
      size: 0,
      life: 0,
      maxLife: 1,
      shape: "spark" as ParticleShape,
      drag: 1,
      turbulence: 0,
      startColor: WHITE,
      endColor: WHITE,
      startColorId: white,
      endColorId: white,
      gravity: 0,
      rotation: 0,
      spin: 0,
      radius: 0,
      additive: true,
    }));
    this.setupListeners();
    ParticleSystem.prewarm();
  }

  private static warmed = false;
  /**
   * Interns the role colours, their lerp ramps (8 steps each, as the renderer buckets them) and the
   * flash glow sprites up front, so the first hit, wall fizzle or death burst never builds canvases or
   * colour strings mid-frame.
   */
  private static prewarm() {
    if (ParticleSystem.warmed) return;
    ParticleSystem.warmed = true;
    const roles = [
      "hsl(142, 100%, 66%)", // player hit glint
      "hsl(142, 71%, 58%)",
      "hsl(142, 100%, 70%)",
      "hsl(352, 92%, 58%)", // lethal / boss
      "hsl(352, 92%, 60%)",
      "hsl(352, 95%, 60%)",
      "hsl(350, 80%, 60%)",
      "hsl(190, 95%, 62%)", // minion
      "hsl(286, 85%, 62%)", // heal / pogo
      HOT_RED_START, HOT_RED_END, HOT_GREEN_START, HOT_GREEN_END, HOT_VIOLET_START, HOT_VIOLET_END,
    ];
    const white = ColorBank.id(WHITE);
    for (const c of roles) {
      const id = ColorBank.id(c);
      for (let step = 1; step < 8; step++) ColorBank.lerp(white, id, step / 8);
      // Debris edges cool in 4 steps (ParticleRenderer.drawShards).
      for (let step = 1; step < 4; step++) ColorBank.lerp(white, id, step / 4, 4);
      glowSprite(id, true);
      glowSprite(id, false);
    }
    glowSprite(white, true);
    const [rs, re] = rampFor("hsl(352, 92%, 58%)");
    const [gs, ge] = rampFor("hsl(142, 71%, 58%)");
    for (let step = 1; step < 8; step++) {
      ColorBank.lerp(ColorBank.id(rs), ColorBank.id(re), step / 8);
      ColorBank.lerp(ColorBank.id(gs), ColorBank.id(ge), step / 8);
    }
    for (let step = 1; step < 4; step++) {
      ColorBank.lerp(ColorBank.id(rs), ColorBank.id(re), step / 4, 4);
      ColorBank.lerp(ColorBank.id(gs), ColorBank.id(ge), step / 4, 4);
    }
  }

  private setupListeners() {
    this.unsubs.push(
      this.events.subscribe("SPAWN_SPARKS", ({ x, y, angle, color, radial, count, turbulence, shape }) => {
        const sparkCount = Math.min(64, count || 12);
        const pColor = color || "hsl(142, 71%, 58%)";
        const [sCol, eCol] = rampFor(pColor);
        const pShape: ParticleShape = shape || "spark";

        for (let i = 0; i < sparkCount; i++) {
          const pAngle = radial
            ? (i / sparkCount) * Math.PI * 2 + (TrigLUT.random() * 0.4 - 0.2)
            : angle + (TrigLUT.random() * 0.9 - 0.45);
          const pSpeed = radial ? 100 + TrigLUT.random() * 300 : 160 + TrigLUT.random() * 280;
          const vx = TrigLUT.cos(pAngle) * pSpeed;
          const vy = TrigLUT.sin(pAngle) * pSpeed;
          const size = 2.5 + TrigLUT.random() * 3.5;
          const life = 0.18 + TrigLUT.random() * 0.12;
          const p = this.spawn(x, y, vx, vy, size, life, pShape, 0.94, sCol, eCol, turbulence || 0);
          if (pShape === "line") {
            p.radius = size * 9;
          }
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
          const p = this.spawn(x, y, pSpeedX, pSpeedY, size, 0.35, "dust", 0.88, "rgba(220, 226, 235, 0.35)", "rgba(220, 226, 235, 0.35)", 0);
          p.additive = false;
        }
      })
    );

    this.unsubs.push(
      this.events.subscribe("SPAWN_BLAST", ({ x, y, color }) => {
        const ring = this.spawn(x, y, 0, 0, 4, 0.28, "ring", 1.0, WHITE, color, 0);
        ring.radius = 64;
        const glow = this.spawn(x, y, 0, 0, 0, 0.14, "flash", 1.0, color, color, 0);
        glow.radius = 30;
      })
    );

    this.unsubs.push(
      this.events.subscribe("SPAWN_FX", ({ kind, x, y, angle, color, scale }) => {
        this.spawnFx(kind, x, y, angle, color, scale || 1);
      })
    );
  }

  private spawnFx(kind: FxKind, x: number, y: number, angle: number, color: string, s: number) {
    switch (kind) {
      case "impact":
        this.fxImpact(x, y, angle, color, s);
        break;
      case "burst":
        this.fxBurst(x, y, color, s);
        break;
      case "pop":
        this.fxPop(x, y, color, s);
        break;
      case "embers":
        this.fxEmbers(x, y, color, s, 22);
        break;
      case "debris":
        this.fxDebris(x, y, angle, color, s, 18);
        break;
      case "shockwave":
        this.fxShockwave(x, y, color, s);
        break;
      case "fizzle":
        this.fxFizzle(x, y, angle, color);
        break;
      case "commit":
        this.fxCommit(x, y, color, s);
        break;
      case "wallhit":
        this.fxWallHit(x, y, angle, color, s);
        break;
    }
  }

  /**
   * Attack commit punch at the boss core:
   *   - a white-hot core flash that is at full strength for ~2 frames and gone within ~6;
   *   - a red-hot afterglow under it that lingers ~0.5s (the core visibly "fired");
   *   - a fast white -> red ring burst and a slower, wider second ring right behind it;
   *   - eight short white -> red streaks thrown out radially.
   */
  private fxCommit(x: number, y: number, color: string, s: number) {
    const k = Math.min(1.6, Math.max(0.4, s));
    const core = this.spawn(x, y, 0, 0, 0, 0.1, "flash", 1, WHITE, WHITE, 0);
    core.radius = 70 * k;
    const after = this.spawn(x, y, 0, 0, 0, 0.55, "flash", 1, color, color, 0);
    after.radius = 96 * k;

    // Ring particles keep their start radius in `rotation` and final radius in `radius`.
    const r1 = this.spawn(x, y, 0, 0, 9 * k, 0.34, "ring", 1, WHITE, color, 0);
    r1.rotation = 30 * k;
    r1.radius = 170 * k;
    const r2 = this.spawn(x, y, 0, 0, 5 * k, 0.6, "ring", 1, WHITE, color, 0);
    r2.rotation = 22 * k;
    r2.radius = 250 * k;

    const streaks = 8;
    for (let i = 0; i < streaks; i++) {
      const a = (i / streaks) * Math.PI * 2 + 0.2 + (TrigLUT.random() - 0.5) * 0.25;
      const speed = (520 + TrigLUT.random() * 260) * k;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      const p = this.spawn(x + cx * 34 * k, y + sy * 34 * k, cx * speed, sy * speed, 2.4, 0.2 + TrigLUT.random() * 0.08, "streak", 0.88, WHITE, color, 0);
      p.radius = 30 * k;
    }
  }

  /**
   * A hostile shot dying on cover: a hot contact flash and a small spark burst thrown back off the
   * wall (white -> lethal red), a couple of them dropping as embers. Bounded: 8 particles per shot.
   */
  private fxWallHit(x: number, y: number, angle: number, color: string, s: number) {
    const k = Math.min(1.2, Math.max(0.5, s));
    const flash = this.spawn(x, y, 0, 0, 0, 0.12, "flash", 1, WHITE, color, 0);
    flash.radius = 30 * k;
    for (let i = 0; i < 5; i++) {
      const a = angle + (TrigLUT.random() * 2 - 1) * 1.05;
      const speed = (320 + TrigLUT.random() * 280) * k;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      const p = this.spawn(x + cx * 3, y + sy * 3, cx * speed, sy * speed, 2.2, 0.13 + TrigLUT.random() * 0.08, "streak", 0.86, WHITE, color, 0);
      p.radius = (16 + TrigLUT.random() * 14) * k;
    }
    for (let i = 0; i < 2; i++) {
      const a = angle + (TrigLUT.random() * 2 - 1) * 0.9;
      const speed = 160 + TrigLUT.random() * 180;
      const p = this.spawn(x, y, TrigLUT.cos(a) * speed, TrigLUT.sin(a) * speed - 60, 1.8 + TrigLUT.random() * 1.2, 0.26 + TrigLUT.random() * 0.14, "spark", 0.95, WHITE, color, 0);
      p.gravity = 900;
    }
  }

  /**
   * Melee / contact hit, anchored at the exact contact point on the target. Reads in a single frozen
   * hit-stop frame and never covers the attacker:
   *   - a crisp white four-point star glint on the contact (long arms forward and across the strike,
   *     a short stub back toward the attacker), with a hot core in the struck colour;
   *   - one small, fast dark-outlined white ring (13 -> <= 32px) centred a few px INTO the target;
   *   - streaks that only fly along the strike (away from the attacker), born past the contact;
   *   - a few chips in the struck colour.
   */
  private fxImpact(x: number, y: number, angle: number, color: string, s: number) {
    const k = Math.min(1.3, Math.max(0.5, s));
    const ca = TrigLUT.cos(angle);
    const sa = TrigLUT.sin(angle);
    // Anchor nudged into the struck body: the glint sits on the contact, never on the attacker.
    const ax = x + ca * 4;
    const ay = y + sa * 4;

    const star = this.spawn(ax, ay, 0, 0, 0, 0.14, "star", 1, WHITE, color, 0);
    star.radius = 30 * k;
    star.rotation = angle;

    const core = this.spawn(ax, ay, 0, 0, 0, 0.06, "flash", 1, WHITE, WHITE, 0);
    core.radius = Math.min(18, 12 * k);

    // Small ring: start radius in `rotation`, end radius in `radius` (see ParticleRenderer.drawRings).
    const ring = this.spawn(ax + ca * 6, ay + sa * 6, 0, 0, 2.4, 0.16, "ring", 1, WHITE, color, 0);
    ring.rotation = 13;
    ring.radius = Math.min(32, 26 * k);
    ring.additive = false;

    const streaks = 8;
    for (let i = 0; i < streaks; i++) {
      const a = angle + (TrigLUT.random() * 2 - 1) * 0.6;
      const speed = (560 + TrigLUT.random() * 380) * k;
      const len = (20 + TrigLUT.random() * 22) * k;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      // Born just past the contact point so even a hit-stop freeze frame shows them leaving it.
      const off = 12 + len * 0.6;
      const p = this.spawn(ax + cx * off, ay + sy * off, cx * speed, sy * speed, 2.2 + TrigLUT.random() * 1.2, 0.09 + TrigLUT.random() * 0.07, "streak", 0.86, WHITE, color, 0);
      p.radius = len;
    }

    // Chips in the struck colour, thrown forward.
    for (let i = 0; i < 4; i++) {
      const a = angle + (TrigLUT.random() * 2 - 1) * 0.9;
      const speed = 220 + TrigLUT.random() * 220;
      const p = this.spawn(ax + ca * 8, ay + sa * 8, TrigLUT.cos(a) * speed, TrigLUT.sin(a) * speed - 80, 2 + TrigLUT.random() * 1.6, 0.24 + TrigLUT.random() * 0.14, "ember", 0.95, WHITE, color, 0);
      p.gravity = 900;
    }
  }

  /** A hostile shot dying on a wall or timing out: tiny flash and three short streaks bouncing back. */
  private fxFizzle(x: number, y: number, angle: number, color: string) {
    const flash = this.spawn(x, y, 0, 0, 0, 0.07, "flash", 1, color, color, 0);
    flash.radius = 13;
    for (let i = 0; i < 3; i++) {
      const a = angle + (TrigLUT.random() * 2 - 1) * 0.8;
      const speed = 240 + TrigLUT.random() * 200;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      const p = this.spawn(x + cx * 4, y + sy * 4, cx * speed, sy * speed, 1.8, 0.08 + TrigLUT.random() * 0.05, "streak", 0.85, WHITE, color, 0);
      p.radius = 10 + TrigLUT.random() * 8;
    }
  }

  /** Explosion: double flash, two rings, radial streaks and embers. */
  private fxBurst(x: number, y: number, color: string, s: number) {
    const core = this.spawn(x, y, 0, 0, 0, 0.16, "flash", 1, WHITE, WHITE, 0);
    core.radius = 64 * s;
    const bloom = this.spawn(x, y, 0, 0, 0, 0.3, "flash", 1, color, color, 0);
    bloom.radius = 104 * s;

    const r1 = this.spawn(x, y, 0, 0, 9 * s, 0.5, "ring", 1, WHITE, color, 0);
    r1.radius = 230 * s;
    r1.rotation = 18 * s;

    const streaks = 22;
    for (let i = 0; i < streaks; i++) {
      const a = (i / streaks) * Math.PI * 2 + (TrigLUT.random() - 0.5) * 0.3;
      const speed = (420 + TrigLUT.random() * 700) * s;
      const off = (10 + TrigLUT.random() * 20) * s;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      const p = this.spawn(x + cx * off, y + sy * off, cx * speed, sy * speed, 2.2 + TrigLUT.random() * 2.2, 0.26 + TrigLUT.random() * 0.22, "streak", 0.9, WHITE, color, 0);
      p.radius = (30 + TrigLUT.random() * 44) * s;
    }
    this.fxEmbers(x, y, color, s, 16);
  }

  /** Minion chain-pop on boss defeat: tight white shell, ring, streaks and shards in the minion colour. */
  private fxPop(x: number, y: number, color: string, s: number) {
    const core = this.spawn(x, y, 0, 0, 0, 0.14, "flash", 1, WHITE, WHITE, 0);
    core.radius = 44 * s;
    const bloom = this.spawn(x, y, 0, 0, 0, 0.26, "flash", 1, color, color, 0);
    bloom.radius = 70 * s;
    // Tight, fast ring: a big slow bubble read as a new entity.
    const ring = this.spawn(x, y, 0, 0, 4 * s, 0.22, "ring", 1, WHITE, color, 0);
    ring.radius = 80 * s;
    ring.rotation = 10 * s;
    const streaks = 14;
    for (let i = 0; i < streaks; i++) {
      const a = (i / streaks) * Math.PI * 2 + (TrigLUT.random() - 0.5) * 0.4;
      const speed = (360 + TrigLUT.random() * 520) * s;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      const p = this.spawn(x + cx * 8, y + sy * 8, cx * speed, sy * speed, 2 + TrigLUT.random() * 1.8, 0.22 + TrigLUT.random() * 0.2, "streak", 0.9, WHITE, color, 0);
      p.radius = (24 + TrigLUT.random() * 30) * s;
    }
    this.fxDebris(x, y, -Math.PI / 2, color, s, 10);
  }

  /**
   * Launch ring for radial patterns: it rides out with the shards so the burst reads as one shape.
   * It is white-hot only at birth and cools to the lethal red within a few frames (a ring that stayed
   * white read as a separate entity / reticle).
   */
  private fxShockwave(x: number, y: number, color: string, s: number) {
    // The launch is also the attack's commit punch: a 2-frame white core flash and a red-hot afterglow.
    const core = this.spawn(x, y, 0, 0, 0, 0.1, "flash", 1, WHITE, WHITE, 0);
    core.radius = 64 * s;
    const after = this.spawn(x, y, 0, 0, 0, 0.5, "flash", 1, color, color, 0);
    after.radius = 84 * s;
    // White-hot at birth, cooling to the lethal red as it rides out with the shards.
    const ring = this.spawn(x, y, 0, 0, 8 * s, 0.6, "ring", 1, WHITE, color, 0);
    ring.radius = 190 * s;
    ring.rotation = 30 * s;
    const streaks = 12;
    for (let i = 0; i < streaks; i++) {
      const a = (i / streaks) * Math.PI * 2 + (TrigLUT.random() - 0.5) * 0.3;
      const speed = (380 + TrigLUT.random() * 260) * s;
      const cx = TrigLUT.cos(a);
      const sy = TrigLUT.sin(a);
      const p = this.spawn(x + cx * 30 * s, y + sy * 30 * s, cx * speed, sy * speed, 2.2, 0.22 + TrigLUT.random() * 0.1, "streak", 0.9, WHITE, color, 0);
      p.radius = 28 * s;
    }
  }

  private fxEmbers(x: number, y: number, color: string, s: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = TrigLUT.random() * Math.PI * 2;
      const speed = (90 + TrigLUT.random() * 320) * s;
      const p = this.spawn(
        x + (TrigLUT.random() - 0.5) * 30 * s,
        y + (TrigLUT.random() - 0.5) * 30 * s,
        TrigLUT.cos(a) * speed,
        TrigLUT.sin(a) * speed - 160 * s,
        2 + TrigLUT.random() * 2.6,
        0.55 + TrigLUT.random() * 0.75,
        "ember",
        0.965,
        WHITE,
        color,
        18
      );
      p.gravity = 420;
    }
  }

  private fxDebris(x: number, y: number, angle: number, color: string, s: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = angle + (TrigLUT.random() * 2 - 1) * Math.PI * 0.85;
      const speed = (200 + TrigLUT.random() * 460) * s;
      const p = this.spawn(
        x,
        y,
        TrigLUT.cos(a) * speed,
        TrigLUT.sin(a) * speed,
        (4 + TrigLUT.random() * 6) * s,
        0.7 + TrigLUT.random() * 0.6,
        "shard",
        0.985,
        i % 3 === 0 ? WHITE : color,
        color,
        0
      );
      p.gravity = 1100;
      p.rotation = TrigLUT.random() * Math.PI * 2;
      p.spin = (TrigLUT.random() * 2 - 1) * 16;
      p.additive = false;
    }
  }

  private spawn(
    x: number, y: number, vx: number, vy: number,
    size: number, life: number, shape: ParticleShape,
    drag: number, startColor: string, endColor: string, turbulence: number
  ): PooledParticle {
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
    slot.startColorId = ColorBank.id(startColor);
    slot.endColorId = ColorBank.id(endColor);
    slot.gravity = 0;
    slot.rotation = 0;
    slot.spin = 0;
    slot.radius = 0;
    slot.additive = true;
    return slot;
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
      if (p.gravity !== 0) p.vy += p.gravity * dt;
      if (p.spin !== 0) p.rotation += p.spin * dt;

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
