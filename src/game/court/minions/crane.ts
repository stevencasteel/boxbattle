import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { RED } from "@/game/palette";
import type { Dir } from "@/game/player/blade";
import { T } from "@/game/tuning";
import { ease, go, knock, type Minion, type Species } from "./minion";
import { sheetOf, type Sheet } from "./sheet";

/** It has its wings round a bell, and won't let you have it. Nobody sends one: the bell does. */

/** The four corners of it are its head, its tail and its wings, the way they always are. */
const sheet: Sheet = sheetOf(
  [
    [0, 0, 0, 0.44, 0.24, 0],
    [-1, -1, 1.32, -0.62, 0, 1],
    [-0.5, -1, 0.98, -0.98, 0.04, 1],
    [0, -1, 0.44, -0.06, 0.12, 2],
    [1, -1, -0.2, -1.2, 0.5, 0],
    [1, 0, -0.5, 0.02, 0.12, 2],
    [1, 1, -1.22, -0.7, 0, 3],
    [0, 1, -0.46, 0.2, -0.1, 3],
    [-1, 1, 0.1, -1.2, -0.5, 0],
    [-1, 0, 0.46, 0.16, -0.1, 2],
    [-1, -0.5, 0.86, -0.7, -0.04, 1],
    [1, -0.5, -0.6, -0.62, 0.4, 0],
    [-1, 0.5, 0.42, -0.62, -0.4, 0],
  ],
  [
    [1, 2, 10],
    [2, 3, 10],
    [3, 9, 10],
    [3, 0, 9],
    [3, 4, 0],
    [4, 11, 0],
    [11, 5, 0],
    [5, 6, 0],
    [6, 7, 0],
    [7, 8, 0],
    [8, 12, 0],
    [12, 9, 0],
  ]
);

/** How far above the middle of a bell it sits. */
export const PERCH = 32;

/** Sits, and lets you know what it thinks of you. Knocked off, it comes back, because it isn't going to give in that easily. */
function update(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  const b = f.bell!;
  const near = Math.hypot(p.x - f.x, p.y - f.y);
  if (!b.guard || b.going || !g.arena.bells.includes(b)) {
    // Nothing left to sit on. Off through the roof.
    b.held = false;
    f.vy = ease(f.vy, -420, 3, dt);
    f.vx = ease(f.vx, f.way * 160, 3, dt);
    f.roll = Math.sin(f.age * 22);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.a = ease(f.a, f.roll, 15, dt);
    f.mode = "idle";
    if (f.y < T - 60) f.alive = false;
    return;
  }
  if (Math.abs(p.x - f.x) > 40) f.way = Math.sign(p.x - f.x);
  f.yaw = ease(f.yaw, f.way, 9, dt);
  f.a = ease(f.a, f.roll, 15, dt);
  if (f.mode === "perched") {
    // Shuffles from foot to foot, and every so often leans out and lets you know what it thinks of you.
    const step = Math.floor(f.t / 0.5) % 5;
    if (near < 260 && step % 2 && Math.floor((f.t - dt) / 0.5) % 5 !== step) audio.minions.shuffle(f.x);
    f.x = b.x + (step === 1 ? -4 : step === 3 ? 4 : 0) * Math.min(1, near / 200) + b.a * 20;
    f.y = b.y - PERCH + b.ring * 5;
    f.vx = f.vy = 0;
    b.held = true;
    if (p.blade.swing && !p.blade.swing.hit && p.blade.swing.t > 0.12 && near < 200 && f.gag <= 0) {
      f.gag = 1;
      f.sqV = -7;
      audio.minions.rude(f.x);
    }
    if (f.t > 3.2) {
      f.t = 0;
      f.gag = Math.max(f.gag, 0.9);
      if (near < 260) audio.minions.rude(f.x);
    }
    f.roll = ease(f.roll, f.gag > 0 && near < 260 ? -0.35 + Math.sin(f.age * 26) * 0.5 : -1, 16, dt);
    return;
  }
  // Up and off it, all wings; and then back, because it isn't going to give in that easily.
  const up = f.mode === "dazed" && f.t < 1.1;
  f.vx += ((b.x + (up ? Math.sin(f.t * 9) * 26 : 0) - f.x) * 60 - f.vx * 11) * dt;
  f.vy += ((b.y - PERCH - (up ? 62 : 0) - f.y) * 60 - f.vy * 11) * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.roll = Math.sin(f.age * (up ? 34 : 20)) * 0.95;
  if (!up && Math.hypot(f.x - b.x, f.y - b.y + PERCH) < 5) {
    go(f, "perched");
    f.sqV = 7;
    audio.paper.fold(f.x);
  }
}

/** Lets go of whatever it had hold of. For good, if it has been beaten. */
export function letGo(f: Minion, forGood = false): void {
  if (!f.bell) return;
  f.bell.held = false;
  if (forGood) f.bell.guard = false;
}

function struck(g: Game, f: Minion, _: Dir, out: number): boolean {
  if (knock(f, out)) return true;
  letGo(f);
  audio.minions.flutter(f.x);
  g.fx.burst(f.x, f.y, 6, RED, 260, -Math.PI / 2, 1.2, 300);
  return false;
}

export const CRANE: Species = { hp: 2, r: 28, sheet, update, struck, harmless: () => true };
