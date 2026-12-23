import { audio } from "@/audio/audio";
import { Rope } from "@/engine/rope";
import { clampX } from "@/game/court/shots";
import type { Game } from "@/game/game";
import { L, R, T } from "@/game/tuning";
import { LOCK, aim, along, ease, go, mayStart, type At, type Minion, type Species } from "./minion";
import { both, mirrored, sheetOf, type Corner, type Face, type Sheet } from "./sheet";

/** An aeroplane. It glides about, lines you up, and swoops. Its back is as good as a bell. */

/** Its nose is the middle of one side, folded in to a point twice over, with the flaps underneath. */
const sheet: Sheet = (() => {
  const half: Corner[] = [
    [0.517, 0.2, 0.6, 0.2, 0, 0],
    [-1, 0.2, -0.82, 0.2, 0, 0],
    [-1, 0.828, -1.12, 1.12, 0, 0],
    [-1, 1, -0.95, 0.8, -0.05, 1],
    [0, 1, -0.41, 0.02, -0.05, 1],
    [0.586, 1, 0, 0.41, -0.03, 2],
    [1, 1, 0, 0, -0.03, 2],
  ];
  const faces: Face[] = [
    [0, 1, 3],
    [0, 3, 2],
    [2, 3, 4],
    [2, 4, 5],
    [2, 5, 6],
    [0, 2, 6],
    [0, 6, 7],
    [0, 7, 8],
  ];
  return sheetOf([[1, 0, 1, 0, 0, 0], [-1, 0, -0.72, 0, 0, 0], ...half, ...mirrored(half, true)], both(faces, 2, 7));
})();

/** Seconds it takes to come down and go up again. */
const DIVE = 0.95;

/** Long lazy crossings, and it turns round at each end. Then it stalls, picks a line, and drops down it. */
function update(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  if (f.mode === "idle") {
    // Under him, never across him.
    const low = Math.abs(f.x - g.king.x) < 220 ? Math.max(f.homeY, g.king.y + 175) : f.homeY;
    if (f.x < L + 130) f.way = 1;
    if (f.x > R - 130) f.way = -1;
    f.vx = ease(f.vx, f.way * 170, 2.2, dt);
    f.vy = ease(f.vy, (low + Math.sin(f.t * 2.1) * 34 - f.y) * 2.4, 3, dt);
    if (f.t > 2.8 && mayStart(g)) {
      go(f, "aiming");
      audio.minions.sight(f.x);
    }
  } else if (f.mode === "aiming") {
    // Hangs there with its nose up, sliding back a little, like anything about to be let go of.
    const back = f.tell > LOCK ? 60 : 24;
    f.way = Math.abs(p.x - f.x) > 60 && f.tell < LOCK ? Math.sign(p.x - f.x) : f.way;
    f.vx = ease(f.vx, -f.way * back, 5, dt);
    f.vy = ease(f.vy, -back, 5, dt);
    const ready = aim(f, 1.25, 50, () =>
      swoop(f.x, f.y, Math.max(L + 60, Math.min(R - 60, p.x)), Math.min(850, Math.max(f.y + 120, p.y)), f.way)
    );
    if (f.path.length) f.path[0] = [f.x, f.y];
    if (ready) audio.minions.dive(f.x, DIVE);
  } else if (f.mode === "going") {
    const u = Math.min(1, (f.t / DIVE) ** 1.25);
    const [x, y, a] = along(f.path, u);
    f.vx = (x - f.x) / dt;
    f.vy = (y - f.y) / dt;
    f.way = Math.cos(a) > 0 ? 1 : -1;
    f.tell = 0;
    if (Math.floor(f.t * 20) !== Math.floor((f.t - dt) * 20)) g.wind.push(f.x, f.y, f.vx * 0.7, f.vy * 0.7, 150);
    if (u >= 1) {
      // What is left of it carries it up and along.
      f.vx *= 0.4;
      f.vy *= 0.4;
      go(f, "idle");
    }
  }
  f.x += f.vx * dt;
  f.y = Math.max(T + 60, f.y + f.vy * dt);
  if (f.mode !== "going") f.x = clampX(g, f.x, 40);
  const v = Math.hypot(f.vx, f.vy);
  const nose = f.mode === "aiming" ? 0.35 + f.tell * 0.35 : Math.asin(Math.max(-1, Math.min(1, -f.vy / Math.max(120, v))));
  f.a = ease(f.a, nose, f.mode === "going" ? 22 : 6, dt);
  f.yaw = ease(f.yaw, f.way, 5.5, dt);
  // Leans into it: over on one wing in a turn, and flat out in a dive.
  f.roll = ease(f.roll, (f.way - f.yaw) * 0.7 + (f.mode === "going" ? 0.55 : Math.sin(f.t * 1.7) * 0.16), 7, dt);
  f.tail!.step(f.x - Math.cos(f.a) * f.yaw * 30, f.y + Math.sin(f.a) * 30, dt, g.wind, 700);
}

/** Down through where you are, and up again on the other side. */
function swoop(x: number, y: number, px: number, py: number, way: number): At[] {
  let ex = px + (Math.abs(px - x) < 170 ? way * 260 : (px - x) * 0.8);
  let ey = Math.max(T + 160, y - 40);
  // Into a corner it can't go on through: it turns at the bottom, and comes back out low.
  if (ex < L + 70 || ex > R - 70) [ex, ey] = [px - Math.sign(ex - 500) * 330, y + (py - y) * 0.45];
  const [cx, cy] = [2 * px - (x + ex) / 2, 2 * py - (y + ey) / 2];
  return Array.from({ length: 25 }, (_, i): At => {
    const u = i / 24;
    const v = 1 - u;
    return [v * v * x + 2 * v * u * cx + u * u * ex, v * v * y + 2 * v * u * cy + u * u * ey];
  });
}

export const DART: Species = {
  hp: 1,
  r: 22,
  sheet,
  home: (_, x) => ({ x, y: 440 }),
  start: ({ x, y }) => ({ tail: new Rope(x, y, 6, 9, 0.93) }),
  update,
};
