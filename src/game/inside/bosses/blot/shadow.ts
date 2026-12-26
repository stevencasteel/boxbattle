import type { Game } from "@/game/game";
import { SIZE } from "@/game/tuning";
import type { Side } from "../../side";
import type { Omen } from "../omen";
import type { Part } from "../parts";

/** Seconds behind you that it would like to be. */
const NEAR = 0.92;
/** How long it remembers for, in ticks, and how close to you the amber stops. */
const KEPT = 130;
const SHORT = 15;
/** How near to it you have to have stayed for it to have caught you, and the farthest behind that it can fall. */
const STAYED = 46;
const LOST = 1.9;
/** How far out its red sides are, how far up and down they go, and how wide that is all the way along. */
const OUT = 48;
const HIGH = 25;
const WIDE = 100;

/** It is larger than you, and stands on the same floor. */
const TALLER = 23;

interface Step {
  x: number;
  y: number;
  side: Side;
}

/**
 * Everything you have done lately, for somebody who means to do it as well. A step is where the one in front would be: if you
 * were behind, that is on the other side of the fold from you.
 */
export class Shadow {
  /** Seconds behind you that it is. */
  lag = NEAR;
  private steps: Step[] = [];

  constructor(private readonly g: Game) {}

  clear(): void {
    this.steps = [];
    this.lag = NEAR;
  }

  remember(): void {
    const { player: p, inside } = this.g;
    this.steps.push({ x: p.x, y: p.y - TALLER, side: inside.page.side });
    if (this.steps.length > KEPT) this.steps.shift();
  }

  /** Struck, it falls behind; and it makes that up again, but not all at once. */
  close(tempo: number): void {
    const want = NEAR / tempo;
    this.lag += Math.max(-0.006, Math.min(0.006, want - this.lag));
  }

  private get n(): number {
    return Math.max(0, this.steps.length - 1 - Math.round(this.lag * 60));
  }

  at(): { x: number; y: number } {
    const { x, y, side } = this.steps[this.n];
    return { x: side === "front" ? x : SIZE - x, y };
  }

  /** Its sides are what hurts. You can come down on the top of it. */
  sides(): Part[] {
    const { x, y } = this.at();
    return [-1, 1].map((d) => ({ x: x + d * OUT, y: y - HIGH, x2: x + d * OUT, y2: y + HIGH, r: 9 }));
  }

  /** You haven't gone anywhere since you were where it is now, so it has got you. */
  get caught(): boolean {
    const from = this.steps[this.n];
    return this.steps.slice(this.n).every((s) => s.side === from.side && Math.hypot(s.x - from.x, s.y - from.y) < STAYED);
  }

  /** It is busy, and you are getting away. */
  lose(dt: number): void {
    this.lag = Math.min(LOST, this.lag + dt);
  }

  /**
   * Where it is going to be, which is where you have been: what there is of that on your side of the page. Whenever you went
   * through, the one that you are next to has to begin again from the other side of the fold.
   */
  trail(t: number): Omen[] {
    const { side } = this.g.inside.page;
    const runs: Step[][] = [];
    for (const s of this.steps.slice(this.n, Math.max(this.n + 1, this.steps.length - SHORT))) {
      const run = runs[runs.length - 1];
      if (run && run[0].side === s.side) run.push(s);
      else runs.push([s]);
    }
    return runs.map((run, i): Omen => {
      const pts = thinned(run).map(([x, y]) => [run[0].side === side ? x : SIZE - x, y] as const);
      return { side, t, shape: { kind: "way", pts, w: WIDE, trail: true, through: i > 0 } };
    });
  }
}

/** Only the places that are some way from the one before. */
function thinned(run: readonly Step[]): [number, number][] {
  const out: [number, number][] = [];
  for (const { x, y } of run) {
    const [u, v] = out[out.length - 1] ?? [1e9, 1e9];
    if (Math.hypot(x - u, y - v) > 26) out.push([x, y]);
  }
  return out;
}
