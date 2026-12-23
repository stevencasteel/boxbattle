import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { Bowstring } from "./bowstring";
import type { Hazard, Pt } from "./hazard";
import { Page } from "./page";
import { Punch } from "./punch";
import { Shears } from "./shears";

/**
 * Things that move and are red, and things that throw you: what there is besides thorns and saws. A road lists its own in
 * roads/, and a fight can too, in fights.ts. They all keep the same promise: amber first, for as long as it takes to
 * read, and then red. And whatever is red can be bounced on.
 *
 * A new kind is a file here, a line in this list, and the same again in art/world/hazards/. They take their turns in this order.
 */
const KINDS = { string: Bowstring, page: Page, shears: Shears, punch: Punch };

type Kinds = typeof KINDS;
export type HazardKind = keyof Kinds;
export type HazardOf<K extends HazardKind> = InstanceType<Kinds[K]>;
/** How any of them is written down. */
export type HazardDef = { [K in HazardKind]: ConstructorParameters<Kinds[K]>[1] }[HazardKind];

/** Fast enough to leave something of yourself behind. */
const ARROW = 640;

/** All of the ones that are here. */
export class Hazards {
  private all: Hazard[] = [];

  constructor(private readonly g: Game) {}

  /** What there is from now on. `dx, dy` is where their corner is. */
  set(defs: readonly HazardDef[], dx = 0, dy = 0): void {
    this.clear();
    for (const kind of Object.keys(KINDS) as HazardKind[]) {
      const Kind = KINDS[kind] as new (g: Game, def: HazardDef, dx: number, dy: number) => Hazard;
      for (const d of defs) if (d.kind === kind) this.all.push(new Kind(this.g, d, dx, dy));
    }
  }

  /** The ones of one kind, in the order they are written down. */
  ofKind<K extends HazardKind>(kind: K): HazardOf<K>[] {
    return this.all.filter((h): h is HazardOf<K> => h instanceof KINDS[kind]);
  }

  update(dt: number): void {
    const { cam, arena, fx, player: p } = this.g;
    // The bell has only just been struck, and hasn't begun to fade.
    if (arena.bells.some((b) => b.ring === 1)) for (const h of this.all) h.rung?.();
    for (const h of this.all) if (h.soft || cam.sees(h.span)) h.update(dt);
    // What an arrow looks like from the side.
    if (p.flung && Math.hypot(p.vx, p.vy) > ARROW) fx.ghosts.push({ x: p.x, y: p.y, sx: p.pose.sx, sy: p.pose.sy, life: 1 });
  }

  /** Is any of it biting this box? From where, if so. */
  touch(box: Box): Pt | null {
    for (const h of this.all) {
      const at = this.g.cam.sees(h.span) && h.touch(box);
      if (at) return at;
    }
    return null;
  }

  /** Is there anything here for a blade to meet? */
  anythingIn(box: Box): boolean {
    const { y } = this.g.player;
    const dir = box.y0 > y ? "down" : box.y1 < y ? "up" : "side";
    return this.all.some((h) => (dir === "down" || !h.soft) && h.meets(box, dir));
  }

  /** The blade has met one of them. What it met, if that holds you up, like a saw does. */
  strike(box: Box, dir: Dir): Pt | null {
    this.answer(true, box, dir);
    return this.answer(false, box, dir);
  }

  /** The first of these that the blade is in has been struck. Where. */
  private answer(soft: boolean, box: Box, dir: Dir): Pt | null {
    for (const h of this.all) {
      const at = !!h.soft === soft && h.meets(box, dir);
      if (!at) continue;
      h.struck(at, dir);
      return at;
    }
    return null;
  }

  /** Back on the last ledge, to try that again. */
  rewind(): void {
    for (const h of this.all) h.rewind?.();
  }

  shift(dx: number, dy: number): void {
    for (const h of this.all) h.shift(dx, dy);
  }

  /** Everything a tick can change, for the search in scripts/qa/solver.js, and back again. */
  snapshot(): unknown {
    return this.all.map((h) => ({ ...h }));
  }
  restore(was: unknown): void {
    this.all.forEach((h, i) => Object.assign(h, (was as object[])[i]));
  }

  clear(): void {
    for (const h of this.all) h.dispose?.();
    this.all = [];
  }
}
