import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/blade";
import { REST } from "@/game/tuning";
import type { Bell } from "@/game/world/bells/bell";
import { advance } from "@/game/world/bells/road";
import { LEFT, PETALS } from "@/game/world/wards";

/** What one bell does about being struck: whether it will ring for you, and what else happens when it does. */

export const bellIn = (b: Bell, box: Box): boolean => {
  const top = b.hat?.on ? 16 : 0;
  return (
    !b.falling &&
    b.born > 0.6 &&
    b.lift < 20 &&
    box.x1 > b.x - b.w / 2 &&
    box.x0 < b.x + b.w / 2 &&
    box.y1 > b.y - b.h / 2 - top &&
    box.y0 < b.y + b.h / 2
  );
};

/** Why it won't ring: somebody has hold of it, it has its hat on, or it isn't its turn. */
type Mute = "held" | "hat" | "turn";
export function mute(g: Game, b: Bell): Mute | null {
  if (b.held) return "held";
  if (b.hat?.on) return "hat";
  return b.nth && b !== g.tune.due && g.scene === "fight" && !g.shield.exposed && !g.melody.lit.includes(b.marks[0]) ? "turn" : null;
}

/** How much of a bounce there is in it: all of it, once it has had its rest. */
export function spring(b: Bell): number {
  if (b.rest <= 0 || b.letter || b.of === "road") return 1;
  return Math.max(REST.least, 1 - 0.55 * Math.min(1, b.rest / REST.fight));
}

/** Rung by your own hand. */
export function ring(g: Game, b: Bell, dir: Dir): void {
  const { player: p } = g;
  const way = dir === "side" ? p.face : b.x > p.x ? 1 : -1;
  b.ring = 1;
  b.av += (b.letter ? 2.6 : 0.34) * way;
  b.tipV += way * 2.6;
  b.clapV -= Math.sign(b.tipV) * 5;
  b.sqV = dir === "side" ? -4.5 : 4.5;
  if (b.swing) b.swing.push = 0.3;
  // On the road you may stay on one as long as you like, and wait for your moment. In a fight you have to move.
  const rest = b.letter ? REST.letter : b.of === "road" ? REST.road : REST.fight;
  b.rest = b.restFull = Math.min(REST.most, b.rest * 0.8 + rest);
  answer(g, b);
}

/**
 * Rung by somebody else, without you. It counts, but it never takes the last plate off: that is yours to do.
 * Whether it did anything.
 */
export function chime(g: Game, b: Bell): boolean {
  const { melody, scene, lights } = g;
  const { exposed } = g.shield;
  if (b.held || scene !== "fight" || exposed) return false;
  if (b.hat?.on) {
    doff(g, b, 240, -420);
    return true;
  }
  if (mute(g, b) || melody.lit.length >= melody.ward.n - 1) return false;
  const i = melody.light(b.marks);
  if (i < 0) return false;
  answer(g, b);
  b.ring = 1;
  b.sqV = 3;
  lights.toPlate(b.x, b.y, i);
  melody.sound(b, true, 1, b.x);
  melody.updateBand();
  return true;
}

/** It held you up, all the way, and that is all it did. Or that was its hat. */
export function balk(g: Game, b: Bell, why: Mute, dir: Dir): void {
  const { fx, player: p, wind, cam, melody } = g;
  const { hat } = b;
  b.sqV = dir === "side" ? -2.5 : 2.5;
  if (why === "hat" && hat && dir !== "down") {
    doff(g, b, dir === "up" ? (b.x < p.x ? -120 : 120) : p.face * 460, dir === "up" ? -520 : -300);
    b.av += 0.2 * p.face;
    fx.ring(b.x, b.y - 24, 16, 70, melody.ward.hue, 5, 0.28);
    wind.push(b.x, b.y, p.face * 500, -200, 160);
    return;
  }
  audio.bells.refuse(b.x - cam.x);
  b.refusing = why === "turn" ? 0.55 : 0;
  if (!hat || why !== "hat") return;
  hat.sqV = 13;
  hat.av += b.x > p.x ? 7 : -7;
}

/** Its hat comes off, and away up its thread. */
function doff(g: Game, b: Bell, vx: number, vy: number): void {
  const { hat } = b;
  if (!hat?.on) return;
  Object.assign(hat, { on: false, x: b.x, y: b.y - 26, vx, vy, av: Math.sign(vx) * 13, t: 0 });
  audio.bells.clonk(b.x - g.cam.x);
}

/** Some of the bells on the road do something else as well. */
function answer(g: Game, b: Bell): void {
  const { arena, fx, cam, melody } = g;
  const did = advance(b);
  if (did === "gives") {
    arena.open(b.gives!);
    fx.ring(b.x, b.y, 24, 130, melody.ward.hue, 6, 0.4);
    fx.burst(b.x, b.y, 8, melody.ward.hue, 360);
  } else if (did === "runs") audio.bells.runAway(b.x - cam.x);
  else if (did === "beads" && b.beads) {
    // The outermost layer goes, a petal at a time, and there is the next one.
    const hue = LEFT[b.beads];
    const n = PETALS[b.beads];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + 0.3;
      fx.chunk(b.x + Math.cos(a) * 30, b.y + Math.sin(a) * 30, a, 260 + (i % 3) * 70, 22, 17, hue);
    }
    fx.ring(b.x, b.y, 30, 96, hue, 6, 0.3);
    fx.shake(3, 0, 1);
    audio.bells.crackShell(b.x - cam.x);
  }
}

/** You have hit his shield, which does nothing. What would have done something shivers, and catches the light. */
export function glint(g: Game): void {
  const { king, melody, cam } = g;
  const { shield: plates } = g;
  plates.tug();
  for (const b of melody.wanted) {
    b.glint = 1;
    b.tipV += (b.x > king.x ? 1 : -1) * 4.4;
    b.clapV -= Math.sign(b.tipV) * 4;
    b.sqV = 2.2;
  }
  audio.bells.glint(king.x - cam.x);
}
