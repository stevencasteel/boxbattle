import { audio } from "@/audio/audio";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import type { Dir } from "@/game/player/blade";
import { LANES, laneMid } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import { CRANE, PERCH } from "./crane";
import { DART } from "./dart";
import { DOLLS } from "./dolls";
import { FROG } from "./frog";
import { feel, knock, type At, type Home, type Minion, type Species } from "./minion";
import { PINWHEEL } from "./pinwheel";

/**
 * Every kind of minion there is, and what can be done with any of them. Each was a little square, and he has folded it
 * into something with more points than that. Knock one back into shape and it undoes itself, and is on your side: see
 * story/freed. Everything that is going to come at you is laid down in amber first, all the way to where it ends.
 *
 * To add one: a file here for what it does, a file in art/characters/minions for how it looks, and a line in the list
 * in each place. Then court.ts says when it comes.
 */
export const MINIONS = { dart: DART, frog: FROG, pinwheel: PINWHEEL, crane: CRANE, dolls: DOLLS } satisfies Record<string, Species>;
export type MinionKind = keyof typeof MINIONS;

const speciesOf = (f: Minion): Species => MINIONS[f.kind];

/** Seconds from his hand to being folded. He throws a square of paper, and it is something else before it gets there. */
export const BIRTH = 1.15;

/** He throws one of these, to land in this lane. */
export function summon(g: Game, kind: MinionKind, wanted: number): void {
  // Never on top of the player.
  const lane = Math.abs(laneMid(wanted) - g.player.x) < 150 ? LANES - 1 - wanted : wanted;
  const species: Species = MINIONS[kind];
  const home = species.home?.(g, laneMid(lane));
  if (home) send(g, kind, home);
}

/** Somebody to sit on this bell. */
export function perch(g: Game, b: Bell): void {
  send(g, "crane", { x: b.x, y: b.y - PERCH, bell: b });
}

function send(g: Game, kind: MinionKind, { x: homeX, y: homeY, ...on }: Home): void {
  const { x, y } = g.king;
  const species: Species = MINIONS[kind];
  const way = homeX < 500 ? 1 : -1;
  g.court.minions.push({
    kind,
    x,
    y,
    px: x,
    py: y,
    vx: 0,
    vy: 0,
    hp: species.hp,
    r: species.r,
    a: 0,
    pa: 0,
    yaw: way,
    roll: 0,
    age: 0,
    flash: 0,
    alive: true,
    fromX: x,
    fromY: y,
    homeX,
    homeY,
    mode: "idle",
    t: 0,
    sq: 0,
    sqV: 0,
    sqTo: 0,
    way,
    path: [],
    wide: 0,
    tell: 0,
    seat: null,
    bell: null,
    gag: 0,
    glee: 0,
    worry: 0,
    glance: 0,
    dolls: [],
    arm: 0,
    tail: null,
    ...species.start?.({ x, y }),
    ...on,
  });
  audio.paper.fold(x);
}

/** Every circle of it that can be struck. */
export const bodies = (f: Minion): At[] => (f.dolls.length ? f.dolls.map((d): At => [d.x, d.y]) : [[f.x, f.y]]);

/** Whether touching this point would hurt. */
export function stings(f: Minion, x: number, y: number, pad: number): boolean {
  if (f.age < BIRTH || f.mode === "dazed" || speciesOf(f).harmless?.(f)) return false;
  return bodies(f).some(([bx, by]) => Math.hypot(bx - x, by - y) < f.r * 0.7 + pad);
}

/** How much of a bounce there is in it. */
export const springIn = (f: Minion, dir: Dir): number => speciesOf(f).spring?.(f, dir) ?? 1;

/** Struck, by whatever is in this box. Whether that was the last of it. */
export function struck(g: Game, f: Minion, dir: Dir, out: number, box: Box): boolean {
  f.flash = 0.09;
  f.sqV += dir === "side" ? -7 : 9;
  f.tell = 0;
  const species = speciesOf(f);
  return species.struck ? species.struck(g, f, dir, out, box) : knock(f, out);
}

export function stepMinion(g: Game, f: Minion, dt: number): void {
  f.px = f.x;
  f.py = f.y;
  f.pa = f.a;
  for (const d of f.dolls) [d.px, d.py] = [d.x, d.y];
  f.flash = Math.max(0, f.flash - dt);
  f.gag = Math.max(0, f.gag - dt);
  f.sqV += (300 * (f.sqTo - f.sq) - 13 * f.sqV) * dt;
  f.sq += f.sqV * dt;
  f.age += dt;
  if (f.age < BIRTH) arrive(g, f, dt);
  else {
    f.t += dt;
    feel(f, dt);
    speciesOf(f).update(g, f, dt);
  }
}

/** Tossed up, and coming down where he wants it. */
function arrive(g: Game, f: Minion, dt: number): void {
  const u = Math.min(1, f.age / (BIRTH * 0.86));
  const e = 1 - (1 - u) ** 2;
  f.x = f.fromX + (f.homeX - f.fromX) * e;
  f.y = f.fromY + (f.homeY - f.fromY) * e - Math.sin(e * Math.PI) * 90;
  for (const d of f.dolls) [d.x, d.y] = [f.x, f.y];
  if (f.age + dt < BIRTH) return;
  f.sqV = 7;
  g.fx.ring(f.x, f.y, f.r, f.r * 2.2, RED, 4, 0.25);
  audio.story.pop();
}
