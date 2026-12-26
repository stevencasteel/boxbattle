import type { Game } from "@/game/game";
import type { Player } from "./player";

/** How it feels, as far as two marks on a piece of card can show it. */
interface Mood {
  /** How large its eyes are. Small when it is frightened, large when it would like to know. */
  size: number;
  /** How much of them is shut from the top, 0 to 1. */
  lid: number;
  /** The tops of them slant in when it means it (1), and out when it is worried (-1). */
  slant: number;
  /** How far it puts its head on one side, towards what it is looking at. */
  tilt: number;
}

const MOODS = {
  calm: { size: 1, lid: 0, slant: 0, tilt: 0 },
  /** He is talking again. */
  judging: { size: 1, lid: 0.56, slant: 0.1, tilt: -0.05 },
  set: { size: 0.98, lid: 0.14, slant: 0.8, tilt: 0 },
  afraid: { size: 0.68, lid: 0, slant: -0.3, tilt: 0 },
  worried: { size: 0.95, lid: 0.06, slant: -0.85, tilt: 0 },
  curious: { size: 1.2, lid: 0, slant: 0, tilt: 0.07 },
  drowsy: { size: 1, lid: 0.5, slant: -0.12, tilt: 0.03 },
} as const satisfies Record<string, Mood>;

export type MoodName = keyof typeof MOODS;
type At = { x: number; y: number };

/** What it has noticed, and what it makes of that. Pose shows it. Nothing in the game may ask. */
export class Feeling {
  size = 1;
  lid = 0;
  slant = 0;
  tilt = 0;
  mood: MoodName = "calm";
  /** Seconds it has felt like that. It doesn't flicker between one thing and another. */
  private felt = 0;
  /** What is coming at it, if anything is. */
  danger: At | null = null;
  /** The nearest thing there is still something to be had from. */
  wants: At | null = null;

  constructor(
    private readonly g: Game,
    private readonly p: Player
  ) {}

  clear(): void {
    this.mood = "calm";
    this.size = 1;
    this.lid = this.slant = this.tilt = this.felt = 0;
    this.danger = this.wants = null;
  }

  /** `acting` is what it is making of something it has found to do with itself. */
  update(dt: number, idle: number, acting: MoodName | null): void {
    const { scene } = this.g;
    // From the ending on it is as it was. That is somebody else's scene.
    const its = scene !== "ending" && scene !== "home" && scene !== "done";
    this.danger = its ? this.coming() : null;
    this.wants = its ? this.nearest() : null;
    const now = its ? this.feel(idle, acting) : "calm";
    this.felt += dt;
    if (now !== this.mood && (this.felt > 0.25 || now === "afraid" || now === "set")) [this.mood, this.felt] = [now, 0];
    const to = MOODS[this.mood];
    // Alarm is quick, and everything else comes over it.
    const k = 1 - Math.exp(-(this.mood === "afraid" || this.mood === "set" ? 30 : 11) * dt);
    this.size += (to.size - this.size) * k;
    this.lid += (to.lid - this.lid) * k;
    this.slant += (to.slant - this.slant) * k;
    this.tilt += (to.tilt - this.tilt) * k;
  }

  /** What to look at by itself, if anything. With time on its hands it looks round, and always comes back to him. */
  mind(idle: number): At | null {
    const { p, danger, wants } = this;
    const { focus } = this.g;
    if (danger) return danger;
    if (this.mood === "judging") return focus;
    if (idle > 0.5) {
      const turn = Math.floor((idle - 0.5) / 1.7) % 4;
      if (turn === 1 && wants) return wants;
      if (turn === 3) return { x: p.x - p.face * 200, y: p.y - 40 };
      return focus;
    }
    // In the air, at whatever it might land on next.
    return p.airborne && wants && Math.hypot(wants.x - p.x, wants.y - p.y) < 280 ? wants : null;
  }

  private feel(idle: number, acting: MoodName | null): MoodName {
    const { g, p, wants } = this;
    const { king, scene, shield, speech } = g;
    if (p.dashing || p.blade.swing) return "set";
    if (this.danger) return "afraid";
    if (acting) return acting;
    const fight = scene === "fight";
    if (fight && shield.exposed) return "set";
    const talking = speech.word && !speech.word.title && speech.word.t > 0.3;
    if (idle > 0.15 && king.here && (talking || king.face.gloat > 0)) return "judging";
    if ((fight || scene === "bout") && p.edgeCount === 1) return "worried";
    if (idle > 0.1 && wants && Math.hypot(wants.x - p.x, wants.y - p.y) < 190) return "curious";
    return idle > 22 && !fight ? "drowsy" : "calm";
  }

  /** The nearest thing on its way here. */
  private coming(): At | null {
    const { g, p } = this;
    let [best, found]: [number, At | null] = [230, null];
    for (const s of g.shots) {
      if (s.mode === "struck" || s.mode === "hang" || s.mode === "stuck" || s.mode === "loose") continue;
      const [dx, dy] = [p.x - s.x, p.y - s.y];
      const d = Math.hypot(dx, dy);
      // The ones that go round him are moved about by hand, and have no speed of their own.
      const [vx, vy] = [s.x - s.px, s.y - s.py];
      if (d < best && vx * dx + vy * dy > d * 0.8) [best, found] = [d, s];
    }
    if (p.ground)
      for (const w of g.arena.saws) {
        const d = Math.hypot(p.x - w.x, p.y - w.y) - w.r;
        if (d < Math.min(best, 80)) [best, found] = [d, w];
      }
    return found;
  }

  private nearest(): At | null {
    const { g, p } = this;
    let [best, found]: [number, At | null] = [520, null];
    for (const b of g.melody.wanted) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < best) [best, found] = [d, b];
    }
    return found;
  }
}
