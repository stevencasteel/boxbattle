import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { BLOOD } from "@/game/palette";
import type { Dir } from "@/game/player/blade";
import { FIGHT, PHRASE } from "@/game/tuning";
import type { Thorns } from "@/game/world/thorns";
import { knockBrad, type Brad } from "./brads";
import { on, other, type Side } from "./side";
import type { Met } from "./things/thing";
import { WORN, has } from "./worn";

/** What a swing of the blade does, inside the box. Only what is on your side of the page is there to be hit. */

const bradsIn = (g: Game, b: Box): Brad[] =>
  g.inside.page.brads.filter((q) => sides(g).some((s) => on(q.side, s)) && inBox(q.x, q.y, q.r + 4, b));

/** Which sides of the page the blade is on: this one, unless you have BLOT's face on. */
const sides = (g: Game): Side[] => {
  const { side } = g.inside.page;
  return has(g, "spill") ? [side, other(side)] : [side];
};

/** Is there anything here to strike? */
export function reachInside(g: Game, b: Box): boolean {
  const { page, boss } = g.inside;
  return bradsIn(g, b).length > 0 || sides(g).some((s) => boss?.inReach(b, s) || page.things.some((t) => t.inReach?.(b, s)));
}

const outOf = (dir: Dir, face: number): number => (dir === "down" ? Math.PI / 2 : dir === "up" ? -Math.PI / 2 : face > 0 ? 0 : Math.PI);

/** Whether it met anything. */
export function strikeInside(g: Game, box: Box, dir: Dir): boolean {
  const { player: p, fx, clock, cam, melody, inside } = g;
  const { page, boss } = inside;
  const { theme } = g.backdrop;
  const out = outOf(dir, p.face);
  const [ox, oy] = [Math.cos(out), Math.sin(out)];
  const flying = p.airborne;
  const brads = bradsIn(g, box);
  const both = sides(g);
  const struck = both.map((s) => boss?.strike(box, s)).find((m) => m) ?? null;
  const things = page.things
    .map((t) => both.reduce<Met | null>((m, s) => m ?? t.strike?.(box, dir, s) ?? null, null))
    .filter((m): m is Met => !!m);
  if (!brads.length && !struck && !things.length) return offThorns(g, box, dir);

  if (flying) melody.chain++;
  const n = Math.max(0, melody.chain - 1) % PHRASE;
  // You bounce as well as the best of them will let you.
  const give = Math.max(...brads.map((b) => knockBrad(b, ox, oy)), ...things.map((t) => t.give), struck ? 1 : 0);
  const at = struck ?? things[0] ?? brads[0];
  const x = at.x - cam.x;
  const [cx, cy] = [Math.max(box.x0, Math.min(box.x1, at.x)), Math.max(box.y0, Math.min(box.y1, at.y))];
  fx.burst(cx, cy, struck ? 9 : 5, theme.text, struck ? 520 : 420, out + Math.PI, 0.9);
  fx.ring(cx, cy, 6, 30 + n * 3, theme.text, 4, 0.16);
  if (struck) {
    audio.inside.bossHurt(x);
    fx.shake(8, ox, oy);
  } else if (things.length) {
    if (things[0].sound) audio.player.strike(things[0].sound, x);
    fx.shake(5, ox, oy);
  } else {
    // Each one keeps the note it was given.
    const [b] = brads;
    if (b.tone < 0) b.tone = inside.sung++ % PHRASE;
    audio.inside.brad(b.tone, x);
    fx.shake(2, ox, oy);
    g.run.notes++;
  }
  const heavy = dir === "down" && has(g, "post") && p.fallen >= WORN.drop;
  const tip =
    !!struck && dir === "side" && has(g, "workbasket") && !both.some((s) => boss!.inReach(nearer(box, has(g, "board") ? 0 : p.face), s));
  const bitten = !!struck && inside.carried.face === "corrugate" && !inside.carried.chew;
  p.recoilFrom(dir, !!struck, heavy ? give * WORN.spring : give);
  if (heavy) {
    fx.shake(6, 0, 1);
    fx.ring(cx, cy, 12, 120, theme.text, 9, 0.24);
    inside.page.mark("stamp", cx, cy);
  }
  if (tip) {
    // Twice, one blade after the other.
    inside.page.mark("snip", cx, cy);
    audio.inside.snip(x);
  }
  if (bitten) {
    bitOut(g, cx, cy, out);
    inside.carried.chew = WORN.chew;
  }
  cam.foot = at.y - 60;
  clock.freeze(struck ? 0.07 : things.length ? 0.045 : 0.03);
  inside.stir();
  inside.carried.take(null);
  if (struck) {
    const n = heavy ? WORN.heavy : flying ? FIGHT.air : FIGHT.ground;
    inside.bout.wound(n + (tip ? 1 : 0) + (bitten ? WORN.nibble : 0), ox, oy);
  }
  return true;
}

