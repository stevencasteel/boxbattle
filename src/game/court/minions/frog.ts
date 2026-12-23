import { audio } from "@/audio/audio";
import type { Game } from "@/game/game";
import { BONE } from "@/game/palette";
import type { Dir } from "@/game/player/player";
import { SPIKE_Y } from "@/game/tuning";
import type { Slab } from "@/game/world/arena";
import { aim, along, go, mayStart, type At, type Minion, type Species } from "./minion";
import { both, mirrored, sheetOf, type Corner, type Face, type Sheet } from "./sheet";

/** It squats, and hops at you. Land on it while it is squashed flat and it throws you to the ceiling. */

/** From in front: two bumps for its eyes, and back legs pleated like a squeezebox. */
const sheet: Sheet = (() => {
  const half: Corner[] = [
    [-1, -1, -0.56, -0.98, 0.1, 1],
    [-1, 0, -0.92, -0.18, 0.05, 2],
    [-1, 0.33, -1.42, 0.16, 0.12, 2],
    [-1, 0.66, -0.8, 0.44, 0.3, 2],
    [-1, 1, -1.38, 0.8, 0.2, 0],
    [-0.5, 1, -0.5, 0.8, 0.42, 0],
  ];
  const faces: Face[] = [
    [0, 1, 3],
    [0, 3, 4],
    [0, 4, 5],
    [0, 5, 6],
    [0, 6, 7],
    [0, 7, 8],
    [0, 8, 2],
  ];
  return sheetOf(
    [[0, 0, 0, 0.02, 0.75, 0], [0, -1, 0, -0.5, 0.35, 1], [0, 1, 0, 0.42, 0.4, 0], ...half, ...mirrored(half, false)],
    both(faces, 3, 6)
  );
})();

/** How far below the middle of it the ground is. */
const FEET = 24;
const HP = 2;

/** Everything flat enough to sit on. */
const ledges = (g: Game): Slab[] => g.arena.slabs.filter((s) => s.of === "here" && !s.leaving && s.w > 80 && s.y < 940);

/** Pressed flat against whatever it is on: about to hop, or just down. */
const flat = (f: Minion): boolean => f.mode === "aiming" || f.mode === "dazed";

/** Squat, look, gather, hop. It is flat for a moment every time it comes down. */
function update(g: Game, f: Minion, dt: number): void {
  const p = g.player;
  if (f.mode !== "going") {
    // Whatever it was on has gone.
    if (!f.seat || !ledges(g).includes(f.seat)) {
      f.vy += 1900 * dt;
      f.y += f.vy * dt;
      settle(g, f);
      if (f.y > SPIKE_Y) g.court.free(f, -Math.PI / 2);
      return;
    }
    f.x = Math.max(f.seat.x + 20, Math.min(f.seat.x + f.seat.w - 20, f.x + f.seat.dx));
    f.y = f.seat.y + f.seat.dip - FEET;
    f.vx = f.vy = 0;
  }
  if (f.mode === "idle") {
    f.sqTo = Math.sin(f.t * 3) * 0.05;
    if (Math.abs(p.x - f.x) > 30) f.way = Math.sign(p.x - f.x);
    if (f.t > 1.5 && mayStart(g)) {
      go(f, "aiming");
      audio.minions.squat(f.x);
    }
  } else if (f.mode === "aiming") {
    f.sqTo = 0.3 + f.tell * 0.2;
    if (aim(f, 1.05, 54, () => hop(g, f))) {
      f.sqTo = -0.12;
      f.sqV = -9;
      g.dust(f.x, f.y + FEET, 5);
      audio.minions.hop(f.x);
    }
  } else if (f.mode === "going") {
    f.tell = 0;
    const u = Math.min(1, f.t / 0.66);
    const [x, y] = along(f.path, u);
    [f.vx, f.vy] = [(x - f.x) / dt, (y - f.y) / dt];
    [f.x, f.y] = [x, y];
    if (u >= 1) {
      f.vy = 500;
      settle(g, f, 60);
    }
  } else {
    f.sqTo = 0.46;
    if (f.t > (f.hp < HP ? 1.7 : 1)) {
      go(f, "idle");
      f.sqV = -5;
    }
  }
}

/** From where it is to whichever end or middle of a ledge is nearest you, as long as that is somewhere else. */
function hop(g: Game, f: Minion): At[] {
  const p = g.player;
  const far = ([x, y]: At) => Math.abs(x - p.x) + Math.abs(y - p.y) * 0.3;
  const [x, y] = ledges(g)
    .flatMap((s) =>
      [
        s.x + 34,
        s.x + s.w - 34,
        Math.max(s.x + 34, Math.min(s.x + s.w - 34, p.x)),
        Math.max(s.x + 34, Math.min(s.x + s.w - 34, f.x + f.way * 190)),
      ].map((at): At => [at, s.y - FEET])
    )
    .filter(([tx, ty]) => Math.abs(tx - f.x) > 100 && Math.abs(tx - f.x) < 300 && f.y - ty < 170)
    .sort((a, b) => far(a) - far(b))[0] ?? [f.x, f.y];
  const top = Math.min(f.y, y) - 120;
  // Up to that and down again, in one curve that goes through all three.
  const [a, b] = [Math.sqrt(f.y - top), Math.sqrt(y - top)];
  return Array.from({ length: 21 }, (_, i): At => {
    const u = i / 20;
    return [f.x + (x - f.x) * u, top + (u * (a + b) - a) ** 2];
  });
}

/** Down on anything there is to be down on. */
function settle(g: Game, f: Minion, give = 26): void {
  const s = ledges(g).find((q) => f.x > q.x - give && f.x < q.x + q.w + give && f.y + FEET >= q.y - 12 && f.y + FEET < q.y + 40);
  f.seat = s ?? null;
  if (!s) {
    if (f.mode === "going") go(f, "idle");
    return;
  }
  go(f, "dazed");
  f.sqV = 9;
  if (!s.solid) s.dipV += 160;
  g.instruments.quake(f.x, 0.2);
  g.dust(f.x, s.y, 5);
  audio.minions.plop(f.x);
}

/** Caught flat it is a spring, and in the air there is nothing for it to be squashed against. Either way it comes undone. */
function struck(g: Game, f: Minion, dir: Dir): boolean {
  if (spring(f, dir) > 1) {
    audio.minions.fling(f.x);
    g.fx.ring(f.x, f.y, 20, 150, BONE, 8, 0.4);
    g.wind.push(f.x, f.y - 60, 0, -900, 200);
    return true;
  }
  if (f.mode === "going") return true;
  go(f, "dazed");
  return --f.hp <= 0;
}

/** Squashed flat it has been waiting for this. */
const spring = (f: Minion, dir: Dir): number => (dir === "down" && flat(f) ? 1.42 : 1);

export const FROG: Species = {
  hp: HP,
  r: 27,
  sheet,
  /** The ledge with its middle nearest to there. */
  home(g, x) {
    const [seat] = ledges(g).sort((a, b) => Math.abs(a.x + a.w / 2 - x) - Math.abs(b.x + b.w / 2 - x));
    return seat ? { x: seat.x + seat.w / 2, y: seat.y - FEET, seat } : null;
  },
  update,
  struck,
  harmless: flat,
  spring,
};
