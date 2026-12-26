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
import { STUFF, WORN, has } from "./worn";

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
  const met = both.map((s) => boss?.strike(box, s, dir)).find((m) => m) ?? null;
  // Somewhere that they mind, or only the hard part of them.
  const struck = met?.dull ? null : met;
  const things = page.things
    .map((t) => both.reduce<Met | null>((m, s) => m ?? t.strike?.(box, dir, s) ?? null, null))
    .filter((m): m is Met => !!m);
  if (met?.dull) things.unshift(met);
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
  // They are on both sides of the page, and so is the blade.
  const twice = !!struck && both.length > 1 && both.every((s) => boss!.inReach(box, s));
  // And if they are only round the other side, it has come to them through a sheet of card.
  const thick = !!struck && !boss!.inReach(box, page.side);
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
  // That is what it was for. It comes off the blade.
  const { brought } = p.blade.swing ?? {};
  if (brought && inside.carried.face) for (let i = 0; i < 5; i++) fx.scrap(cx, cy, out + Math.PI + (i - 2) * 0.5, 460, 14, STUFF[brought]);
  inside.carried.take(null);
  if (struck) {
    const n = heavy ? WORN.heavy : thick ? WORN.thick : flying ? FIGHT.air : FIGHT.ground;
    if (tip && !inside.carried.blunt && boss!.cutShort(WORN.short)) {
      inside.carried.blunt = WORN.blunt;
      audio.inside.stagger(x);
      fx.shake(7, ox, oy);
    }
    inside.bout.wound(n + (tip ? 1 : 0) + (twice ? 1 : 0) + (bitten ? WORN.nibble : 0), ox, oy);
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
 * With PUNCH's face on, a dash bites the brads it goes past, on the side that you are leaving. Once, and it doesn't stop you. It
 * gives you your dash back. Returns whether it has.
 */
export function biteInside(g: Game): boolean {
  const { player: p, fx, clock, inside, cam } = g;
  const box = { x0: p.x - 40, x1: p.x + 40, y0: p.y - 34, y1: p.y + 34 };
  const out = p.vx > 0 ? 0 : Math.PI;
  const brads = inside.page.brads.filter((q) => on(q.side, inside.left) && inBox(q.x, q.y, q.r + 4, box));
  if (!brads.length) return false;
  const [at] = brads;
  fx.burst(at.x, at.y, 10, g.backdrop.theme.text, 560, out + Math.PI, 0.8);
  bitOut(g, at.x, at.y, out);
  audio.inside.land(at.x - cam.x, 0.5);
  clock.freeze(0.05);
  p.dash.ready = true;
  for (const b of brads) knockBrad(b, Math.cos(out), 0);
  return true;
}

/** And whoever has just struck the place where you were, a moment ago, is bitten by what you left there. */
export function biteBack(g: Game, x: number, y: number): void {
  const { fx, inside, cam } = g;
  const { boss, left, bout } = inside;
  if (!boss?.live) return;
  const at = boss.seenAt?.(left) ?? boss;
  const out = Math.atan2(at.y - y, at.x - x);
  fx.burst(at.x, at.y, 14, g.backdrop.theme.text, 620, out, 0.9);
  bitOut(g, at.x, at.y, out + Math.PI);
  audio.inside.bossHurt(at.x - cam.x);
  audio.inside.land(at.x - cam.x, 0.7);
  bout.wound(WORN.bite, Math.cos(out), Math.sin(out));
}

/**
 * With COMPASS's face on, a blade that has been still comes right round and turns aside whatever was about to have you. Returns
 * whether it has. A stroke does it once.
 */
export function turnAside(g: Game, from: { x: number; y: number }): boolean {
  const { player: p, fx, clock, inside } = g;
  const { swing } = p.blade;
  if (!swing?.fresh || !has(g, "board") || !inside.boss?.live) return false;
  swing.fresh = false;
  const out = Math.atan2(from.y - p.y, from.x - p.x);
  const [ox, oy] = [Math.cos(out), Math.sin(out)];
  p.invuln = Math.max(p.invuln, 0.6);
  p.refresh();
  p.vx = -ox * 300;
  p.pose.squash(0.8, 1.24);
  inside.page.mark("aside", p.x, p.y, out);
  fx.ring(p.x, p.y, 50, WORN.round + 60, g.backdrop.theme.player, 9, 0.3);
  fx.burst(p.x + ox * WORN.round, p.y + oy * WORN.round, 12, g.backdrop.theme.text, 640, out, 0.7);
  fx.shake(9, ox, oy);
  clock.freeze(0.09);
  audio.player.strike("steel", p.x - g.cam.x);
  audio.inside.bossHurt(from.x - g.cam.x);
  inside.carried.take(null);
  inside.bout.wound(WORN.aside, ox, oy);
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
