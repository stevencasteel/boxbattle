import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import { BLOOD } from "@/game/palette";
import type { Dir } from "@/game/player/blade";
import { FIGHT, PHRASE } from "@/game/tuning";
import { knockBrad, type Brad } from "./brads";
import { on } from "./side";
import type { Met } from "./things/thing";

/** What a swing of the blade does, inside the box. Only what is on your side of the page is there to be hit. */

const bradsIn = (g: Game, b: Box): Brad[] => {
  const { brads, side } = g.inside.page;
  return brads.filter((q) => on(q.side, side) && inBox(q.x, q.y, q.r + 4, b));
};

/** Is there anything here to strike? */
export function reachInside(g: Game, b: Box): boolean {
  const { page, boss } = g.inside;
  return bradsIn(g, b).length > 0 || !!boss?.inReach(b, page.side) || page.things.some((t) => t.inReach?.(b, page.side));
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
  const struck = boss?.strike(box, page.side) ?? null;
  const things = page.things.map((t) => t.strike?.(box, dir, page.side)).filter((m): m is Met => !!m);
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
  p.recoilFrom(dir, !!struck, give);
  cam.foot = at.y - 60;
  clock.freeze(struck ? 0.07 : things.length ? 0.045 : 0.03);
  inside.stir();
  if (struck) inside.bout.wound(flying ? FIGHT.air : FIGHT.ground, ox, oy);
  return true;
}

/** Thorns will hold you up, but they don't sing. */
function offThorns(g: Game, box: Box, dir: Dir): boolean {
  if (dir !== "down" || !g.arena.pricks(box.x0 + 14, box.y0, box.x1 - 14, box.y1, 0)) return false;
  const { player: p, fx } = g;
  p.recoilFrom("down", false);
  fx.burst(p.x, p.y + 70, 5, BLOOD, 220, -Math.PI / 2, 0.9);
  audio.player.land(1);
  return true;
}
