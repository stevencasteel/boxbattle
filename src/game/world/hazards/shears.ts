import { audio } from "@/audio/audio";
import { clamp } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import { SHEARS_LAP, SHEARS_TIME } from "../timing";
import { middle, slide, type Hazard, type Pt } from "./hazard";

/** The point of a line that is nearest to this one. */
function nearest([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number], q: Pt): Pt {
  const [dx, dy] = [bx - ax, by - ay];
  const t = clamp(((q.x - ax) * dx + (q.y - ay) * dy) / (dx * dx + dy * dy || 1));
  return { x: ax + dx * t, y: ay + dy * t };
}

/** A big pair of scissors, opening and shutting on a beat. Shut, there is a good flat back to them. */
export interface ShearsDef {
  kind: "shears";
  /** The rivet. */
  x: number;
  y: number;
  len: number;
  /** Which way they point, in radians. */
  a: number;
  /** How wide they open, each blade. */
  wide?: number;
  /** Seconds into a bite to begin at. How long one is, is in timing.ts. */
  phase?: number;
}

/** How wide they open, if nobody says. */
const WIDE = 0.5;

export class Shears implements Hazard {
  readonly span: Box;
  /** The angle between each blade and the middle. */
  gape = 0;
  /** 0 to 1 while they are about to shut. */
  warn = 0;
  /** Struck. */
  kick = 0;
  readonly at: Pt;
  readonly wide: number;

  constructor(
    private readonly g: Game,
    readonly def: ShearsDef,
    dx: number,
    dy: number
  ) {
    this.at = { x: def.x + dx, y: def.y + dy };
    this.wide = def.wide ?? WIDE;
    const { x, y } = this.at;
    this.span = { x0: x - def.len, x1: x + def.len, y0: y - def.len, y1: y + def.len };
    this.update(0);
  }

  /** Seconds into this bite. */
  get into(): number {
    return (this.g.arena.t + (this.def.phase ?? 0)) % SHEARS_LAP;
  }

  update(dt: number): void {
    this.kick *= Math.exp(-7 * dt);
    const t = this.into;
    const { open, warn, snap } = SHEARS_TIME;
    this.warn = t > open && t < open + warn ? (t - open) / warn : 0;
    if (t < open) this.gape = 1 - (1 - Math.min(1, t / 0.32)) ** 3;
    else if (t < open + warn) this.gape = 1 + 0.1 * Math.sin(Math.PI * Math.min(1, (t - open) / 0.12));
    else this.gape = Math.max(0, 1 - (t - open - warn) / snap);
    if (dt && t >= open + warn + snap && t - this.g.arena.step < open + warn + snap) this.snap();
  }

  /** Together. */
  private snap(): void {
    const { g, def, at } = this;
    const [tx, ty] = this.tip(0);
    this.kick = 0.55;
    g.fx.burst(tx, ty, 6, RED, 360, def.a);
    g.fx.shake(4, -Math.sin(def.a), Math.cos(def.a));
    g.wind.push((at.x + tx) / 2, (at.y + ty) / 2, Math.cos(def.a) * 700, Math.sin(def.a) * 700, def.len);
    audio.paper.snip(tx - g.cam.x);
  }

  /** The end of one blade: -1 and 1 are the two of them, 0 is where they meet. */
  tip(side: number): [number, number] {
    const { def, at } = this;
    const a = def.a + side * (this.gape * this.wide + 0.035);
    return [at.x + Math.cos(a) * def.len, at.y + Math.sin(a) * def.len];
  }

  private near(q: Pt): Pt {
    const { x, y } = this.at;
    const [a, b] = [-1, 1].map((k) => nearest([x, y], this.tip(k), q));
    return Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b;
  }

  touch(b: Box): Pt | null {
    const q = middle(b);
    const at = this.near(q);
    return Math.hypot(at.x - q.x, at.y - q.y) < 13 + 7 ? at : null;
  }

  meets(b: Box): Pt | null {
    const { x, y } = this.at;
    for (const k of [-1, 1]) {
      const [tx, ty] = this.tip(k);
      for (let i = 1; i <= 14; i++) {
        const q = { x: x + ((tx - x) * i) / 14, y: y + ((ty - y) * i) / 14 };
        if (q.x > b.x0 - 8 && q.x < b.x1 + 8 && q.y > b.y0 - 8 && q.y < b.y1 + 8) return q;
      }
    }
    return null;
  }

  struck(at: Pt): void {
    this.kick = 1;
    this.g.fx.burst(at.x, at.y, 6, this.g.backdrop.theme.text, 480, -Math.PI / 2, 1);
  }

  shift(dx: number, dy: number): void {
    this.at.x += dx;
    this.at.y += dy;
    slide(this.span, dx, dy);
  }
}
