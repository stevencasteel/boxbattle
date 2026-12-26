/** Keeping a run that isn't over, and beginning in the middle of one. */

import { wait, type Script } from "@/engine/script";
import { DT } from "@/engine/time";
import { Core } from "@/game/story/core";
import { ending, homeward } from "@/game/story/scenes/ending";
import { FIGHTS } from "@/game/world/fights";
import { OPEN_FLOOR } from "@/game/world/ground";
import { ROADS } from "@/game/world/roads/roads";
import { rack } from "@/game/world/wards";
import type { Game, Scene } from "./game";
import { THEMES } from "./palette";
import { lay } from "./road";
import { persist, save, type Kept } from "./save";
import { FLOOR, MERCY_FLOOR, MERCY_NOTES, MERCY_STEP, PHASES } from "./tuning";

/** Called at every change of scene. Each fight and each road is written down as it starts, or as soon as it is earned. */
export function keep(g: Game): void {
  // The box keeps its own.
  if (g.inside.on) return;
  const { scene, fight, stop, road, run } = g;
  // The first fight is where you learn what bells are for. Nobody is dropped into it without that, so it begins at the beginning.
  if (scene === "fight" && !fight) return;
  let at: [Kept["kind"], number, number?];
  if (scene === "fight") at = ["fight", fight];
  else if (scene === "road") at = ["road", road!.side, road!.leg];
  else if (scene === "home") at = ["road", 3];
  else if (scene === "ending") at = ["bottom", 3];
  else if (scene === "turn") {
    // What is won is won, even while he is still talking about it.
    const next = FIGHTS[fight];
    at = !next ? ["road", 2] : next.corner !== stop ? ["road", stop] : ["fight", fight];
  } else return;
  const [kind, i, leg = 0] = at;
  const { time, falls, notes, saved, spared } = run;
  g.inRun = true;
  save.kept = { kind, i, leg, time, falls, notes, saved, here: kind === "fight" ? g.falls.here : 0, hp: g.duel.hp, spared };
  persist();
}

/** Leaving in the middle: you begin this fight or this stretch again, but the time and the falls stay spent. */
export function tally(g: Game): void {
  const k = save.kept;
  if (!g.inRun || !k) return;
  const { time, falls, notes, spared } = g.run;
  Object.assign(k, { time, falls, notes, spared });
  if (k.kind === "road" && g.road?.side === k.i) k.leg = g.road.leg;
  if (k.kind === "fight" && (g.scene === "fight" || g.scene === "dead")) Object.assign(k, { here: g.falls.here, hp: g.duel.hp });
  persist();
}

/** Straight to the start of a fight. `first` has its say once everything is cleared away, before anything is put up. */
export function enterFight(g: Game, i: number, first?: () => void, company = 1): void {
  const { shield, melody, backdrop, arena, king } = g;
  const { corner, mood, theme, layout } = FIGHTS[i];
  g.reset();
  first?.();
  g.fight = i;
  g.stop = corner;
  g.bounds.rise = 1;
  melody.start(shield.ward, mood, true);
  backdrop.set(theme);
  arena.morph(layout, true);
  arena.hang(rack(shield.ward, mood), true);
  g.player.renew(layout.start.x, layout.start.y);
  king.setFight(i, Math.max(MERCY_FLOOR, 1 - g.falls.here * MERCY_STEP));
  king.here = true;
  king.place(500, 330);
  backdrop.sun = PHASES[corner].sun;
  g.duel.engage(company);
}

/** On to one of the first three roads, at one of its ledges. */
export function enterRoad(g: Game, side: number, leg = 0, first?: () => void): void {
  const { king, player: p, transformation, arena } = g;
  const before = [0, 2, 5][side];
  enterFight(g, before, first);
  king.live = false;
  king.quiet();
  g.falls.here = 0;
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
  for (let i = 0; i < Math.min(leg, plan.rests.length); i++) {
    const { opens } = plan.locks[i];
    if (opens) arena.open(opens);
    road.reach(true);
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

/** At the bottom of the way down with all the fighting done, before or after the two of you have spoken. */
function enterBottom(g: Game, met: boolean, first: () => void): [Scene, Script] {
  const { player: p, king, arena, backdrop } = g;
  g.reset();
  first();
  g.fight = FIGHTS.length;
  g.stop = 3;
  g.bounds.corner(false);
  backdrop.set(met ? THEMES.light : ROADS[2].themes[ROADS[2].themes.length - 1]);
  arena.morph(OPEN_FLOOR, true);
  p.renew(OPEN_FLOOR.start.x, OPEN_FLOOR.start.y);
  king.setFight(FIGHTS.length - 1, 1);
  king.place(500, 600);
  if (!met) {
    king.here = true;
    return ["ending", ending(g)];
  }
  p.invuln = 99;
  g.core = new Core(p.x + 78, FLOOR - 20, { vy: 0, sq: 1, landed: true, open: 1, openTo: 1, calm: 1 });
  return ["home", homeward(g)];
}

/** Put everything back as it was, and say what goes on from there. */
function restore(g: Game, k: Kept): [Scene, Script | null] {
  const first = () => {
    Object.assign(g.run, { time: k.time, falls: k.falls, notes: k.notes, saved: k.saved, spared: k.spared });
    // You have had the one-plate lesson.
    g.shield.taught = true;
    if (k.kind !== "fight") return;
    const { bars, hp } = FIGHTS[k.i];
    g.falls.here = k.here;
    g.falls.kept = Math.max(0, Math.min(MERCY_NOTES, k.here - 1));
    g.duel.hp = k.hp ? Math.min(k.hp, bars * hp) : bars * hp;
  };
  // A square for every fight won.
  const trail = (n: number) => (g.companions.n = g.companions.on = n);
  if (k.kind === "fight") {
    enterFight(g, k.i, first, 2.5);
    trail(k.i);
    g.player.invuln = 1.2;
    return ["fight", null];
  }
  if (k.kind === "road" && k.i < 3) {
    enterRoad(g, k.i, k.leg, first);
    trail(g.fight);
    return ["road", null];
  }
  const [scene, script] = enterBottom(g, k.kind === "road", () => {
    first();
    trail(FIGHTS.length);
  });
  return [scene, script];
}

function* shutters(g: Game, closing: boolean): Script {
  for (let t = 0; t < 0.36; t += DT) {
    g.falls.shutter = closing ? t / 0.36 : 1 - t / 0.36;
    yield;
  }
  g.falls.shutter = closing ? 1 : 0;
}

function* open(g: Game, then: Script | null): Script {
  // Long enough for the new place to be printed while nothing shows.
  yield* wait(0.2);
  yield* shutters(g, false);
  if (then) yield* then;
}

/** From the title, back to where you were. The shutters cover the change of place. */
export function resume(g: Game, k: Kept): void {
  g.play(
    "dead",
    (function* () {
      yield* shutters(g, true);
      yield* wait(0.1);
      const [scene, then] = restore(g, k);
      g.input.carryOver();
      g.falls.shutter = 1;
      g.play(scene, open(g, then));
    })()
  );
}
