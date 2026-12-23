import { clamp } from "@/engine/math";
import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import type { King } from "@/game/king/king";
import { goTo } from "@/game/king/attacks/common";
import { BONE, RED } from "@/game/palette";
import type { Script } from "@/engine/script";

/**
 * What comes after a cube. He has worked out what the flat pattern of it would be, which is eight cubes in a cross,
 * and he is right. But there is nowhere here to fold it into.
 */

/** Which cube each of the eight is joined to, which of its sides that is, and which way along: the first is the middle one. */
export const CELLS: readonly { on: number; axis: 0 | 1 | 2; way: 1 | -1 }[] = [
  { on: -1, axis: 0, way: 1 },
  { on: 0, axis: 0, way: -1 },
  { on: 0, axis: 0, way: 1 },
  { on: 0, axis: 2, way: 1 },
  { on: 0, axis: 2, way: -1 },
  { on: 0, axis: 1, way: -1 },
  { on: 0, axis: 1, way: 1 },
  { on: 6, axis: 1, way: 1 },
];
export const EDGE = 46;
/** Where he stands to do it, and where he holds it. */
const FEET = [500, 400] as const;
const OVER = [500, 142] as const;

/** Seconds into it that each part begins. */
const AT = { out: 0.25, proud: 1.95, fold: 2.5, wrong: 4.2, fall: 5 } as const;
const EACH = (AT.proud - AT.out) / CELLS.length;
/** How long they take to come down on him, and how long he is under them. */
const DROP = 0.42;
const UNDER = 4.6;

export class Hypercube {
  /** He has just lost all but the last of himself, and has had an idea. */
  due = false;
  private tried = false;
  /** Seconds since he began, or nothing. */
  t: number | null = null;
  /** Seconds since it gave up. */
  down = 0;
  readonly at = { x: OVER[0], y: OVER[1] };

  constructor(private readonly g: Game) {}

  /** Once, and only if he is asked in the right way. */
  dare(): void {
    if (!this.tried) this.due = true;
  }

  begin(): void {
    this.due = false;
    this.tried = true;
    this.t = this.down = 0;
  }

  get on(): boolean {
    return this.t !== null;
  }

  /** Eight empty boxes, on top of him. */
  get heavy(): boolean {
    return this.on && this.down > DROP;
  }

  /** How far out of the one it is joined to this one has come. */
  out(i: number): number {
    const u = clamp(((this.t ?? 0) - AT.out - i * EACH) / (EACH * 1.3));
    return 1 - (1 - u) ** 3;
  }

  /** How far he has got with folding it: 0 to 1, and it never gets to 1. */
  get folded(): number {
    const u = clamp(((this.t ?? 0) - AT.fold) / (AT.wrong - AT.fold));
    return u * u * (3 - 2 * u) * 0.86;
  }

  /** How wrong it is going. */
  get wrong(): number {
    return clamp(((this.t ?? 0) - AT.fold - 0.5) / (AT.fall - AT.fold - 0.5));
  }

  /** For a moment it is there. */
  get there(): boolean {
    return this.on && this.t! > AT.wrong && !this.down;
  }

  get fallen(): number {
    return clamp(this.down / DROP);
  }

  /** Getting out from under: 0 to 1. */
  get off(): number {
    return clamp((this.down - DROP - UNDER) / 0.5);
  }

  update(dt: number): void {
    if (this.t === null) return;
    const { king } = this.g;
    const was = this.t;
    this.t += dt;
    if (this.down) {
      this.settle(dt);
      return;
    }
    const passed = (at: number) => was < at && this.t! >= at;
    CELLS.forEach((_, i) => {
      if (!passed(AT.out + i * EACH + EACH * 0.6)) return;
      audio.solids.crease(i, this.at.x);
      king.body.sizeV += 1.2;
    });
    if (this.t > AT.fold && Math.floor(was * 7) !== Math.floor(this.t * 7) && this.wrong > 0) audio.solids.glitch(this.wrong, this.at.x);
    if (this.there && Math.floor(was * 9) !== Math.floor(this.t * 9)) this.g.fx.shake(3 + 5 * this.wrong);
    // Interrupted, or it has had enough.
    if (this.t > AT.fall || king.face.dizzy > 0 || !king.live) this.give();
  }

  private give(): void {
    this.down = 1 / 60;
    audio.solids.collapse(this.at.x);
  }

  private settle(dt: number): void {
    const { king, fx } = this.g;
    const was = this.down;
    this.down += dt;
    if (was <= DROP && this.down > DROP) this.land();
    if (this.off >= 1) {
      for (let i = 0; i < 9; i++)
        fx.scrap(king.x + (i - 4) * 16, king.y - king.r * 0.6, -Math.PI / 2 + (i - 4) * 0.22, 380 + (i % 3) * 120, 15, i % 3 ? BONE : RED);
      this.t = null;
    }
  }

  private land(): void {
    const { g } = this;
    const { king, fx } = g;
    const { theme } = g.backdrop;
    if (!king.live) return;
    king.stagger(UNDER);
    king.body.stretchAxis = Math.PI / 2;
    king.body.stretch = -0.5;
    king.vy = 380;
    fx.ring(king.x, king.y, king.r, 380, theme.text, 9, 0.5);
    for (let i = 0; i < 12; i++)
      fx.chunk(king.x, king.y - king.r * 0.5, -Math.PI / 2 + (i - 5.5) * 0.28, 300 + (i % 4) * 110, 26, 22, i % 3 ? theme.slab : RED);
    fx.shake(15, 0, 1);
    g.instruments.quake(king.x, 0.9);
    g.clock.freeze(0.1);
    audio.king.slam();
    g.duel.bare();
  }

  clear(): void {
    this.t = null;
    this.down = 0;
    this.due = this.tried = false;
  }
}

/** What he does while all that is going on, which is hold it up, and lean into it, and not believe it. */
export function* attempt(k: King): Script {
  const { hypercube } = k.g.solids;
  k.g.solids.dismiss();
  yield* goTo(k, FEET[0], FEET[1], 0.8);
  hypercube.begin();
  while (hypercube.on) {
    k.toX = FEET[0];
    k.toY = FEET[1] - 14 * hypercube.folded;
    k.body.sizeTo = 1 + 0.12 * hypercube.folded;
    k.body.limbsTo = 1 + 0.16 * hypercube.out(7) - 0.35 * hypercube.folded;
    k.body.spinSpeed = 0.35 + 3 * hypercube.folded;
    if (hypercube.there) [k.face.awe, k.body.spinSpeed] = [0.3, 0.1];
    yield;
  }
}
