import type { At } from "@/game/world/wards";
import type { King } from "./king";

/**
 * The king's face, and the moods that take hold of it. The rest of him only reads the moods. art/king draws it.
 */

/** A face to pull. Without anywhere to look, he looks at you. */
export interface Look {
  /** Shut is 1. */
  lid: number;
  tilt?: number;
  pupil?: number;
  at?: At;
  /** Going round and round, this fast. */
  roll?: number;
}

export class Face {
  lid = 0.12;
  tilt = 0;
  pupil = 1;
  /** Which way his eye points, 0 being straight ahead. */
  lookX = 0;
  lookY = 0;
  /** What he is in the middle of has hold of his face. */
  look: Look | null = null;

  // Moods: seconds left of each.
  dizzy = 0;
  awe = 0;
  gloat = 0;
  /** Too angry to be anything else. */
  private anger = 0;
  private wincing = 0;

  /** Seconds until he blinks; or, below nothing, how long he has been at it. */
  private blink = 2;
  /** Seconds left of looking at what you have behind you, when he thinks you aren't watching. */
  private peeking = 0;
  /** Something else that he is looking at instead of you. */
  private minding: { at: { x: number; y: number }; t: number } | null = null;

  constructor(private readonly k: King) {}

  /** Nothing is on his mind. */
  clear(): void {
    this.dizzy = this.awe = this.gloat = this.wincing = 0;
  }

  /** That hurt, for this long. */
  wince(s: number): void {
    this.wincing = s;
  }

  rage(s: number): void {
    this.dizzy = 0;
    this.anger = s;
  }

  /** Looking at that instead of you, which gives away what he is afraid of. */
  glanceAt(at: { x: number; y: number }, s: number): void {
    this.minding = { at, t: s };
  }

  /** Something has hold of it already. */
  get taken(): boolean {
    const { look, minding, peeking, dizzy, awe, gloat, anger, wincing } = this;
    return !!look || !!minding || peeking + dizzy + awe + gloat + anger + wincing > 0;
  }

  /** The moods wear off. This goes before he does anything new, so that whatever he feels lasts. */
  wearOff(dt: number): void {
    this.wincing = Math.max(0, this.wincing - dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.awe = Math.max(0, this.awe - dt);
    this.gloat = Math.max(0, this.gloat - dt);
    this.anger = Math.max(0, this.anger - dt);
  }

  update(dt: number): void {
    const { k } = this;
    const { player: p, time } = k.g;
    const planning = k.warning !== null || k.pipes.some((q) => q.t < q.warn);
    const [dx, dy] = [p.x - k.x, p.y - k.y];
    const d = Math.hypot(dx, dy) || 1;
    this.blink -= dt;
    if (this.blink < -0.11) this.blink = 1.4 + Math.random() * 3.2;

    const { idle, plan } = k.manner;
    const look = this.look ?? (planning ? plan : idle);
    this.pull(look, look === plan ? Math.sign(dx) : 1, dt);
    if (this.peek(dx / d, dy / d, planning, dt)) return;

    if (this.minding && (this.minding.t -= dt) <= 0) this.minding = null;
    if (this.minding && !planning && this.dizzy <= 0) {
      const { at } = this.minding;
      const e = Math.hypot(at.x - k.x, at.y - k.y) || 1;
      this.stare([(1.25 * (at.x - k.x)) / e, (1.25 * (at.y - k.y)) / e], [-0.05, 0, 0.72], dt);
      return;
    }

    const giddy = this.dizzy > 0 ? 13 : (look.roll ?? 0);
    const [lx, ly] = giddy ? [Math.cos(time * giddy), Math.sin(time * giddy)] : (look.at ?? [dx / d, dy / d]);
    // The eye goes first, and the body follows.
    this.lookX += (lx - this.lookX) * Math.min(1, 14 * dt);
    this.lookY += (ly - this.lookY) * Math.min(1, 14 * dt);
  }

  /** This face, unless he is in the grip of something. `way` is which side his brow comes down. */
  private pull({ lid, tilt = 0, pupil = 1 }: Look, way: number, dt: number): void {
    tilt *= way;
    if (this.gloat > 0) [lid, tilt] = [0.5, 0];
    if (this.dizzy > 0) [lid, tilt, pupil] = [0.1, 0, 0.7];
    if (this.awe > 0) [lid, tilt, pupil] = [-0.1, 0, 0.62];
    if (this.anger > 0) [lid, tilt, pupil] = [-0.2, 0, 0.4];
    if (this.awe <= 0 && this.anger <= 0 && (this.wincing > 0 || this.blink < 0)) lid = 0.97;
    const u = Math.min(1, 26 * dt);
    this.lid += (lid - this.lid) * u;
    this.tilt += (tilt - this.tilt) * u * 0.6;
    this.pupil += (pupil - this.pupil) * u * 0.6;
  }

  /** A look at your friends, more often and for longer the more of them there are. True while he is at it. (`x`, `y`) is the way to you. */
  private peek(x: number, y: number, planning: boolean, dt: number): boolean {
    const { drifting, g } = this.k;
    const { on, end } = g.companions;
    this.peeking = Math.max(0, this.peeking - dt);
    if (on && !this.peeking && drifting && !planning && Math.random() < dt * (0.05 + on * 0.045)) this.peeking = 0.5 + on * 0.12;
    if (planning || this.look || this.anger > 0 || this.gloat > 0) this.peeking = 0;
    if (this.peeking <= 0) return false;
    // They are close behind you, so he has to make rather a thing of it.
    const [ex, ey] = [end[0] - g.player.x, end[1] - g.player.y];
    const e = Math.hypot(ex, ey) || 1;
    this.stare([x + (1.5 * ex) / e, y + 0.7 + (1.2 * ey) / e], [0.3, 0, 1.12], dt);
    return true;
  }

  private stare([x, y]: [number, number], [lid, tilt, pupil]: [number, number, number], dt: number): void {
    const d = Math.hypot(x, y) || 1;
    const u = Math.min(1, 10 * dt);
    this.lookX += (x / d - this.lookX) * u;
    this.lookY += (y / d - this.lookY) * u;
    if (this.blink >= 0) this.lid += (lid - this.lid) * u;
    this.tilt += (tilt - this.tilt) * u;
    this.pupil += (pupil - this.pupil) * u;
  }
}
