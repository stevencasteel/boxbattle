import { audio } from "@/audio/audio";
import { TAU } from "@/engine/math";
import type { Box } from "@/engine/shapes";
import { clampX } from "@/game/court/shots";
import type { Game } from "@/game/game";
import type { Dir } from "@/game/player/player";
import { FLOOR, T } from "@/game/tuning";
import { aim, ease, go, mayStart, type At, type Doll, type Minion, type Species } from "./minion";
import { both, mirrored, sheetOf, type Corner, type Face, type Sheet } from "./sheet";

/** Cut from one sheet, holding hands. Each you let go looks for the others. */

/** A head, two hands to hold, and a skirt. */
const sheet: Sheet = (() => {
  const half: Corner[] = [
    [-0.4, -1, -0.32, -0.92, 0.05, 2],
    [-0.6, -1, -0.24, -0.42, 0.05, 2],
    [-0.25, -0.55, -0.13, -0.5, 0.1, 2],
    [-1, -1, -1, -0.38, 0, 1],
    [-1, 0, -0.17, 0, 0.05, 1],
    [-1, 1, -0.68, 0.86, 0, 0],
  ];
  const faces: Face[] = [
    [0, 5, 3],
    [3, 5, 4],
    [6, 4, 7],
    [4, 5, 7],
    [5, 1, 7],
    [7, 1, 8],
    [1, 2, 8],
  ];
  return sheetOf(
    [[0, -1, 0, -1.22, 0.1, 2], [0, 0, 0, -0.02, 0.3, 1], [0, 1, 0, 0.74, 0.35, 0], ...half, ...mirrored(half, false)],
    [[0, 5, 11], [5, 1, 11], ...both(faces, 3, 6)]
  );
})();

/** How far out they swing. */
const SWING = 122;

/** Round they go, close together. Then they lean out, all the way round once, and are sick of it. */
function update(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  if (f.mode === "idle" || f.mode === "aiming") {
    f.vx = ease(f.vx, Math.sign(p.x - f.x) * 40, 0.9, dt);
    f.vy = ease(f.vy, Math.sign(Math.max(550, Math.min(640, p.y)) - f.y) * 30, 0.9, dt);
  } else {
    f.vx = ease(f.vx, 0, 5, dt);
    f.vy = ease(f.vy, 0, 5, dt);
  }
  let [turn, arm] = [1.3, 58];
  if (f.mode === "idle") {
    if (f.t > 2.6 && f.hp > 1 && mayStart(g)) {
      go(f, "aiming");
      audio.minions.grip(f.x);
    }
  } else if (f.mode === "aiming") {
    f.vx = ease(f.vx, 0, 8, dt);
    f.vy = ease(f.vy, 0, 8, dt);
    [turn, arm] = [0.5, 46];
    if (
      aim(f, 1.35, 52, () =>
        Array.from(
          { length: 37 },
          (_, i): At => [f.x + Math.cos((i / 36) * TAU * f.way) * SWING, f.y + Math.sin((i / 36) * TAU * f.way) * SWING]
        )
      )
    ) {
      audio.minions.whirl(f.x, 1.2);
    }
  } else if (f.mode === "going") {
    f.tell = 0;
    [turn, arm] = [6.4, SWING];
    if (f.t > 1.25) go(f, "dazed");
  } else {
    [turn, arm] = [0.15, 50];
    // By itself it can't hold the shape.
    if (f.hp === 1 && f.t > 1.1) g.court.free(f, -Math.PI / 2);
    if (f.t > 1.7) go(f, "idle");
  }
  f.arm = ease(f.arm, arm, 7, dt);
  f.vy += f.hp === 1 ? 40 * dt : 0;
  f.a += f.way * turn * dt;
  f.x = clampX(g, f.x + f.vx * dt, f.arm + 24);
  f.y = Math.max(T + f.arm + 24, Math.min(FLOOR - f.arm - 10, f.y + f.vy * dt));
  const n = f.dolls.length;
  f.dolls.forEach((d, i) => {
    const o = n === 3 ? i - 1 : n === 2 ? i * 1.5 - 0.75 : 0;
    d.x = ease(d.x, f.x + Math.cos(f.a) * f.arm * o, 13, dt);
    d.y = ease(d.y, f.y + Math.sin(f.a) * f.arm * o, 13, dt);
  });
  // Whatever aims at them had better aim at one of them.
  if (n === 1) [f.x, f.y] = [f.dolls[0].x, f.dolls[0].y];
}

/** One of them has been let go of. The rest close up. */
function struck(g: Game, f: Minion, _: Dir, __: number, box: Box): boolean {
  const mid = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2];
  const far = (d: Doll) => Math.hypot(d.x - mid[0], d.y - mid[1]);
  const d = f.dolls.reduce((a, b) => (far(b) < far(a) ? b : a));
  go(f, "dazed");
  if (--f.hp <= 0) return true;
  f.dolls = f.dolls.filter((q) => q !== d);
  g.freed.free({ ...f, dolls: [d] });
  return false;
}

export const DOLLS: Species = {
  hp: 3,
  r: 20,
  sheet,
  home: (_, x) => ({ x, y: 570 }),
  start: ({ x, y }) => ({ arm: 58, dolls: Array.from({ length: 3 }, () => ({ x, y, px: x, py: y })) }),
  update,
  struck,
};
