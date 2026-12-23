import { audio } from "@/audio/audio";
import { Rope } from "@/engine/rope";
import type { Game } from "@/game/game";
import { BONE, RED, mix } from "@/game/palette";
import { LOCK, aim, ease, go, mayStart, type Minion, type Species } from "./minion";
import { sheetOf, type Corner, type Face, type Sheet } from "./sheet";

/** It winds itself up, and blows. It can't hurt you with that, and it can be ridden. */

/** Four cuts in from the corners, and every other point brought to the middle and pinned there. */
const sheet: Sheet = (() => {
  const corners: Corner[] = [[0, 0, 0, 0, 0.1, 0]];
  const faces: Face[] = [];
  for (let q = 0; q < 4; q++) {
    const [c, s] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ][q];
    const put = (x: number, y: number, bx: number, by: number, z: number, k: number) =>
      corners.push([x * c - y * s, x * s + y * c, bx * c - by * s, bx * s + by * c, z, k]);
    const i = corners.length;
    put(-0.5, -0.5, -0.46, -0.46, 0.2, q);
    put(-1, -1, -0.04, -0.02, 0.34, q);
    put(0, -1, 0.04, -0.94, 0.3, q);
    put(1, -1, 1, -1, -0.12, q);
    faces.push([i, i + 1, i + 2], [0, i, i + 2], [0, i + 2, i + 3]);
  }
  return sheetOf(corners, faces);
})();

/** How far it blows, half of how wide, and for how many seconds. */
export const GUST = { long: 640, half: 66, lasts: 1.6 } as const;

/** It turns to face you, spins faster and faster, blows, and is giddy. */
function update(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  // It has its foot in the ground, and can only lean so far.
  const want = Math.max(-2.45, Math.min(-0.69, Math.atan2(Math.min(-1, p.y - f.y), p.x - f.x)));
  f.vx += ((f.homeX - f.x) * 60 - f.vx * 7) * dt;
  f.vy += ((f.homeY - f.y) * 60 - f.vy * 7) * dt;
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.mode === "idle") {
    f.arm = ease(f.arm, 1.6 + Math.sin(f.t * 1.3), 3, dt);
    f.roll = ease(f.roll, want, 3, dt);
    if (f.t > 2 && mayStart(g)) go(f, "aiming");
  } else if (f.mode === "aiming") {
    f.arm = ease(f.arm, 5 + f.tell * 22, 4, dt);
    if (f.tell < LOCK) f.roll = ease(f.roll, want, 5, dt);
    const [c, s] = [Math.cos(f.roll), Math.sin(f.roll)];
    if (
      aim(f, 1.35, GUST.half * 2, () => [
        [f.x + c * 40, f.y + s * 40],
        [f.x + c * GUST.long, f.y + s * GUST.long],
      ])
    ) {
      f.vx -= c * 160;
      f.vy -= s * 160;
      audio.minions.gust(f.x, GUST.lasts);
    }
  } else if (f.mode === "going") {
    f.tell = 0;
    f.arm = ease(f.arm, 30, 6, dt);
    blow(g, f, dt);
    if (f.t > GUST.lasts) go(f, "dazed");
  } else {
    // Giddy.
    f.arm = ease(f.arm, -2, 2, dt);
    if (f.t > 1.5) go(f, "idle");
  }
  if (f.mode === "aiming" && Math.floor((f.a + f.arm * dt) / 1.571) !== Math.floor(f.a / 1.571)) audio.minions.sail(f.tell, f.x);
  f.a += f.arm * dt;
  f.tail!.step(f.x + 2, f.y + 26, dt, g.wind, 900);
}

/** The wind is as wide as it was drawn, it is strongest close to, and it only moves you: up, if you are over it. */
function blow(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  const [c, s] = [Math.cos(f.roll), Math.sin(f.roll)];
  const [dx, dy] = [p.x - f.x, p.y - f.y];
  const far = dx * c + dy * s;
  const power = Math.min(1, f.t * 5, (GUST.lasts - f.t) * 4);
  if (!p.dead && !p.dashing && far > 0 && far < GUST.long && Math.abs(dy * c - dx * s) < GUST.half + 14) {
    const k = power * (1 - (far / GUST.long) * 0.5);
    p.vx += c * 7600 * k * dt;
    if (!p.ground || s < -0.6) p.vy += (s * 640 - p.vy) * Math.min(1, 9 * k * Math.abs(s) * dt);
  }
  if (Math.floor(f.t * 60) % 3) return;
  const side = (Math.random() - 0.5) * GUST.half * 1.7;
  g.fx.burst(f.x + c * 44 - s * side, f.y + s * 44 + c * side, 1, mix(BONE, RED, Math.random() * 0.25), 950, f.roll, 0.06, 0);
  if (Math.floor(f.t * 60) % 9) return;
  const on = 100 + Math.random() * 420;
  g.wind.push(f.x + c * on, f.y + s * on, c * 800, s * 800, 190);
  g.arena.brush(f.x + c * on, f.y + s * on, 120, c * 900);
}

export const PINWHEEL: Species = {
  hp: 2,
  r: 32,
  sheet,
  home: (_, x) => ({ x, y: 800 }),
  start: ({ x, y }) => ({ roll: -Math.PI / 2, arm: 58, tail: new Rope(x, y, 6, 8, 0.93) }),
  update,
};
