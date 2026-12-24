import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import { overlap, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import type { Slab } from "./ground";
import type { Lock } from "./roads/plan";
import { LEFT } from "./wards";

/**
 * What gives way on the road. A drum takes a few strikes from above, and lights a piece at each; paper goes at once,
 * for anything heavy; and what is locked opens to the last of its bells.
 */

export const drumIn = (g: Game, b: Box): Slab | undefined =>
  g.arena.slabs.find((s) => s.hits > 0 && overlap(b, { x0: s.x, y0: s.y, x1: s.x + s.w, y1: s.y + s.h }));

/** Struck by somebody standing on it. It moves, and that is all. */
export function shudder(g: Game): void {
  const { ground, x } = g.player;
  const s = g.arena.slabs.find((q) => q.hits > 0 && q === ground);
  if (!s) return;
  s.dipV += 130;
  g.fx.burst(x, s.y, 4, g.backdrop.theme.slab, 260, -Math.PI / 2, 1.2);
  audio.player.land(0.6);
}

/** A floor that will not take much more of this. */
export function crack(g: Game, s: Slab): void {
  const { player: p, fx, arena, cam, clock } = g;
  const { theme } = g.backdrop;
  s.hits--;
  s.dipV += 220;
  fx.burst(p.x, s.y, 8, theme.slab, 420, -Math.PI / 2, 1.2);
  fx.shake(5, 0, 1);
  audio.bells.crackFloor(s.hits, p.x - cam.x);
  if (s.hits) {
    // The lowest layer of it.
    for (let x = s.x + 20; x < s.x + s.w; x += 38)
      fx.chunk(x, s.y + s.h + s.hits * 11, Math.PI / 2 + (Math.random() - 0.5), 60 + Math.random() * 160, 30, 12, LEFT[s.hits]);
    return;
  }
  arena.slabs = arena.slabs.filter((q) => q !== s);
  // And whatever was running about on it.
  arena.saws = arena.saws.filter((w) => {
    const rode = Math.abs(w.y + w.r - s.y) < 20 && w.x > s.x && w.x < s.x + s.w;
    if (rode) {
      fx.burst(w.x, w.y, 10, RED, 520);
      for (let i = 0; i < 3; i++) fx.chunk(w.x, w.y, Math.PI * (0.2 + i * 0.3), 420, 40, 26, RED);
    }
    return !rode;
  });
  for (let x = s.x + 24; x < s.x + s.w; x += 46)
    fx.chunk(x, s.y + s.h / 2, Math.PI / 2 + (Math.random() - 0.5) * 1.6, 180 + Math.random() * 260, 46, 32, theme.slab);
  fx.ring(p.x, s.y, 30, 260, theme.text, 8, 0.4);
  fx.shake(12, 0, 1);
  clock.freeze(0.07);
  audio.king.slam();
}

/**
 * Something heavy has gone through a floor of paper, `half` either side of x. The first hole in each lights
 * a piece, the same as breaking one would. Was there any paper there?
 */
export function pierce(g: Game, x: number, y: number, half: number): boolean {
  const { arena, melody, lights, cam } = g;
  const lock = g.road?.lock;
  const [x0, x1] = [x - half, x + half];
  const torn = arena.slabs.filter((s) => s.id === "sheet" && Math.abs(s.y - y) < 30 && s.x < x1 && s.x + s.w > x0);
  if (!torn.length) return false;
  const i = melody.light(torn[0].marks);
  const left = torn.flatMap((s) => {
    const cut = (a: number, b: number): Slab => ({ ...s, x: a, tx: a, w: b - a, tw: b - a });
    return [cut(s.x, x0), cut(x1, s.x + s.w)].filter((q) => q.w > 24);
  });
  arena.slabs = [...arena.slabs.filter((s) => !torn.includes(s)), ...left];
  if (i < 0) return true;
  lights.toPiece(x, y, i);
  melody.sound(undefined, true, 1, x - cam.x);
  melody.updateBand();
  if (melody.whole && lock?.opens) unlock(g, lock);
  return true;
}

/** The last of the bells, and what was shut is not. */
export function unlock({ fx, player: p, arena, clock, instruments }: Game, { opens, at, ward: w }: Lock): void {
  arena.open(opens!);
  audio.bells.open();
  audio.bells.moveAside();
  fx.ring(p.x, p.y, 20, 240, w.hue, 10, 0.5);
  if (at) {
    fx.ring(at.x, at.y, 30, 330, w.hue, 12, 0.6);
    for (let i = 0; i < w.n; i++) {
      const a = ((i + 0.5) / w.n) * TAU - Math.PI / 2;
      fx.chunk(at.x + Math.cos(a) * 40, at.y + Math.sin(a) * 40, a, 300, 24, 16, w.hue);
    }
  }
  fx.shake(8);
  instruments.quake(500, 0.6);
  clock.freeze(0.07);
  instruments.flash();
}