/** All of a long blade but the tip of it. It has one at each end, if it goes all the way round. */
function nearer(b: Box, face: number): Box {
  const less = (b.x1 - b.x0) * (1 - WORN.tip / WORN.long) * (face ? 1 : 0.5);
  return { ...b, x0: face > 0 ? b.x0 : b.x0 + less, x1: face < 0 ? b.x1 : b.x1 - less };
}

/** Somebody has had a round piece taken out of them, and here it is. */
function bitOut(g: Game, x: number, y: number, out: number): void {
  g.inside.page.mark("bite", x, y, out + Math.PI);
  for (let i = 0; i < 3; i++) g.fx.scrap(x, y, out + Math.PI + (Math.random() - 0.5), 420, 15, g.backdrop.theme.player);
}

/**
 * With PUNCH's face on, a dash bites whatever it goes past. Once, and it doesn't stop you. Returns whether it has. It bites on the
 * side that you are leaving. A brad gives you your dash back, and somebody who has been bitten doesn't: that was your way out.
 */
export function biteInside(g: Game): boolean {
  const { player: p, fx, clock, inside, cam } = g;
  const box = { x0: p.x - 40, x1: p.x + 40, y0: p.y - 34, y1: p.y + 34 };
  const { boss, page } = inside;
  const out = p.vx > 0 ? 0 : Math.PI;
  const side = inside.left;
  const struck = (!inside.carried.chew && boss?.strike(box, side)) || null;
  const brads = struck ? [] : page.brads.filter((q) => on(q.side, side) && inBox(q.x, q.y, q.r + 4, box));
  if (!struck && !brads.length) return false;
  const at = struck ?? brads[0];
  fx.burst(at.x, at.y, 10, g.backdrop.theme.text, 560, out + Math.PI, 0.8);
  bitOut(g, at.x, at.y, out);
  audio.inside.land(at.x - cam.x, 0.5);
  clock.freeze(0.05);
  if (brads.length) p.dash.ready = true;
  for (const b of brads) knockBrad(b, Math.cos(out), 0);
  if (struck) {
    audio.inside.bossHurt(at.x - cam.x);
    inside.carried.chew = WORN.chew;
    inside.bout.wound(WORN.bite, Math.cos(out), 0);
  }
  return true;
}

/** Thorns will hold you up, but they don't sing; and only the points of them, or a wall of them would be a ladder. */
function offThorns(g: Game, box: Box, dir: Dir): boolean {
  const { player: p, fx } = g;
  // Not the ones at the side of you, and not the ones under the ink.
  const y1 = Math.min(box.y1, g.inside.page.wet(p.x));
  const [x0, x1] = [box.x0 + 14, box.x1 - 14];
  const up = (t: Thorns) => t.way === "u" && x1 > t.x && x0 < t.x + t.w && y1 > t.y && box.y0 < t.y + t.h;
  if (dir !== "down" || !g.arena.thorns.some(up)) return false;
  p.recoilFrom("down", false);
  fx.burst(p.x, p.y + 70, 5, BLOOD, 220, -Math.PI / 2, 0.9);
  audio.player.land(1);
  return true;
}
