import type { Game } from "@/game/game";
import { lay } from "@/game/road";
import { PHASES } from "@/game/tuning";
import { FIGHTS } from "@/game/world/fights";
import { rack } from "@/game/world/wards";

/** Ways to begin in the middle, for testing. qa.ts hangs them on the game. */

/** Straight to the start of a fight. */
export function debugFight(g: Game, i: number): void {
  const { shield, melody, backdrop, arena, king } = g;
  const { corner, mood, theme, layout } = FIGHTS[i];
  g.reset();
  g.fight = i;
  g.stop = corner;
  g.bounds.rise = 1;
  melody.start(shield.ward, mood, true);
  backdrop.set(theme);
  arena.morph(layout, true);
  arena.hang(rack(shield.ward, mood), true);
  g.player.renew(layout.start.x, layout.start.y);
  king.setFight(i, 1);
  king.here = true;
  king.place(500, 330);
  backdrop.sun = PHASES[corner].sun;
  g.duel.engage(1);
}

/** On to one of the roads, at one of its ledges. */
export function debugRoad(g: Game, side: number, leg = 0): void {
  const { king, player: p, transformation, arena } = g;
  const before = [0, 2, 5][side];
  debugFight(g, before);
  king.live = false;
  king.quiet();
  g.fight = before + 1;
  if (side === 2) {
    transformation.peel(king, 0);
    arena.clear();
  }
  lay(g, side);
  const road = g.road!;
  const { plan } = road;
  g.backdrop.set(plan.themes[0]);
  g.go("road");
  p.place(plan.from.x, plan.from.y);
  for (let i = 0; i < leg; i++) {
    const { opens } = plan.locks[i];
    if (opens) arena.open(opens);
    road.reach();
  }
  arena.settle();
  const { home } = road;
  if (home) p.place(home.x, home.y - 21);
  if (side === 2 && home) {
    // He is always just below you, and what he has already lost stays where he lost it.
    king.x = king.px = 500;
    king.y = king.py = p.y + 300;
    for (const q of plan.shed ?? []) if (q.y < king.y) transformation.peel(king, ++road.shed);
    road.stock();
  }
  if (side < 2) g.workshop.settle();
  p.invuln = 0.5;
  g.cam.jump();
}
