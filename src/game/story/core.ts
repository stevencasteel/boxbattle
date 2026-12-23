import { audio } from "@/audio/audio";
import { DT } from "@/engine/time";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import { FLOOR } from "@/game/tuning";

/** What is left of the king when everything he added has come off him: a square, about your size. */
export class Core {
  px: number;
  py: number;
  vx = 0;
  vy = 200;
  /** How tall it is, for being squashed, and how fast that is changing. */
  sq = 0.5;
  sqV = 0;
  /** Getting over it, 0 to 1. */
  calm = 0;
  landed = false;
  /** A step rather than a landing. */
  soft = false;
  /** His eyes, which are the same as yours. */
  open = 0;
  openTo = 0;
  blink = 3;
  lookX = 0;
  lookY = 0.4;
  size = 40;
  /** Somewhere to be, other than beside you. */
  to: number | null = null;

  constructor(
    public x: number,
    public y: number,
    as: Partial<Core> = {}
  ) {
    this.px = x;
    this.py = y;
    Object.assign(this, as);
  }

  update(g: Game): void {
    const { player: p, fx, scene, road } = g;
    this.px = this.x;
    this.py = this.y;
    this.sqV += ((1 - this.sq) * 300 - this.sqV * 13) * DT;
    this.sq = Math.max(0.4, this.sq + this.sqV * DT);
    if (this.calm > 0) this.calm = Math.min(1, this.calm + DT * 0.3);
    this.see(g);
    const floor = FLOOR - 20 + (road?.side === 2 ? road.plan.long : 0);
    if (scene === "home" && this.size === 40) this.follow(g);
    if (this.landed) {
      // Two squares can stand together, but not in the same place.
      const dx = p.x - this.x;
      if (scene !== "home" && p.y > floor - 38 && Math.abs(dx) < 52) {
        p.x = this.x + (dx < 0 ? -52 : 52);
        p.vx = 0;
      }
      return;
    }
    // On the way down he stays just ahead of you.
    this.vy = road?.side === 2 ? Math.max(200, Math.min(1000, (p.y + 430 - this.y) * 5)) : this.vy + 1100 * DT;
    this.y += this.vy * DT;
    if (this.y < floor) return;
    this.y = floor;
    if (!this.soft && this.vy > 190) {
      this.sq = 0.58;
      this.sqV = 0;
      fx.shake(4, 0, 1);
      audio.story.thud();
      g.dust(this.x, floor + 20, 8);
      if (scene !== "home") {
        this.vy *= -0.28;
        return;
      }
    }
    this.sqV = Math.min(this.sqV, -2);
    this.landed = true;
  }

  private see({ player: p, gaze, scene, time, backdrop }: Game): void {
    this.blink -= DT;
    if (this.blink < -0.11) this.blink = 1.8 + Math.random() * 3;
    const quick = this.openTo && this.open < 0.7 && this.blink > 0 ? 7 : 26;
    this.open += ((this.blink < 0 ? 0.1 : this.openTo) - this.open) * Math.min(1, quick * DT);
    const at = gaze ?? (scene === "home" ? (Math.sin(time * 0.7) > 0.2 ? p : backdrop.sunAt) : null);
    if (!at) return;
    const d = Math.hypot(at.x - this.x, at.y - this.y) || 1;
    this.lookX += ((at.x - this.x) / d - this.lookX) * 10 * DT;
    this.lookY += ((at.y - this.y) / d - this.lookY) * 10 * DT;
  }

  /** He keeps up. He is out of practice. */
  private follow({ player: p, melody }: Game): void {
    const want = this.to ?? p.x + 78;
    this.vx += (Math.max(-390, Math.min(390, (want - this.x) * 5)) - this.vx) * 9 * DT;
    this.x += this.vx * DT;
    if (!this.landed || Math.abs(this.vx) <= 60) return;
    const eager = p.airborne && melody.chain > 1;
    this.landed = false;
    this.soft = !eager;
    this.vy = eager ? -470 : -150;
    this.sqV = 2.4;
  }
}

/** Everything is off, and there he is. */
export function uncover(g: Game, x: number, y: number): void {
  const { king, fx, transformation } = g;
  fx.ring(x, y, 20, 260, RED, 8, 0.6);
  fx.burst(x, y, 12, RED, 340);
  king.here = false;
  king.face.awe = 0;
  transformation.clear();
  g.core = new Core(x, y);
  audio.story.pop();
}
