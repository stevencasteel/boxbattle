import { audio } from "@/audio/audio";
import { inBox, type Box } from "@/engine/shapes";
import type { Minion } from "@/game/court/minions/minion";
import { BIRTH, bodies, springIn, struck } from "@/game/court/minions/minions";
import type { Shot } from "@/game/court/shots";
import type { Game } from "@/game/game";
import { reachInside, strikeInside } from "@/game/inside/strike";
import { RIM } from "@/game/king/shield";
import { BLOOD, RED } from "@/game/palette";
import type { Dir } from "@/game/player/blade";
import { FIGHT, PHRASE } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import { crack, drumIn, unlock } from "@/game/world/breaking";
import type { Slab } from "@/game/world/ground";
import type { Saw } from "@/game/world/saws";
import { balk, bellIn, glint, mute, ring, spring } from "./bell";

/** What a swing of the blade does. One swing is one note, however much it meets. */

/** Everything the blade is in. */
interface Met {
  king: boolean;
  foes: Minion[];
  /** Bells, whether or not they will ring for it. */
  bells: Bell[];
  saws: Saw[];
  shots: Shot[];
  /** Him, folded up, and what there is to be had from hitting that. */
  solid: { x: number; y: number; give: number } | null;
  /** One of the machines on the road, or him. */
  snag: { x: number; y: number } | null;
  drum: Slab | undefined;
}

const outOf = (dir: Dir, face: number): number => (dir === "down" ? Math.PI / 2 : dir === "up" ? -Math.PI / 2 : face > 0 ? 0 : Math.PI);

/** Is there anything here to strike? A floor that breaks only counts from above. */
export function anythingIn(g: Game, b: Box, below = false): boolean {
  if (g.inside.on) return reachInside(g, b);
  const { king, shots, hazards, solids, arena } = g;
  const { minions } = g.court;
  return (
    (below && !!drumIn(g, b)) ||
    (king.live && inBox(king.x, king.y, king.r * 0.9, b)) ||
    minions.some((f) => f.age > BIRTH && bodies(f).some(([x, y]) => inBox(x, y, f.r, b))) ||
    shots.some((s) => s.kind === "point" && s.mode !== "struck" && inBox(s.x, s.y, s.r, b)) ||
    hazards.anythingIn(b) ||
    solids.anythingIn(b) ||
    arena.bells.some((c) => bellIn(c, b)) ||
    arena.saws.some((w) => inBox(w.x, w.y, w.r, b))
  );
}

function meet(g: Game, box: Box, dir: Dir): Met | null {
  const { king: k, arena, solids, hazards } = g;
  const { minions } = g.court;
  const king = k.live && inBox(k.x, k.y, k.r * 0.9, box);
  const foes = minions.filter((f) => f.alive && f.age > BIRTH && bodies(f).some(([x, y]) => inBox(x, y, f.r + 4, box)));
  const bells = arena.bells.filter((b) => bellIn(b, box));
  const saws = arena.saws.filter((w) => inBox(w.x, w.y, w.r + 4, box));
  const shots = g.shots.filter(
    (s) => s.alive && s.mode !== "struck" && s.mode !== "hang" && inBox(s.x, s.y, s.r + (s.kind === "point" ? 12 : 6), box)
  );
  const drum = dir === "down" && !king ? drumIn(g, box) : undefined;
  const solid = solids.strike(box, dir);
  const snag = hazards.strike(box, dir) ?? solid;
  const any = king || foes.length || bells.length || saws.length || shots.length || drum || snag;
  return any ? { king, foes, bells, saws, shots, solid, snag, drum } : null;
}

/** Thorns will hold you up, but they don't sing. */
function offThorns(g: Game, box: Box, dir: Dir): boolean {
  const { player: p, bounds, arena, road, fx } = g;
  if (dir !== "down") return false;
  const bed = box.y1 > bounds.bed && (road || arena.groundAt(p.x) === null);
  if (!bed && !arena.pricks(box.x0 + 14, box.y0, box.x1 - 14, box.y1, 0)) return false;
  p.recoilFrom("down", false);
  fx.burst(p.x, Math.min(p.y + 70, bounds.bed), 5, BLOOD, 220, -Math.PI / 2, 0.9);
  audio.player.land(1);
  return true;
}

/** The blade's box this tick, and which way it is going. Whether it met anything. */
export function strike(g: Game, box: Box, dir: Dir): boolean {
  if (g.inside.on) return strikeInside(g, box, dir);
  if (g.inside.door.knock(box.x0, box.x1, box.y1)) return true;
  const met = meet(g, box, dir);
  if (!met) return offThorns(g, box, dir);
  const { king, player: p, fx, melody, lights, cam, clock, scene } = g;
  const lock = g.road?.lock;
  const { exposed } = g.shield;
  const { theme } = g.backdrop;
  const { foes, saws, shots, solid, snag, drum } = met;
  const mutes = met.bells.map((b) => mute(g, b));
  const bells = met.bells.filter((_, i) => !mutes[i]);
  const points = shots.filter((s) => s.kind === "point");

  const flying = p.airborne;
  const fighting = scene === "fight";
  if (flying) melody.chain++;
  if (melody.whole && !fighting && scene !== "road") melody.lit = [];
  // Everything holds you up. Only what has a piece of its own lights it.
  const lit = [
    ...bells.map((b) => ({ x: b.x, y: b.y, i: melody.light(b.marks), b })),
    ...(drum ? [{ x: p.x, y: drum.y, i: melody.light(drum.marks), b: null }] : []),
    ...shots.map((s) => ({ x: s.x, y: s.y, i: s.mode === "loose" ? melody.light(g.road?.shedMarks[s.index] ?? []) : -1, b: null })),
  ].filter((q) => q.i >= 0);
  const done = lit.length > 0 && melody.whole;
  // Before they are tired out by this one.
  const onlyBells = bells.length && !met.king && !saws.length && !shots.length && !drum && !snag;
  const give = foes.length
    ? Math.max(...foes.map((f) => springIn(f, dir)))
    : solid
      ? solid.give
      : onlyBells
        ? Math.max(...bells.map(spring))
        : 1;
  melody.updateBand();

  const out = outOf(dir, p.face);
  const [ox, oy] = [Math.cos(out), Math.sin(out)];
  const hurts = met.king && fighting && exposed;
  const main = met.king
    ? king
    : (points[0] ?? foes[0] ?? bells[0] ?? met.bells[0] ?? saws[0] ?? shots[0] ?? snag ?? { x: p.x, y: drum!.y });
  const x = main.x - cam.x;
  const size = met.king ? king.r : 18;
  // A blow that the shield took lands on the shield, not on him behind it.
  const blocked = met.king && fighting && !exposed;
  const from = Math.atan2(p.y - king.y, p.x - king.x);
  const rim = Math.min(king.r * RIM, Math.hypot(p.x - king.x, p.y - king.y));
  const cx = blocked ? king.x + Math.cos(from) * rim : Math.max(box.x0, Math.min(box.x1, main.x)) - ox * size * 0.4;
  const cy = blocked ? king.y + Math.sin(from) * rim : Math.max(box.y0, Math.min(box.y1, main.y)) - oy * size * 0.4;

  for (const s of shots) bat(g, s, out);
  for (const f of foes) if (struck(g, f, dir, out, box)) g.court.free(f, out);
  for (const b of bells) ring(g, b, dir);
  // One thing at a time: if anything rang, that is what you hear.
  if (!bells.length) met.bells.forEach((b, i) => balk(g, b, mutes[i]!, dir));
  if (drum) crack(g, drum);
  for (const w of saws) {
    w.kick = 1;
    fx.burst(w.x, w.y, 6, theme.text, 520, out + Math.PI, 1.1);
    fx.shake(5, ox, oy);
  }
  if (bells.length && !bells[0].letter) fx.ring(bells[0].x, bells[0].y, 20, 62, theme.text, 3, 0.4);

  const n = Math.max(0, melody.chain - 1) % PHRASE;
  if (!met.king || !flying) king.movement.forget();
  if (met.king) {
    if (flying && !done) king.movement.pester();
    king.struck(ox, oy, hurts ? 6 : flying ? 1.5 : 0.4, !blocked);
    fx.shake(hurts ? 8 : blocked ? 3 : 3 + Math.min(4, n * 0.6), ox, oy);
    if (blocked) {
      // Off the shield. It will hold you up, and that is all it will do.
      fx.ring(king.x, king.y, king.r * 1.45, king.r * 1.75, melody.ward.hue, 5, 0.22);
      glint(g);
    }
  }
  fx.burst(cx, cy, met.king ? 7 + n : 5, theme.text, 420, out + Math.PI, 0.9);
  if (scene !== "title") fx.ring(cx, cy, 6, 30 + n * 3, theme.text, 4, 0.16);
  for (const q of lit) {
    if (fighting) lights.toPlate(q.x, q.y, q.i);
    else lights.toPiece(q.x, q.y, q.i);
  }

  melody.sound(lit.find((q) => q.b)?.b ?? bells[0], lit.length > 0, give, x);
  if (met.king) {
    if (!hurts) audio.player.strike(fighting ? "shield" : "king", x);
  } else if (points.length || saws.length || snag) audio.player.strike("steel", x);
  else if (foes.length || (shots.length && !lit.length)) audio.player.strike(foes.length ? "mote" : "shot", x);

  p.recoilFrom(dir, met.king, give);
  cam.foot = main.y - 60;
  clock.freeze(hurts ? 0.075 : met.king ? 0.045 : drum ? 0.05 : points.length ? 0.075 : saws.length ? 0.045 : 0.03);

  if (hurts) g.duel.wound(flying ? FIGHT.air : FIGHT.ground, out);
  if (done) {
    // The last of them hears it at once, so that he is open as soon as the light gets there.
    if (fighting) {
      g.shield.breaking = true;
      for (const q of lit) g.shield.answer(q.i);
    } else if (lock?.opens) unlock(g, lock);
    else melody.shine();
  }
  if (bells.length) g.knock(bells);
  return true;
}

/** One of his points is yours now, and on its way back to him. Anything else he throws comes to pieces. */
function bat(g: Game, s: Shot, out: number): void {
  const { fx } = g;
  if (s.kind !== "point") {
    s.alive = false;
    fx.burst(s.x, s.y, 4, RED, 240, out);
    return;
  }
  const [ox, oy] = [Math.cos(out), Math.sin(out)];
  s.mode = "struck";
  s.age = 0;
  s.vx = ox * 900;
  s.vy = oy * 900;
  fx.ring(s.x, s.y, 14, 74, g.backdrop.theme.player, 6, 0.28);
  fx.shake(6, ox, oy);
}
